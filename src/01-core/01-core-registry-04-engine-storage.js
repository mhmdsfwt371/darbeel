/* Local-first storage engine: IndexedDB/localStorage persistence, resilience when the local store fails, and the save banner when data is at risk. */
PV.FB_CFG = { apiKey:'', authDomain:'', projectId:'', storageBucket:'', messagingSenderId:'', appId:'' };   /* empty = the local database of 04b-local-db.js */
PV.NET_ALLOW = [];   /* hosts this copy may talk to; empty = none. Map tiles are images and follow the page policy */
(function(){
  if (typeof window === 'undefined' || typeof window.fetch !== 'function' || window.fetch.gated) return;
  var raw = window.fetch, own = function(u){ try { var x = new URL(String((u && u.url) || u), location.href); return !/^https?:$/.test(x.protocol) || x.origin === location.origin || PV.NET_ALLOW.indexOf(x.host) > -1; } catch (e){ return true; } };
  window.fetch = function(u, o){ return own(u) ? raw.apply(window, arguments) : Promise.reject(new TypeError('offline copy: ' + String((u && u.url) || u).split('?')[0])); };
  window.fetch.gated = true;
})();

PV.IDB_NAME = prjKey('darbeel-v14'); PV.IDB_STORE = 'kv'; var _idb = null, _mem = null;

PV.IDB_LOG_ERR = null; PV.IDB_TIMEOUT = (typeof window === 'object' && +window.DRB_IDB_TIMEOUT) || 4000; PV.IDB_BACKOFF = (typeof window === 'object' && Array.isArray(window.DRB_IDB_BACKOFF)) ? window.DRB_IDB_BACKOFF : [1000, 3000, 10000, 30000, 60000]; PV.IDB_TRY = 0; var IDB_RETRY_T = 0, IDB_BAD = false; PV.IDB_PENDING = null;

PV.IDB_WHY = '';
function idbWhyText(w){
  w = String(w || '');
  if (/connection to indexed database server lost|connection is closing|closing|InvalidStateError|UnknownError/i.test(w)) return 'انقطع اتصال المتصفّح بمخزنه بعد رجوع التطبيق من الخلفية (عيب معروف في آيفون) — يُعاد فتحُه تلقائيًّا.';
  if (/quota|full|space/i.test(w)) return 'مساحة الجهاز أو المتصفّح ممتلئة — فرّغ مساحةً ثم أعد فتح التطبيق.';
  if (/security|not allowed|denied|private/i.test(w)) return 'المتصفّح يمنع الحفظ (تصفّح خاص أو إعدادات خصوصية) — افتح التطبيق في سفاري أو كروم العادي أو من أيقونة الشاشة الرئيسية.';
  if (/timeout/i.test(w)) return 'المتصفّح تأخّر في فتح المخزن — يُعاد المحاولة تلقائيًّا؛ وإن بقيت فأعد فتح التطبيق.';
  return 'السبب غير معروف — أعد فتح التطبيق، وإن بقيت فأرسل «نسخ التشخيص» من «حسابي».';
}

