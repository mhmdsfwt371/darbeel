PV.DRV = {

  clientId: '',
  folderId: '',
  scope: 'https://www.googleapis.com/auth/drive.file',
  token: '', exp: 0, ready: false, lib: false
};

function drvCfg(){
  try{
    PV.DRV.clientId = localStorage.getItem('drb14.drv.client') || '';
    PV.DRV.folderId = lsGet('drb14.drv.folder') || '';
  }catch(e){ LS_ERR = e; }
  return !!PV.DRV.clientId;
}

function drvLoad(){
  if (PV.DRV.lib) return Promise.resolve(true);
  if (typeof window === 'undefined') return Promise.resolve(false);
  return new Promise(function(res){
    var s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.onload  = function(){ PV.DRV.lib = true; res(true); };
    s.onerror = function(){ res(false); };
    document.head.appendChild(s);
    setTimeout(function(){ if (!PV.DRV.lib) res(false); }, 9000);
  });
}

function drvAuth(){
  if (PV.DRV.token && Date.now() < PV.DRV.exp - 60000) return Promise.resolve(PV.DRV.token);
  if (!drvCfg()) return Promise.reject(new Error('no-client'));
  return drvLoad().then(function(ok){
    if (!ok || !window.google || !google.accounts) throw new Error('no-lib');
    return new Promise(function(res, rej){
      var tc = google.accounts.oauth2.initTokenClient({
        client_id: PV.DRV.clientId,
        scope: PV.DRV.scope,
        callback: function(r){
          if (r && r.access_token){
            PV.DRV.token = r.access_token;
            PV.DRV.exp = Date.now() + (r.expires_in || 3600) * 1000;
            PV.DRV.ready = true;
            res(PV.DRV.token);
          } else rej(new Error('denied'));
        }
      });
      tc.requestAccessToken({ prompt: PV.DRV.token ? '' : 'consent' });
    });
  });
}

function dataToBlob(d){
  var i = d.indexOf(','), meta = d.slice(0, i);
  var mime = (meta.match(/data:([^;]+)/) || [,'image/jpeg'])[1];
  var bin = atob(d.slice(i + 1));
  var arr = new Uint8Array(bin.length);
  for (var k = 0; k < bin.length; k++) arr[k] = bin.charCodeAt(k);
  return new Blob([arr], { type: mime });
}

function drvUpload(name, dataUrl){
  return drvAuth().then(function(tok){
    var blob = dataToBlob(dataUrl);
    var meta = { name: name, mimeType: blob.type };
    if (PV.DRV.folderId) meta.parents = [PV.DRV.folderId];
    var fd = new FormData();
    fd.append('metadata', new Blob([JSON.stringify(meta)], { type:'application/json' }));
    fd.append('file', blob);
    return fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,webViewLink',
      { method:'POST', headers:{ Authorization:'Bearer ' + tok }, body: fd })
      .then(function(r){ return r.ok ? r.json() : r.json().then(function(e){ throw new Error(e.error && e.error.message || 'upload'); }); })
      .then(function(j){

        return fetch('https://www.googleapis.com/drive/v3/files/' + j.id + '/permissions',
          { method:'POST',
            headers:{ Authorization:'Bearer ' + tok, 'Content-Type':'application/json' },
            body: JSON.stringify({ role:'reader', type:'anyone' }) })
          .then(function(){ return j; })
          .catch(function(){ return j; });
      });
  });
}

var PHOTO_Q = []; PV.PHOTO_FAIL = [];

function photoNext(siteId){

  var n = 0, pre = siteId + '-';
  Object.keys(STATE.photos || {}).forEach(function(k){
    var v = STATE.photos[k], q = v && v.site === siteId ? (+v.seq || (k.indexOf(pre) === 0 ? +k.slice(pre.length) : 0) || 0) : 0;
    if (q > n) n = q; else if (v && v.site === siteId && !q) n++;
  });
  PHOTO_Q.forEach(function(q){ if (q.site === siteId){ var s2 = +q.seq || 0; n = s2 > n ? s2 : n + (s2 ? 0 : 1); } });
  var L = photoNext.last || (photoNext.last = {});
  if (L[siteId] > n) n = L[siteId];
  return n + 1;
}

function photoTook(siteId, seq){ var L = photoNext.last || (photoNext.last = {}); if (+seq > (L[siteId] || 0)) L[siteId] = +seq; }

function photoTag(){
  var u = String(STATE.meta.uid || STATE.meta.name || 'x'), h = 0; for (var i = 0; i < u.length; i++) h = (h * 31 + u.charCodeAt(i)) >>> 0;
  var A = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; return A[h % A.length] + A[Math.floor(h / A.length) % A.length];
}

