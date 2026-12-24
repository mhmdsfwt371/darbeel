/* CORE: the write queue, deduplication, upload with backoff and poison isolation, pending-upload limit and pending-file export/import, pull scheduling and scale-out to 150 concurrent devices. */
var FB_PLAN = 'blaze';
var DEV_ID = (function(){
  try {
    var k = 'drb14.dev';
    var v = LSP.getItem(k);
    if (!v){
      v = 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
      LSP.setItem(k, v);
    }
    return v;
  } catch(e){ return 'd' + Math.random().toString(36).slice(2, 10); }
})();
PV._uidSeq = 0;
function uid36(){ return DEV_ID + '-' + Date.now().toString(36) + '-' + (++PV._uidSeq).toString(36); }
/* A record in the changes, non-conformity, incident and certificate registers keeps its own document (rid) and number (no).
   The lists are sorted newest first, so a place in a list is not a number: with it, approving one record overwrote another. */
function recNew(pre, L, x){ var m = 0; L.forEach(function(y){ var k = /^[A-Z]+-(\d+)$/.exec(String(y.no || y.rid || '')); if (k) m = Math.max(m, +k[1]); }); x.no = pre + (m + 1); x.rid = pre + uid36(); return x; }
/* What is still waiting to upload stays in the list when the list is read again. */
function recPend(kind, L){ (STATE.queue || []).forEach(function(q){ if (q.kind !== kind) return; for (var i = L.length - 1; i >= 0; i--) if (L[i].rid === q.id) L.splice(i, 1); if (q.v) L.push(Object.assign({ rid:q.id, no:q.id }, q.v)); }); return L; }
function recOf(d){ var v = d.data(); v.rid = d.id; if (!v.no) v.no = d.id; return v; }

