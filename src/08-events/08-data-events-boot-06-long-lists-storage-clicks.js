/* Long lists (100 first then 'show more'), persistent storage request, table and window clicks. */
var MORE_SHOWN = {}; PV.MORE_FIRST = 100; PV.MORE_STEP = 200; var MORE_CUT = 0;
function moreKey(){ return CUR + ':' + ((typeof PTAB === 'object' && PTAB && PTAB[CUR]) || ''); }

function capList(L, base){
  if (PG_Q) return L.slice(0, 5000);
  var n = Math.min(base || PV.MORE_FIRST, PV.MORE_FIRST) + (MORE_SHOWN[moreKey()] || 0);
  if (L.length > n){ MORE_CUT += L.length - n; return L.slice(0, n); }
  return L;
}
function moreHtml(){
  if (!MORE_CUT) return '';
  return '<div style="padding:10px 16px 18px;text-align:center">' + btn('\u2B07 ' + t('اعرض المزيد') + ' (' + nm(Math.min(PV.MORE_STEP, MORE_CUT)) + ' ' + t('من') + ' ' + nm(MORE_CUT) + ')', 'btn-secondary btn-sm', ' data-morek="1"') + '</div>';
}
function render(force){
  if (typeof roleScopeApply === 'function') roleScopeApply();
  DB.open();

  var keep = renderKeepGrab();
  try { return render0(force); } finally { DB.memoReset(); renderKeepPut(keep); if (typeof i18nDomPass === 'function') i18nDomPass(); a11yFieldNames(); }
}