function photoQueue(siteId, kind, dataUrl){
  if (PV.VIEW_AS){ toast(t('وضع العرض — لا شيء يُحفَظ')); return false; }
  var pq = dataUrl ? PV.PHOTO_Q_IX[String(dataUrl).length + ':' + String(dataUrl).slice(-64)] : null;
  if (pq && photoDupOf(siteId, pq)) toast('\u26A0 ' + t('هذه الصورة تكاد تطابق صورةً سابقةً لنفس النقطة'));
  PHOTO_Q.push({ site:siteId, kind:kind, data:dataUrl, at:Date.now(), tries:0,
                 seq:photoNext(siteId), q:pq || null });
  photoTook(siteId, PHOTO_Q[PHOTO_Q.length - 1].seq);
  CORE.saveSoon();
  photoFlush();
}

function photoFlush(){
  if (!PHOTO_Q.length || !STATE.meta.online) return Promise.resolve(0);
  if (!drvCfg()) return photoFlushCloud();
  var it = PHOTO_Q[0];

  var seq = cfgN(it.seq) || (it.seq = photoNext(it.site)); photoTook(it.site, seq);
  var pid = it.site + '-' + seq + photoTag(), nm2 = pid + '.jpg';
  return drvUpload(nm2, it.data).then(function(r){
    PHOTO_Q.shift();

    CORE.set('photos', pid, {
      del:null, site:it.site, kind:it.kind, seq:seq, name:nm2,
      driveId:r.id, link:r.webViewLink, at:it.at, q:it.q || null
    }); if (typeof phTouch === 'function') phTouch();
    logEvent('رفع صورة — ' + it.site + ' \u00b7 ' + it.kind + ' \u00b7 ' + nm2, it.site);
    if (PHOTO_Q.length) setTimeout(photoFlush, 400);
    return 1;
  }).catch(function(e){
    it.tries++;
    it.why = String(e && e.message || '').slice(0, 80);
    if (it.tries > 5){
      PHOTO_Q.shift();
      PV.PHOTO_FAIL.push(it);
      CORE.saveSoon();
      logEvent('تعذّر رفع صورة — ' + it.site + ' · ' + it.kind + (it.why ? ' · ' + it.why : ''), it.site);
    }
    return 0;
  });
}

function photoFlushCloud(){
  var it = PHOTO_Q[0];
  var seq = cfgN(it.seq) || (it.seq = photoNext(it.site)); photoTook(it.site, seq);
  var pid = it.site + '-' + seq + photoTag(), nm2 = pid + '.jpg';
  var data = String(it.data || '');

  if (data.length > 900000){
    it.tries++; it.why = 'الصورة أكبر من سقف القاعدة';
    if (it.tries > 5){ PHOTO_Q.shift(); PV.PHOTO_FAIL.push(it); CORE.saveSoon(); }
    return Promise.resolve(0);
  }
  PHOTO_Q.shift();

  CORE.set('photoblobs', pid, { site:it.site, name:nm2, at:it.at, by:STATE.meta.name || '', data:data });
  CORE.set('photos', pid, {
    del:null, site:it.site, kind:it.kind, seq:seq, name:nm2, at:it.at, by:STATE.meta.name || '',
    status:'pending', blob:true, q:it.q || null
  }); if (typeof phTouch === 'function') phTouch();
  CORE.saveSoon();
  logEvent('رفع صورة — ' + it.site + ' \u00b7 ' + it.kind + ' \u00b7 ' + nm2 + ' — ينقلها الخادم إلى الدرايف', it.site);
  if (PHOTO_Q.length) setTimeout(photoFlush, 300);
  return Promise.resolve(1);
}

var PH_IDX = null; PV.PH_IDX_KEY = '';

function phIdx(){
  var P = STATE.photos || {}, key = (typeof PV.PH_VER === 'number' ? PV.PH_VER : 0);
  if (PH_IDX && PV.PH_IDX_KEY === key && phIdx.ref === STATE.photos) return PH_IDX;
  var M = {}; Object.keys(P).forEach(function(k){ var p = P[k]; if (p && p.site){ (M[p.site] = M[p.site] || []).push([k, p]); } });
  Object.keys(M).forEach(function(s){ M[s].sort(function(a, b){ return (b[1].at || 0) - (a[1].at || 0); }); });
  phIdx.ref = STATE.photos; phIdx.len = Object.keys(P).length; PH_IDX = M; PV.PH_IDX_KEY = key; return M;
}

PV.PH_VER = 0;

function phTouch(){ PV.PH_VER++; PH_IDX = null; }

function photosOf(siteId){ var L = phIdx()[siteId]; return L ? L.slice() : []; }

PV.PH_ERR = [
  { re:/storage quota|shared drives|storageQuotaExceeded/i,
    s:'حساب الخدمة بلا سعةٍ على الدرايف',
    fix:'الحل خطوة واحدة من مدير المشروع: يُنشَأ **درايف مشترَك** (Shared drive) ويُضاف إليه حساب الخدمة بصلاحية «مدير محتوى»، ثم يوضَع معرِّفُه في GDRIVE_FOLDER. الصور محفوظة الآن على الأجهزة وفي القاعدة ولن تضيع — تُرفَع كلُّها تلقائيًّا بعد الضبط.' },
  { re:/permission|insufficient|403/i, s:'لا إذن لحساب الخدمة على المجلد',
    fix:'يُشارَك مجلد الدرايف مع حساب الخدمة بصلاحية «محرِّر» — أو يُنقَل إلى درايفٍ مشترَك.' },
  { re:/not found|404/i, s:'مجلد الدرايف غير موجود',
    fix:'يُراجَع معرِّف المجلد في GDRIVE_FOLDER — لعلّه حُذف أو نُسخ ناقصًا.' },
  { re:/quota|rate|429|503/i, s:'حصة الدرايف امتلأت مؤقتًا',
    fix:'يُعاد الرفع تلقائيًّا في الدورة التالية — لا فعل مطلوب.' }
];

