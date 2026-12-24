/* DB gate (the only path to Firestore), silent-failure capture, live listeners that mirror other devices' writes, sync counters and pull accounting. */
function arCmp(a, b){ return (arCmp.c || (arCmp.c = new Intl.Collator('ar'))).compare(String(a == null ? '' : a), String(b == null ? '' : b)); }
var EXP = {};
var DB = {
  ready: function(){ return !!(FB.ready && FB.db); },
  col:   function(name){ return FB.db.collection(prjCol(name)); },
  doc:   function(name, id){ return FB.db.collection(prjCol(name)).doc(id); },
  batch: function(){ return FB.db.batch(); },
  tx:    function(fn){ return FB.db.runTransaction(fn); },

  memo: null,
  open: function(){ DB.memo = { life:{}, lists:{} }; },
  memoReset: function(){ DB.memo = null; }
};

var ROLL_LAST = 0, ROLL_PUSH = 0;

function dayKey(ts){ ts = +ts || Date.now(); return new Date(ts + tzOff(ts)).toISOString().slice(0, 10); }

function rollupToday(force){
  var now = Date.now();
  if (!force && now - ROLL_LAST < 120000) return null;
  ROLL_LAST = now;

  var day = dayKey(now), S = siteStats();
  var sv = 0, ins = 0, dis = 0, blocked = 0;
  Object.keys(STATE.recs).forEach(function(k){
    var r = STATE.recs[k];
    if (dayKey(r.at || r._at) !== day) return;
    if (svVisited(r)) sv++; if (svStuck(r)) blocked++;
  });
  Object.keys(STATE.inss).forEach(function(k){
    var r = STATE.inss[k];
    if (dayKey(r.at || r._at) === day && r.status === 'مُركّب') ins++;
  });
  Object.keys(STATE.diss || {}).forEach(function(k){
    var r = STATE.diss[k];
    if (dayKey(r.at) === day && r.status === 'تم الفك') dis++;
  });

  var doc = {
    day:day, at:now,
    total:S.total, surveyed:S.surveyed, installed:S.installed,
    daySurvey:sv, dayInstall:ins, dayDismantle:dis, dayBlocked:blocked,
    byZone:{}, pending:CORE.pending()
  };
  Object.keys(S.byKey).forEach(function(k){
    var z = k.split('|')[0];
    doc.byZone[z] = (doc.byZone[z] || 0) + S.byKey[k];
  });
  if (!STATE.stats) STATE.stats = {};
  STATE.stats[day] = doc;

  var mayWrite = (typeof may === 'function') && may('settings');
  if (mayWrite && (force || now - ROLL_PUSH > 900000)){
    ROLL_PUSH = now;
    CORE.dirty('stats', day, doc);
  }
  return doc;
}

function statsHistory(days){
  var out = [], st = STATE.stats || {};
  Object.keys(st).sort().slice(-(days || 30)).forEach(function(k){ out.push(st[k]); });
  return out;
}

PV.LIVE_SMALL = []; PV.LIVE_TICK = null;

