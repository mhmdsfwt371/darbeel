/* Boot guard (crash-loop breaker), language engine (Arabic/English/Urdu), number and date formatting per language, barcode scan of serials, screen wake-lock during forms, and the shared dictionary tail. */
var PV = {};

/* Where a host page blocks storage, the window itself carries what was typed across a reload, so opening another project keeps the session and its records. */
PV.TABX = null;
(function(){
  var mem = true; if (typeof window === 'undefined') return; try { window.localStorage.getItem('drb.t'); if (!window.drbMem) mem = false; } catch (e){ PV.TABX_ERR = e; }
  var m = {}, db = null; try { if (String(window.name).indexOf('drb1:') === 0){ var p = JSON.parse(window.name.slice(5)); m = p.ls || {}; db = p.db || null; } } catch (e2){ PV.TABX_ERR = e2; }
  if (mem){ var S = { getItem:function(k){ return Object.prototype.hasOwnProperty.call(m, k) ? m[k] : null; }, setItem:function(k, v){ m[k] = String(v); }, removeItem:function(k){ delete m[k]; }, clear:function(){ m = {}; }, key:function(i){ return Object.keys(m)[i] || null; }, get length(){ return Object.keys(m).length; } };
  try { Object.defineProperty(window, 'localStorage', { configurable:true, get:function(){ return S; } }); } catch (e3){ PV.TABX_ERR = e3; return; } }
  PV.TABX = { db:db, save:function(){ if (!mem && !LDB.noIdb) return; try { window.name = 'drb1:' + JSON.stringify({ ls:mem ? m : null, db:{ cols:LDB.cols, users:LDB.users } }); } catch (e4){ PV.TABX_ERR = e4; } } };
  window.addEventListener('pagehide', function(){ PV.TABX.save(); });
})();

(function(){
  var G = (typeof globalThis !== 'undefined') ? globalThis : this;
  try { Object.defineProperty(G, 'LS_ERR', { configurable:true, get:function(){ return lsErrNote.last || null; }, set:function(v){ lsErrNote.last = v; if (v) lsErrNote(v); } }); }
  catch (e){ G.LS_ERR = null; }
})();
function lsErrWhere(e){
  var st = String((e && e.stack) || ''), m = /\n\s*at (?:new )?([A-Za-z_$][\w$.]*) /.exec(st) || /^([A-Za-z_$][\w$]*)@/m.exec(st);
  return m ? m[1].replace(/^Object\./, '') : 'catch';
}
function lsErrNote(e){
  if (lsErrNote.busy) return; lsErrNote.busy = true;
  try {
    var N = lsErrNote.n || (lsErrNote.n = { total:0, by:{}, since:Date.now() }), w = lsErrWhere(e);
    N.total++; N.by[w] = (N.by[w] || 0) + 1;
    var lastAt = (lsErrNote.at || (lsErrNote.at = {}))[w] || 0;
    if (Date.now() - lastAt > 60000 && typeof softErr === 'function' && typeof SOFT_ERRS !== 'undefined' && SOFT_ERRS){ lsErrNote.at[w] = Date.now(); softErr('مبتلَع: ' + w, e); }
  } catch (e2){  }
  lsErrNote.busy = false;
}

'use strict';

var BOOT_GUARD = (function(){
  var g = { crashes:0, prev:null };
  try { g.prev = JSON.parse(lsGet('drb14.boot') || 'null'); } catch (e){ LS_ERR = e; }
  var p = g.prev;
  g.crashes = (p && p.ok === false && Date.now() - (p.at || 0) < 120000) ? (p.n || 0) + 1 : 0;
  lsSet('drb14.boot', JSON.stringify({ at:Date.now(), ok:false, n:g.crashes, stage:'start' }));
  return g;
})();
function bootStage(st){ var p = null; try { p = JSON.parse(lsGet('drb14.boot') || '{}'); } catch (e){ LS_ERR = e; return; } if (!p || p.ok) return; p.stage = st; p.page = (typeof CUR === 'string') ? CUR : ''; lsSet('drb14.boot', JSON.stringify(p)); }
function bootOk(why){ lsSet('drb14.boot', JSON.stringify({ at:Date.now(), ok:true, n:0, stage:why || 'ok' })); }
setTimeout(function(){ bootOk('alive'); }, 20000);
try { if (lsGet('drb14.sideoff') === '1' && document.body) document.body.classList.add('side-off'); } catch (e){ LS_ERR = e; }
if (typeof window !== 'undefined' && window.addEventListener) window.addEventListener('popstate', function(){ if (typeof SVQ !== 'undefined' && SVQ.id){ SVQ = { id:'', key:'', tmp:null }; try { render(1); } catch (e){ LS_ERR = e; } } });
if (typeof window !== 'undefined' && window.addEventListener) window.addEventListener('pagehide', function(){ bootOk('closed'); });

