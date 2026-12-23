var ALL_WORK = ['recs','inss','tasks','dismantles','maints'];

function pullScope(){
  var r = effRole(ROLE);

  if (r === 'exec' || r === 'admin' || isBossHere() || rankOf(ROLE) >= rankOf('engineer')) return { cols:ALL_WORK.concat(['events']), mine:false, tree:false, every:600000 };

  if (rankOf(ROLE) >= rankOf('supervisor')) return { cols:ALL_WORK, mine:false, tree:false, every:600000 };

  if (r === 'viewer') return { cols:ALL_WORK.concat(['stats']), mine:false, tree:false, every:600000 };

  return { cols:['recs','inss','dismantles','maints'], mine:true, tree:false, every:21600000 };
}

function treeKeys(){
  var names = underNames(STATE.meta.name || ''), U = STATE.users || {}, uids = [];
  Object.keys(U).forEach(function(k){ var u = U[k]; if (u && u.name && names.indexOf(u.name) > -1) uids.push(k); });
  if (STATE.meta.uid) uids.push(STATE.meta.uid);
  if (STATE.meta.name) names = names.concat([STATE.meta.name]);
  return { uids:uids, names:names, sig:uids.slice().sort().join('|') };
}

function chunk30(a){ var out = []; for (var i = 0; i < a.length; i += 30) out.push(a.slice(i, i + 30)); return out; }

function treeQuery(c, k){ return { fld: c === 'tasks' ? 'to' : '_by', keys: c === 'tasks' ? k.names : k.uids }; }

function pullDelta(opt){
  if (!FB.ready || !FB.db) return Promise.resolve(0);
  var sc = pullScope(), got = 0, me = STATE.meta.uid, T_P0 = Date.now();
  var scopeCols = sc.cols;
  var _perfDone = function(v){ perfNote('p', Date.now() - T_P0); return v; };

  if (opt && Array.isArray(opt.only) && opt.only.length)
    sc = Object.assign({}, sc, { cols:sc.cols.filter(function(c){ return opt.only.indexOf(c) > -1; }) });
  var at = STATE.meta.pullAt || (STATE.meta.pullAt = {});
  var wasAsk = SYNC.pullAsk; SYNC.pullAsk = false;
  if (!sc.cols.length){ STATE.meta.lastSync = Date.now(); return Promise.resolve(0); }

  var tk = sc.tree ? treeKeys() : null;

  var sig = effRole(ROLE) + '|' + scopeCols.join(',') + '|' + (sc.mine ? 'mine' : 'all') + '|' + (tk ? tk.sig : '-');
  if (at.__sig !== sig){ scopeCols.forEach(function(c){ delete at[c]; }); at.__sig = sig; PV.COLD_N++; }

  var FIRST = { recs:1, inss:1, tasks:1, sites:1, newsites:1 }, colsA = sc.cols.filter(function(c){ return FIRST[c]; }), colsB = sc.cols.filter(function(c){ return !FIRST[c]; });
  var pullOne = function(c){
    var key = PULL_COL[c] || c;
    if (!STATE[key]) STATE[key] = {};
    var start = Date.now();
    var since = (at[c] || 0) - 120000;
    var qs = [];
    if (tk){
      var tq = treeQuery(c, tk);
      chunk30(tq.keys).forEach(function(k){ qs.push(DB.col(c).where(tq.fld, 'in', k)); });
    } else {
      var q = DB.col(c);
      if (sc.mine && c !== 'stats' && me) q = q.where('_by', '==', me);
      qs.push(q);
    }
    if (!qs.length) return Promise.resolve();

    return Promise.all(qs.map(function(q){
      var cold = !(since > 0);
      if (!cold) q = q.where('_at', '>', since);

      else if (c === 'events') q = q.where('_at', '>', Date.now() - 14 * 864e5).orderBy('_at', 'desc');
      var each = function(doc){ if (CORE.applyDoc(key, doc.id, doc.data())) got++; };

      if (cold && c === 'events') return q.limit(6000).get().then(function(snap){ FB.readCount = (FB.readCount || 0) + snap.size; snap.forEach(each); });
      return capPaged(q, cold ? 6000 : 2000, each, 'سحب ' + c);
    })).then(function(){ at[c] = start; }).catch(function(e){

      softErr('سحب ' + c, e, 'تعذّر سحب بعض البيانات — جرّب المزامنة يدويًّا');
    });
  };
  return Promise.all(colsA.map(pullOne)).then(function(){
    if (got && colsB.length){ statBump(); if (typeof render === 'function') render(1); }
    return Promise.all(colsB.map(pullOne));
  }).then(function(){
    STATE.meta.lastSync = Date.now();
    SYNC.pullLast = Date.now();
    if (got || wasAsk){ statBump(); CORE.saveSoon(); }
    return _perfDone(got);
  });
}