function a11yFieldNames(){
  try {
    var root = document.querySelector('main.shell') || document.body;
    var els = root.querySelectorAll('select:not([aria-label]):not([title]), input:not([type=hidden]):not([aria-label]):not([title]):not([placeholder]), textarea:not([aria-label]):not([title]):not([placeholder])');
    for (var i = 0; i < els.length && i < 600; i++){
      var el = els[i];
      if ((el.id && document.querySelector('label[for="' + el.id + '"]')) || el.closest('label')) continue;
      var txt = '', pv = el.previousElementSibling;
      if (pv && !/^(SELECT|INPUT|TEXTAREA|BUTTON)$/.test(pv.tagName)) txt = pv.textContent;
      if (!txt && el.parentElement){ var lb = el.parentElement.querySelector('label, .k, .hint, b, strong'); if (lb && lb !== el && !lb.contains(el)) txt = lb.textContent; }
      if (!txt && el.tagName === 'SELECT' && el.options && el.options[0]) txt = el.options[0].textContent;
      if (!txt && el.name) txt = el.name;
      txt = String(txt || '').replace(/\s+/g, ' ').trim().slice(0, 60);
      if (txt) el.setAttribute('aria-label', txt);
    }
  } catch (e){ LS_ERR = e; }
}
function renderKeepGrab(){
  try {
    var ae = document.activeElement; if (!ae) return null;
    var tg = ae.tagName; if (tg !== 'INPUT' && tg !== 'TEXTAREA') return null;
    if (/^(file|checkbox|radio|button|submit|range|color)$/.test(String(ae.type || ''))) return null;
    var sel = '';
    if (ae.id) sel = /^[A-Za-z][\w-]*$/.test(ae.id) ? '#' + ae.id : '[id="' + String(ae.id).replace(/"/g, '\\"') + '"]';
    else { for (var i = 0; i < ae.attributes.length; i++){ var a = ae.attributes[i]; if (/^data-/.test(a.name)){ sel = tg.toLowerCase() + '[' + a.name + '="' + String(a.value).replace(/"/g, '\\"') + '"]'; break; } } }
    if (!sel && ae.name) sel = tg.toLowerCase() + '[name="' + String(ae.name).replace(/"/g, '\\"') + '"]';
    if (!sel) return null;
    var st = null, en = null; try { st = ae.selectionStart; en = ae.selectionEnd; } catch (e0){ LS_ERR = e0; }
    return { el:ae, sel:sel, v:ae.value, s:st, e:en };
  } catch (e){ LS_ERR = e; return null; }
}
function renderKeepPut(k){
  if (!k) return;
  try {
    if (document.body.contains(k.el) && document.activeElement === k.el) return;
    var el = document.querySelector(k.sel); if (!el || el === document.activeElement) return;
    if (el.value !== k.v) el.value = k.v;
    try { el.focus({ preventScroll:true }); } catch (e1){ el.focus(); }
    if (k.s !== null && k.s !== undefined){ try { el.setSelectionRange(k.s, k.e); } catch (e2){ LS_ERR = e2; } }
  } catch (e){ LS_ERR = e; }
}
function render0(force){
  if (PH_IDX && Object.keys(STATE.photos || {}).length !== phIdx.len) PH_IDX = null;
  try { assistSync(); setTimeout(assistSync, 0); } catch (eA){ LS_ERR = eA; }
  try { phStaleSync(); } catch (eS){ LS_ERR = eS; }
  try { liteSync(); } catch (eL){ LS_ERR = eL; }
  try { qStaleSync(); } catch (eQ){ LS_ERR = eQ; }
  try { assistBadgeSync(); } catch (eA){ LS_ERR = eA; }
  try { skinRowSync(); } catch (eS2){ LS_ERR = eS2; }
  if (CUR === 'trials' || CUR === 'chain'){ try { trialLinkExisting(); } catch (eT){ LS_ERR = eT; } }
  if (!CFG.execOvSeeded && PV.CFG_PULLED){ try { execOvSeed(); } catch (eXS){ LS_ERR = eXS; } }
  var rsB = document.getElementById('resetBtn'); if (rsB && !rsB.textContent) rsB.textContent = '' + t('إعادة ضبط التطبيق');
  try { setTimeout(gedInject, 0); } catch (eG){ LS_ERR = eG; }
  try { setTimeout(gdelInject, 0); } catch (eD){ LS_ERR = eD; }
  try { if (typeof PV.KK_MAP !== 'undefined' && PV.KK_MAP && !document.getElementById('kkSat')){ PV.KK_MAP.remove(); PV.KK_MAP = null; } } catch (eK){ LS_ERR = eK; }
  if (typeof SVD === 'object' && !SVD.checked && document.getElementById('nav')){ SVD.checked = true; setTimeout(svDraftRestore, 1500); }
  var wasCur = PV.RENDER_CUR, wasTab = TABS[CUR] ? tabCur(CUR) : '';

  TK_IX = null; FUP_MEMO = {}; PV.CO_BK = null; MORE_CUT = 0;
  try { wakeSync(); } catch (e){ LS_ERR = e; }
  var FOCUS_G = focusGrab();
  var T_R0 = (typeof performance === 'object' && performance.now) ? performance.now() : Date.now();
  setTimeout(function(){
    focusBack(FOCUS_G);
    var T_R1 = ((typeof performance === 'object' && performance.now) ? performance.now() : Date.now()) - T_R0;
    perfNote('r', T_R1);
    try { vitPage(CUR, T_R1); } catch (e){ VIT.err = 1; }
  }, 0);
  lsSet('drb14.page', JSON.stringify({ at:Date.now(), cur:CUR, tab:TABS[CUR] ? PTAB[CUR] : '' }));
  scrollGrab();

  var pwOld = document.getElementById('pwWrap');
  if (pwOld) pwOld.parentNode.removeChild(pwOld);
  if (PW){
    var pwEl = document.createElement('div'); pwEl.id = 'pwWrap';
    pwEl.innerHTML = pwHtml();
    document.body.appendChild(pwEl);
  }

  var sqOld = document.getElementById('svqSheet'); if (sqOld) sqOld.parentNode.removeChild(sqOld);
  if (SVQ.id){ var sqW = document.createElement('div'); sqW.innerHTML = svqSheet(); if (sqW.firstChild) document.body.appendChild(sqW.firstChild); }

  var iqOld = document.getElementById('insqSheet'); if (iqOld) iqOld.parentNode.removeChild(iqOld);
  if (typeof insqState === 'function' && insqState().id){ var iqW = document.createElement('div'); iqW.innerHTML = insqSheet(); if (iqW.firstChild) document.body.appendChild(iqW.firstChild); }

  idbBannerUpdate();

  var ab = document.getElementById('inactBanner'), inact = typeof meInactive === 'function' && meInactive();
  if (inact){
    if (!ab){ ab = document.createElement('div'); ab.id = 'inactBanner'; ab.setAttribute('role', 'status'); document.body.insertBefore(ab, document.body.firstChild); }
    ab.innerHTML = '\u23F3 ' + esc(t('حسابك ينتظر تفعيل المكتب — عملُك يبقى على هذا الجهاز ويُرفَع بعد التفعيل.'));
  } else if (ab){ ab.parentNode.removeChild(ab); }

  var inOld = document.getElementById('iosNudge'); if (inOld) inOld.parentNode.removeChild(inOld);
  if (iosNudgeDue()){ var inEl = document.createElement('div'); inEl.id = 'iosNudge'; inEl.innerHTML = iosNudgeHtml(); document.body.appendChild(inEl); }

  var scOld = document.getElementById('scanWrap'); if (scOld) scOld.parentNode.removeChild(scOld);
  if (SCAN.on){ var scEl = document.createElement('div'); scEl.id = 'scanWrap'; scEl.innerHTML = scanSheet(); document.body.appendChild(scEl); }
  if (CUR === 'forms' && typeof tabCur === 'function' && tabCur('forms') === 'insForm') scanCheck();

  var wnOld = document.getElementById('wnWrap');
  if (wnOld) wnOld.parentNode.removeChild(wnOld);
  if (WN && !PW){
    var wnEl = document.createElement('div'); wnEl.id = 'wnWrap';
    wnEl.innerHTML = wnHtml();
    document.body.appendChild(wnEl);
  }
  var key = (typeof renderKey === 'function') ? renderKey() : String(Math.random());
  if (!force && key === PV.RENDER_KEY && document.getElementById('content')
      && document.getElementById('content').children.length) return;
  PV.RENDER_KEY = key; PV.RENDER_N++;

  if (PARENT[CUR] && PARENT[CUR] !== CUR){ PTAB[PARENT[CUR]] = CUR; CUR = PARENT[CUR]; }
  else if (TABS[CUR] && PARENT[CUR] === CUR && CUR !== PV.RENDER_CUR) PTAB[CUR] = CUR;
  if (!seesPage(CUR)){
    var n = R().nav;
    CUR = (n === '*') ? 'map' : n[0];
    if (PARENT[CUR] && PARENT[CUR] !== CUR){ PTAB[PARENT[CUR]] = CUR; CUR = PARENT[CUR]; }
  }
  PV.RENDER_CUR = CUR;
  var p = FIELD_PAGES[CUR] || PAGE[CUR];

  if (!p && !drbChunkState().ready){ drbChunkState().waiting = CUR; p = { l:'جارٍ التحميل', body:function(){ return alertBox('info', t('يُحمَّل باقي التطبيق — ثوانٍ على شبكةٍ عادية، وأكثر قليلًا في القطاعات؛ تُفتَح الشاشة وحدَها حين يصل')); } }; }
  if (!p) p = PAGE.mfu || PAGE.map || { l:'', body:function(){ return ''; } };

  var pl = p.l;
  if (TABS[CUR]){
    var tbc = tabCur(CUR), tbm = TABS[CUR].filter(function(x){ return x[0] === tbc; })[0];
    if (tbm && tbm[3]) pl = tbm[3];
  }

  document.getElementById('nav').innerHTML = navHtml(); mbarSync();
  var bk = document.getElementById('backBtn');
  if (bk) bk.hidden = !PV.NAV_HIST.length;
  document.getElementById('crumb').textContent = t(p.t);
  return render0Tail(wasCur, p, pl, wasTab);
}

function render0Tail(wasCur, p, pl, wasTab){
  document.getElementById('brandName').innerHTML =
      esc(t('دربيل')) + '<div class="brand-sub">' + esc(t('موسم ٢٠٢٧')) + '</div>';
  var wr = document.getElementById('whoRole');
  if (wr) wr.textContent = t(R().n) + ' — ' + t(R().d);
  var outEl = document.getElementById('outBtn');
  outEl.textContent = t('تسجيل الخروج');
  var crN = document.getElementById('creditNav'); if (crN) crN.innerHTML = creditHtml();
  if (ROLE && typeof dsWelcome === 'function') dsWelcome();
  if (PV.DS_REV){ PV.DS_REV = 0; try {
    if ('IntersectionObserver' in window && !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)){
      var revIO = new IntersectionObserver(function(es){ es.forEach(function(en){ if (en.isIntersecting){ en.target.classList.add('ds-in'); revIO.unobserve(en.target); } }); }, { rootMargin:'0px 0px -40px 0px' });
      document.querySelectorAll('#content .card, #content .ds-bento, #content .ds-pipe-card').forEach(function(el){ if (el.getBoundingClientRect().top > innerHeight){ el.classList.add('ds-rev'); revIO.observe(el); } });
    } } catch (eRV){ PV.DS_ERR = eRV; } }
  var pwB = document.getElementById('pwBtn');
  if (pwB) pwB.textContent = '' + t('تغيير كلمة المرور');
  var fmS = document.querySelector('#footMore summary'); if (fmS && fmS.textContent !== t('الحساب')) fmS.textContent = t('الحساب'); barTools();

  syncBadge();
  try { if (typeof chTopSync === 'function') chTopSync(); } catch (eCT){ LS_ERR = eCT; }
  try { var eT = document.getElementById('expoTop'); if (eT){ var eShow = !!(ROLE && typeof seesPage === 'function' && seesPage('expo') && (typeof innerWidth !== 'number' || innerWidth > 640)); eT.hidden = !eShow; eT.style.display = eShow ? '' : 'none';       if (PV.EXPO && PV.EXPO.url) eT.href = PV.EXPO.url; } } catch (eEX){ LS_ERR = eEX; }

  var c  = document.getElementById('content');
  var mw = document.getElementById('mapWrap');
  var mu = document.getElementById('mapUI');

  if (CUR === 'map' && MAP_3D && M3){ setTimeout(function(){ try { M3.resize(); m3Paint(); } catch (e){ LS_ERR = e; } }, 60); }

  if (typeof wtHostSync === 'function') wtHostSync();
  if (typeof chalPopSync === 'function') chalPopSync();

  if (typeof pgFind === 'function' && PG_Q && !pgBindOf()) setTimeout(function(){ pgFind(); }, 0);

  { var bh = document.getElementById('bugHost');
    if (!bh){ bh = document.createElement('div'); bh.id = 'bugHost'; document.body.appendChild(bh); }
    bh.innerHTML = BUG_OPEN ? bugSheet() : ''; }

  { var ovh = document.getElementById('ovHost');
    if (!ovh){ ovh = document.createElement('div'); ovh.id = 'ovHost'; document.body.appendChild(ovh); }
    ovh.innerHTML = (EXT && EXT.ovOpen) ? extOvSheet() : ''; }

  { var uh = document.getElementById('ulHost');
    if (!uh){ uh = document.createElement('div'); uh.id = 'ulHost'; document.body.appendChild(uh); }
    uh.innerHTML = USR.log ? userLogHtml(USR.log) : ''; }
  { var dh = document.getElementById('dosHost');
    if (!dh){ dh = document.createElement('div'); dh.id = 'dosHost'; document.body.appendChild(dh); }
    dh.innerHTML = (PV.WBS_DOS && CUR === 'wbs') ? wbsDosSheet() : ''; }

  { var th = document.getElementById('tourHost');
    if (!th){ th = document.createElement('div'); th.id = 'tourHost'; document.body.appendChild(th); }
    th.innerHTML = TOUR.open ? tourHtml() : '';
    if (typeof tourSpot === 'function') tourSpot(); }
  if (CUR === 'map'){

    if (mw) mw.hidden = false;
    c.hidden = true;
    c.innerHTML = '';
    if (mu){

      mu.innerHTML = mapUIHtml()
        + (HELP_OPEN ? helpHtml() : '')
        + '' + gedHtml()
        + (QUEUE_OPEN ? queueHtml() : '');

      var busy = MAP_SELECT || MOVE_ID;
      mu.classList.toggle('map-busy', !!busy);
    }
    mapDraw();
    if (MAP) mapPaint();
    if (mu) labelCells(mu);
    scrollBack(wasCur === CUR);
    return;
  }

  if (mw) mw.hidden = true;
  if (mu && mu.innerHTML) mu.innerHTML = '';
  c.hidden = false;

  var WIDE = ['wbs','over','survey','inv','perf','ipc','recs','users','plan'];
  c.className = 'content' + (p.full ? ' flush' : '') + (WIDE.indexOf(CUR) > -1 ? ' wide' : '');

  if (wasCur !== CUR && !PG_KEEP){
    PG_Q = '';
    if (PG_LAST_BIND){ try { PG_LAST_BIND(''); } catch (er){ LS_ERR = er; } PG_LAST_BIND = null; }
    var pb = PG_BIND[CUR]; if (pb) pb('');
  }
  PG_KEEP = false;

  var head = p.full ? '' : pageHead(p.m, p.t, pl,
    CUR !== 'home' && (p.m === 'المتابعة' || may('exportAll'))
      ? btn('تصدير','btn-secondary',' data-exp="1"')

        + btn('\u2B07','btn-secondary',' data-xlspage="1" title="' + esc(t('إكسل هذه الصفحة كاملةً — كل الجداول بكل الصفوف')) + '" aria-label="' + esc(t('إكسل هذه الصفحة كاملةً — كل الجداول بكل الصفوف')) + '"')
      : '');
  c.innerHTML = langFix((p.full ? p.body() : (head + p.body()))
    + moreHtml()
    + (HELP_OPEN ? helpHtml() : '')
    + '' + gedHtml()
    + (QUEUE_OPEN ? queueHtml() : '')
    + (!p.full && typeof creditFootHtml === 'function' ? creditFootHtml() : ''));

  labelCells(c);

  { var xb = c.querySelector('[data-xlspage]'); if (xb && !c.querySelector('.list > *') && !Array.prototype.some.call(c.querySelectorAll('table'), function(tb){ return tb.querySelectorAll('tr').length > 1; })) xb.parentNode.removeChild(xb); }
  if (EXP_OPEN) c.insertAdjacentHTML('beforeend', expHtml());

  scrollBack(wasCur === CUR && wasTab === (TABS[CUR] ? tabCur(CUR) : ''));
}

function enterApp(user, pass){

  user = String(user || '').trim(); pass = String(pass || '');
  if (!user || !pass){ toast(t('اكتب اسم المستخدم وكلمة المرور')); return; }
  var goBtn = document.getElementById('lgGo');
  if (goBtn) goBtn.disabled = true;
  FB.signIn(user, pass).catch(function(e){
    return { ok:false, err:String(e && e.code || e) };
  }).then(function(r){
    r = r || { ok:false, err:'unknown' };
    if (r.ok) SESS_PW = pass;
    if (!r.ok){
      if (r.err === 'offline'){

        var cu = FB.auth && FB.auth.currentUser;
        var same = cu && String(cu.email || '').toLowerCase().indexOf(user.toLowerCase()) === 0;
        if (!same){ toast(t('بلا شبكة — الدخول الأوّل يحتاج شبكة')); if (goBtn) goBtn.disabled = false; return; }
        toast(t('بلا شبكة — دخلت بجلستك المحفوظة ويُرفَع ما تسجّله حين تعود'));
      } else {
        toast(t('تعذّر الدخول — تأكّد من الاسم وكلمة المرور'));
        if (goBtn) goBtn.disabled = false;
        return;
      }
    } else {
      ROLE = roleKnown(r.role) ? r.role : 'tech';
    }
    enterShell();
    var first = FB.legacyDone() ? Promise.resolve(0) : FB.pullLegacy();
    setTimeout(function(){ liveWatch(); liveSmall(); pulseWatch(); presenceBeat(true); }, 1200);
    setTimeout(function(){ try { if (typeof gmapsKick === 'function') gmapsKick(); } catch (e){ LS_ERR = e; } }, 4000);
    first.then(function(n){
      if (n && PV.FB_CFG.apiKey) toast(nm(n) + ' ' + t('سجلًّا من النسخة السابقة'));
      return FB.pullStatic().catch(function(){ return 0; }).then(pullDelta);
    }).then(function(){ statBump(); render(1); liveWatch(); })
      .catch(function(e){
        softErr('بدء الجلسة', e, 'دخلت — وتعذّر جلب البيانات، جرّب المزامنة');
        render(1);
      });
  });
}

function enterShell(){
  var lg = document.getElementById('login');
  if (lg){
    var cv = document.getElementById('loginCv');
    if (cv && cv.__stop) cv.__stop();
    lg.remove();
  }
  document.getElementById('app').style.display = '';
  lsSet('drb14.session', '1');
  setTimeout(function(){ if (typeof prjWelcome === 'function') prjWelcome(); }, 1600);

  var sp = null; try { sp = JSON.parse(lsGet('drb14.page') || 'null'); } catch (e){ LS_ERR = e; }
  if (BOOT_GUARD.crashes){
    var bp = BOOT_GUARD.prev || {};
    sp = null;
    if (BOOT_GUARD.crashes >= 2) CUR = 'home';
    var bmsg = 'توقّف مفاجئ في الإقلاع السابق — المرحلة: ' + (bp.stage || '؟') + ' · الصفحة: ' + (bp.page || '؟') + ' · المرّات: ' + BOOT_GUARD.crashes + ' · ' + appVer();
    try { logEventQuiet(bmsg); } catch (e){ LS_ERR = e; }
    try { setTimeout(function(){ try { logEvent(bmsg, ''); } catch (e2){ LS_ERR = e2; } }, 3000); } catch (e){ LS_ERR = e; }
    setTimeout(function(){ try { toast(t('فُتح التطبيق بوضعٍ خفيفٍ بعد توقّفٍ مفاجئ — كل شيءٍ محفوظ')); } catch (e){ LS_ERR = e; } }, 1200);
  }
  if (sp && sp.cur && sp.cur !== 'site' && ((typeof FIELD_PAGES === 'object' && FIELD_PAGES[sp.cur]) || PAGE[sp.cur]) && seesPage(sp.cur)){
    CUR = sp.cur;
    if (sp.tab && TABS[sp.cur]) PTAB[sp.cur] = sp.tab;
  }
  if (sp && (!sp.at || Date.now() - sp.at > 9e5)) CUR = 'home';
  setTimeout(function(){ try { if (typeof mayIntegEdit === 'function' && mayIntegEdit()) integStatusLoad(true); } catch (e){ LS_ERR = e; } }, 9000);
  setInterval(function(){ try { if (typeof mayIot === 'function' && mayIot() && !document.hidden) liveIotLoad(true); } catch (e){ LS_ERR = e; } }, 300000);
  setInterval(function(){ try { if (!document.hidden && navigator.onLine !== false && FB.ready && typeof FB.pullFeeds === 'function') FB.pullFeeds(); } catch (e){ LS_ERR = e; } }, 600000);
  bootStage('shell');
  render();
  bootStage('render:' + CUR);
  syncBadge();

  try { tourMaybe(); if (TOUR.open) render(1); } catch (e){ LS_ERR = e; }

  try { if (!TOUR.open && whatsNewMaybe()) render(1); } catch (e){ LS_ERR = e; }
  try { storagePersistMaybe(); } catch (e){ LS_ERR = e; }
  try { perfVitalsInit(); } catch (e){ LS_ERR = e; }
  try { SUN_ON = lsGet('drb14.sun') === '1'; sunApply(); } catch (e){ LS_ERR = e; }
}

function syncOnHide(){
  try { if (STATE.meta.online && FB.ready && CORE.pending() > 0){ CORE.flush(); return true; } } catch (e){ LS_ERR = e; }
  return false;
}
window.addEventListener('pagehide', syncOnHide);

window.addEventListener('beforeunload', function(e){
  if (IDB_BAD && idbUnsynced()){ e.preventDefault(); e.returnValue = ''; return ''; }
});

var PERSIST = { st:'', at:0 };
function storagePersistMaybe(force){
  var ns = (typeof navigator === 'object') && navigator.storage;
  if (!ns || typeof ns.persist !== 'function' || typeof ns.persisted !== 'function'){ PERSIST.st = 'na'; return Promise.resolve('na'); }
  return ns.persisted().then(function(ok){
    if (ok){ PERSIST.st = 'yes'; PERSIST.at = Date.now(); return 'yes'; }

    var asked = +(lsGet('drb14.persistAsk') || 0);
    if (!force && asked && Date.now() - asked < 7 * 864e5){ PERSIST.st = 'no'; return 'no'; }
    lsSet('drb14.persistAsk', String(Date.now()));
    return ns.persist().then(function(g){ PERSIST.st = g ? 'yes' : 'no'; PERSIST.at = Date.now(); return PERSIST.st; });
  }).catch(function(){ PERSIST.st = 'no'; return 'no'; });
}

var ACTS_CACHE = null;