var I18N = {
  ar:{ name:'العربية', dir:'rtl', dig:'٠١٢٣٤٥٦٧٨٩' },
  en:{ name:'English', dir:'ltr', dig:'0123456789' },
  ur:{ name:'اردو',    dir:'rtl', dig:'۰۱۲۳۴۵۶۷۸۹' }
};

var D = { en:{}, ur:{} }, D2 = { en:{}, ur:{} };

function drbChunkState(){ return drbChunkReady.s || (drbChunkReady.s = { ready:false, replay:null, at:0 }); }
function drbChunkReady(){
  var st = drbChunkState(); st.ready = true; st.at = Date.now();
  var el = st.replay; st.replay = null;

  try { if (st.waiting && typeof render === 'function'){ st.waiting = ''; render(1); } } catch (e){ LS_ERR = e; }
  if (el && el.isConnected){ try { el.click(); } catch (e2){ LS_ERR = e2; } }

  try { if (typeof whatsNewMaybe === 'function' && whatsNewMaybe.pending){ whatsNewMaybe.pending = false; if (whatsNewMaybe() && typeof render === 'function') render(1); } } catch (e3){ LS_ERR = e3; }
}
var I18N_FILE = 'i18n/dict-dd0ca15e2c.js', I18N_STATE = 0, I18N_WAIT = [];
function i18nLoad(){
  if (I18N_STATE || typeof document === 'undefined') return;
  if (typeof window !== 'undefined' && window.__DRB_DICT_SRC){ try { I18N_STATE = 1; (0, eval)(window.__DRB_DICT_SRC); if (I18N_STATE !== 2) i18nReady(); return; } catch (e){ LS_ERR = e; } }
  I18N_STATE = 1;
  var sc = document.createElement('script'); sc.src = I18N_FILE; sc.async = true;
  sc.onload = function(){ if (I18N_STATE !== 2) i18nReady(); };
  sc.onerror = function(){ I18N_STATE = 3; i18nFlush(); try { toast(t('تعذّر تحميل الترجمة — تحقّق من الشبكة')); } catch (e){ LS_ERR = e; } };
  document.head.appendChild(sc);
}

function i18nThen(fn){
  if (LANG === 'ar' || I18N_STATE === 2 || I18N_STATE === 3){ fn(); return; }
  I18N_WAIT.push(fn); i18nLoad();
  setTimeout(i18nFlush, 2500);
}
function i18nFlush(){ var q = I18N_WAIT; I18N_WAIT = []; q.forEach(function(f){ try { f(); } catch (e){ LS_ERR = e; } }); }

function i18nReady(){
  I18N_STATE = 2;
  i18nFlush();
  try { if (typeof shellLang === 'function') shellLang(); if (typeof langSync === 'function') langSync(); } catch (e){ LS_ERR = e; }
  try { if (typeof render === 'function' && !document.getElementById('login')) render(1); } catch (e){ LS_ERR = e; }
}

var LANG = 'ar';