function idbAtRisk(){
  if (!IDB_BAD) return false;
  if (!STATE.meta || !STATE.meta.online) return true;
  var now = Date.now();
  return (STATE.queue || []).some(function(q){ return now - (q.at || 0) > 8000; });
}
function idbBannerUpdate(){
  if (typeof document !== 'object' || !document.body) return;
  var ib = document.getElementById('idbBanner');
  if (idbAtRisk()){
    if (!ib){ ib = document.createElement('div'); ib.id = 'idbBanner'; ib.setAttribute('role', 'alert'); document.body.insertBefore(ib, document.body.firstChild); }

    if (!ib){ ib = document.createElement('div'); ib.id = 'idbBanner'; ib.setAttribute('role', 'alert'); document.body.insertBefore(ib, document.body.firstChild); }
    var ibN = (CORE && CORE.pending) ? CORE.pending() : 0;
    ib.innerHTML = '\u26A0 ' + esc(t('الحفظ المحلي على هذا الجهاز لا يعمل: زامن الآن ولا تغلق التطبيق حتى يُرفَع عملُك.'))
      + '<div style="font-weight:600;font-size:13px;margin-top:4px">' + esc(t('السبب')) + ': ' + esc(t(idbWhyText(PV.IDB_WHY))) + ' ' + esc(t('وعملُك يُرفَع تلقائيًّا لحظة حفظه ما دامت الشبكة.')) + '</div>'
      + ' <button type="button" class="ib-sync" data-pull="1">' + esc(t('زامن الآن')) + ' <span id="idbBannerN">' + (ibN ? '(' + nm(ibN) + ' ' + esc(t('بانتظار الرفع')) + ')' : '') + '</span></button>'
      + ' <button type="button" class="ib-sync" data-idbretry="1">\u21BB ' + esc(t('أعد المحاولة')) + '</button>';
  } else if (ib){ ib.parentNode.removeChild(ib); }
}
PV.IDB_WATCH_T = 0;
function idbWatchStart(){
  if (PV.IDB_WATCH_T || typeof setInterval !== 'function') return;
  PV.IDB_WATCH_T = setInterval(function(){
    if (!IDB_BAD){ idbBannerUpdate(); return; }
    try { if (STATE.meta.online && FB.ready && CORE.pending() > 0) CORE.flush(); } catch (e){ LS_ERR = e; }
    idbBannerUpdate();
  }, 10000);
}
function idbTellBad(on, why){
  if (on) PV.IDB_WHY = String(why || PV.IDB_WHY || '');
  if (on) idbWatchStart();
  if (IDB_BAD === on) return;
  IDB_BAD = on;
  try { boxNote('idb', on ? 'bad:' + String(why || '').slice(0, 30) : 'ok'); } catch (e){ PV.BOX_ERR = e; }
  try { if (typeof logEvent === 'function') logEvent(on ? 'الحفظ المحلي لا يعمل — ' + String(why || '').slice(0, 40) : 'عاد الحفظ المحلي', ''); } catch (e){ PV.IDB_LOG_ERR = e; }
  try { if (typeof render === 'function') render(1); } catch (e){ PV.IDB_LOG_ERR = e; }
}
function idbAdopt(db){
  _idb = db;
  if (IDB_RETRY_T){ clearTimeout(IDB_RETRY_T); IDB_RETRY_T = 0; }
  PV.IDB_TRY = 0;

  if (_mem && _mem.size){
    var pairs = []; _mem.forEach(function(v, k){ pairs.push([k, v]); });
    try {
      var tx = db.transaction(PV.IDB_STORE, 'readwrite'), st = tx.objectStore(PV.IDB_STORE);
      pairs.forEach(function(p){ st.put(p[1], p[0]); });
      tx.oncomplete = function(){ _mem = null; idbTellBad(false); };
      tx.onerror = function(){ idbTellBad(true, tx.error && tx.error.message); };
    } catch (e){ idbTellBad(true, e && e.message); return; }
  } else { _mem = null; idbTellBad(false); }
}
function idbDrop(){
  if (_idb){ try { _idb.close(); } catch (e){ PV.IDB_LOG_ERR = e; } _idb = null; }
  idbRetryLater();
}
function idbRetryNow(){
  PV.IDB_TRY = 0;
  if (IDB_RETRY_T){ clearTimeout(IDB_RETRY_T); IDB_RETRY_T = 0; }
  if (_idb){ try { _idb.close(); } catch (e){ PV.IDB_LOG_ERR = e; } _idb = null; }
  return idbStart().catch(function(){ return null; });
}

if (typeof document === 'object') document.addEventListener('visibilitychange', function(){ if (!document.hidden && IDB_BAD && typeof indexedDB !== 'undefined') idbRetryNow(); });
function idbRetryLater(){
  if (IDB_RETRY_T) return;
  var wait = PV.IDB_BACKOFF[Math.min(PV.IDB_TRY, PV.IDB_BACKOFF.length - 1)]; PV.IDB_TRY++;
  IDB_RETRY_T = setTimeout(function(){ IDB_RETRY_T = 0; idbStart().catch(function(){}); }, wait);
}