PV.LIVE_WORK_PAGES = ['home','mfu','over','exec','now','req','survey','svappr','qa','disp','maintForm','reg','mine','mywork','sites','dis','inst','pace','map','co','plan','perf','ipc'];
function liveSmallStop(){

  PV.LIVE_SMALL.forEach(function(f){
    try { f(); } catch (e){ if (typeof softErr === 'function') softErr('إغلاق إنصات', e, ''); }
  });
  PV.LIVE_SMALL = [];
  liveTickStop();
}
function liveSmall(){
  if (!FB.ready || !FB.db) return;
  liveSmallStop();
  setTimeout(regEnsure, 6000);
  setTimeout(function(){ try { if (typeof extBridgePendingApply === 'function') extBridgePendingApply(); } catch (eB){ LS_ERR = eB; } }, 2500);

  pulseStop(); setTimeout(function(){ pulseWatch(); bridgeWatch(); }, 0);
  var watch = function(col, apply, cap, filt, filt2, newest){
    try {
      var q = DB.col(col); if (col === 'users') q = prjOrgQ(q);

      if (filt) q = filt.length === 3 ? q.where(filt[0], filt[1], filt[2]) : q.where(filt[0], '==', filt[1]);
      if (filt2) q = q.where(filt2[0], filt2[1], filt2[2]);

      if (newest && filt && filt.length === 3) q = q.orderBy(filt[0], 'desc');
      if (cap) q = q.limit(cap);

      PV.LIVE_SMALL.push(capListen(q, newest ? 0 : cap, capRange(filt, filt2), 'إنصات ' + col, function(sn){
        snapReads(sn);
        var n = 0;
        sn.docChanges().forEach(function(ch){
          apply(ch.doc.id, ch.type === 'removed' ? null : ch.doc.data()); n++;
        });
        if (n && !(sn.metadata && sn.metadata.fromCache)){
          STATE.meta.lastSync = Date.now();
          statBump();
          if (CUR === 'users' || CUR === 'crews' || CUR === 'assignRole') render(1);
          else if (PV.LIVE_WORK_PAGES.indexOf(CUR) > -1 && CUR !== 'map') render(1);
          else if (CUR === 'map' && typeof mapPaint === 'function') mapPaint();
        }
      }, function(e){ softErr('إنصات ' + col, e, ''); }));
    } catch (e){ softErr('إنصات ' + col, e, ''); }
  };

  watch('sites', function(id, v){ if (v) siteOvIncoming(id, v); }, 500, ['_at', '>', Math.max(0, ((STATE.meta.pullAt || {}).sites || Date.now()) - 600000)], null, true);
  var scope = pullScope(), sig0 = scope.tree ? treeKeys().sig : '';
  try {
    PV.LIVE_SMALL.push(DB.col('settings').doc('app').onSnapshot(function(doc){
      snapReads(doc);
      var dv = doc && doc.exists ? (doc.data() || {}) : {};
      if (dv.epoch && epochApply(dv.epoch)){ SYNC.pullAsk = true; FB._staticAt = 0; syncCycle(); }
      if (dv.syncAll) syncAllApply(dv.syncAll);
      if (dv.ver) verChase(dv.ver);
      verPublish();
    }, function(e){ softErr('إنصات النسخة', e, ''); }));
  } catch (e){ softErr('إنصات النسخة', e, ''); }

  try {
    PV.LIVE_SMALL.push(DB.col('settings').doc('wtask').onSnapshot(function(doc){
      snapReads(doc);
      if (!doc || !doc.exists) return;
      var k = doc.data() || {}; if (!Array.isArray(k.rows)) return;
      STATE.wtask = { rows:k.rows, at:k.at, by:k.by, meetAt:k.meetAt || 0, meetBy:k.meetBy || '' }; CORE.saveSoon();
      wtRemind();
      if (CUR === 'wtask' && !document.querySelector('#content input:focus')) render(1);
    }, function(e){ softErr('إنصات المهام', e, ''); }));
    PV.LIVE_SMALL.push(DB.col('settings').doc('wbs').onSnapshot(function(doc){
      snapReads(doc);
      if (!doc || !doc.exists) return;
      var w = doc.data() || {}; if (!Array.isArray(w.rows)) return;
      STATE.wbs = { rows:w.rows, keys:w.keys || [], rpt:w.rpt || '', at:w.at, by:w.by };
      CORE.saveSoon();
      if (CUR === 'wbs' && !document.querySelector('#content input:focus')) render(1);
    }, function(e){ softErr('إنصات جدول المتابعة', e, ''); }));
  } catch (e){ softErr('إنصات جدول المتابعة', e, ''); }

  try {
    PV.LIVE_SMALL.push(DB.col('settings').doc('tafappr').onSnapshot(function(doc){
      snapReads(doc);
      var srvM = (doc && doc.exists && (doc.data() || {}).m) || {};

      var pend = typeof tafPending === 'function' ? tafPending() : {}, before = STATE.taf || {};
      STATE.taf = Object.assign({}, srvM, pend);

      if (PV.TAF_SEEN && typeof notifPush === 'function' && typeof may === 'function' && may('approve')){
        Object.keys(STATE.taf).forEach(function(id){
          var nw = STATE.taf[id] || {}, od = before[id] || {};
          if (!nw.d || nw.d === od.d || nw.by === (STATE.meta.name || '')) return;
          if (nw.d === 'no') notifPush('رفضتها إدارة التوجيه', id + ' \u2014 ' + (nw.why || '') + (nw.note ? ' \u00b7 ' + nw.note : ''), { site:id, lv:'عاجل', actor:nw.by || '', at:nw.at || Date.now() });
          else if (nw.d === 'ok') notifPush('اعتمدت إدارة التوجيه', id + ' \u2014 ' + t('جاهزة للجدولة'), { site:id, lv:'مهم', actor:nw.by || '', at:nw.at || Date.now() });
        });
      }
      PV.TAF_SEEN = 1;
      if (typeof tafLifeSync === 'function') tafLifeSync();
      if (DB.memo) DB.memo.life = null;
      CORE.saveSoon();
      if (!document.querySelector('#content input:focus, #content textarea:focus') && ['map', 'mfu', 'survey', 'site'].indexOf(CUR) > -1) render(1);
    }, function(e){ softErr('إنصات اعتماد إدارة التوجيه', e, ''); }));
  } catch (e){ softErr('إنصات اعتماد إدارة التوجيه', e, ''); }

  try {
    PV.LIVE_SMALL.push(DB.col('settings').doc('camappr').onSnapshot(function(doc){
      snapReads(doc);
      var srvM = (doc && doc.exists && (doc.data() || {}).m) || {};
      var pend = typeof capPending === 'function' ? capPending() : {}, before = STATE.camap || {};
      STATE.camap = Object.assign({}, srvM, pend);
      if (PV.CAP_SEEN && typeof notifPush === 'function' && typeof may === 'function' && may('approve')){
        Object.keys(STATE.camap).forEach(function(id){
          var nw = STATE.camap[id] || {}, od = before[id] || {};
          if (!nw.d || nw.d === od.d || nw.by === (STATE.meta.name || '')) return;
          if (nw.d === 'no') notifPush('رفضها قسم الكاميرات', id + ' \u2014 ' + (nw.why || '') + (nw.note ? ' \u00b7 ' + nw.note : ''), { site:id, lv:'عاجل', actor:nw.by || '', at:nw.at || Date.now() });
          else if (nw.d === 'ok') notifPush('اعتمدها قسم الكاميرات', id + ' \u2014 ' + t('جاهزة للجدولة'), { site:id, lv:'مهم', actor:nw.by || '', at:nw.at || Date.now() });
        });
      }
      PV.CAP_SEEN = 1;
      if (DB.memo) DB.memo.life = null;
      if (typeof statBump === 'function') statBump();
      CORE.saveSoon();
      if (!document.querySelector('#content input:focus, #content textarea:focus, #pkPop input:focus, #pkPop textarea:focus') && ['map', 'mfu', 'survey', 'site'].indexOf(CUR) > -1) render(1);
    }, function(e){ softErr('إنصات اعتماد قسم الكاميرات', e, ''); }));
  } catch (e){ softErr('إنصات اعتماد قسم الكاميرات', e, ''); }

  if (STATE.meta.uid && rankOf(ROLE) <= 30){
    try {
      PV.LIVE_SMALL.push(DB.col('users').doc(STATE.meta.uid).onSnapshot(function(doc){
        snapReads(doc);
        if (!doc || !doc.exists) return;
        var mv = doc.data() || {};
        STATE.users = STATE.users || {}; STATE.users[STATE.meta.uid] = mv;
        roleWatch(mv);
      }, function(e){ softErr('إنصات حسابي', e, ''); }));
    } catch (e){ softErr('إنصات حسابي', e, ''); }
  }
  return liveSmallTail(watch, scope, sig0);
}