PV.TASHKEEL_RE = /[\u064B-\u0652\u0670]/g;
function noTashkeel(){ if (noTashkeel.force != null) return noTashkeel.force; var c = noTashkeel.c; if (c == null){ var ua = (typeof navigator === 'object' && navigator.userAgent) || ''; c = noTashkeel.c = !/jsdom/i.test(ua) && !(typeof navigator === 'object' && navigator.webdriver); } return c; }
function t(s){
  if (PV.GSAY && PV.GSAY[s] !== undefined) s = PV.GSAY[s];
  if (LANG === 'ar'){ s = (typeof s === 'string' && noTashkeel()) ? s.replace(PV.TASHKEEL_RE, '') : s; return PV.SAY ? prjSay(s) : s; }
  if (I18N_STATE !== 2) i18nLoad();
  var d = D[LANG] || {}, v = (d[s] != null) ? d[s] : s;
  return PV.SAY ? prjSay(v) : v;
}

function i18nDomPass(root){
  if (PV.CHIP_L !== LANG && typeof prjChip === 'function'){ PV.CHIP_L = LANG; prjChip(); }
  if (LANG === 'ar' || typeof document !== 'object') return 0;
  var d = D[LANG] || {}, n = 0, seen = 0;
  if (!Object.keys(d).length) return 0;
  root = root || document.body; if (!root) return 0;
  var tr = function(s){
    var k = String(s).trim(); if (!k || !/[\u0600-\u06FF]/.test(k)) return null; if (k.length > 400){ var q0 = k.length < 4000 ? termSay(s) : s; return q0 !== s ? q0 : null; }
    if (PV.GSAY && PV.GSAY[k] !== undefined) return s.replace(k, t(k)); if (d[k] != null) return s.replace(k, PV.SAY ? prjSay(d[k]) : d[k]);
    var m = /^(.+?)(\s*[\u2014:]\s*)([\d\u0660-\u0669\u06F0-\u06F9,\u066C.\/\u066A%\s]+)$/.exec(k);
    if (m && d[m[1]] != null) return s.replace(k, (PV.SAY ? prjSay(d[m[1]]) : d[m[1]]) + m[2] + m[3]);
    var k2 = k.replace(PV.TASHKEEL_RE, ''); if (k2 !== k && d[k2] != null) return s.replace(k, PV.SAY ? prjSay(d[k2]) : d[k2]); var q = termSay(s); return q !== s ? q : null;
  };
  PV.I18N_TR = tr; if (root === 1) return 0;
  try {
    var tw = document.createTreeWalker(root, 4), nd;
    while ((nd = tw.nextNode()) && seen < 40000){
      seen++;
      var p = nd.parentNode; if (p && /^(SCRIPT|STYLE|TEXTAREA)$/.test(p.nodeName)) continue;
      var r = tr(nd.nodeValue); if (r != null && r !== nd.nodeValue){ nd.nodeValue = r; n++; }

      if (LANG === 'en'){ var v2 = nd.nodeValue;
        if (/[\u060C\u061B\u061F\u0660-\u0669]|\u201C\s*[^\u201D\u00BB]{1,60}\u00BB/.test(v2) && !/[\u0621-\u064A\u0671-\u06D3]/.test(v2)){
          var v3 = v2.replace(/\u060C/g, ',').replace(/\u061B/g, ';').replace(/\u061F/g, '?').replace(/[\u0660-\u0669]/g, function(c){ return String(c.charCodeAt(0) - 0x0660); })
                     .replace(/\u201C\s*([^\u201D\u00BB]{1,60}?)\u00BB/g, '\u00AB$1\u00BB');
          if (v3 !== v2){ nd.nodeValue = v3; n++; } } }
    }
    var els = root.querySelectorAll('[placeholder],[title],[aria-label]');
    for (var i = 0; i < els.length && i < 4000; i++){
      for (var j = 0; j < 3; j++){ var at = ['placeholder', 'title', 'aria-label'][j], v = els[i].getAttribute(at);
        if (v){ var r2 = tr(v); if (r2 != null && r2 !== v){ els[i].setAttribute(at, r2); n++; }
          else if (LANG === 'en' && /[\u060C\u0660-\u0669]/.test(v) && !/[\u0621-\u064A\u0671-\u06D3]/.test(v)){ els[i].setAttribute(at, v.replace(/\u060C/g, ',').replace(/[\u0660-\u0669]/g, function(c){ return String(c.charCodeAt(0) - 0x0660); })); n++; } } }
    }
  } catch (e){ LS_ERR = e; }
  return n;
}

