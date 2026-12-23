/* Authority camera report, service worker registration, auto-update, version announcement, the epoch (no uploads from a pre-epoch device) and 'sync everyone now'. */
function agcyDms(v){
  var m = String(v || '').match(/(\d+)°(\d+)'([\d.]+)"?\s*([NS])[^\d]*(\d+)°(\d+)'([\d.]+)"?\s*([EW])/);
  if (!m) return null;
  var a = +m[1] + m[2] / 60 + m[3] / 3600, b = +m[5] + m[6] / 60 + m[7] / 3600;
  return [m[4] === 'S' ? -a : a, m[8] === 'W' ? -b : b];
}
function agcyPole(p){ return String(p || '').toUpperCase().replace(/POLE/g, 'P').replace(/[^A-Z0-9]/g, ''); }
function agcySec(p){ return String(p || '').toUpperCase().replace(/\s+/g, ''); }
function agcySiteKey(x){
  var m = /كاميرا هيئة\s+(.*?)\s*(\[\d+ cams\])?\s*(\(PTZ\))?\s*-\s*(.+)$/.exec(String(x.name || ''));
  return m ? [agcyPole(m[1]), agcySec(m[4])] : null;
}
function agcyParse(rows){
  var clean = function(v){ var s0 = String(v == null ? '' : v).trim(); return /PASS/i.test(s0) ? '' : s0; };
  var start = -1;
  rows.forEach(function(r, i){ if ((r || []).some(function(c){ return /^\s*SECTOR\s*$/i.test(String(c)); })) start = i; });
  var cur = { cpe:'', pole:'', ant:'', loc:'', status:'', sector:'', secAnt:'' }, cams = [];
  for (var i = start + 1; i < rows.length; i++){
    var r = (rows[i] || []).map(clean);
    if (!r.some(function(c){ return c; })) continue;
    if (/^SECTOR$/i.test(r[2])) continue;
    if (r[2]){ var ln = r[2].split(/\n/); cur.sector = ln[0].replace(/\s*\(\d+\)\s*$/, '').trim(); cur.secAnt = ln.slice(1).join(' ').trim(); }
    if (r[0] || r[3]){ cur.cpe = r[0]; cur.pole = r[3]; cur.ant = r[4]; cur.loc = r[11]; cur.status = r[12]; }
    if (!r[1] && !r[6]) continue;
    cams.push({ row:i + 1, n:r[1], vlan:r[5], ip:r[6], model:r[7], kind:/PTZ/i.test(r[8]) ? 'P' : (/LPR/i.test(r[8]) ? 'L' : 'F'),
                sector:cur.sector, secAnt:cur.secAnt, cpe:cur.cpe, pole:cur.pole, ant:cur.ant, loc:r[11] || cur.loc, status:r[12] || cur.status });
  }
  var cand = (STATE.sites || []).filter(function(x){ return x.type === 'كاميرا'; });
  var byId = {}, bad = [];
  cams.forEach(function(c){
    var id = '', L0 = String(c.loc).toUpperCase(), jam = /STANDS/.test(L0 + ' ' + c.sector.toUpperCase() + ' ' + c.pole.toUpperCase());
    if (jam){
      var cn = String(c.n || '').replace(/\D/g, '');
      var byN = cn ? (STATE.sites || []).filter(function(x){ return /^DRB-STD-CAM-/.test(x.id) && new RegExp('CAM\\s*' + cn + '(?!\\d)').test(x.name); })[0] : null;
      if (byN) id = byN.id;
      var pp = agcyPole(c.pole);
      if (id){  } else if (pp === 'F144') id = 'DRB-STD-CAM-0006'; else if (pp === 'F143') id = 'DRB-STD-CAM-0007'; else if (pp === 'F131') id = 'DRB-STD-CAM-0008';
      else if (/BACK/.test(L0)) id = 'DRB-STD-CAM-0009';
      else { var fm = /\b(G|1ST|2ND|3RD|4TH)\s*F/.exec(L0); if (fm) id = 'DRB-STD-CAM-000' + ({ G:1, '1ST':2, '2ND':3, '3RD':4, '4TH':5 })[fm[1]]; }
    } else {
      var ll = agcyDms(c.loc), kp = agcyPole(c.pole), ks = agcySec(c.sector), best = null, bd = 9e9;
      cand.forEach(function(x){ var k = agcySiteKey(x); if (!k || k[0] !== kp) return; var d = ll ? distKm({ lat:ll[0], lng:ll[1] }, x) * 1000 : (k[1] === ks ? 0 : 9e8); if (k[1] !== ks && d > 30) return; if (d < bd){ bd = d; best = x; } });
      if (best) id = best.id;
    }
    if (!id || !siteFind(id)){ bad.push({ row:c.row, why:(!c.loc || (!jam && !agcyDms(c.loc))) ? 'بلا إحداثيات ولا نقطةٍ تطابقه' : 'لا نقطة تطابقه', data:[(c.pole || c.cpe || ('كاميرا ' + c.n)) + ' · ' + c.sector] }); return; }
    var o = byId[id] = byId[id] || { id:id, camx:{ src:'AGENCY 2026', at:Date.now(), by:STATE.meta.name || '', sector:c.sector, secAnt:c.secAnt, cpe:c.cpe, pole:c.pole, ant:c.ant, status:c.status, cams:[] } };
    o.camx.cams.push({ n:c.n, kind:c.kind, model:c.model, ip:c.ip, vlan:c.vlan });
  });
  var ok = Object.keys(byId).map(function(k){ return byId[k]; });
  PV.IMP_PREVIEW = { kind:'agcy', ok:ok, bad:bad, head:['CPE','CAM','SECTOR','POLE','IP'], missing:start < 0 ? ['SECTOR'] : [], cams:cams.length };
  return PV.IMP_PREVIEW;
}

function camxRows(x, kvf){
  var c = camNetOf(x); if (!c || !Array.isArray(c.cams) || !c.cams.length) return '';
  var ltr = function(v){ return '<span dir="ltr" class="num">' + esc(v) + '</span>'; };

  var L = function(v){ return '<div dir="ltr" class="cx-l">' + v + '</div>'; };
  var list = '<div class="cx-box">' + c.cams.map(function(k){
    return '<div class="cx"><b>' + esc(t('كاميرا')) + ' ' + esc(k.n || '\u2014') + '</b> \u2014 ' + esc(t(k.kind === 'P' ? 'متحرّكة' : k.kind === 'L' ? 'قارئة لوحات (LPR)' : 'ثابتة'))
      + (k.ip ? L('IP ' + esc(k.ip) + (/\d/.test(k.vlan || '') ? ' \u00b7 VLAN ' + esc(k.vlan) : '')) : '')
      + (k.model ? L(esc(k.model) + (PV.CAM_SPEC[k.model] ? ' \u00b7 ' + esc(PV.CAM_SPEC[k.model]) : '')) : '')
      + (k.ip ? L('<span class="hint" style="margin:0;font-size:12px">rtsp://' + esc(k.ip) + ':554/cam/realmonitor?channel=1&amp;subtype=0</span>') : '')
      + '</div>';
  }).join('') + '</div>';
  return (c.cpe || c.ant ? kvf('المستقبِل على العمود', ltr([c.cpe, c.ant].filter(Boolean).join(' \u00b7 '))) : '')
    + (c.secAnt ? kvf('هوائي القطاع', ltr(c.secAnt)) : '')
    + (c.status ? kvf('حالة الوصلة', esc(c.status)) : '')
    + kvf('عناوين الكاميرات', list)
    + (x.lat && x.lng ? kvf('الخريطة', '<a href="https://maps.google.com/?q=' + (+x.lat) + ',' + (+x.lng) + '" target="_blank" rel="noopener">' + esc(t('افتح في خرائط جوجل')) + '</a>') : '');
}
function impRead(kind, file){
  return xlsxLoad().then(function(ok){
    if (!ok) return null;
    return new Promise(function(res){
      var fr = new FileReader();
      fr.onload = function(){
        try{
          var wb = XLSX.read(new Uint8Array(fr.result), { type:'array' });
          var ws = wb.Sheets[wb.SheetNames[0]];
          var rows = XLSX.utils.sheet_to_json(ws, { header:1, defval:'' });
          res(kind === 'agcy' ? agcyParse(rows) : impValidate(kind, rows));
        }catch(e){ res(null); }
      };
      fr.onerror = function(){ res(null); };
      fr.readAsArrayBuffer(file);
    });
  });
}

function impValidate(kind, rows){
  var cols = PV.IMP_COLS[kind] || [], head = rows[0] || [];
  var missing = cols.filter(function(c){ return head.indexOf(c) < 0; });
  var okRows = [], bad = [];
  for (var i = 1; i < rows.length; i++){
    var r = rows[i];
    if (!r || !r.length || r.every(function(v){ return v === ''; })) continue;
    var why = '';
    if (kind === 'sites'){
      if (!r[0]) why = 'بلا معرّف';
      else if (!siteFind(String(r[0]).trim())) why = 'معرّف غير موجود';
    } else if (kind === 'items'){
      var z = String(r[0]||'').trim();
      if (z !== 'مجمع' && z !== 'ممر') why = 'المنطقة إما مجمع أو ممر';
      else if (!r[1]) why = 'بلا اسم';
    } else if (kind === 'buys'){
      if (DATA.buyCats.indexOf(String(r[2]||'').trim()) < 0) why = 'فئة غير معتمدة';
      else if (DATA.suppliers.indexOf(String(r[6]||'').trim()) < 0) why = 'مورّد غير معتمد';
    } else if (!r[0]) why = 'الحقل الأول فارغ';
    if (why) bad.push({ row:i+1, why:why, data:r });
    else okRows.push(r);
  }
  PV.IMP_PREVIEW = { kind:kind, missing:missing, ok:okRows, bad:bad, head:head };
  return PV.IMP_PREVIEW;
}

var SW_STATE = { reg:null, ok:false, waiting:false };

function swInstall(){
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return Promise.resolve(false);

  try{
    return navigator.serviceWorker.register('./sw.js', { scope:'./' })
      .then(function(r){
        SW_STATE.reg = r; SW_STATE.ok = true;
        setTimeout(function(){ libsWarm(false); }, 30000);
        r.addEventListener('updatefound', function(){
          var nw = r.installing;
          if (!nw) return;
          nw.addEventListener('statechange', function(){
            if (nw.state === 'installed' && navigator.serviceWorker.controller){
              SW_STATE.waiting = true;
              swApply();
            }
          });
        });
        return true;
      })
      .catch(function(e){
        softErr('عامل الخدمة', e, 'تعذّر تجهيز العمل بلا شبكة — التطبيق يحتاج اتصالًا');
        return false;
      });
  }catch(e){ return Promise.resolve(false); }
}

var SW_RELOADED = false;
function swBusy(){

  if (['svForm','insForm','newsite'].indexOf(CUR) > -1) return true;
  try { if (document.querySelector('input:focus, textarea:focus, select:focus')) return true; } catch (e){ LS_ERR = e; }
  return false;
}
PV.SW_TICK = null; PV.SW_LEFT = 0;
function swCancel(){
  clearInterval(PV.SW_TICK); PV.SW_TICK = null;
  var b = document.getElementById('swBar');
  if (b) b.remove();
}

function swApply(){
  if (SW_RELOADED || PV.SW_TICK) return;
  if (swBusy()){
    toast(t('نسخة جديدة جاهزة — تُطبَّق فور انتهائك'));
    setTimeout(swApply, 20000);
    return;
  }
  PV.SW_LEFT = 5;
  var bar = document.createElement('div');
  bar.id = 'swBar'; bar.className = 'sw-bar';
  bar.innerHTML = '<span id="swTxt"></span>'
    + '<button type="button" class="btn btn-primary btn-sm" data-swnow="1">'
    + esc(t('حدّث الآن')) + '</button>'
    + '<button type="button" class="btn btn-quiet btn-sm" data-swlater="1">'
    + esc(t('لاحقًا')) + '</button>';
  document.body.appendChild(bar);
  var paint = function(){
    var el = document.getElementById('swTxt');
    if (el) el.textContent = t('نسخة جديدة نزلت — تُطبَّق بعد') + ' ' + nm(PV.SW_LEFT);
  };
  paint();
  PV.SW_TICK = setInterval(function(){
    PV.SW_LEFT--;
    if (PV.SW_LEFT > 0){ paint(); return; }
    swCancel(); swNow();
  }, 1000);
}
function swNow(){
  if (SW_RELOADED) return;
  SW_RELOADED = true; swCancel();
  toast(t('تُحدَّث النسخة…'));
  swLighten();
  setTimeout(function(){ try { location.reload(); } catch (e){ LS_ERR = e; } }, 600);
}

function swLighten(){
  bootOk('update');
  try { if (typeof liveStop === 'function') liveStop(); } catch (e){ LS_ERR = e; }
  try { if (typeof M3 !== 'undefined' && M3 && M3.remove){ M3.remove(); M3 = null; } } catch (e){ LS_ERR = e; }
  try { if (typeof MAP !== 'undefined' && MAP && MAP.remove){ MAP.remove(); MAP = null; } } catch (e){ LS_ERR = e; }
  try { ['content', 'mapBox'].forEach(function(id){ var el = document.getElementById(id); if (el) el.innerHTML = ''; }); } catch (e){ LS_ERR = e; }
}

function verNum(v){ var m = /V(\d+)\.(\d+)/.exec(String(v || '')); return m ? (+m[1]) * 1000 + (+m[2]) : 0; }
function verPublish(){
  var mine = appVer(); if (!mine || !may('roles')) return;
  var cloud = (STATE.appVerCloud || '');
  if (verNum(mine) > verNum(cloud)){ STATE.appVerCloud = mine; CORE.set('cfg', 'app', { ver:mine, at:Date.now(), by:STATE.meta.name || '' }); }
}

var EPOCH_PENDING = false;

PV.SYNC_ALL_SEEN = 0;

function syncAllApply(v){
  var n = +v || 0;
  if (!n || n <= (PV.SYNC_ALL_SEEN || 0)) return false;
  var first = !PV.SYNC_ALL_SEEN;
  PV.SYNC_ALL_SEEN = n;
  if (first) return false;
  SYNC.pullAsk = true; FB._staticAt = 0; syncCycle();
  toast(t('مزامنة من المكتب — يُسحَب الآن'));
  return true;
}
function epochApply(cloud){
  cloud = +cloud || 0;
  if (!cloud || cloud === (STATE.meta.epoch || 0)) return false;
  var n = 0;
  WIPE_KEYS.forEach(function(k){ var v = STATE[k[0]]; n += Array.isArray(v) ? v.length : Object.keys(v || {}).length; STATE[k[0]] = Array.isArray(v) ? [] : {}; });
  ['steps','poison','queue'].forEach(function(k){ STATE[k] = []; });
  ['evlog','notifs','att','presence'].forEach(function(k){ STATE[k] = Array.isArray(STATE[k]) ? [] : {}; });
  STATE.notifs = [];
  (STATE.sites || []).forEach(function(x){ x.fstat = 'لم يبدأ'; });
  SITE_IX = null; SITE_TOK = null;
  STATE.meta.pullAt = {}; STATE.meta.notifAt = Date.now(); STATE.meta.epoch = cloud;
  CORE.saveSoon(); statBump();
  logEvent('عهد جديد — أُفرغ هذا الجهاز (' + nm(n) + ' سجلًّا) وسُحب من القاعدة');
  toast(t('بداية جديدة من المكتب — أُفرغ هذا الجهاز ويُسحَب من القاعدة'));
  return true;
}

function libsWarm(force){
  try {
    if (!force && !(typeof rankOf === 'function' && rankOf(ROLE) >= rankOf('supervisor'))) return false;
    if (!navigator.onLine || !navigator.serviceWorker || !navigator.serviceWorker.controller) return false;
    if (!libsWarm.hooked){ libsWarm.hooked = true; navigator.serviceWorker.addEventListener('message', function(ev){ if (ev.data && ev.data.type === 'drb-libs-warm') libsLinePaint(); }); }
    navigator.serviceWorker.controller.postMessage({ type:'drb-warm-libs' }); libsWarm.at = Date.now(); return true;
  } catch (e){ LS_ERR = e; return false; }
}
function libsStatus(){
  var L = ['vendor/xlsx/0.20.3/xlsx.full.min.js', 'vendor/exceljs/4.4.0/exceljs.min.js', 'vendor/jszip/3.10.1/jszip.min.js', 'vendor/firebase/9.23.0/firebase-firestore-compat.js'];
  if (typeof caches === 'undefined' || !caches.open) return Promise.resolve({ ok:false, have:0, n:L.length });
  return caches.open('darbeel-lib').then(function(c){ return Promise.all(L.map(function(u){ return c.match(appUrl() + u).then(function(h){ return !!h; }); })); })
    .then(function(R){ var have = R.filter(Boolean).length; return { ok:have === L.length, have:have, n:L.length }; })
    .catch(function(){ return { ok:false, have:0, n:L.length }; });
}
function libsLinePaint(){
  var el = document.getElementById('libsLine'); if (!el) return;
  libsStatus().then(function(s){
    el.innerHTML = (s.ok ? '\u2705 ' + esc(t('مكتبات الدخول والتصدير محفوظة على الجهاز — الإكسل وملف الطباعة يعملان بلا شبكة'))
                         : '\u26A0 ' + esc(t('مكتبات التصدير لم تُحفَظ كلُّها على الجهاز بعد')) + ' (' + nm(s.have) + '/' + nm(s.n) + ') ' + btn(t('جهّزها الآن'), 'btn-secondary btn-sm', ' data-libswarm="1"'))
      + (libLoad.fellBack ? ' <span class="hint" style="margin:0">' + esc(t('استُعمل المصدر العام احتياطًا')) + ' \u00d7' + nm(libLoad.fellBack) + '</span>' : '');
  });
}