var READ_CAP_WARN = 5000, READ_CAP_SLOW = 15000; PV.READ_DAY = ''; PV.READ_DAY_N = 0; PV.READ_WARNED = 0;

function readBudget(){
  var day = dayKey(Date.now());
  if (PV.READ_DAY !== day){ PV.READ_DAY = day; PV.READ_DAY_N = FB.readCount || 0; PV.READ_WARNED = 0; }
  var n = (FB.readCount || 0) - PV.READ_DAY_N;
  rdhTick();
  if (n > READ_CAP_SLOW && PV.READ_WARNED < 2){
    PV.READ_WARNED = 2;

    logEvent('جهاز تجاوز سقف القراءات — ' + nm(n) + ' قراءةً اليوم · للعلم، لا إبطاء');
    toast(t('هذا الجهاز يقرأ أكثر من المعتاد اليوم') + ': ' + nm(n));
  } else if (n > READ_CAP_WARN && PV.READ_WARNED < 1){
    PV.READ_WARNED = 1;
    toast(t('قراءات هذا الجهاز اليوم') + ': ' + nm(n) + ' — ' + t('تُراقَب'));
  }
  return n;
}

function readSlowFactor(){ readBudget(); return 1; }

function snapReads(sn){
  try {
    if (!sn || (sn.metadata && sn.metadata.fromCache)) return;
    var n = typeof sn.docChanges === 'function' ? sn.docChanges().length : 1;
    FB.readCount = (FB.readCount || 0) + Math.max(1, n);
  } catch (e){ LS_ERR = e; }
}

function billDay(ts){
  var d = new Date(+ts || Date.now());
  try {
    if (!billDay.fmt) billDay.fmt = new Intl.DateTimeFormat('en-CA', { timeZone:'America/Los_Angeles', year:'numeric', month:'2-digit', day:'2-digit' });
    var s = billDay.fmt.format(d);
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  } catch (e){}
  return new Date(d.getTime() - 7 * 3600000).toISOString().slice(0, 10);
}
function rdhTick(save){
  var RDH = FB.rdh || (FB.rdh = { last:0, map:null, saved:0 });
  if (!RDH.map){ try { RDH.map = JSON.parse(lsGet('drb14.rdh') || '{}') || {}; } catch (e){ RDH.map = {}; } }
  var cur = (typeof FB === 'object' && FB.readCount) || 0;
  if (cur < RDH.last) RDH.last = 0;
  var inc = cur - RDH.last;
  if (inc > 0){ var d = billDay(); RDH.map[d] = (+RDH.map[d] || 0) + inc; RDH.last = cur; }
  if (save || Date.now() - RDH.saved > 60000){
    RDH.saved = Date.now();
    var o = {}; Object.keys(RDH.map).sort().slice(-40).forEach(function(k){ o[k] = RDH.map[k]; });
    RDH.map = o; lsSet('drb14.rdh', JSON.stringify(o));
  }
  return RDH.map;
}
function rdhLast(n){
  var m = rdhTick(true), o = {};
  Object.keys(m).sort().slice(-(n || 7)).forEach(function(k){ o[k] = m[k]; });
  return JSON.stringify(o);
}
function rdhKey(){ return 'rdh_' + (String(typeof DEV_ID === 'string' ? DEV_ID : '').replace(/[^A-Za-z0-9]/g, '').slice(0, 16) || 'dev'); }
if (typeof document === 'object' && document.addEventListener)
  document.addEventListener('visibilitychange', function(){ if (document.hidden) rdhTick(true); }, { passive:true });