function locOf(){ return LANG === 'ar' ? 'ar-EG' : (LANG === 'ur' ? 'ur-PK' : 'en-GB'); }
/* A bare day (2027-03-01, or a whole day in milliseconds) is that day everywhere; a moment is shown on the project's clock. */
function fmtIn(v, o, m){ try { var day = (typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v)) || (typeof v === 'number' && v % 864e5 === 0), d = new Date(v); return d[m](locOf(), day && m === 'toLocaleDateString' ? Object.assign({}, o || {}, { timeZone:'UTC' }) : tzOpt(o)); } catch (e){ return String(v); } }
function fmtDate(v, o){ return fmtIn(v, o, 'toLocaleDateString'); }
function fmtTime(v, o){ return fmtIn(v, o || { hour:'2-digit', minute:'2-digit' }, 'toLocaleTimeString'); }
function fmtDT(v){ return fmtIn(v, null, 'toLocaleString'); }
function fmtDT2(v, o){ return fmtIn(v, o, 'toLocaleString'); }
PV.NM_CACHE = {}; PV.NM_N = 0;
function nm(v){
  var cacheable = (typeof v === 'number') && isFinite(v) && Math.floor(v) === v && Math.abs(v) < 1e7, ck = cacheable ? (LANG + ':' + v) : '';
  if (cacheable){ var hit = PV.NM_CACHE[ck]; if (hit !== undefined) return hit; }
  var s = String(v), dg = (I18N[LANG] || I18N.ar).dig;
  if (LANG === 'ar' || LANG === 'ur'){
    s = Number(v).toLocaleString('ar-EG');
    if (LANG === 'ur') s = s.replace(/[٠-٩]/g, function(c){ return dg['٠١٢٣٤٥٦٧٨٩'.indexOf(c)]; });
  } else s = Number(v).toLocaleString('en-US');
  if (cacheable){ if (PV.NM_N > 20000){ PV.NM_CACHE = {}; PV.NM_N = 0; } PV.NM_CACHE[ck] = s; PV.NM_N++; }
  return s;
}

function shellLang(){

  var sw = document.getElementById('sideWho');
  if (sw) sw.textContent = dispName(STATE.meta.name || '');
  document.querySelectorAll('[data-i18n]').forEach(function(el){
    el.textContent = t(el.getAttribute('data-i18n'));
  });
  document.querySelectorAll('[data-i18n-title]').forEach(function(el){
    el.setAttribute('title', t(el.getAttribute('data-i18n-title')));
  });
  document.querySelectorAll('[data-i18n-aria]').forEach(function(el){
    el.setAttribute('aria-label', t(el.getAttribute('data-i18n-aria')));
  });
}

function verShow(v){
  var s = String(v || '').replace(/^V/i, '');
  if (LANG === 'en') return s;
  var dg = (I18N[LANG] || I18N.ar).dig || '٠١٢٣٤٥٦٧٨٩';
  return s.replace(/\d/g, function(c){ return dg[+c]; }).replace(/\./g, '\u066B');
}
function verTagSync(){
  var b = document.querySelector('.ver-tag'); if (!b) return;
  if (!b.getAttribute('data-v')){ var m = /V\d+\.\d+/.exec(b.textContent || ''); if (m) b.setAttribute('data-v', m[0]); }
  var v = b.getAttribute('data-v'); if (v) b.textContent = t('نسخة') + ' ' + verShow(v);
}