var CORE = {
  get:  function(kind, id){ var b = STATE[kind]; return b ? b[id] : undefined; },
  all:  function(kind){ return STATE[kind]; },
  set:  function(kind, id, v){
    if (typeof PV === 'object' && PV.VIEW_AS){ if (typeof toast === 'function') toast(t('وضع العرض — لا شيء يُحفَظ')); return v; }
    if (!STATE[kind]) STATE[kind] = {};
    STATE[kind][id] = v; DB.memoReset();

    if (kind === 'tasks' && typeof TK_IX !== 'undefined') TK_IX = null;
    CORE.dirty(kind, id, v);
    return v;
  },

  TOMB: { tasks:1, recs:1, inss:1, diss:1, maints:1, ncr:1, issues:1, moves:1, buys:1 },
  rm:   function(kind, id){
    delete STATE[kind][id];
    if (CORE.TOMB[kind]) CORE.dirty(kind, id, { id:String(id), deleted:true, at:Date.now(), by:STATE.meta.name || '' });
    else CORE.dirty(kind, id, null);
  },

  applyDoc: function(kind, id, v){
    if (!STATE[kind]) STATE[kind] = {};
    var qn = STATE.queue || []; if (qn.length && qn.length < 300 && !(v && v.deleted)) for (var qx = 0; qx < qn.length; qx++) if (qn[qx].kind === kind && qn[qx].id === id && qn[qx].v && qn[qx].v.deleted) return false;

    if (kind === 'tasks' && typeof TK_IX !== 'undefined') TK_IX = null;
    if (kind === 'newsites' && typeof propIs === 'function' && (propIs(v) || (v && v.rejected))) propKeep(v);    if (v && v.deleted){ delete STATE[kind][id]; if (kind === 'newsites' && typeof siteDropLocal === 'function') siteDropLocal(id); return false; }

    try { if (typeof clashNote === 'function') clashNote(kind, id, STATE[kind][id], v); }
    catch (e2){ if (typeof softErr === 'function') softErr('تصادم', e2, ''); }

    try { if (typeof notifOnArrival === 'function') notifOnArrival(kind, id, STATE[kind][id], v); }
    catch (e){ if (typeof softErr === 'function') softErr('إشعار الوصول', e, ''); }
    STATE[kind][id] = v; return true;
  },
  push: function(kind, v){ STATE[kind].push(v); CORE.dirty(kind, v.id || String(STATE[kind].length-1), v); return v; },
  total:function(){ return STATE.sites.length; },

  dirty: function(kind, id, v){
    if (typeof PV === 'object' && PV.VIEW_AS) return;

    if (!CORE.validId(id)){
      if (typeof softErr === 'function') softErr('طابور — ' + kind, 'معرِّف فارغ أو غير صالح: «' + String(id) + '»', 'وثيقة بلا معرِّفٍ لم تدخل الطابور — ' + kind);
      return;
    }
    if (typeof statBump === 'function') statBump();

    for (var qi = STATE.queue.length - 1; qi >= 0; qi--){
      if (STATE.queue[qi].kind === kind && STATE.queue[qi].id === id){
        var prevV = STATE.queue[qi].v;
        if (v && prevV && typeof v === 'object' && typeof prevV === 'object' && !Array.isArray(v) && !Array.isArray(prevV)) v = Object.assign({}, prevV, v);
        STATE.queue.splice(qi, 1);
        break;
      }
    }
    STATE.queue.push({ kind:kind, id:id, v:v, at:Date.now() });

    if (CUR === 'sys' && typeof render === 'function'){ clearTimeout(CORE._dr); CORE._dr = setTimeout(function(){ if (CUR === 'sys') render(1); }, 200); }

    if (STATE.queue.length > QUEUE_CAP){
      STATE.meta.backlog = STATE.queue.length;
      if (!STATE.meta.warned || Date.now() - STATE.meta.warned > 60000){
        STATE.meta.warned = Date.now();
        if (typeof toast === 'function')
          toast(t('الطابور متضخّم') + ': ' + nm(STATE.queue.length) + ' — ' + t('اتصل بالشبكة ليُرفَع'));
      }
    }
    CORE.saveSoon();
    CORE.flush();
  },

  validId: function(id){
    var sId = (id === undefined || id === null) ? '' : String(id);
    return !!sId && sId.indexOf('/') < 0 && sId !== '.' && sId !== '..';
  },
  saveSoon: function(){
    if (PV._saveT) return;
    PV._saveT = setTimeout(function(){ PV._saveT = 0; CORE.saveLocal(); }, 400);
  },

  qbakSave: function(){
    try {
      var q = (STATE.queue || []).filter(function(it){ return it && it.kind !== 'photos' && CORE.validId(it.id); }).slice(-150).map(function(it){
        var v = it.v;
        if (v && typeof v === 'object'){ var c = {}; Object.keys(v).forEach(function(k){ var val = v[k]; if (typeof val === 'string' && val.length > 4000) return; c[k] = val; }); v = c; }
        return { kind:it.kind, id:it.id, v:v, at:it.at || 0 };
      });
      lsSet('drb14.qbak', q.length ? JSON.stringify(q) : '');
    } catch (e){ LS_ERR = e; }
  },
  qbakRestore: function(){
    try {
      try { var st0 = lsGet('drb14.stale'); if (st0 && !(STATE.stale || []).length) STATE.stale = JSON.parse(st0) || []; } catch (e0){ LS_ERR = e0; }
      var raw = lsGet('drb14.qbak'); if (!raw) return 0;
      var q = JSON.parse(raw); if (!Array.isArray(q) || !q.length) return 0;
      var have = {}; (STATE.queue || []).forEach(function(it){ if (it) have[it.kind + '/' + it.id] = 1; });
      var n = 0;
      q.forEach(function(it){
        if (!it || !it.kind || !CORE.validId(it.id) || have[it.kind + '/' + it.id]) return;
        var col = STATE[it.kind];
        if (col && typeof col === 'object' && !Array.isArray(col) && it.v && typeof it.v === 'object' && !col[it.id]) col[it.id] = it.v;
        STATE.queue.push({ kind:it.kind, id:it.id, v:it.v, at:it.at || Date.now() }); n++;
      });
      if (n && typeof logEventQuiet === 'function') logEventQuiet('استُعيد ' + n + ' من احتياطي الطابور بعد فقد المخزن', '');
      return n;
    } catch (e){ LS_ERR = e; return 0; }
  },
  saveLocal: function(){
    if (typeof PV === 'object' && PV.VIEW_AS) return Promise.resolve();
    CORE.qbakSave();
    if (PV.PH_DIRTY){ PV.PH_DIRTY = false; var PHS = {}; Object.keys(STATE.photos || {}).forEach(function(k){ PHS[k] = photoSlim(STATE.photos[k]); }); idbSet('photos', PHS); }
    return idbSet('state', {
      recs:STATE.recs, inss:STATE.inss, tasks:STATE.tasks,
      moves:STATE.moves, buys:STATE.buys, cfg:CFG, queue:STATE.queue,
      poison:STATE.poison || [],

      diss:STATE.diss || {}, maints:STATE.maints || {}, steps:STATE.steps || [], msgs:STATE.msgs || {},
      pending:STATE.pending || {}, provision:STATE.provision || {},
      att:STATE.att || {},
      siteOv:STATE.siteOv || {},
      pullAt:STATE.meta.pullAt || {},
      notifAt:STATE.meta.notifAt || 0,
      epoch:STATE.meta.epoch || 0,
      wbs:STATE.wbs || null,
      taf:STATE.taf || {},
      camap:STATE.camap || {},
      wtask:STATE.wtask || null,
      trials:STATE.trials || null,
      bugs:STATE.bugs || null
    });
  },

  loadLocal: function(){
    return idbGet('state').then(function(v){
      if (!v){ CORE.qbakRestore(); return false; }

      Object.keys(CORE.TOMB).forEach(function(k){
        var T = v[k]; if (!T || Array.isArray(T)) return;
        Object.keys(T).forEach(function(id){ if (T[id] && T[id].deleted) delete T[id]; });
      });
      ['recs','inss','tasks','moves','buys','queue','poison','diss','maints','steps','photos','pending','provision','att','msgs'].forEach(function(k){
        if (v[k]) STATE[k] = v[k];
      });
      if (v.photos){ var oldP = {}; Object.keys(v.photos).forEach(function(k){ oldP[k] = photoSlim(v.photos[k]); }); STATE.photos = oldP; PV.PH_DIRTY = true, phTouch(); }
      if (v.siteOv && typeof v.siteOv === 'object'){ STATE.siteOv = v.siteOv; STATE.sites = STATE.sites.concat(STATE.hiddenSites || []); siteOvApply(); }
      if (v.cfg) Object.keys(v.cfg).forEach(function(k){ CFG[k] = v.cfg[k]; });
      if (v.pullAt && typeof v.pullAt === 'object') STATE.meta.pullAt = v.pullAt;
      if (v.notifAt) STATE.meta.notifAt = v.notifAt;
      if (v.epoch) STATE.meta.epoch = v.epoch;
      if (v.wbs && Array.isArray(v.wbs.rows)) STATE.wbs = v.wbs;
      if (v.taf && typeof v.taf === 'object'){ STATE.taf = v.taf; if (typeof tafLifeSync === 'function') tafLifeSync(); }
      if (v.camap && typeof v.camap === 'object') STATE.camap = v.camap;
      if (v.wtask && Array.isArray(v.wtask.rows)) STATE.wtask = v.wtask;
      if (v.trials && Array.isArray(v.trials.rows)) STATE.trials = v.trials;
      if (v.bugs && typeof v.bugs === 'object') STATE.bugs = v.bugs;
      CORE.qbakRestore();

      if (Array.isArray(STATE.queue) && STATE.queue.length > 1){
        var seen = {}, keep = [];
        for (var qi = STATE.queue.length - 1; qi >= 0; qi--){
          var it = STATE.queue[qi], k2 = it.kind + '/' + it.id;
          if (seen[k2]) continue;
          seen[k2] = 1; keep.unshift(it);
        }
        STATE.queue = keep;
      }

      if (Array.isArray(STATE.queue)){
        var badQ = STATE.queue.filter(function(q){ return !CORE.validId(q.id); });
        if (badQ.length){
          STATE.queue = STATE.queue.filter(function(q){ return CORE.validId(q.id); });
          if (typeof logEventQuiet === 'function')
            logEventQuiet('أُخرج ' + badQ.length + ' من الطابور بمعرِّفٍ فارغ — ' + badQ.map(function(q){ return q.kind; }).join(','));
        }
      }

      if (Array.isArray(STATE.poison) && STATE.poison.length && typeof FB === 'object' && FB && FB.colOf){
        var junk = STATE.poison.filter(function(p){ return FB.colOf(p.kind) === 'misc'; });
        if (junk.length){
          STATE.poison = STATE.poison.filter(function(p){ return FB.colOf(p.kind) !== 'misc'; });
          if (typeof logEventQuiet === 'function')
            logEventQuiet('أُسقط ' + junk.length + ' معزولةً لنوعٍ بلا مجموعة — ' + junk[0].kind);
        }
      }

      if (typeof syncBadge === 'function') syncBadge();

      return idbGet('photos').then(function(ph){ if (ph && typeof ph === 'object' && !v.photos) STATE.photos = ph; return true; }).catch(function(){ return true; });
    }).catch(function(e){

      softErr('القراءة المحلية', e, 'تعذّرت قراءة ما حُفظ على هذا الجهاز — زامِن قبل أن تسجّل فوقه');
      return false;
    });
  },

  queueTtlDays: function(){ var v = typeof cfgGet === 'function' ? cfgGet('queueTtl') : 0; return v > 0 ? Math.round(v) : 0; },
  queueTtlApply: function(){
    var d = CORE.queueTtlDays(); if (!d || !Array.isArray(STATE.queue) || !STATE.queue.length) return 0;
    var cut = Date.now() - d * 86400000, old = STATE.queue.filter(function(q){ return q && (+q.at || 0) && q.at < cut && q.kind !== 'presence' && q.kind !== 'stats'; });
    if (!old.length) return 0;
    STATE.stale = STATE.stale || [];
    old.forEach(function(q){ STATE.stale.push({ kind:q.kind, id:q.id, v:q.v, at:q.at, dropAt:Date.now(), why:'أقدم من ' + d + ' يومًا' }); });
    STATE.queue = STATE.queue.filter(function(q){ return old.indexOf(q) < 0; });
    try { lsSet('drb14.stale', JSON.stringify(STATE.stale.slice(-500))); } catch (e){ LS_ERR = e; }
    if (typeof logEventQuiet === 'function') logEventQuiet('تُجوهل ' + old.length + ' مما ينتظر الرفع لأنه أقدم من ' + d + ' يومًا — محفوظ على الجهاز للتصدير', '');
    CORE.saveSoon();
    return old.length;
  },

  queueExport: function(){
    var Q = (STATE.queue || []).filter(function(q){ return q && q.kind !== 'presence' && q.kind !== 'stats'; });
    return { v:1, kind:'drb-pending', at:Date.now(), by:STATE.meta.name || '', dev:(STATE.meta.dev || ''), ver:(typeof APP_VER !== 'undefined' ? APP_VER : ''),
             items:Q.map(function(q){ return { kind:q.kind, id:q.id, v:q.v, at:q.at }; }), stale:(STATE.stale || []).map(function(q){ return { kind:q.kind, id:q.id, v:q.v, at:q.at, dropAt:q.dropAt }; }) };
  },
  queueImport: function(o){
    if (!o || o.kind !== 'drb-pending' || !Array.isArray(o.items)) return { n:0, bad:1 };
    var all = o.items.concat(Array.isArray(o.stale) ? o.stale : []), n = 0, skipped = 0, seen = {};
    all.forEach(function(it){
      if (!it || !it.kind || !CORE.validId(it.id) || !it.v || typeof it.v !== 'object'){ skipped++; return; }
      if (it.kind === 'presence' || it.kind === 'stats' || it.kind === 'cfg'){ skipped++; return; }
      var k = it.kind + '/' + it.id; if (seen[k]){ skipped++; return; } seen[k] = 1;
      var col = STATE[it.kind], cur = col && typeof col === 'object' && !Array.isArray(col) ? col[it.id] : null;
      if (cur && (+cur.at || +cur.updatedAt || 0) > (+it.v.at || +it.v.updatedAt || +it.at || 0)){ skipped++; return; }
      if (col && typeof col === 'object' && !Array.isArray(col)) col[it.id] = it.v;
      CORE.set(it.kind, it.id, it.v); n++;
    });
    CORE.saveSoon();
    if (n && typeof logEvent === 'function') logEvent('استُورد ملف انتظار من جهاز ' + (o.by || '') + ' — ' + n + ' سجلًّا' + (skipped ? ' · تُرك ' + skipped : ''));
    return { n:n, skipped:skipped };
  },

  _busy: false,
  flush: function(){
    if (typeof viewAsPurge === 'function' && !viewAsPurge.done) viewAsPurge();
    if (typeof PV === 'object' && PV.VIEW_AS) return Promise.resolve({ ok:[], failed:[], viewAs:true });
    if (typeof pzInssRetry === 'function') pzInssRetry();
    if (!STATE.meta.online || !STATE.queue.length) return Promise.resolve(0);

    if (EPOCH_PENDING) return Promise.resolve(0);

    if (CORE._busy && Date.now() - (CORE._busyAt || 0) < 30000) return Promise.resolve(0);
    CORE._busy = true; CORE._busyAt = Date.now();

    var badIds = STATE.queue.filter(function(q){ return !CORE.validId(q.id); });
    if (badIds.length){
      STATE.poison = STATE.poison || [];
      badIds.forEach(function(q){
        if (!STATE.poison.some(function(p2){ return p2.kind === q.kind && String(p2.id) === String(q.id); }))
          STATE.poison.push({ kind:q.kind, id:String(q.id || ''), v:q.v, err:'معرِّف فارغ أو غير صالح — لا يُرفَع', at:Date.now() });
      });
      STATE.queue = STATE.queue.filter(function(q){ return CORE.validId(q.id); });
      CORE.saveSoon();
      if (!STATE.queue.length){ CORE._busy = false; return Promise.resolve(0); }
    }
    CORE.queueTtlApply();
    if (!STATE.queue.length){ CORE._busy = false; return Promise.resolve(0); }

  var nowQ = Date.now();
    var batch = (STATE.queue || []).filter(function(it){ return !it.next || it.next <= nowQ; }).slice(0, 50);
    if (!batch.length){ CORE._busy = false; return Promise.resolve(0); }

    return FB.init().then(function(ok){
      if (!ok) return Promise.reject(new Error('offline'));
      return Promise.resolve().then(function(){ return FB.push(batch); }).then(function(){ return { ok:batch, failed:[] }; })
        .catch(function(e){

          if (/offline|not-ready|unavailable|network/i.test(String(e && (e.message || e.code) || e))) throw e;
          return FB.pushEach(batch);
        });
    }).then(function(r){

      STATE.queue = STATE.queue.filter(function(it){ return r.ok.indexOf(it) < 0; });
      CORE.qbakSave();

      var kinds = {};
      r.ok.forEach(function(it){ if (it.kind !== 'cfg' && it.kind !== 'presence' && it.kind !== 'stats' && it.kind !== 'evlog') kinds[it.kind] = 1; });
      if (Object.keys(kinds).length) FB.pulse(Object.keys(kinds));
      r.failed.forEach(function(f){
        var it = f.it; it.tries = (it.tries || 0) + 1; it.err = f.msg;
        softErr('رفع وثيقة — ' + it.kind + '/' + it.id, f.msg, '');

        var msg = String(f.msg || '');
        var hard = /permission|denied|PERMISSION|INVALID_ARGUMENT|invalid|too large|exceeds|maximum/i.test(msg);
        if (!hard && it.tries < 12){
          var waits = [60000, 240000, 900000, 3600000, 10800000];
          it.next = Date.now() + waits[Math.min(it.tries - 1, waits.length - 1)];
          return;
        }
        if (hard || it.tries >= 12){

          STATE.poison = STATE.poison || [];
          if (!STATE.poison.some(function(p2){ return p2.kind === it.kind && String(p2.id) === String(it.id); }))
            STATE.poison.push({ kind:it.kind, id:it.id, v:it.v, err:f.msg, at:Date.now() });
          STATE.queue = STATE.queue.filter(function(q){ return q !== it; });
          logEvent('وثيقة عُزلت عن الرفع — ' + it.kind + '/' + it.id + ' \u00b7 ' + f.msg.slice(0, 80), it.id);
          if (typeof notifPush === 'function' && it.kind !== 'presence' && it.kind !== 'stats') notifPush('وثيقة رُفضت على جهاز', it.kind + '/' + it.id + ' — ' + f.msg.slice(0, 100), { site:it.kind === 'sites' || it.kind === 'recs' || it.kind === 'inss' ? String(it.id) : '', lv:'مهم' });
        }
      });
      if (r.failed.length && !SOFT_SAID['رفع الطابور']){
        SOFT_SAID['رفع الطابور'] = 1;

        var f0 = r.failed[0].it;
        toast(nm(r.failed.length) + ' ' + t('وثيقةً رُفضت')
              + ' \u00b7 ' + esc(f0.kind) + '/' + esc(String(f0.id)).slice(0, 24)
              + ' \u2014 ' + t('التفصيل في «المزامنة والتعارض»'));
      }
      if (r.ok.length){
        STATE.meta.lastSync = Date.now();
        if (typeof rollupToday === 'function') rollupToday();

        if (!r.failed.length) SOFT_SAID = {};
      }
      CORE.saveLocal();
      syncBadge();

      if (CUR === 'sys' || CUR === 'sync'){ clearTimeout(CORE._dr); CORE._dr = setTimeout(function(){ if (CUR === 'sys' || CUR === 'sync') render(1); }, 200); }
      CORE._busy = false;

      var dueNow = STATE.queue.some(function(it){ return !it.next || it.next <= Date.now(); });
      if (dueNow && r.ok.length && !r.failed.length){ clearTimeout(CORE._chain); CORE._chain = setTimeout(function(){ try { CORE.flush(); } catch (e2){ LS_ERR = e2; } }, 1500); }
      return r.ok.length;
    }).catch(function(e){

      CORE._busy = false;
      softErr('رفع الطابور', e, 'تعذّر الرفع — ما سُجّل محفوظ على الجهاز ويُعاد تلقائيًّا');
      return 0;
    });
  },

  pending: function(){ return STATE.queue.length; },
  /* What the person still has on this device: records and photos, never the app's own heartbeat. One count for every screen. */
  waiting: function(){ return (STATE.queue || []).filter(function(it){ return it && it.kind !== 'presence' && it.kind !== 'stats'; }).length + (typeof PHOTO_Q !== 'undefined' && PHOTO_Q ? PHOTO_Q.length : 0); }
};