function readDelta(col, key, cap){
  if (!FB.ready || !FB.db) return;
  if (!STATE[key]) STATE[key] = {};
  var at = STATE.meta.pullAt || (STATE.meta.pullAt = {});
  var since = (at['@' + col] || 0) - 120000, start = Date.now();
  var q = DB.col(col);
  var n = 0, each = function(dd){ n++; STATE[key][dd.id] = key === 'photos' ? photoSlim(dd.data()) : dd.data(); };

  var run = since > 0 ? capPaged(q.where('_at', '>', since), cap, each, 'سحب ' + col)
    : q.orderBy('_at', 'desc').limit(cap).get().then(function(sn){ FB.readCount = (FB.readCount || 0) + sn.size; sn.forEach(each); });
  run.then(function(){
    if (key === 'photos' && n) PV.PH_DIRTY = true, phTouch();
    at['@' + col] = start; CORE.saveSoon();
  }).catch(function(e){

    if (since > 0){ at['@' + col] = 0; readDelta(col, key, cap); return; }
    softErr('سحب ' + col, e, '');
  });
}

var PULSE_UNSUB = null; PV.PULSE_T = 0; PV.PULSE_LAST = 0;

function pulseWatch(){
  if (!FB.ready || !FB.db || PULSE_UNSUB) return;
  try {
    PULSE_UNSUB = DB.col('settings').doc('pulse').onSnapshot(function(doc){
      snapReads(doc);
      if (!doc.exists || (doc.metadata && doc.metadata.fromCache)) return;
      var p = doc.data() || {}, at = STATE.meta.pullAt || {}, mine = pullScope().cols || [];
      var stale = mine.filter(function(col){ return (+p[col] || 0) > (+at[col] || 0); });

      var feeds = ['sites', 'newsites', 'coreqs'].filter(function(col){ return (+p[col] || 0) > (+at[col] || 0); });

      var FT = PV.FEED_AT || {}, more = Object.keys(p).filter(function(c){ return c !== 'at' && c !== 'by' && c !== '_by' && c !== '_at' && (c === 'settings' || (FB.FEEDS && FB.FEEDS[c])) && (+p[c] || 0) > (+FT[c] || 0); });
      if (more.length && typeof FB.refeed === 'function'){ clearTimeout(PV.REFEED_T); PV.REFEED_T = setTimeout(function(){ FB.refeed(more).catch(function(e){ softErr('سحب ما تغيّر', e, ''); }); }, 3000); }
      if (feeds.length && typeof FB.pullFeeds === 'function'){ clearTimeout(PV.FEED_T); PV.FEED_T = setTimeout(function(){ FB.pullFeeds({ only:feeds }).then(function(){ if (CUR === 'map' && typeof mapPaint === 'function') mapPaint(); else render(1); }).catch(function(e){ softErr('سحب الإضافات', e, ''); }); }, 2500); }
      if (!stale.length) return;
      PV.PULSE_LAST = Date.now();
      clearTimeout(PV.PULSE_T);
      PV.PULSE_T = setTimeout(function(){
        if (typeof pullDelta === 'function') pullDelta({ only:stale, why:'pulse' }).then(function(n){
          if (n && CUR === 'map' && typeof mapPaint === 'function') mapPaint();
          else if (n) render(1);
        }).catch(function(e){ softErr('سحب التغييرات', e, ''); });
      }, 2000);
    }, function(e){ softErr('الإنصات للتغييرات', e, ''); });
  } catch (e){ softErr('الإنصات للتغييرات', e, ''); }
}

function pulseStop(){ if (PULSE_UNSUB){ try { PULSE_UNSUB(); } catch (e){ LS_ERR = e; } PULSE_UNSUB = null; }
  if (PV.BRIDGE_UNSUB){ try { PV.BRIDGE_UNSUB(); } catch (e){ LS_ERR = e; } PV.BRIDGE_UNSUB = null; } }

PV.BRIDGE_UNSUB = null;

function bridgeWatch(){
  if (!FB.ready || !FB.db || PV.BRIDGE_UNSUB) return;
  try {
    PV.BRIDGE_UNSUB = DB.col('settings').doc('bridge').onSnapshot(function(doc){
      snapReads(doc);
      if (!doc.exists || (doc.metadata && doc.metadata.fromCache)) return;
      FB.readCount = (FB.readCount || 0) + 1;
      STATE.bridge = doc.data() || {};
      if (CUR === 'sys') render(1);
    }, function(e){ softErr('ختم الجسر', e, ''); });
  } catch (e){ softErr('ختم الجسر', e, ''); }
}

var LIVE = [];