function langFix(h){
  if (LANG !== 'en' || !h || !/[\u0660-\u066C]/.test(h)) return h;
  return h.replace(/>[^<]+</g, function(seg){
    if (/[\u0621-\u064A]/.test(seg)) return seg;
    return seg.replace(/[\u0660-\u0669]/g, function(c){ return String.fromCharCode(c.charCodeAt(0) - 0x0660 + 48); })
              .replace(/\u066A/g, '%').replace(/\u066B/g, '.').replace(/\u066C/g, ',');
  });
}
function langSync(){
  try { verTagSync(); } catch (eV){ LS_ERR = eV; }
  var sel = document.getElementById('langSel');
  if (sel && sel.value !== LANG) sel.value = LANG;
  var lt = document.getElementById('langTop');
  if (lt) lt.textContent = { ar:'ع', en:'EN', ur:'اُر' }[LANG] || 'ع';

  document.querySelectorAll('[data-setlang]').forEach(function(b){
    var on = b.getAttribute('data-setlang') === LANG;
    b.classList.toggle('on', on);
    b.setAttribute('aria-current', on ? 'true' : 'false');
  });

  document.querySelectorAll('#lgLangs [data-l]').forEach(function(b){
    b.classList.toggle('on', b.getAttribute('data-l') === LANG);
  });
}
function setLang(l){
  if (!I18N[l]) return;
  LANG = l;
  document.documentElement.lang = l;
  document.documentElement.dir  = I18N[l].dir;
  document.body.setAttribute('data-lang', l);
  lsSet('drb14.lang', l);
  render();
  shellLang();
  langSync();

  if (document.getElementById('login') && document.getElementById('lgGo')) i18nThen(function(){
    var u = (document.getElementById('lgU') || {}).value || '', cv = document.getElementById('loginCv');
    try { if (cv && cv.__stop) cv.__stop(); } catch (e){ LS_ERR = e; }
    loginPaint();
    var u2 = document.getElementById('lgU'); if (u2 && u) u2.value = u;
  });
}