function pzInssRetry(){
  try {
    if (!STATE.meta.online || !Array.isArray(STATE.poison) || !STATE.poison.length) return 0;
    var R = {}; try { R = JSON.parse(lsGet('drb14.pzIns') || '{}'); } catch (e0){ R = {}; }
    var now = Date.now(), back = 0;
    STATE.poison = STATE.poison.filter(function(p){
      if (!p || p.kind !== 'inss' || !/permission|insufficient|PERMISSION_DENIED/i.test(String(p.err || ''))) return true;
      var k = String(p.id), r = R[k] || { n:0, at:0 };
      if (r.n >= 20 || now - r.at < 30000) return true;
      R[k] = { n:r.n + 1, at:now }; CORE.dirty(p.kind, p.id, p.v); back++; return false;
    });
    if (back){ lsSet('drb14.pzIns', JSON.stringify(R)); CORE.saveSoon(); logEventQuiet('أُعيد إرسال ' + back + ' تركيبٍ رفضته القاعدة القديمة'); }
    return back;
  } catch (e){ LS_ERR = e; return 0; }
}
function libLoad(local, cdn, ms){

  var t0 = Date.now();
  var one = function(src, budget){ return new Promise(function(res){
    var sc = document.createElement('script'), done = false, fin = function(ok){ if (done) return; done = true; if (!ok && sc.parentNode) sc.parentNode.removeChild(sc); res(ok); };
    sc.src = src; sc.onload = function(){ fin(true); }; sc.onerror = function(){ fin(false); };
    document.head.appendChild(sc); if (budget) setTimeout(function(){ fin(false); }, budget);
  }); };
  return one(local, ms).then(function(ok){
    if (ok || !cdn) return ok;
    var left = ms ? ms - (Date.now() - t0) : 0;
    if (ms && left < 1000) return false;
    libLoad.fellBack = (libLoad.fellBack || 0) + 1; libLoad.last = local;
    return one(cdn, left);
  });
}
var FB = {
  app:null, auth:null, db:null, ready:false,

  _load: null,
  load: function(){
    if (typeof window === 'undefined') return Promise.resolve(false);
    if (!PV.FB_CFG.apiKey && !window.firebase) window.firebase = LDB.api;
    if (window.firebase && window.firebase.auth) return LDB.api === window.firebase ? LDB.open().then(function(){ return true; }) : Promise.resolve(true);
    if (FB._load) return FB._load;

    var one = function(f){ return libLoad('vendor/firebase/9.23.0/' + f); };
    FB._load = one('firebase-app-compat.js')
      .then(function(ok){ return ok ? one('firebase-auth-compat.js') : false; })
      .then(function(ok){ return ok ? one('firebase-firestore-compat.js') : false; })
      .then(function(ok){ return !!(ok && window.firebase && window.firebase.auth); })
      .catch(function(){ return false; });
    return FB._load;
  },
  init: function(){
    if (FB.ready) return Promise.resolve(true);
    return FB.load().then(function(ok){
      if (!ok) return false;
      return FB._start();
    });
  },
  _start: function(){
    if (FB.ready) return true;
    if (typeof window === 'undefined' || !window.firebase) return false;
    try {
      FB.app  = window.firebase.initializeApp(PV.FB_CFG);
      FB.auth = window.firebase.auth();
      FB.db   = window.firebase.firestore();
      FB.ready = true;
      return true;
    } catch(e){ return false; }
  },

  createUser: function(user, pass, meta){
    return FB.init().then(function(ok){
      if (!ok) return { ok:false, err:'offline' };
      var email = user.indexOf('@') > -1 ? user : (user + '@darbeel.local');
      var second;
      try {
        second = (window.firebase.apps || []).filter(function(a){ return a.name === 'mk'; })[0]
              || window.firebase.initializeApp(PV.FB_CFG, 'mk');
      } catch (e){ return { ok:false, err:'app' }; }
      var bye = function(r){
        return second.auth().signOut().then(function(){ return r; })
               .catch(function(){ return r; });
      };
      return second.auth().createUserWithEmailAndPassword(email, pass)
        .then(function(c){
          return DB.col('users').doc(c.user.uid).set({
            name:(meta && meta.name) || user, user:user,
            role:(meta && meta.role) || 'tech', org:(meta && meta.org) || prjOrg() || 'main',
            at:Date.now(), by:STATE.meta.name || '',
            _by:STATE.meta.uid || '', _at:Date.now()
          }).then(function(){ return { ok:true, uid:c.user.uid }; });
        })
        .then(bye)
        .catch(function(e){ return bye({ ok:false, err:String(e && e.code || e) }); });
    });
  },

  signIn: function(user, pass){
    return FB.init().then(function(ok){
      if (!ok) return { ok:false, err:'offline' };
      var email = user.indexOf('@') > -1 ? user : (user + '@darbeel.local');
      return FB.auth.signInWithEmailAndPassword(email, pass)
        .then(function(c){
          STATE.meta.uid = c.user.uid;
          STATE.meta.online = true;
          return prjOwnDevice(c.user.uid).then(function(){ return prjClaim(c.user); }).then(function(){ return DB.col('users').doc(c.user.uid).get(); });
        })
        .then(function(doc){
          var u = (doc && doc.exists) ? doc.data() : {};
          STATE.meta.role = isBossHere() ? 'admin' : (u.role || 'tech');
          STATE.meta.name = u.name || user; STATE.meta.org = u.org || '';
          STATE.meta.kind = u.kind || '';
          if (u.mustChange) setTimeout(function(){ pwOpen(true); }, 900);
          return { ok:true, role:STATE.meta.role, name:STATE.meta.name };
        })
        .catch(function(e){ return { ok:false, err:String(e && e.code || e) }; });
    });
  },

  /* pack: lists inside lists become { _a:[...] }, because the cloud store refuses them. Projects are the only records that hold one. */
  clean: function(v, pack){
    if (v === undefined) return null;
    if (v === null || typeof v !== 'object') return (typeof v === 'number' && !isFinite(v)) ? null : v;
    if (Array.isArray(v)) return v.map(function(x){ var y = FB.clean(x, pack); return pack === true && Array.isArray(y) ? { _a:y } : y; });
    var o = {};
    Object.keys(v).forEach(function(k){ if (v[k] !== undefined) o[k] = FB.clean(v[k], pack); });
    return o;
  },
  /* The way back of clean(): lists inside lists as the app knows them. */
  open: function(v){
    if (v === null || typeof v !== 'object') return v;
    if (Array.isArray(v)) return v.map(function(x){ return x && typeof x === 'object' && Array.isArray(x._a) && Object.keys(x).length === 1 ? FB.open(x._a) : FB.open(x); });
    var o = {}; Object.keys(v).forEach(function(k){ o[k] = FB.open(v[k]); }); return o;
  },
  colOf: function(kind){
    return { recs:'recs', inss:'inss', tasks:'tasks', moves:'inventory',
             buys:'purchases', cfg:'settings', users:'users',
             evlog:'events', diss:'dismantles', newsites:'newsites',
             coreqs:'coreqs', projects:'projects', fixreqs:'fixreqs', bugs:'bugs', sites:'sites', ships:'ships',
             vehicles:'vehicles', vehAsn:'vehAsn', accounts:'accounts', photos:'photos', photoblobs:'photoblobs',
             stats:'stats', teams:'teams', baseline:'baseline',
             changes:'changes', hse:'hse', ncr:'ncr', ipc:'ipc', bonus:'bonus',
             workReqs:'workreqs', maints:'maints', steps:'steps', pending:'pending', provision:'provision', att:'att', ghcfg:'ghcfg', presence:'presence', msgs:'msgs' }[kind] || 'misc';
  },
  live: function(kind, v){

    var vv = Object.assign({}, v);
    var roOnly = STATE.meta && (STATE.meta.role === 'viewer' || STATE.meta.role === 'exec');
    if (!roOnly && CORE.TOMB && CORE.TOMB[kind] && vv.deleted !== true) vv.deleted = false;
    if (prjCloudOn() && vv._by && !vv._own && PV.PID !== 'main' && !/^(users|presence|projects)$/.test(kind)) vv._own = vv._by;   /* who made it: written once, the rules read it */
    if (kind === 'recs' && vv.deleted !== true && vv.quick && typeof recIsQuick === 'function' && !recIsQuick(v)) vv.quick = 0;

    if (kind === 'sites' && vv.iot && typeof vv.iot === 'object'){ vv.iotJ = JSON.stringify(vv.iot); delete vv.iot; }
    return vv;
  },
  putOne: function(it){
    var ref = DB.col(FB.colOf(it.kind)).doc(String(it.id));
    if (it.v === null) return ref.delete();
    return ref.set(FB.clean(FB.live(it.kind, Object.assign({}, it.v, { _by:STATE.meta.uid, _at:Date.now() })), it.kind === 'projects' && prjCloudOn()), { merge:it.kind !== 'projects' });
  },

  sameDoc: function(mine, theirs){
    if (!mine || !theirs) return false;
    var skip = { _at:1, _by:1 };
    var ks = Object.keys(mine).filter(function(k){ return !skip[k]; });
    for (var i = 0; i < ks.length; i++){
      var k = ks[i];
      if (JSON.stringify(FB.clean(mine[k])) !== JSON.stringify(FB.clean(theirs[k]))) return false;
    }
    return true;
  },
  reconcile: function(it, e){
    var msg = String((e && (e.message || e.code)) || e);
    if (!/permission|PERMISSION_DENIED/i.test(msg) || it.v === null) return Promise.resolve(false);
    var ref = DB.col(FB.colOf(it.kind)).doc(String(it.id));
    return ref.get().then(function(doc){
      FB.readCount = (FB.readCount || 0) + doc.size;
      return !!(doc && doc.exists && FB.sameDoc(it.v, doc.data() || {}));
    }).catch(function(){ return false; });
  },

  pulse: function(kinds){
    if (!FB.ready || !FB.db || !kinds || !kinds.length) return Promise.resolve();
    var now = Date.now(), doc = { at:now, by:STATE.meta.uid || '', _by:STATE.meta.uid || '', _at:now };
    kinds.forEach(function(k){ doc[FB.colOf(k)] = now; });
    return DB.col('settings').doc('pulse').set(doc, { merge:true }).catch(function(e){ softErr('إشعار التغيير', e, ''); });
  },
  pushEach: function(batch){
    var ok = [], failed = [], healed = 0;
    return batch.reduce(function(p, it){
      return p.then(function(){

        return Promise.resolve().then(function(){ return FB.putOne(it); }).then(function(){ ok.push(it); })
          .catch(function(e){
            return FB.reconcile(it, e).then(function(same){
              if (same){ ok.push(it); healed++; return; }
              failed.push({ it:it, msg:String((e && (e.message || e.code)) || e).slice(0, 160) });
            });
          });
      });
    }, Promise.resolve()).then(function(){
      if (healed) logEventQuiet('صُولح ' + healed + ' وثيقةً كانت واصلةً وأُعيدت');
      return { ok:ok, failed:failed, healed:healed };
    });
  },
  push: function(batch){
    if (!FB.ready) return Promise.reject(new Error('not-ready'));
    var w = DB.batch();
    batch.forEach(function(it){

      var col = { recs:'recs', inss:'inss', tasks:'tasks', moves:'inventory',
                  buys:'purchases', cfg:'settings', users:'users',
                  evlog:'events', diss:'dismantles', newsites:'newsites',
                  coreqs:'coreqs', projects:'projects', fixreqs:'fixreqs', bugs:'bugs', sites:'sites', ships:'ships',
                  vehicles:'vehicles', vehAsn:'vehAsn', accounts:'accounts', photos:'photos', photoblobs:'photoblobs',
                  stats:'stats', teams:'teams', baseline:'baseline',
                  changes:'changes', hse:'hse', ncr:'ncr', ipc:'ipc', bonus:'bonus',
                  workReqs:'workreqs', maints:'maints', steps:'steps', pending:'pending', provision:'provision', att:'att', ghcfg:'ghcfg', presence:'presence', msgs:'msgs' }[it.kind];
      if (!col){ console.warn('نوع بلا مجموعة: ' + it.kind); col = 'misc'; }
      var ref = DB.col(col).doc(String(it.id));
      if (it.v === null) w.delete(ref);
      else w.set(ref, FB.clean(FB.live(it.kind, Object.assign({}, it.v, { _by:STATE.meta.uid, _at:Date.now() })), it.kind === 'projects' && prjCloudOn()), { merge:it.kind !== 'projects' });
    });
    return w.commit();
  },

  pullLegacy: function(){
    if (!FB.ready || !FB.db) return Promise.resolve(0);
    var got = 0;
    var MAP = {
      srvorders: function(id, v){

        if (v.kind === 'install' || v.type === 'تركيب'){
          if (!STATE.inss[v.site || id]) STATE.inss[v.site || id] = v;
        } else if (!STATE.recs[v.site || id]) STATE.recs[v.site || id] = v;
        got++;
      },
      events: function(id, v){ STATE.events.push(v); got++; },
      hb:     function(id, v){ STATE.hb = STATE.hb || {}; STATE.hb[id] = v; got++; },
      hbev:   function(id, v){ STATE.hb = STATE.hb || {}; STATE.hb[id] = v; got++; }
    };
    return Promise.all(Object.keys(MAP).map(function(c){
      return DB.col(c).limit(2000).get().then(function(snap){
        capSeen(snap, 2000, 'سحب ' + c);
        FB.readCount = (FB.readCount || 0) + snap.size;
        snap.forEach(function(doc){
          try { MAP[c](doc.id, doc.data()); }
          catch (e){ softErr('تحويل سجل قديم — ' + c, e); }
        });
      }).catch(function(e){ softErr('قراءة المجموعة القديمة — ' + c, e); });
    })).then(function(){
      if (got){
        statBump();
        CORE.saveSoon();
        lsSet('drb14.legacy', '1');
        logEvent('استيراد من النسخة العاملة — ' + nm(got) + ' سجلًّا');
      }
      return got;
    });
  },

  legacyDone: function(){
    try{ return LSP.getItem('drb14.legacy') === '1'; }catch(e){ return false; }
  },

  pullStatic: function(force){
    if (!FB.ready || !FB.db) return Promise.resolve(false);
    var now = Date.now();
    if (!force && FB._staticAt && now - FB._staticAt < 900000) return Promise.resolve(false);
    FB._staticAt = now;

    try { return FB._pullStatic(); } catch (e){ softErr('قراءة الثوابت', e, ''); return Promise.resolve(false); }
  },
  _pullStatic: function(){

    EPOCH_PENDING = true;

    setTimeout(function(){ EPOCH_PENDING = false; }, 8000);
    var epochRead = DB.col('settings').doc('app').get().then(function(doc){
      FB.readCount = (FB.readCount || 0) + doc.size;
      var v = doc && doc.exists ? (doc.data() || {}) : {};
      if (v.epoch && epochApply(v.epoch)){ SYNC.pullAsk = true; FB._staticAt = 0; }
      if (v.syncAll) PV.SYNC_ALL_SEEN = +v.syncAll || 0;
      if (v.ver && typeof verChase === 'function') verChase(v.ver);
    }).catch(function(e){ softErr('قراءة العهد', e, ''); }).then(function(){ EPOCH_PENDING = false; });
    return epochRead.then(function(){ return FB.pullStatic2(); });
  },

  FEEDS: {}, SDOCS: {},
  feed: function(col, gate, q, apply, err, opt){
    FB.FEEDS[col] = { gate:gate, q:q, apply:apply, err:err, opt:opt || {} };
    (PV.FEED_AT = PV.FEED_AT || {})[col] = Date.now();
    if (!gate()) return Promise.resolve();
    if (opt && opt.since) (STATE.meta.pullAt || (STATE.meta.pullAt = {}))['feed:' + col] = Date.now();
    return q().get().then(function(sn){ capSeen(sn, capOfQuery(q), 'تغذية ' + col); apply(sn, true); }).catch(err || function(){});
  },
  /* Custom roles are defined once for everyone; every other setting belongs to its project. */
  sref: function(n){ return (n === 'roles' && prjCloudOn() ? FB.db.collection('settings') : DB.col('settings')).doc(n); },
  sdoc: function(name, apply, err){
    FB.SDOCS[name] = { apply:apply, err:err }; (PV.FEED_AT = PV.FEED_AT || {}).settings = Date.now();
    return FB.sref(name).get().then(apply).catch(err || function(){});
  },
  refeed: function(cols){
    if (!FB.ready || !FB.db) return Promise.resolve(0);
    var now = Date.now(), FT = (PV.FEED_AT = PV.FEED_AT || {}), P = [];
    (cols || []).forEach(function(c){
      if (now - (FT[c] || 0) < 90000) return;
      if (c === 'settings'){ FT.settings = now; Object.keys(FB.SDOCS).forEach(function(n){ var S = FB.SDOCS[n]; P.push(FB.sref(n).get().then(S.apply).catch(S.err || function(){})); }); return; }
      var F = FB.FEEDS[c]; if (!F || !F.gate()) return; FT[c] = now;
      var q = F.q(), full = true;
      if (F.opt.since){ var at = STATE.meta.pullAt || (STATE.meta.pullAt = {}); if (at['feed:' + c]){ q = q.where('_at', '>', at['feed:' + c] - 120000); full = false; } at['feed:' + c] = now; }
      P.push(q.get().then(function(sn){ capSeen(sn, capOfQuery(F.q), 'تغذية ' + c); if (sn.size || full) F.apply(sn, full); }).catch(F.err || function(){}));
    });
    return Promise.all(P).then(function(){ if (P.length){ statBump(); render(1); } return P.length; });
  },
  pullFeeds: function(opt){
    if (!FB.ready || !FB.db) return Promise.resolve(0);
    var cold = !!(opt && opt.boot), P = [];
    var sAt = (STATE.meta.pullAt || (STATE.meta.pullAt = {})), sSince = (sAt.sites || 0) - 120000, sStart = Date.now();
    var nSince = (sAt.newsites || 0) - 120000, nStart = Date.now(), cSince = (sAt.coreqs || 0) - 120000, cStart = Date.now();
    if (opt && Array.isArray(opt.only) && opt.only.length){ if (opt.only.indexOf('sites') < 0) sSince = Infinity; if (opt.only.indexOf('newsites') < 0) nSince = Infinity; if (opt.only.indexOf('coreqs') < 0) cSince = Infinity; }

    if (cold){ nSince = 0; cSince = 0; }
      if (sSince !== Infinity){
      var sq = DB.col('sites'); if (sSince > 0) sq = sq.where('_at', '>', sSince);
      P.push(sq.limit(3000).get().then(function(sn){
        capSeen(sn, 3000, 'سحب تعديلات المواقع');
        if (!sn.size && !cold) return;
        FB.readCount = (FB.readCount || 0) + sn.size;
        sAt.sites = sStart;
        STATE.siteOv = STATE.siteOv || {};
        sn.forEach(function(d){ STATE.siteOv[d.id] = Object.assign({}, STATE.siteOv[d.id] || {}, siteOvDec(d.data())); });

        var all = STATE.sites.concat(STATE.hiddenSites || []);
        STATE.sites = all; siteOvApply();
        CORE.saveSoon(); statBump();
      }).catch(function(e){ softErr('سحب تعديلات المواقع', e, 'تعذّر سحب تعديلات المواقع (العناوين والتصحيحات)'); }));
      }
      if (nSince !== Infinity){
      var nq = DB.col('newsites'); if (nSince > 0) nq = nq.where('_at', '>', nSince);
      P.push(nq.limit(1000).get().then(function(sn){
        capSeen(sn, 1000, 'سحب المواقع الجديدة'); sAt.newsites = nStart; if (!sn.size && !cold) return;
        FB.readCount = (FB.readCount || 0) + sn.size;
        if (!STATE.newsites) STATE.newsites = {};
        sn.forEach(function(d){ STATE.newsites[d.id] = d.data(); });

        var have = {}; (STATE.sites || []).forEach(function(x){ have[x.id] = 1; }); (STATE.hiddenSites || []).forEach(function(x){ have[x.id] = 1; });
        var add = 0;
        Object.keys(STATE.newsites).forEach(function(k){
          var v = STATE.newsites[k];
          if (typeof propIs === 'function' && propIs(v)){ propKeep(v); return; }
          var ovh = v && v.id && (STATE.siteOv || {})[v.id]; if (ovh && (ovh.hidden || ovh.deleted)) return;
          if (v && v.id && have[v.id]){
            var ex = siteFind(v.id);
            if (ex){
              if (v.hidden || v.deleted){ STATE.sites = STATE.sites.filter(function(x){ return x.id !== v.id; }); add++; return; }
              var ovm = (STATE.siteOv || {})[v.id];
              if (!(ovm && +ovm.lat && +ovm.lng) && +v.lat && +v.lng && (+ex.lat !== +v.lat || +ex.lng !== +v.lng)){ ex.lat = +v.lat; ex.lng = +v.lng; add++; }
              if (v.name && ex.name !== v.name){ ex.name = v.name; add++; }
            }
            return;
          }
          if (!v || !v.id || v.hidden || v.deleted || have[v.id] || !(+v.lat) || !(+v.lng)) return;
          var ovn = (STATE.siteOv || {})[v.id]; if (ovn) v = Object.assign({}, v, ovn);
          STATE.sites.push(v); have[v.id] = 1; add++;
        });
        if (add){ SITE_IX = null; SITE_TOK = null; statBump(); render(1); if (typeof mapPaint === 'function') mapPaint(); }
      }).catch(function(e){ softErr('سحب المواقع الجديدة', e, 'تعذّر سحب طلبات تسجيل مواقع جديدة'); }));
      }
      if (cSince !== Infinity){

      var cq = DB.col('coreqs'); if (cSince > 0) cq = cq.where('_at', '>', cSince);
      P.push(cq.limit(1000).get().then(function(sn){
        capSeen(sn, 1000, 'سحب طلبات الشركات'); sAt.coreqs = cStart; if (!sn.size && !cold) return;
        FB.readCount = (FB.readCount || 0) + sn.size;
        if (!STATE.coreqs) STATE.coreqs = {};
        sn.forEach(function(d){ STATE.coreqs[d.id] = d.data(); });
        try { if (typeof coFill === 'function'){ coFill(); if (CUR === 'newsite' || CUR === 'cos' || CUR === 'co' || (typeof NS_CO_OPEN !== 'undefined' && NS_CO_OPEN)) render(1); } } catch (eC){ LS_ERR = eC; }
      }).catch(function(e){ softErr('سحب طلبات الشركات', e, 'تعذّر سحب طلبات إضافة الشركات'); }));
      }
    return Promise.all(P).then(function(){ return P.length; });
  },
  gmapsApply: function(doc){
    var v = doc && doc.exists ? doc.data() : null, k = v && typeof v.key === 'string' ? v.key.trim() : '';
    if (k === ((CFG.gmaps && CFG.gmaps.key) || '')) return;
    CFG.gmaps = { key:k }; PV.GMAP = PV.GMAP || {}; PV.GMAP.fail = false; PV.GMAP.api = null; CORE.saveSoon();
    if (typeof MAP !== 'undefined' && MAP && typeof basemapSwap === 'function') basemapSwap();
  },
  pullStatic2: function(){
    if (!FB.ready || !FB.db) return Promise.resolve(false);

    var office = rankOf(ROLE) >= rankOf('supervisor') || effRole(ROLE) === 'exec', shop = office || /^(store|buyer|acct|cprep|casm)$/.test(effRole(ROLE)), till = function(){ return pmGet('purchases', 'r', ROLE); };
    return Promise.resolve().then(function(){

      if (false && rankOf(ROLE) > 30){
        FB.feed('users', function(){ return true; }, function(){ return prjOrgQ(DB.col('users')).limit(300); }, function(sn, full){
          FB.readCount = (FB.readCount || 0) + sn.size;
          if (!STATE.users) STATE.users = {};
          sn.forEach(function(d){ var u = d.data(); if (usrOut(u)) return; STATE.users[d.id] = u; });
          FB.readCount = (FB.readCount || 0) + sn.size;
        }, function(e){ softErr('سحب المستخدمين', e, 'تعذّر سحب الحسابات — الشاشة قد تظهر ناقصة'); }, {});

        FB.feed('pending', function(){ return true; }, function(){ return DB.col('pending').limit(200); }, function(sn, full){
          FB.readCount = (FB.readCount || 0) + sn.size;
          STATE.pending = STATE.pending || {};
          sn.forEach(function(d){
            STATE.pending[d.id] = d.data();
            if (!STATE.users[d.id]) STATE.users[d.id] = Object.assign({ pending:true }, d.data());
          });
          if (sn.size && CUR === 'users') render(1);
        }, function(e){ softErr('سحب الحسابات المعلَّقة', e, ''); }, {});
      }

      FB.feed('teams', function(){ return false; }, function(){ return DB.col('teams').limit(500); }, function(sn, full){
        FB.readCount = (FB.readCount || 0) + sn.size;
        var arr = [];
        sn.forEach(function(d){ arr.push(Object.assign({ id:d.id }, d.data())); });
        TEAMS.length = 0;
        arr.forEach(function(x){ TEAMS.push(x); });
        FB.readCount = (FB.readCount || 0) + sn.size;
      }, function(e){ softErr('سحب الفرق الفرعية', e, 'تعذّر سحب الفرق الفرعية — قد تظهر فارغة'); }, {});

      FB.sdoc('gmaps', FB.gmapsApply, function(e){ softErr('سحب مفتاح الخرائط', e, ''); });
      FB.sdoc('reqSeq', function(doc){
        FB.readCount = (FB.readCount || 0) + doc.size;
        if (doc && doc.exists){
          var v = doc.data();

          ['SR','IR','UR','CR','AR','MR','DR'].forEach(function(k){
            if (typeof v[k] === 'number' && v[k] > REQSEQ[k]) REQSEQ[k] = v[k];
          });

          [['IR','DR'], ['UR','PR'], ['DR','IR']].forEach(function(pr){
            var b = cfgN(v[pr[1]]) || 0;
            if (b > REQSEQ[pr[0]]) REQSEQ[pr[0]] = b;
          });
        }
      }, function(e){ softErr('سحب ترقيم الطلبات', e, 'تعذّر سحب آخر رقم طلب — قد يتكرّر الترقيم'); });

      FB.feed('dismantles', function(){ return true; }, function(){ return DB.col('dismantles').limit(3000); }, function(sn, full){
        FB.readCount = (FB.readCount || 0) + sn.size;
        if (!STATE.diss) STATE.diss = {};
        sn.forEach(function(d){ STATE.diss[d.id] = d.data(); });
      }, function(e){ softErr('سحب سجلات الفك', e, 'تعذّر سحب سجلات الفك — أداء الفك قد يظهر ناقصًا'); }, {});
      FB.feed('inventory', function(){ return shop; }, function(){ return DB.col('inventory').limit(3000); }, function(sn, full){
        FB.readCount = (FB.readCount || 0) + sn.size;
        if (full || !STATE.movesIx) STATE.movesIx = {}; else (STATE.moves || []).forEach(function(m){ if (m && m.id && !STATE.movesIx[m.id]) STATE.movesIx[m.id] = m; });
        sn.forEach(function(d){ STATE.movesIx[d.id] = d.data(); });
        STATE.moves = Object.keys(STATE.movesIx).map(function(k){ return STATE.movesIx[k]; });
      }, function(e){ softErr('سحب دفتر الحركة', e, 'تعذّر سحب دفتر الحركة — أداء التهيئة والتجميع قد يظهر ناقصًا'); }, { since:true });

      FB.feed('bonus', function(){ return true; }, function(){ return DB.col('bonus').limit(2000); }, function(sn, full){
        FB.readCount = (FB.readCount || 0) + sn.size;
        STATE.bonus = {};
        sn.forEach(function(d){ STATE.bonus[d.id] = d.data(); });
      }, function(e){ softErr('سحب نقاط الزيادة', e, 'تعذّر سحب نقاط الزيادة — قد تظهر ناقصة'); }, {});
      FB.feed('workreqs', function(){ return shop; }, function(){ return DB.col('workreqs').limit(3000); }, function(sn, full){
        FB.readCount = (FB.readCount || 0) + sn.size;
        if (full) STATE.workReqs = {};
        sn.forEach(function(d){ STATE.workReqs[d.id] = d.data(); });
      }, function(e){ softErr('سحب طلبات الورشة', e, 'تعذّر سحب طلبات التهيئة والتجميع'); }, { since:true });

      var arrFromDoc = function(v){
        var ks = Object.keys(v || {}).filter(function(k){ return /^\d+$/.test(k); });
        ks.sort(function(a,b){ return (+a) - (+b); });
        return ks.map(function(k){ return v[k]; });
      };
      FB.sdoc('crews', function(doc){
        FB.readCount = (FB.readCount || 0) + doc.size;
        if (doc && doc.exists){ var arr = arrFromDoc(doc.data()); if (arr.length) STATE.crews = arr; }
      }, function(e){ softErr('سحب الفرق', e, 'تعذّر سحب الفرق — قد تظهر بذورها الأصلية فقط'); });

      FB.sdoc('techs', function(doc){
        FB.readCount = (FB.readCount || 0) + doc.size;
        if (doc && doc.exists){  }
      }, function(e){ softErr('سحب الفنيين', e, 'تعذّر سحب الفنيين — قد يظهر طاقم ناقص'); });
      FB.sdoc('items', function(doc){
        FB.readCount = (FB.readCount || 0) + doc.size;
        if (doc && doc.exists){ var arr = arrFromDoc(doc.data()); if (arr.length) STATE.items = arr; }
      }, function(e){ softErr('سحب الكتالوج', e, 'تعذّر سحب الكتالوج — قد تظهر أصنافه الأصلية فقط'); });
      FB.sdoc('crTime', function(doc){
        FB.readCount = (FB.readCount || 0) + doc.size;
        if (doc && doc.exists) CFG.crTime = doc.data();
      }, function(e){ softErr('سحب مواعيد التقارير', e, 'تعذّر سحب مواعيد التقارير الدورية'); });
      FB.sdoc('jobs', function(doc){
        FB.readCount = (FB.readCount || 0) + doc.size;
        if (doc && doc.exists){ var arr = arrFromDoc(doc.data()); if (arr.length) STATE.jobs = arr; }
      }, function(e){ softErr('سحب الوظائف', e, 'تعذّر سحب الوظائف — قد تظهر بذورها الأصلية فقط'); });
      FB.sdoc('vehKinds', function(doc){
        FB.readCount = (FB.readCount || 0) + doc.size;
        if (doc && doc.exists){ var arr = arrFromDoc(doc.data()); if (arr.length) STATE.vehKinds = arr; }
      }, function(e){ softErr('سحب أنواع السيارات', e, 'تعذّر سحب أنواع السيارات'); });
      FB.sdoc('lessons', function(doc){
        FB.readCount = (FB.readCount || 0) + doc.size;
        if (doc && doc.exists){ var arr = arrFromDoc(doc.data()); if (arr.length) STATE.lessons = arr; }
      }, function(e){ softErr('سحب سجل الدروس', e, 'تعذّر سحب سجل الدروس'); });
      FB.sdoc('escRules', function(doc){
        FB.readCount = (FB.readCount || 0) + doc.size;
        if (doc && doc.exists){ var arr = arrFromDoc(doc.data()); if (arr.length) STATE.escRules = arr; }
      }, function(e){ softErr('سحب قواعد التصعيد', e, 'تعذّر سحب قواعد التصعيد'); });
      FB.sdoc('raci', function(doc){
        FB.readCount = (FB.readCount || 0) + doc.size;
        if (doc && doc.exists){ var arr = arrFromDoc(doc.data()); if (arr.length) STATE.raci = arr; }
      }, function(e){ softErr('سحب مصفوفة المسؤوليات', e, 'تعذّر سحب مصفوفة RACI'); });

      if (photosPullAllowed()) readDelta('photos', 'photos', 1500);

      if (effRole(ROLE) === 'admin' || effRole(ROLE) === 'exec'){
        DB.col('ghcfg').doc('gh').get().then(function(doc){
          FB.readCount = (FB.readCount || 0) + doc.size;
          if (doc && doc.exists){ CFG.gh = doc.data() || {}; }
        }).catch(function(e){ softErr('سحب مفتاح التشغيل', e, ''); });
      }
      readDelta('maints', 'maints', 1000);
      readDelta('msgs', 'msgs', 600);

      FB.feed('steps', function(){ return true; }, function(){ return DB.col('steps').orderBy('at', 'desc').limit(200); }, function(sn, full){
        FB.readCount = (FB.readCount || 0) + sn.size;
        var L = []; sn.forEach(function(dd){ L.push(dd.data()); });
        if (L.length) STATE.steps = L;
        if (CUR === 'now' || CUR === 'over') render(1);
      }, function(e){ softErr('سحب سجل ما تم', e, ''); }, {});
      FB.sdoc('coliaison', function(doc){ if (doc && doc.exists) CFG.coliaison = Object.assign({}, doc.data()); }, function(e){ softErr('سحب ضباط اتصال الشركات', e, ''); });
      FB.sdoc('cotel', function(doc){
        FB.readCount = (FB.readCount || 0) + doc.size;
        if (doc && doc.exists) CFG.cotel = Object.assign({}, doc.data());
      }, function(e){ softErr('سحب دفتر جوالات الشركات', e, 'تعذّر سحب جوالات الشركات — أدخلها أو زامِن'); });
      FB.sdoc('miles', function(doc){
        FB.readCount = (FB.readCount || 0) + doc.size;
        if (doc && doc.exists){ var arr = arrFromDoc(doc.data()); if (arr.length) STATE.mileDates = arr; }
      }, function(e){ softErr('سحب مواعيد المعالم', e, 'تعذّر سحب مواعيد المعالم — تُشتق من المواعيد'); });

      (function(){
        FB.feed('bugs', function(){ return true; }, function(){ var col = DB.col('bugs'); return rankOf(effRole(ROLE)) >= rankOf('engineer') ? col.orderBy('at', 'desc').limit(200) : col.where('uid', '==', myUid()).limit(50); }, function(sn){
          FB.readCount = (FB.readCount || 0) + sn.size;
          var B = {}; sn.forEach(function(dd){ B[dd.id] = dd.data(); }); STATE.bugs = B; render(1);
        }, function(e){ softErr('سحب البلاغات', e, ''); }, {});
      })();
      FB.sdoc('trials', function(doc){
        FB.readCount = (FB.readCount || 0) + doc.size;
        if (doc && doc.exists){ var k = doc.data() || {}; if (Array.isArray(k.rows)) STATE.trials = { rows:k.rows, inCost:!!k.inCost, at:k.at, by:k.by }; }
      }, function(e){ softErr('سحب دفتر التجارب', e, ''); });
      FB.sdoc('wtask', function(doc){
        FB.readCount = (FB.readCount || 0) + doc.size;
        if (doc && doc.exists){ var k = doc.data() || {}; if (Array.isArray(k.rows)) STATE.wtask = { rows:k.rows, at:k.at, by:k.by, meetAt:k.meetAt || 0, meetBy:k.meetBy || '' }; }
      }, function(e){ softErr('سحب المهام الأسبوعية', e, ''); });
      FB.sdoc('wbs', function(doc){
        FB.readCount = (FB.readCount || 0) + doc.size;
        if (doc && doc.exists){ var w = doc.data() || {}; if (Array.isArray(w.rows)) STATE.wbs = { rows:w.rows, keys:w.keys || [], rpt:w.rpt || '', at:w.at, by:w.by }; }
      }, function(e){ softErr('سحب جدول المتابعة', e, ''); });

      if (riskSees()) FB.sdoc('risks', function(doc){
        FB.readCount = (FB.readCount || 0) + doc.size;
        if (doc && doc.exists){ var dv = doc.data() || {}, arr = arrFromDoc(dv); if (typeof dv._len === 'number') arr = arr.slice(0, dv._len); if (arr.length) STATE.risks = arr; }
      }, function(e){ softErr('سحب سجل المخاطر', e, 'تعذّر سحب سجل المخاطر — قد يظهر بالبذرة'); });
      else STATE.risks = [];
      FB.sdoc('handSeq', function(doc){
        FB.readCount = (FB.readCount || 0) + doc.size;
        if (doc && doc.exists){ var v = doc.data();
          if (typeof v.n === 'number' && v.n > PV.HAND_SEQ) PV.HAND_SEQ = v.n; }
      }, function(e){ softErr('سحب ترقيم محاضر التسليم', e, 'تعذّر سحب آخر رقم محضر — قد يتكرّر الترقيم'); });
      FB.sdoc('patterns', function(doc){
        FB.readCount = (FB.readCount || 0) + doc.size;
        if (doc && doc.exists){ var arr = arrFromDoc(doc.data()); if (arr.length) STATE.patterns = arr; }
      }, function(e){ softErr('سحب أنماط القطع', e, 'تعذّر سحب أنماط القطع — قد تظهر ناقصة'); });
      FB.sdoc('types', function(doc){
        FB.readCount = (FB.readCount || 0) + doc.size;
        if (doc && doc.exists && Object.keys(doc.data()).length){ STATE.types = doc.data(); typesList(); }
      }, function(e){ softErr('سحب أنواع المواقع', e, 'تعذّر سحب أنواع المواقع'); });
      FB.sdoc('mxExtra', function(doc){
        FB.readCount = (FB.readCount || 0) + doc.size;
        if (doc && doc.exists){ var arr = arrFromDoc(doc.data()); if (arr.length) CFG.mxExtra = arr; }
      }, function(e){ softErr('سحب التركيبات المُعلَنة', e, 'تعذّر سحب التركيبات المُعلَنة قبل وصول الموقع'); });

      FB.sdoc('perms', function(doc){
        FB.readCount = (FB.readCount || 0) + doc.size;
        if (doc && doc.exists) CFG.perms = doc.data();
        PV.PM_AT = Date.now();
        if (FB.FEEDS.purchases && FB.FEEDS.purchases.gate() && !(STATE.meta.pullAt || {})['feed:purchases']){ PV.FEED_AT.purchases = 0; FB.refeed(['purchases']); }
      }, function(e){ softErr('سحب مصفوفة الصلاحيات', e, ''); });

      FB.sdoc('roles', function(doc){
        FB.readCount = (FB.readCount || 0) + doc.size;
        if (doc && doc.exists) CFG.roles = doc.data();
        rolesApply();
      }, function(e){ softErr('سحب الأدوار المخصَّصة', e, ''); });
      FB.sdoc('roleCaps', function(doc){
        FB.readCount = (FB.readCount || 0) + doc.size;
        if (!doc || !doc.exists) return;
        CFG.roleCaps = doc.data();
        rolesApply();
      }, function(e){ softErr('سحب الصلاحيات المخصَّصة', e, 'تعذّر سحب تعديلات الصلاحيات — قد تظهر افتراضيةً'); });

      FB.pullFeeds({ boot:true });

      FB.feed('purchases', till, function(){ return DB.col('purchases').limit(3000); }, function(sn, full){
        FB.readCount = (FB.readCount || 0) + sn.size;
        if (!STATE.buys) STATE.buys = {};
        sn.forEach(function(d){ STATE.buys[d.id] = d.data(); });
      }, function(e){ softErr('سحب المشتريات', e, 'تعذّر سحب دفتر المشتريات'); }, { since:true });

      FB.feed('vehicles', function(){ return true; }, function(){ return DB.col('vehicles').limit(1000); }, function(sn, full){
        FB.readCount = (FB.readCount || 0) + sn.size;
        if (!STATE.vehicles) STATE.vehicles = {};
        sn.forEach(function(d){ STATE.vehicles[d.id] = d.data(); });
      }, function(e){ softErr('سحب السيارات', e, 'تعذّر سحب سجل السيارات'); }, {});

      FB.feed('vehAsn', function(){ return true; }, function(){ return DB.col('vehAsn').limit(2000); }, function(sn, full){
        FB.readCount = (FB.readCount || 0) + sn.size;
        if (!STATE.vehAsn) STATE.vehAsn = {};
        sn.forEach(function(d){ STATE.vehAsn[d.id] = d.data(); });
      }, function(e){ softErr('سحب إسناد السيارات', e, 'تعذّر سحب عهدة السيارات'); }, {});

      FB.feed('ships', function(){ return shop; }, function(){ return DB.col('ships').limit(1000); }, function(sn, full){
        FB.readCount = (FB.readCount || 0) + sn.size;
        if (!STATE.ships) STATE.ships = {};
        sn.forEach(function(d){ STATE.ships[d.id] = d.data(); });
      }, function(e){ softErr('سحب الشحنات', e, 'تعذّر سحب سجل الشحنات'); }, {});

      FB.feed('fixreqs', function(){ return office; }, function(){ return DB.col('fixreqs').limit(1000); }, function(sn, full){
        FB.readCount = (FB.readCount || 0) + sn.size;
        if (!STATE.fixreqs) STATE.fixreqs = {};
        sn.forEach(function(d){ STATE.fixreqs[d.id] = d.data(); });
      }, function(e){ softErr('سحب طلبات التصويب', e, 'تعذّر سحب طلبات تصويب البيانات'); }, {});

      FB.feed('changes', function(){ return office; }, function(){ return DB.col('changes').limit(1000); }, function(sn, full){
        FB.readCount = (FB.readCount || 0) + sn.size;
        var arr = [];
        sn.forEach(function(d){ arr.push(recOf(d)); });
        recPend('changes', arr); arr.sort(function(a,b){ return (b.at || 0) - (a.at || 0); });
        CHANGES.length = 0;
        arr.forEach(function(x){ CHANGES.push(x); });
      }, function(e){ softErr('سحب ضبط التغيير', e, 'تعذّر سحب سجل طلبات التغيير'); }, {});

      FB.feed('ncr', function(){ return office; }, function(){ return DB.col('ncr').limit(1000); }, function(sn, full){
        FB.readCount = (FB.readCount || 0) + sn.size;
        var arr = [];
        sn.forEach(function(d){ arr.push(recOf(d)); });
        recPend('ncr', arr); arr.sort(function(a,b){ return (b.at || 0) - (a.at || 0); });
        NCRS.length = 0;
        arr.forEach(function(x){ NCRS.push(x); });
      }, function(e){ softErr('سحب عدم المطابقة', e, 'تعذّر سحب سجل عدم المطابقة'); }, {});

      FB.feed('ipc', function(){ return true; }, function(){ return DB.col('ipc').limit(1000); }, function(sn, full){
        FB.readCount = (FB.readCount || 0) + sn.size;
        var arr = [];
        sn.forEach(function(d){ arr.push(recOf(d)); });
        recPend('ipc', arr); arr.sort(function(a,b){ return (b.at || 0) - (a.at || 0); });
        IPCS.length = 0;
        arr.forEach(function(x){ IPCS.push(x); });
      }, function(e){ softErr('سحب المستخلصات', e, 'تعذّر سحب سجل المستخلصات'); }, {});

      FB.feed('hse', function(){ return true; }, function(){ return DB.col('hse').limit(1000); }, function(sn, full){
        FB.readCount = (FB.readCount || 0) + sn.size;
        var arr = [];
        sn.forEach(function(d){ arr.push(recOf(d)); });
        recPend('hse', arr); arr.sort(function(a,b){ return (b.at || 0) - (a.at || 0); });
        HSE.incidents.length = 0;
        HSE.lost = 0;
        arr.forEach(function(x){ HSE.incidents.push(x); HSE.lost += cfgN(x.lost); });
      }, function(e){ softErr('سحب حوادث السلامة', e, 'تعذّر سحب سجل حوادث السلامة'); }, {});

      FB.feed('baseline', function(){ return true; }, function(){ return DB.col('baseline').limit(200); }, function(sn, full){
        FB.readCount = (FB.readCount || 0) + sn.size;
        var latest = null;
        sn.forEach(function(d){
          var v = d.data();
          if (!latest || (v.ver || 0) > (latest.ver || 0)) latest = v;
        });
        if (latest) BASE = latest;
      }, function(e){ softErr('سحب خط الأساس', e, 'تعذّر سحب خط الأساس المجمَّد'); }, {});

      return DB.col('stats').orderBy('day', 'desc').limit(30).get()
        .then(function(sn){
          if (!STATE.stats) STATE.stats = {};
          sn.forEach(function(d){ STATE.stats[d.id] = d.data(); });
          FB.readCount = (FB.readCount || 0) + sn.size;
        }).catch(function(e){ softErr('سحب اللقطات اليومية', e, 'تعذّر سحب اللقطات — اللوحة التاريخية قد تظهر خاليةً'); });
    }).then(function(){
      return DB.col('settings').doc('points').get();
    }).then(function(doc){
      if (doc && doc.exists){
        var v = doc.data();
        Object.keys(v).forEach(function(k){ if (k in CFG) CFG[k] = v[k]; });
      }
      PV.CFG_PULLED = true; STATE.meta.lastSync = Date.now();
      return true;
    }).catch(function(e){

      softErr('سحب الإعدادات', e, 'تعذّر جلب الإعدادات — الأوزان والحدود قد تكون غير محدَّثة');
      return false;
    });
  }
};