function idbStart(){
  if (PV.IDB_PENDING) return PV.IDB_PENDING;
  PV.IDB_PENDING = new Promise(function(res, rej){
    var q;
    var fail = function(e){
      PV.IDB_PENDING = null;
      if (!_mem) _mem = new Map();
      idbTellBad(true, e && e.message); idbRetryLater(); rej(e);
    };

    if (typeof indexedDB === 'undefined'){ PV.IDB_PENDING = null; if (!_mem) _mem = new Map(); rej(new Error('no-idb')); return; }
    try { q = indexedDB.open(PV.IDB_NAME, 1); } catch (e){ fail(e); return; }
    q.onupgradeneeded = function(){ q.result.createObjectStore(PV.IDB_STORE); };
    q.onsuccess = function(){ PV.IDB_PENDING = null; idbAdopt(q.result); res(_idb); };
    q.onerror = function(){ fail(q.error || new Error('idb-error')); };
  });
  return PV.IDB_PENDING;
}
function idbOpen(){
  if (_idb) return Promise.resolve(_idb);
  if (typeof indexedDB === 'undefined'){ if (!_mem) _mem = new Map(); return Promise.reject(new Error('no-idb')); }

  if ((PV.IDB_PENDING && _mem) || IDB_RETRY_T) return Promise.reject(new Error('mem-mode'));
  var p = idbStart();
  return new Promise(function(res, rej){
    var done = false;
    var t = setTimeout(function(){
      if (done) return; done = true;
      if (!_mem) _mem = new Map();
      idbTellBad(true, 'idb-timeout'); rej(new Error('idb-timeout'));
    }, PV.IDB_TIMEOUT);
    p.then(function(db){ clearTimeout(t); if (!done){ done = true; res(db); } },
           function(e){ clearTimeout(t); if (!done){ done = true; rej(e); } });
  });
}
function idbUnsynced(){ return !!(_mem && _mem.size) || (STATE && STATE.queue && STATE.queue.length > 0); }

function idbGet(k){
  return idbOpen().then(function(db){
    return new Promise(function(res, rej){
      var r = db.transaction(PV.IDB_STORE, 'readonly').objectStore(PV.IDB_STORE).get(k);
      r.onsuccess = function(){ res(r.result); };
      r.onerror   = function(){ rej(r.error); };
    });
  }).catch(function(e){

    if (e && /closing|closed|lost|InvalidStateError|UnknownError|internal error/i.test(String(e.name || '') + ' ' + String(e.message || '')) && _idb) idbDrop();
    return _mem ? _mem.get(k) : undefined;
  });
}

function idbSet(k, v){
  if (typeof PV === 'object' && (PV.VIEW_AS || PV.WIPING)) return Promise.resolve();   /* nothing is written back while the device is being cleared */
  return idbOpen().then(function(db){
    return new Promise(function(res, rej){
      var tx = db.transaction(PV.IDB_STORE, 'readwrite');
      tx.objectStore(PV.IDB_STORE).put(v, k);
      tx.oncomplete = function(){ res(true); };
      tx.onerror    = function(){ rej(tx.error); };
    });
  }).catch(function(e){
    if (!_mem) _mem = new Map();
    _mem.set(k, v);
    if (typeof indexedDB !== 'undefined'){
      idbTellBad(true, e && e.message);

      idbDrop();
    }
    return false;
  });
}

var STATE = {
  sites:   [],
  recs:    {},
  inss:    {},
  tasks:   {},
  moves:   [],
  buys:    {},
  bonus:   {},
  workReqs:{},
  diss:{},
  maints:{},
  steps:[],
  photos:{},
  pending:{},
  provision:{},
  att:{},
  presence:{},
  events:  [],
  users:   {},
  cfg:     {},
  queue:   [],
  meta:    { lastSync:0, uid:'', role:'', name:'', online:false }
};

var QUEUE_CAP = 2000; PV._saveT = 0;