function liveWatch(){
  if (!FB.ready || !FB.db || LIVE.length) return;
  try{

    var me = STATE.meta.name || '\u0000';

    LIVE.push(DB.col('tasks').where('assignedTo', '==', me).limit(PV.TASKS_MINE_CAP)
      .onSnapshot(function(snap){
        snapReads(snap);
        if (snap.size >= PV.TASKS_MINE_CAP) capHit('مهامي', PV.TASKS_MINE_CAP);
        snap.docChanges().forEach(function(ch){
          if (ch.type === 'removed'){ delete STATE.tasks[ch.doc.id]; if (typeof TK_IX !== 'undefined') TK_IX = null; }
          else CORE.applyDoc('tasks', ch.doc.id, ch.doc.data());
        });
        statBump();
        if (['home','map','sites','mywork'].indexOf(CUR) > -1) render();
      }, function(e){

        softErr('الاستماع الحي', e, 'انقطع الاستماع الحي — المهام الجديدة قد تتأخّر');
      }));
  }catch(e){

    softErr('تجهيز الاستماع', e, 'تعذّر الاستماع الحي — زامِن يدويًّا لتصلك المهام');
  }
}

function liveStop(){
  LIVE.forEach(function(u){ try{ u(); }catch(e){} });
  LIVE = [];
}

var MAP_ME = null;

var MAP = null, MAP_LAYER = null, MAP_TMP = null, MAP_BASE = null; PV.MAP_POLY = null; var MAP_CV = null, MAP_ME_LL = null;

PV.MAP_READY = false; PV.MAP_LOADING = false;

var POLY_Z = 12;

var POLY = null, POLY_LOADING = null;

var S47 = null; PV.S47_LOADING = null;

function s47Of(id){ return S47 ? (S47[id] || null) : null; }

function s47Load(){
  if (S47) return Promise.resolve(true);
  if (PV.S47_LOADING) return PV.S47_LOADING;
  PV.S47_LOADING = idbGet('s47').then(function(v){
    if (v){ S47 = v; return true; }
    return fetch('season2026.json').then(function(r){ return r.ok ? r.json() : null; })
      .then(function(j){ if (!j) return false; S47 = j; idbSet('s47', j); return true; });
  }).catch(function(e){
    softErr('بيانة الموسم الماضي', e, 'تعذّر جلب بيانة الموسم الماضي — النموذج يعمل بدونها');
    return false;
  }).then(function(ok){ if (ok && CUR === 'svForm') render(1); return ok; });
  return PV.S47_LOADING;
}

function polyFetch(){
  return fetch('poly.json', { cache:'no-cache' }).then(function(r){ return r.ok ? r.json() : null; })
    .then(function(j){ if (!j) return false; POLY = j; idbSet('poly', j); return true; });
}
function polyRevalidate(){
  if (polyRevalidate.done) return; polyRevalidate.done = true;
  fetch('poly.json', { cache:'no-cache' }).then(function(r){ return r.ok ? r.json() : null; }).then(function(j){
    if (!j || !POLY) return;
    var a = Object.keys(j), b = Object.keys(POLY), same = a.length === b.length && a.every(function(k){ var x = j[k], y = POLY[k]; return y && x.length === y.length && String(x[0]) === String(y[0]); });
    if (same) return;
    POLY = j; idbSet('poly', j); if (typeof campFoot === 'function') campFoot.bad = {};
    try { if (MAP && typeof mapPaint === 'function') mapPaint(); if (typeof MAP_3D !== 'undefined' && MAP_3D && typeof m3Paint === 'function') m3Paint(); } catch (e){ LS_ERR = e; }
  }).catch(function(e){ LS_ERR = e; });
}

function polyLoad(){
  if (POLY) return Promise.resolve(true);
  if (POLY_LOADING) return POLY_LOADING;

  POLY_LOADING = idbGet('poly').then(function(v){
    if (v){ POLY = v; polyRevalidate(); return true; }
    return polyFetch();
  }).catch(function(e){
    softErr('حدود المجمعات', e, 'تعذّر جلب حدود المجمعات — الخريطة تعمل بلا حدود');
    return false;
  }).then(function(ok){ if (ok && MAP) mapPaint(); return ok; });
  return POLY_LOADING;
}

var TILES = {
  osm:  'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
  esri: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'
};

PV.MAP_COL = {
  survey:  { 'لم يُزر':'#E8C34B', 'تمت الزيارة':'#4BC9F5' },
  install: { 'لم يبدأ':'#9FB0AA', 'مجدول':'#FF8C42', 'مُركّب':'#3AD6A0', 'متعذّر':'#E05252' }
};