function liveSmallTail(watch, scope, sig0){
  if (rankOf(ROLE) > 30){

    watch('msgs', function(id, v){ STATE.msgs = STATE.msgs || {}; if (v){ var fresh = !STATE.msgs[id]; STATE.msgs[id] = v; if (fresh && typeof chIncoming === 'function') chIncoming(v); } }, 400, ['_at', '>', Date.now() - 7 * 86400000]);
    watch('users', function(id, v){
      STATE.users = STATE.users || {};
      if (v && !usrOut(v)) STATE.users[id] = v; else delete STATE.users[id];
      taxUsersChanged();

      if (v && id === STATE.meta.uid) roleWatch(v);

      if (scope.tree && treeKeys().sig !== sig0){
        clearTimeout(liveSmall._re);

        liveSmall._re = setTimeout(function(){ liveSmall(); syncCycle(); }, 1500);
      }
    }, 300);
    watch('provision', function(id, v){
      STATE.provision = STATE.provision || {};
      if (v){
        STATE.provision[id] = v;
        if (v.status === 'done' && STATE.users[id] && !uidLike(id)){

          var wasCloud = !STATE.users[id].provisioning;
          delete STATE.users[id];
          if (wasCloud && may('users')) CORE.rm('users', id);
        }
      }
      else delete STATE.provision[id];
    }, 300, may('users') ? null : ['by', STATE.meta.name || '\u0000']);
    watch('pending', function(id, v){
      STATE.pending = STATE.pending || {};
      if (v){ STATE.pending[id] = v; if (!STATE.users[id]) STATE.users[id] = Object.assign({ pending:true }, v); }
      else { delete STATE.pending[id]; delete STATE.users[id]; }
    }, 200);
  }

  if (scope.mine && STATE.meta.uid){
    var tf = Date.now() - 60000;
    scope.cols.forEach(function(col){
      var key = PULL_COL[col] || col;
      watch(col, function(id, v){
        if (!STATE[key]) STATE[key] = {};
        if (v) CORE.applyDoc(key, id, v); else delete STATE[key][id];
      }, 200, ['_by', '==', STATE.meta.uid], ['_at', '>', tf]);
    });
  }
  if (rankOf(ROLE) >= rankOf('supervisor') || effRole(ROLE) === 'exec' || effRole(ROLE) === 'viewer'){
    var t0 = Date.now() - 60000, tk = scope.tree ? treeKeys() : null;
    ['recs','inss','tasks','dismantles','maints'].forEach(function(col){
      var key = PULL_COL[col] || col;
      var apply = function(id, v){
        if (!STATE[key]) STATE[key] = {};

        if (v) CORE.applyDoc(key, id, v); else delete STATE[key][id];
      };

      if (tk){ var tq = treeQuery(col, tk); chunk30(tq.keys).forEach(function(k){ watch(col, apply, 500, [tq.fld, 'in', k], ['_at', '>', t0]); }); }
      else watch(col, apply, 500, ['_at', '>', t0]);
    });
  }
  if (rankOf(ROLE) >= rankOf('supervisor') || effRole(ROLE) === 'viewer'){
    watch('att', function(id, v){
      STATE.att = STATE.att || {};
      if (v) STATE.att[id] = v; else delete STATE.att[id];
      if (CUR === 'now') render(1);
    }, 400, ['day', dayKey(Date.now())]);
  }
  watch('teams', function(id, v){
    var i = -1;
    for (var k = 0; k < TEAMS.length; k++) if (TEAMS[k].id === id){ i = k; break; }
    if (!v){ if (i > -1) TEAMS.splice(i, 1); return; }
    var row = Object.assign({ id:id }, v);
    if (i > -1) TEAMS[i] = row; else TEAMS.push(row);
  }, 500);
  liveTick();
}
function liveTickStop(){
  if (PV.LIVE_TICK){ clearInterval(PV.LIVE_TICK); PV.LIVE_TICK = null; }
  if (PV.BADGE_TICK){ clearInterval(PV.BADGE_TICK); PV.BADGE_TICK = null; }
}
PV.BADGE_TICK = null;