var SCAN = { on:false, key:'', stream:null, timer:0, ok:false };
function scanSupported(){
  return !!(typeof window === 'object' && window.BarcodeDetector && typeof navigator === 'object' && navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
}
function scanFormats(){
  if (!scanSupported()) return Promise.resolve([]);
  try { return window.BarcodeDetector.getSupportedFormats().then(function(f){ return (f || []).filter(function(x){ return /qr|code_128|code_39|ean|data_matrix|upc/.test(x); }); }).catch(function(){ return []; }); }
  catch (e){ return Promise.resolve([]); }
}
function scanCheck(){
  if (SCAN.ok || SCAN.checked) return;
  SCAN.checked = true;
  scanFormats().then(function(f){ SCAN.ok = f.length > 0; SCAN.formats = f; if (SCAN.ok && CUR === 'forms') render(1); });
}
function scanBtn(key){
  if (!SCAN.ok) return '';
  return btn('\u{1F4F7}', 'btn-quiet btn-sm', ' data-scan="' + esc(key) + '" aria-label="' + esc(t('امسح الرقم بالكاميرا')) + '" title="' + esc(t('امسح الرقم بالكاميرا')) + '"');
}

function serialOwner(sn, exceptId){
  var v = String(sn || '').trim(); if (!v) return '';
  var I = STATE.inss || {}, hit = '';
  Object.keys(I).forEach(function(id){ if (hit || id === exceptId) return; var r = I[id]; Object.keys((r && r.serials) || {}).forEach(function(k){ if (String(r.serials[k] || '').trim() === v) hit = id; }); });
  return hit;
}

function scanSheet(){
  if (!SCAN.on) return '';
  return '<div class="pop-wrap" style="position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.7);z-index:96">'
    + '<div class="pop" style="width:min(520px,94vw)"><div class="pop-head"><div><h3>' + esc(t('امسح الرقم بالكاميرا')) + '</h3><p class="hint" style="margin:2px 0 0">' + esc(t('وجّه الكاميرا إلى ملصق الجهاز — يُملأ الحقل وحدَه')) + '</p></div>'
    + btn('\u2715', 'btn-quiet btn-sm', ' data-scanx="0" aria-label="' + esc(t('إغلاق')) + '"') + '</div>'
    + '<div class="pop-body"><video id="scanVideo" playsinline muted style="width:100%;max-height:60vh;background:#000;border-radius:10px"></video></div></div></div>';
}

var WAKE = { lock:null, t:0, at:0 }; PV.WAKE_PAGES = { svForm:1, insForm:1, maintForm:1, disForm:1, opsForm:1 };
function wakeWanted(){ var tab = (typeof TABS === 'object' && TABS[CUR] && typeof tabCur === 'function') ? tabCur(CUR) : ''; return !!PV.WAKE_PAGES[CUR] || !!PV.WAKE_PAGES[tab]; }
function wakeAcquire(){
  var nav = (typeof navigator === 'object') ? navigator : null;
  if (!nav || !nav.wakeLock || typeof nav.wakeLock.request !== 'function') return Promise.resolve(false);
  if (WAKE.lock && !WAKE.lock.released) return Promise.resolve(true);
  return nav.wakeLock.request('screen').then(function(l){ WAKE.lock = l; WAKE.at = Date.now(); wakeIdleArm(); return true; }).catch(function(){ return false; });
}
function wakeRelease(){
  if (WAKE.t){ clearTimeout(WAKE.t); WAKE.t = 0; }
  var l = WAKE.lock; WAKE.lock = null;
  if (l && typeof l.release === 'function'){ try { var p = l.release(); if (p && p.catch) p.catch(function(){}); } catch (e){ LS_ERR = e; } }
}
function wakeIdleArm(){
  if (WAKE.t) clearTimeout(WAKE.t);
  WAKE.t = setTimeout(function(){ WAKE.t = 0; wakeRelease(); }, 600000);
}
function wakeSync(){
  if (wakeWanted() && (typeof document !== 'object' || !document.hidden)) wakeAcquire(); else wakeRelease();
}
if (typeof document === 'object'){
  document.addEventListener('keydown', function(e){
    var tg = e.target || {};
    if (tg.id === 'navQ' && e.key === 'Enter'){ var f = document.querySelector('#nav a[data-p]'); if (f){ e.preventDefault(); f.click(); } return; }
    if (e.key === '/' && !/^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName || '') && !tg.isContentEditable){ var q = document.getElementById('navQ'); if (q){ e.preventDefault(); document.body.classList.add('nav-open'); q.focus(); } }
  });
  document.addEventListener('visibilitychange', function(){ wakeSync(); }, { passive:true });

  document.addEventListener('visibilitychange', function(){ if (document.hidden && typeof SVD === 'object' && SVD.dirty) svDraftSave(); }, { passive:true });
  window.addEventListener('pagehide', function(){ if (typeof SVD === 'object' && SVD.dirty) svDraftSave(); });
  ['pointerdown', 'keydown', 'touchstart'].forEach(function(ev){ document.addEventListener(ev, function(){ if (WAKE.lock && !WAKE.lock.released) wakeIdleArm(); else if (wakeWanted()) wakeAcquire(); }, { passive:true }); });
}

var SUN_ON = false;
function sunSet(on){
  SUN_ON = !!on;
  try { lsSet('drb14.sun', SUN_ON ? '1' : '0'); } catch (e){ LS_ERR = e; }
  sunApply();
}
function sunApply(){
  var on = SUN_ON && !(typeof KIOSK_ON !== 'undefined' && KIOSK_ON);
  if (on) document.documentElement.setAttribute('data-sun', '1'); else document.documentElement.removeAttribute('data-sun');
  try { themeIcon(); } catch (e){ LS_ERR = e; }
  try { if (typeof mapPaint === 'function' && MAP) mapPaint(); } catch (e){ LS_ERR = e; }
}

function themeIcon(){
  var b2 = document.getElementById('themeTop'); if (!b2) return;
  var sun = typeof SUN_ON !== 'undefined' && SUN_ON, lt = document.documentElement.getAttribute('data-theme') === 'light';
  b2.textContent = sun ? '\u{1F506}' : (lt ? '\u2600' : '\u263D');
  b2.classList.toggle('on', !!sun);
}
function setTheme(m){
  document.documentElement.setAttribute('data-theme', m);
  lsSet('drb14.theme', m);
  var b = document.getElementById('themeBtn');
  if (b) b.textContent = (m === 'dark') ? '\u2600' : '\u263D';
  themeIcon();
  try{ if (typeof mapTheme === 'function') mapTheme(); }catch(e){}
}
