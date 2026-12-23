function myUid(){
  if (STATE.meta.uid) return STATE.meta.uid;
  try {
    var u = FB.auth && FB.auth.currentUser;
    if (u && u.uid){ STATE.meta.uid = u.uid; return u.uid; }
  } catch (e){

    if (typeof softErr === 'function') softErr('قراءة المعرِّف', e, '');
  }
  return '';
}

function meInactive(){
  var u = STATE.users && STATE.users[myUid()];
  return !!(u && u.active === false);
}

function meActivatedCheck(){
  if (!meInactive() || !STATE.meta.online) return Promise.resolve(false);
  return myDocFetch(true).then(function(has){
    if (!has || meInactive()) return false;
    var back = permRelease(true);
    logEvent('فُعِّل الحساب — ' + (back ? nm(back) + ' وثيقةً عادت للرفع' : 'لا معزول'));
    toast(t('فُعِّل حسابك — يُرفَع عملُك الآن'));
    render(1); return true;
  });
}

var MYDOC = { at:0, has:null, err:'' };

function permRelease(now){
  var PZ = STATE.poison || [], back = 0;
  STATE.poison = PZ.filter(function(x){
    if (!/permission|insufficient|PERMISSION_DENIED/i.test(String(x.err || ''))) return true;
    CORE.dirty(x.kind, x.id, x.v); back++;
    return false;
  });

  SOFT_SAID = {};
  if (back) logEvent('عادت للرفع بعد إصلاح الصلاحية — ' + nm(back) + ' وثيقة');
  CORE.saveLocal();
  if (now !== false && STATE.meta.online)
    setTimeout(function(){ CORE._busy = false; CORE.flush(); }, 200);
  return back;
}

function myDocFetch(force){
  if (!myUid()) return Promise.resolve(null);

  if (!FB.ready || !FB.db){
    if (!STATE.meta.online){ MYDOC.err = 'offline'; return Promise.resolve(null); }
    return FB.init().then(function(ok){ return ok ? myDocFetch(true) : null; }).catch(function(){ return null; });
  }
  if (!force && Date.now() - MYDOC.at < 60000) return Promise.resolve(MYDOC.has);
  MYDOC.at = Date.now();
  return DB.col('users').doc(myUid()).get().then(function(doc){
    FB.readCount = (FB.readCount || 0) + doc.size;
    MYDOC.has = !!(doc && doc.exists);
    if (MYDOC.has){
      STATE.users = STATE.users || {};
      STATE.users[myUid()] = Object.assign({}, doc.data());
    }
    return MYDOC.has;
  }).catch(function(e){
    MYDOC.err = String(e && (e.message || e.code) || e).slice(0, 120);
    return null;
  });
}

PV.BK_STATE = { at:0, meta:null, drive:null, err:'' };

var BK_RAW = '';

function bkFetch(force){
  if (!force && Date.now() - PV.BK_STATE.at < 30 * 60 * 1000) return;
  PV.BK_STATE.at = Date.now();
  if (!BK_RAW || typeof fetch !== 'function' || !navigator.onLine) return;
  var got = 0;
  ['_meta.json','_drive.json'].forEach(function(f){
    fetch(BK_RAW + f + '?t=' + Date.now(), { cache:'no-store' }).then(function(r){ return r.ok ? r.json() : null; })
      .then(function(j){ if (f === '_meta.json') PV.BK_STATE.meta = j; else PV.BK_STATE.drive = j; got++; if (got === 2 && CUR === 'sys') render(1); })
      .catch(function(e){ PV.BK_STATE.err = String(e && e.message || e); });
  });
}

function contRes(){ return [['gh', 'GitHub — المستودع والأسرار'], ['fb', 'Firebase — القاعدة والحسابات'], ['nk', 'حساب نظام البطاقات (الجسر)'],
                ['bk', 'مفتاح النسخ الاحتياطي'], ['dec', 'قرارات الأوزان والسجل والاعتماد']]; }

function contLoad(){
  if (!FB.ready || !FB.db || (contLoad.at && Date.now() - contLoad.at < 60000)) return;
  contLoad.at = Date.now();
  DB.col('settings').doc('continuity').get().then(function(doc){ contLoad.d = (doc && doc.exists) ? doc.data() : {}; if (CUR === 'sys') render(1); })
    .catch(function(e){ softErr('الاستمرارية', e, ''); });
  if (!contLoad.dl && BK_RAW && typeof fetch === 'function'){
    contLoad.dl = { items:[] };
    fetch('docs/deadlines.json', { cache:'no-store' }).then(function(r){ return r.ok ? r.json() : null; })
      .then(function(j){ if (j && j.items) contLoad.dl = j; if (CUR === 'sys') render(1); }).catch(function(e2){ LS_ERR = e2; });
  }
}