function photoStrip(siteId){
  var L = photosOf(siteId);
  if (!L.length) return '';
  return card('صور الموقع',
    '<div class="grid cols-2">'
    + L.map(function(x){
        var id = x[0], p = x[1];
        if (p.del){
          return '<div class="field"><label>' + esc(t(p.kind || '')) + '</label>'
            + '<p class="hint">' + esc(t('حُذفت')) + ' — ' + esc(p.del.by || '')
            + (p.del.why ? ' · ' + esc(p.del.why) : '') + '</p></div>';
        }
        return '<div class="field"><label>' + esc(t(p.kind || '')) + '</label>'
          + '<a class="btn btn-secondary" style="width:100%" target="_blank" rel="noopener"'
          + ' href="' + esc(p.link || '#') + '" data-pview="' + esc(id) + '">'
          + esc(t('افتح الصورة')) + '</a>'
          + '<p class="hint">' + esc(t('رفعها')) + ': ' + esc(p._by || p.by || '—') + '</p>'
          + (mayPhotoEdit()
              ? btn('احذف','btn-quiet btn-sm',' data-pdel="' + esc(id) + '"') : '')
          + '</div>';
      }).join('')
    + '</div>'
    + '<p class="hint">' + esc(t('كل رفعٍ واطّلاعٍ وحذفٍ مسجَّل في سجل الأحداث باسم فاعله.')) + '</p>');
}

function phBlob(id){
  var C = phBlob.c || (phBlob.c = {}), W = phBlob.w || (phBlob.w = {});
  if (C[id]) return C[id];

  if (W[id] || typeof DB === 'undefined' || typeof DB.ready !== 'function' || !DB.ready()) return '';
  W[id] = 1;
  DB.col('photoblobs').doc(id).get().then(function(d){
    FB.readCount = (FB.readCount || 0) + 1;
    var v = d && d.exists ? (d.data() || {}).data : '';
    if (!v){

      return DB.col('photos').doc(id).get().then(function(pd){
        FB.readCount = (FB.readCount || 0) + 1;
        var pv = pd && pd.exists ? pd.data() : null; if (!pv || !pv.driveId) return;
        STATE.photos = STATE.photos || {}; STATE.photos[id] = Object.assign({}, STATE.photos[id] || {}, pv); if (typeof phTouch === 'function') phTouch(); else PH_IDX = null;
        try { if (!document.querySelector('#content textarea:focus, #content input:focus')) render(1); } catch (e3){ LS_ERR = e3; }
      });
    }
    C[id] = v; var ks = Object.keys(C); if (ks.length > 40) delete C[ks[0]];
    try { if (!document.querySelector('#content textarea:focus, #content input:focus')) render(1); } catch (e){ LS_ERR = e; }
  }).catch(function(e){ LS_ERR = e; });
  return '';
}

function phSrc(id, p, sz){
  p = p || {}; if (p.data) return p.data;
  if (p.driveId) return 'https://drive.google.com/thumbnail?id=' + encodeURIComponent(p.driveId) + '&sz=w' + (sz || 400);

  if (p.blob || p.status === 'pending'){ try { return phBlob(id); } catch (e){ LS_ERR = e; return ''; } }
  return '';
}

function phDeletedHtml(site, ins){
  if (rankOf(effRole(ROLE)) < rankOf('admin')) return '';
  var L = (typeof photosOf === 'function' ? photosOf(site) : []).filter(function(x){ var p = x[1] || {}; return p.del && (/^ins/.test(String(p.kind || '')) === !!ins); });
  if (!L.length) return '';
  return '<details style="margin-top:8px"><summary class="hint" style="cursor:pointer">' + esc(t('صور محذوفة')) + ' \u00b7 ' + nm(L.length) + '</summary>'
    + L.map(function(x){ var p = x[1], d0 = p.del || {}; return '<div class="svq-row"><div class="svq-k" style="flex:1 1 60%"><b style="color:var(--ink)">' + esc(x[0]) + '</b><div class="hint" style="margin:0;font-size:12px">' + esc(t('حذفها')) + ' ' + esc(dispName(d0.by) || d0.by || '—') + ' \u00b7 ' + esc(fmtDT(d0.at)) + (d0.why ? ' \u00b7 ' + esc(d0.why) : '') + '</div></div>' + btn('\u21A9 ' + t('استرجع'), 'btn-quiet btn-sm', ' data-phrestore="' + esc(x[0]) + '"') + '</div>'; }).join('')
    + '</details>';
}