var SYNC = { cycle:60, left:60, busy:false, pullLast:0, pullAsk:false, day:'' };

function pulseBadge(){
  var on = !!PULSE_UNSUB;
  return '<span class="hint" title="' + esc(t(on ? 'المزامنة الحيّة متصلة: التغييرات تصل في ثوانٍ — والسحب الدوري شبكة أمان' : 'المزامنة الحيّة غير متصلة — يُعتمَد على السحب الدوري')) + '" style="margin:0 4px">'
    + (on ? '\u26A1' : '\u23F1') + '</span>';
}
function syncCdSecs(){
  var ev = ((typeof pullScope === 'function') ? pullScope().every : 600000) * (typeof readSlowFactor === 'function' ? readSlowFactor() : 1);
  var left = Math.max(0, (SYNC.pullLast || 0) + ev - Date.now());
  return Math.ceil(left / 1000);
}
function syncCdTxt(){
  var tot = syncCdSecs(), h = Math.floor(tot / 3600), m = Math.floor((tot % 3600) / 60), s = tot % 60;
  var dg = (I18N[LANG] || I18N.ar).dig;
  return ((h ? String(h) + ':' : '') + String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0'))
    .replace(/\d/g, function(c){ return LANG === 'en' ? c : dg[+c]; });
}
function syncCycle(){
  SYNC.left = SYNC.cycle;
  if (SYNC.busy || !STATE.meta.online) return Promise.resolve(0);
  SYNC.busy = true;

  var pushed = CORE.flush().catch(function(){ return 0; });
  return pushed.then(function(){

  var kkEvery = (typeof KIOSK_ON !== 'undefined' && KIOSK_ON && CUR === 'mfu') ? 120000 : 0;
  var due = SYNC.pullAsk || (Date.now() - SYNC.pullLast >= (kkEvery || pullScope().every) * (typeof readSlowFactor === 'function' ? readSlowFactor() : 1));

    if (due) SYNC.pullLast = Date.now();

    var ask = SYNC.pullAsk || (Date.now() - (FB._staticAt || 0) >= 21600000);
    FB._staticFresh = !!(due && ask);
    return due ? (ask ? FB.pullStatic().catch(function(){ return 0; }).then(pullDelta) : pullDelta()) : 0;
  }).then(function(n){
    syncBadge();

    var fresh = !!n || !!FB._staticFresh; FB._staticFresh = false;

    var dk0 = dayKey(Date.now()); if (SYNC.day !== dk0){ if (SYNC.day) fresh = true; SYNC.day = dk0; }
    if (!fresh) return n;
    statBump();
    if (CUR === 'map' && typeof mapPaint === 'function') mapPaint();

    else if (n && PV.LIVE_WORK_PAGES.indexOf(CUR) > -1 && !document.querySelector('#content input:focus, #content textarea:focus')) render(1);
    return n;
  }).catch(function(e){ softErr('دورة المزامنة', e, ''); return 0; })
    .then(function(n){ SYNC.busy = false; SYNC.left = SYNC.cycle; return n; });
}
function liveTick(){

  liveTickStop();
  SYNC.left = SYNC.cycle;
  PV.LIVE_TICK = setInterval(function(){
    SYNC.left = Math.max(0, SYNC.left - 1);
    var cd = document.getElementById('syncCd');
    if (cd) cd.textContent = syncCdTxt();

    var pullDue = STATE.meta.online && FB.ready && syncCdSecs() === 0 && !SYNC.busy;
    if (SYNC.left === 0 || pullDue){
      if (STATE.meta.online && FB.ready) syncCycle();
      else SYNC.left = SYNC.cycle;
    }
  }, 1000);
  if (!PV.BADGE_TICK) PV.BADGE_TICK = setInterval(function(){
    try { syncBadge(); } catch (e){ softErr('شارة المزامنة', e, ''); }
  }, 30000);

  document.addEventListener('visibilitychange', function(){

    if (document.hidden){ syncOnHide(); return; }
    if (!STATE.meta.online || !FB.ready) return;
    if (Date.now() - (VIS_LAST || 0) < 60000) return;
    VIS_LAST = Date.now();
    syncCycle();
  });
}
var SOFT_ERRS = [], SOFT_SAID = {};

function logEventQuiet(msg){
  SOFT_ERRS.unshift({ at:Date.now(), where:'مصالحة', msg:String(msg).slice(0, 120) });
  if (SOFT_ERRS.length > 50) SOFT_ERRS.length = 50;
}
