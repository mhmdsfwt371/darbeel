/* Role switching, logout, add-to-home-screen prompts (incl. iPhone) and the login page. */
function roleWatch(v){
  if (v.active === false && prjCloudOn()){ prjRevoked(true); return; }
  var nr = isBossHere() ? 'admin' : (roleKnown(v.role) ? v.role : 'tech');
  if (nr === ROLE) return;
  var was = (ROLES[ROLE] || {}).n || ROLE;
  ROLE = nr; STATE.meta.role = nr;
  if (v.name) STATE.meta.name = v.name;
  CORE.saveSoon();
  logEvent('تغيّر الدور — من ' + was + ' إلى ' + ((ROLES[nr] || {}).n || nr));
  toast(t('تغيّرت صلاحيتُك إلى') + ' «' + t((ROLES[nr] || {}).n || nr) + '» — ' + t('طُبِّقت الآن'));
  try { liveSmallStop(); } catch (e){ LS_ERR = e; }
  STATE.meta.pullAt = {};
  liveSmall(); presenceBeat(true); SYNC.pullAsk = true; syncCycle();

  if (PARENT[CUR] && PARENT[CUR] !== CUR && !seesPage(CUR)) CUR = PARENT[CUR];
  if (!seesPage(CUR)) CUR = (ROLES[nr].nav || ['mfu']).filter(seesPage)[0] || 'acct';
  if (TABS[CUR]) PTAB[CUR] = tabCur(CUR);
  render(1); syncBadge();
}
var VIS_LAST = 0;

var LEGEND_ON = (function(){ var v = lsGet('drb14.legend'); if (v === '0') return false; if (v === '1') return true;
  return !(typeof window !== 'undefined' && window.innerWidth < 640); })();
PV.VER_CHASE = 0;
function verChase(cloud){
  STATE.appVerCloud = cloud;
  if (verNum(cloud) <= verNum(appVer())){ clearInterval(PV.VER_CHASE); PV.VER_CHASE = 0; return; }
  var b = document.querySelector('.ver-tag'); if (b) b.classList.add('upd');
  swPoll();
  if (!PV.VER_CHASE) PV.VER_CHASE = setInterval(function(){
    if (verNum(STATE.appVerCloud || '') <= verNum(appVer())){ clearInterval(PV.VER_CHASE); PV.VER_CHASE = 0; return; }
    swPoll();
  }, 60000);
}

function swPoll(){
  if (!SW_STATE.reg || !SW_STATE.reg.update) return;
  try { SW_STATE.reg.update(); } catch (e){ LS_ERR = e; }
}
setInterval(swPoll, 300000);

setInterval(function(){ try { shipWatch(); } catch (e){ LS_ERR = e; } }, 3600000);
document.addEventListener('visibilitychange', function(){
  if (!document.hidden) swPoll();
}, { passive:true });
window.addEventListener('focus', swPoll, { passive:true });
if (navigator.serviceWorker){

  var SW_HAD = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', function(){
    if (!SW_HAD){ SW_HAD = true; return; }

    SW_STATE.waiting = true;
    swApply();
  });
}

function displayMode(){ return ROLE === 'viewer' || ROLE === 'exec' || (typeof KIOSK_ON !== 'undefined' && !!KIOSK_ON); }
function dispState(){ return SW_STATE.disp || (SW_STATE.disp = { lastIn:0, seen:'', since:0 }); }
function dispTick(){
  var d = dispState();
  if (!displayMode() || SW_RELOADED || typeof fetch !== 'function') return Promise.resolve('');
  return fetch('sw.js?ts=' + Date.now(), { cache:'reload' }).then(function(r){ return r && r.ok ? r.text() : ''; }).then(function(txt){
    var m = /darbeel-v(\d+\.\d+)/.exec(txt || ''), there = m ? 'V' + m[1] : '';
    if (!there || verNum(there) <= verNum(appVer())){ d.seen = ''; return 'current'; }
    if (d.seen !== there){ d.seen = there; d.since = Date.now(); swPoll(); return 'fetching'; }
    if (Date.now() - d.lastIn < 60000 || swBusy()) return 'busy';
    if (SW_STATE.waiting){ swNow(); return 'applied'; }
    if (Date.now() - d.since < 900000) return 'waiting';
    var k = 'drb.disp.' + there;
    try { if (sessionStorage.getItem(k)) return 'tried'; sessionStorage.setItem(k, '1'); } catch (e){ LS_ERR = e; }
    SW_RELOADED = true;
    var go = function(){ try { location.reload(); } catch (e){ LS_ERR = e; } };
    if (navigator.serviceWorker && navigator.serviceWorker.getRegistration)
      navigator.serviceWorker.getRegistration().then(function(r){ return r ? r.unregister() : null; }).then(go, go);
    else go();
    return 'fresh';
  }).catch(function(){ return 'offline'; });
}
if (typeof document === 'object' && document.addEventListener)
  ['pointerdown', 'keydown', 'touchstart'].forEach(function(ev){ document.addEventListener(ev, function(){ dispState().lastIn = Date.now(); }, { passive:true, capture:true }); });
setInterval(dispTick, 300000);

function signOut(){
  var pend = (CORE && CORE.pending) ? CORE.pending() : 0;
  var pics = (typeof PHOTO_Q !== 'undefined' ? PHOTO_Q.length : 0)
           + (typeof PV.PHOTO_FAIL !== 'undefined' ? PV.PHOTO_FAIL.length : 0);
  if (pend || pics){
    var msg = t('لم يُرفَع بعد') + ': '
      + (pend ? nm(pend) + ' ' + t('سجلًّا') : '')
      + (pend && pics ? ' \u00b7 ' : '')
      + (pics ? nm(pics) + ' ' + t('صورة') : '')
      + ' — ' + t('اخرج على أي حال؟');
    if (typeof confirm === 'function' && !confirm(msg)) return;
  }
  logEvent('تسجيل خروج — ' + (STATE.meta.name || ''));
  try { if (typeof liveStop === 'function') liveStop(); } catch (e){ LS_ERR = e; }
  try { if (typeof prjResetProjectIndex === 'function') prjResetProjectIndex(); } catch (e){ LS_ERR = e; }
  try { if (FB && FB.auth && FB.auth.signOut) FB.auth.signOut(); } catch (e){ LS_ERR = e; }

  try { LSP.removeItem('drb14.session'); } catch (e){ LS_ERR = e; }
  STATE.meta.uid = ''; STATE.meta.online = false;
  PV.BOSS_UID = '';
  var cloud = !!(PV.FB_CFG && PV.FB_CFG.apiKey), gone = function(){ setTimeout(function(){ try { location.reload(); } catch (e){ LS_ERR = e; } }, 700); };
  toast(t(cloud ? 'خرجت — مُسحت بيانات المشاريع من هذا الجهاز' : 'خرجت — بياناتُك المحلية محفوظة'));
  if (cloud){ PV.WIPING = true; prjWipeLocal().then(gone, gone); } else gone();
}

var INSTALL_EVT = null;

function pwaWatch(){
  if (typeof window === 'undefined') return;
  try { if ((pwaIOS() || pwaAndroid()) && !pwaStandalone()){ var pb = document.getElementById('pwaBtn'); if (pb) pb.hidden = false; } } catch (e){ LS_ERR = e; }
  window.addEventListener('beforeinstallprompt', function(e){
    e.preventDefault();
    INSTALL_EVT = e;
    var b = document.getElementById('pwaBtn');
    if (b) b.hidden = false;
    try { if (iosNudgeDue()) render(1); } catch (e2){ LS_ERR = e2; }
  });
  window.addEventListener('appinstalled', function(){
    INSTALL_EVT = null;
    try { if (typeof storagePersistMaybe === 'function') storagePersistMaybe(true); } catch (eP){ LS_ERR = eP; }
    var b = document.getElementById('pwaBtn');
    if (b) b.hidden = true;
    toast(t('ثُبِّت التطبيق'));
  });
}

function pwaStandalone(){
  try{
    return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches)
        || window.navigator.standalone === true;
  }catch(e){ return false; }
}
function pwaIOS(){
  try{
    var ua = navigator.userAgent || '';
    return /iPad|iPhone|iPod/.test(ua)
        || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  }catch(e){ return false; }
}

function pwaAndroid(){ try { return /Android/i.test(navigator.userAgent || ''); } catch (e){ return false; } }

function iosNudgeDue(){
  try { if (pwaStandalone() || !(pwaIOS() || pwaAndroid() || INSTALL_EVT)) return false; } catch (e){ return false; }
  if (typeof ROLE !== 'string' || !ROLE || (typeof KIOSK_ON !== 'undefined' && KIOSK_ON)) return false;
  return Date.now() > (+lsGet('drb14.iosNudge') || 0);
}
function iosNudgeHtml(){
  if (!pwaIOS()){
    var st2 = function(n, txt){ return '<div style="display:flex;gap:10px;align-items:flex-start;margin:10px 0"><b style="flex:0 0 32px;height:32px;border-radius:50%;background:var(--brand);color:#fff;display:inline-flex;align-items:center;justify-content:center;font-size:17px">' + n + '</b><span style="font-size:16px;line-height:1.7">' + txt + '</span></div>'; };
    return '<div class="pop-wrap" style="position:fixed;inset:0;display:flex;align-items:flex-end;justify-content:center;background:rgba(0,0,0,.55);z-index:97">'
      + '<div class="pop" style="width:min(520px,100vw);border-radius:18px 18px 0 0;padding-bottom:env(safe-area-inset-bottom,0px)">'
      + '<div class="pop-head"><div><h3 style="margin:0;font-size:19px">' + esc(t('ثبّت التطبيق على جهازك — مرةً واحدة')) + '</h3></div>'
      + btn('\u2715', 'btn-quiet btn-sm', ' data-iosnudge="0" aria-label="' + esc(t('إغلاق')) + '"') + '</div>'
      + '<div class="pop-body" style="padding:14px 18px 8px">'
      + '<p class="hint" style="margin:0 0 6px;font-size:14px">' + esc(t('هكذا يحفظ الجهاز عملَك فلا يضيع، ويفتح أسرع.')) + '</p>'
      + (INSTALL_EVT ? '<div class="actions" style="margin:6px 0 4px">' + btn('\u2B07 ' + t('ثبّت الآن'), 'btn-primary', ' data-iosnudge="install"') + '</div><p class="hint" style="margin:4px 0 0;font-size:13px">' + esc(t('أو يدويًّا:')) + '</p>' : '')
      + st2('١', esc(t('افتح التطبيق في متصفّح Chrome — إن فتحتَه من واتساب: اضغط ⋮ ثم «فتح في Chrome».')))
      + st2('٢', esc(t('اضغط زر القائمة')) + ' <b style="font-size:20px">\u22EE</b> ' + esc(t('أعلى الشاشة.')))
      + st2('٣', esc(t('اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية» ثم «تثبيت».')))
      + st2('٤', esc(t('افتح التطبيق من الأيقونة الجديدة دائمًا.')))
      + '<p class="hint" style="margin:6px 0 0;font-size:13px">' + esc(t('في متصفّح سامسونج: القائمة ≡ ثم «إضافة صفحة إلى» ثم «الشاشة الرئيسية».')) + '</p>'
      + '<div class="actions" style="margin-top:12px">' + btn(t('تم'), 'btn-primary', ' data-iosnudge="done"') + btn(t('ذكّرني غدًا'), 'btn-quiet', ' data-iosnudge="later"') + '</div>'
      + '</div></div></div>';
  }
  var step = function(n, txt){ return '<div style="display:flex;gap:10px;align-items:flex-start;margin:10px 0"><b style="flex:0 0 32px;height:32px;border-radius:50%;background:var(--brand);color:#fff;display:inline-flex;align-items:center;justify-content:center;font-size:17px">' + n + '</b><span style="font-size:16px;line-height:1.7">' + txt + '</span></div>'; };
  return '<div class="pop-wrap" style="position:fixed;inset:0;display:flex;align-items:flex-end;justify-content:center;background:rgba(0,0,0,.55);z-index:97">'
    + '<div class="pop" style="width:min(520px,100vw);border-radius:18px 18px 0 0;padding-bottom:env(safe-area-inset-bottom,0px)">'
    + '<div class="pop-head"><div><h3 style="margin:0;font-size:19px">' + esc(t('ثبّت التطبيق على جهازك — مرةً واحدة')) + '</h3></div>'
    + btn('\u2715', 'btn-quiet btn-sm', ' data-iosnudge="0" aria-label="' + esc(t('إغلاق')) + '"') + '</div>'
    + '<div class="pop-body" style="padding:14px 18px 8px">'
    + '<p class="hint" style="margin:0 0 6px;font-size:14px">' + esc(t('هكذا يحفظ الجهاز عملَك فلا يضيع، ويفتح أسرع.')) + '</p>'
    + step('١', esc(t('اضغط زر المشاركة')) + ' <b style="font-size:20px">\u2B06\uFE0E</b> ' + esc(t('أسفل الشاشة.')))
    + step('٢', esc(t('اختر «إضافة إلى الشاشة الرئيسية» ثم «إضافة».')))
    + step('٣', esc(t('افتح التطبيق من الأيقونة الجديدة دائمًا.')))
    + '<p class="hint" style="margin:6px 0 0;font-size:13px">' + esc(t('إن فتحت الرابط من واتساب: اضغط ⋯ ثم «فتح في Safari» أولًا.')) + '</p>'
    + '<div class="actions" style="margin-top:12px">' + btn(t('تم'), 'btn-primary', ' data-iosnudge="done"') + btn(t('ذكّرني غدًا'), 'btn-quiet', ' data-iosnudge="later"') + '</div>'
    + '</div></div></div>';
}

PV.POP_HELP = '';
function iosHelpCard(){
  if (PV.POP_HELP !== 'ios') return '';
  return card('تثبيت التطبيق على آيفون',
    '<div class="pop-rows" style="margin:0">'
    + '<div><span class="k">١</span><span>'
    +   esc(t('افتح الصفحة في متصفّح Safari — لا يعمل التثبيت من متصفّحٍ آخر على آيفون.'))
    + '</span></div>'
    + '<div><span class="k">٢</span><span>'
    +   esc(t('اضغط زر المشاركة (المربّع بسهمٍ لأعلى) أسفل الشاشة.'))
    + '</span></div>'
    + '<div><span class="k">٣</span><span>'
    +   esc(t('اختر «إضافة إلى الشاشة الرئيسية» ثم «إضافة».'))
    + '</span></div>'
    + '</div>'
    + '<p class="hint">' + esc(t('بعدها يفتح التطبيق ملء الشاشة ويعمل بلا شبكة، وتصله الإشعارات.')) + '</p>',
    btn('فهمت','btn-quiet btn-sm',' data-poph="0"'));
}

var LOGO = document.querySelector('.brand-mark img') ? document.querySelector('.brand-mark img').src : '';

var MANIFEST = {
  name:'دربيل', short_name:'دربيل',
  start_url:'./', display:'standalone', orientation:'any',
  background_color:'#2B1730', theme_color:'#4A1D4F', dir:'rtl', lang:'ar',

  icons:[{ src:'icon-192.png', sizes:'192x192', type:'image/png', purpose:'any' },
         { src:'icon-512.png', sizes:'512x512', type:'image/png', purpose:'any' },
         { src:'icon-512.png', sizes:'512x512', type:'image/png', purpose:'maskable' }]
};

function manifestInject(){
  try{
    if (document.querySelector('link[rel="manifest"]')) return;
    var l = document.createElement('link');
    l.rel = 'manifest'; l.href = 'manifest.webmanifest';
    document.head.appendChild(l);
  }catch(e){}
}

PV.LOGIN_CSS = `
#login{position:fixed;inset:0;z-index:100;display:grid;place-items:center;background:#2B1730;overflow:auto;padding:20px 14px}
#loginCv{position:fixed;inset:0;width:100%;height:100%;opacity:.8}
#login .veil{position:fixed;inset:0;background:radial-gradient(ellipse at 50% 40%,rgba(43,23,48,.1),rgba(43,23,48,.86) 75%)}
/* أثناء استئناف الجلسة لا يُعرَض النموذج — كان يومض ثم يختفي فيظن المستخدم أنه خرج */
#login.resuming .box{visibility:hidden}
#login .lg-note{position:relative;z-index:3;color:#fff;font-size:15px}
#login .box{position:relative;z-index:2;width:min(430px,100%);background:#fff;color:#261A2B;border-radius:20px;padding:26px 24px;box-shadow:0 24px 70px rgba(0,0,0,.45)}
#login .lg{display:flex;align-items:center;gap:14px;margin-bottom:14px}
#login .lgm{width:104px;flex:0 0 auto}
.lgm img{width:100%;height:auto;display:block}
#login h1{font-size:20px;color:#3C1741;line-height:1.35;margin:0}
#login .sub{font-size:13px;color:#5E5163;margin-top:2px;line-height:1.6}
#login .cnt{font-size:12.5px;color:#7E5A0C;margin:0 0 16px;font-variant-numeric:tabular-nums}
#login label{display:block;font-size:13px;font-weight:600;color:#5E5163;margin:0 0 6px}
#login input,#login select{width:100%;background:#fff;border:1px solid #CFC2D3;border-radius:10px;padding:11px 12px;color:#261A2B;font:inherit;min-height:46px;margin-bottom:13px}
#login input:focus,#login select:focus{outline:2px solid #C9A24B;border-color:#5B2A62}
#login .rem{display:flex;align-items:center;gap:9px;margin:2px 0 14px;font-size:13.5px;font-weight:400;cursor:pointer;user-select:none}
#login .rem input{width:18px;height:18px;min-height:0;accent-color:#5B2A62;cursor:pointer;margin:0}
#login .go{width:100%;background:#5B2A62;color:#fff;border:0;border-radius:10px;padding:13px;font:inherit;font-weight:700;cursor:pointer;min-height:48px}
#login .go:hover{background:#4A1D4F} #login .go:disabled{opacity:.6}
#login .lg-roles{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
#login .lg-roles button{display:flex;align-items:center;gap:8px;text-align:start;background:#FBF9FB;border:1px solid #E0D5E3;border-radius:10px;padding:9px 11px;font:inherit;font-size:13.5px;color:#261A2B;cursor:pointer;min-height:44px;line-height:1.35}
#login .lg-roles button:hover,#login .lg-roles button:focus-visible{border-color:#5B2A62;background:#F3EAF4;outline:none}
#login .note{font-size:12px;color:#75687A;text-align:center;margin:14px 0 0;line-height:1.6}
#login .langs{display:flex;gap:6px;justify-content:center;margin:16px 0 0}
#login .langs button{background:transparent;border:1px solid #D8CDDB;color:#5E5163;border-radius:99px;padding:6px 14px;font:inherit;font-size:12.5px;cursor:pointer;min-height:36px}
#login .langs button.on{background:#F3EAF4;border-color:#5B2A62;color:#3C1741;font-weight:700}
#login .lg-free{margin:8px 0 14px}#login .lg-more{border-top:1px solid #EDE6EE}#login .lg-more summary{cursor:pointer;padding:12px 2px;min-height:44px;font-size:14.5px;font-weight:600;color:#5B2A62}#login .lg-more[open]{padding-bottom:14px}#login .lg-ask{display:block;text-align:center;padding:14px 0 0;border-top:1px solid #EDE6EE;color:#5B2A62;font-size:14.5px;font-weight:600;min-height:44px}
@media (max-width:420px){#login .box{padding:20px 16px}#login .lgm{width:84px}}
`;

function lgRemembered(){
  try { return LSP.getItem('drb14.user') || ''; } catch (e){ return ''; }
}

function autoSignIn(){

  return FB.init().then(function(ok){
    if (!ok || !FB.auth) return false;
    return new Promise(function(res){
      var done = false;
      var stop = setTimeout(function(){ if (!done){ done = true; res(false); } }, 6000);
      try {
        FB.auth.onAuthStateChanged(function(u){
          if (done) return;
          done = true; clearTimeout(stop);
          if (!u){ res(false); return; }
          STATE.meta.uid = u.uid;
          STATE.meta.online = true;
          prjOwnDevice(u.uid).then(function(){ return prjClaim(u); }).then(function(){ return DB.col('users').doc(u.uid).get(); }).then(function(doc){
            FB.readCount = (FB.readCount || 0) + doc.size;
            var v = doc.exists ? (doc.data() || {}) : {};

            MYDOC.at = Date.now(); MYDOC.has = !!doc.exists;
            if (doc.exists){ STATE.users = STATE.users || {}; STATE.users[u.uid] = Object.assign({}, v); }
            STATE.meta.name = v.name || lgRemembered(); STATE.meta.org = v.org || '';
            ROLE = isBossHere() ? 'admin' : (roleKnown(v.role) ? v.role : 'tech');
            STATE.meta.role = ROLE;

            if (v.mustChange) setTimeout(function(){ pwOpen(true); }, 600);
            res(true);
          }).catch(function(){ res(true); });
        });
      } catch (e){ done = true; clearTimeout(stop); res(false); }
    });
  }).catch(function(){ return false; });
}

function bootAuto(){
  var lg = document.getElementById('login');
  if (!lg) return;
  var note = document.createElement('div');
  note.className = 'hint lg-note';
  note.style.cssText = 'text-align:center;margin:12px 0 0';
  note.textContent = t('يُبحَث عن جلسةٍ مفتوحة…');

  var had = lsGet('drb14.session') === '1';
  if (had){ lg.classList.add('resuming'); note.textContent = t('يُستأنَف الدخول…'); }
  try { lg.appendChild(note); } catch (e){ LS_ERR = e; }
  autoSignIn().then(function(ok){
    try { note.remove(); } catch (e){ LS_ERR = e; }
    if (!ok){ lg.classList.remove('resuming'); return; }

    enterShell();

    bootStage('pull');
    var first = FB.legacyDone() ? Promise.resolve(0) : FB.pullLegacy();
    first.then(function(){ return FB.pullStatic().catch(function(){ return 0; }); })
         .then(function(){ return pullDelta(); }).then(function(){ liveWatch(); liveSmall(); pulseWatch(); presenceBeat(true); return 0; })
         .then(function(){ statBump(); render(1); syncBadge(); })
         .catch(function(e){
           softErr('بدء الجلسة', e, 'دخلت — وتعذّر جلب البيانات، جرّب المزامنة');
           render(1);
         });
    logEvent('دخول بجلسةٍ محفوظة');
  });
}

function loginPaint(){
  var el = document.getElementById('login');
  if (!el) return;
  var demo = !PV.FB_CFG.apiKey && !!PV.DEMO_USERS;
  el.innerHTML =
      '<canvas id="loginCv" aria-hidden="true"></canvas><div class="veil"></div>'
    + '<div class="box">'
    +   '<div class="lg"><div class="lgm"><img src="' + LOGO + '" alt="دربيل" width="380" height="133"></div><div>'
    +     '<h1>'+esc(t('دربيل'))+'</h1>'
    +     '<div class="sub">'+esc(t('شوف مشروعك كله، من الخطة للتقييم'))+'</div></div></div>'
    +   '<p class="cnt" id="lgCount">'+nm(0)+' / '+nm(siteStats().total)+' '+esc(t('نقطة'))+' · '+esc(prjGen() ? t(PV.PRJ.name) : t('قطاعات المشروع'))+'</p>'
    /* Demo: one button opens it. The other roles and the account form are one tap away. With a real cloud the form stands alone, as before. */
    +   (demo ? '<button type="button" class="go" data-as="admin">'+esc(t('جرّب الآن'))+'</button><p class="note lg-free">'+esc(t('بدون تسجيل، والبيانات مخترعة'))+'</p>' : '')
    +   (demo ? '<details class="lg-more"><summary>'+esc(t('ادخل بدور آخر'))+'</summary><div class="lg-roles" id="lgRoles">' + PV.DEMO_ENTRY.filter(function(e){ return e[0] !== 'admin' && (!prjGen() || !/^(dispatch|cameras)$/.test(e[0])); }).map(function(e){ return '<button type="button" data-as="' + e[0] + '"><span aria-hidden="true">' + e[2] + '</span>' + esc(t(e[1])) + '</button>'; }).join('') + '</div></details><details class="lg-more"'+(lgRemembered() ? ' open' : '')+'><summary>'+esc(t('عندي حساب'))+'</summary>' : '')
    +   '<label for="lgU">'+esc(t('اسم المستخدم'))+'</label>'
    +   '<input id="lgU" dir="ltr" autocomplete="username" placeholder="admin">'
    +   '<label for="lgP">'+esc(t('كلمة المرور'))+'</label>'
    +   '<input id="lgP" type="password" dir="ltr" autocomplete="current-password" placeholder="••••••••">'
    +   '<label class="rem" for="lgRem">'
    +     '<input type="checkbox" id="lgRem"' + (lgRemembered() ? ' checked' : '') + '>'
    +     '<span>' + esc(t('تذكّرني على هذا الجهاز')) + '</span></label>'
    +   '<button type="button" class="go" id="lgGo">'+esc(t('دخول'))+'</button>'
    +   (demo ? '</details><a class="lg-ask" href="https://safwat-solutions-studio.moistwasp1.chatgpt.site/?service=iot#contact" target="_blank" rel="noopener">'+esc(t('اطلب دربيل لمشروعك'))+'</a>' : '')
    +   '<div class="langs" id="lgLangs">'
    +     ['ar','en','ur'].map(function(l){
            return '<button type="button" data-l="'+l+'" class="'+(LANG===l?'on':'')+'">'+I18N[l].name+'</button>';
          }).join('')
    +   '</div>'
    +   (demo ? '' : '<p class="note">'+esc(t('لا تسجيل ذاتي — الحسابات تُنشأ من المكتب'))+'</p>')
    +   '<p class="credit" style="margin:14px 0 0;font-size:12px;line-height:1.6;opacity:.65;text-align:center">' + creditHtml() + '</p>'
    + '</div>';

  function go(){
    var u = (document.getElementById('lgU') || {}).value || '';
    var p = (document.getElementById('lgP') || {}).value || '';
    var rm = document.getElementById('lgRem');

    try {

      if (rm && rm.checked) LSP.setItem('drb14.user', u);
      else LSP.removeItem('drb14.user');
    } catch (e){ LS_ERR = e; }
    enterApp(u, p);
  }
  var lastU = lgRemembered();
  if (lastU){
    var uEl = document.getElementById('lgU');
    if (uEl) uEl.value = lastU;
    var pEl = document.getElementById('lgP');
    if (pEl) try { pEl.focus(); } catch (e){ LS_ERR = e; }
  }
  document.getElementById('lgGo').onclick = go;
  var rl = el.querySelector('.box');
  if (demo) rl.onclick = function(e){ var b = e.target.closest('[data-as]'); if (!b) return; document.getElementById('lgU').value = b.getAttribute('data-as'); document.getElementById('lgP').value = PV.DEMO_PASS; go(); };

  document.getElementById('lgP').onkeydown = function(e){ if (e.key === 'Enter') go(); };
  document.getElementById('lgLangs').onclick = function(e){
    var b = e.target.closest('[data-l]');
    if (b){ setLang(b.getAttribute('data-l')); }
  };
  loginBg();
}

function loginBg(){
  var cv = document.getElementById('loginCv');
  if (!cv) return;
  var ctx = null;
  try{ ctx = cv.getContext('2d'); }catch(e){}
  if (!ctx) { cv.style.display = 'none'; return; }
  var pts = [], lastN = -1, TOT = siteStats().total;
  var slow = false;
  try{ slow = window.matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(e){}

  function build(){
    var w = cv.width = cv.offsetWidth * (window.devicePixelRatio || 1);
    var h = cv.height = cv.offsetHeight * (window.devicePixelRatio || 1);
    pts = [];
    var cols = Math.max(24, Math.round(w / 26));
    var rows = Math.ceil(TOT / cols);
    var gx = w / (cols + 1), gy = Math.min(gx, h / (rows + 1));
    var oy = (h - gy * (rows - 1)) / 2;
    for (var i = 0; i < TOT; i++){
      var c = i % cols, r = Math.floor(i / cols);
      pts.push({
        x: gx * (c + 1) + (Math.sin(i * 12.9898) * gx * 0.18),
        y: oy + gy * r + (Math.cos(i * 78.233) * gy * 0.18),
        d: (i / TOT) + Math.abs(Math.sin(i * 4.1)) * 0.12
      });
    }
  }

  function draw(prog){
    var w = cv.width, h = cv.height, dpr = window.devicePixelRatio || 1;
    ctx.clearRect(0, 0, w, h);
    var n = 0;
    for (var i = 0; i < pts.length; i++){
      var p = pts[i], on = p.d <= prog;
      if (on) n++;
      ctx.beginPath();
      ctx.arc(p.x, p.y, (on ? 1.9 : 1.05) * dpr, 0, 6.2832);
      ctx.fillStyle = on ? 'rgba(201,162,75,.85)' : 'rgba(255,255,255,.14)';
      ctx.fill();
      if (on && i % 17 === 0){
        ctx.beginPath();
        ctx.arc(p.x, p.y, 5.5 * dpr, 0, 6.2832);
        ctx.fillStyle = 'rgba(201,162,75,.10)';
        ctx.fill();
      }
    }
    if (n !== lastN){ lastN = n; var c = document.getElementById('lgCount');
      if (c) c.textContent = nm(n) + ' / ' + nm(TOT) + ' ' + t('نقطة') + ' \u00b7 ' + (prjGen() ? t(PV.PRJ.name) : t('قطاعات المشروع')); }
  }

  build();
  if (slow){ draw(1.2); return; }

  draw(1.2);
  var calm = slow || (typeof BOOT_GUARD === 'object' && BOOT_GUARD.crashes > 0);
  if (!calm && !document.getElementById('lgShine')){
    var sh = document.createElement('div'); sh.id = 'lgShine'; sh.setAttribute('aria-hidden', 'true');

    try { var veil = cv.parentNode.querySelector('.veil'); cv.parentNode.insertBefore(sh, (veil || cv).nextSibling); } catch (e){ LS_ERR = e; }
  }
  window.addEventListener('resize', function(){ build(); draw(1.2); }, { passive:true });

  if (!calm && window.matchMedia && window.matchMedia('(hover: hover)').matches && !document.getElementById('lgGlow')){
    var gl = document.createElement('div'); gl.id = 'lgGlow'; gl.setAttribute('aria-hidden', 'true');
    try { cv.parentNode.insertBefore(gl, cv.nextSibling); } catch (eG){ LS_ERR = eG; }
    var lgMove = function(e){ var g = document.getElementById('lgGlow'); if (!g){ window.removeEventListener('pointermove', lgMove); return; } g.style.transform = 'translate3d(' + e.clientX + 'px,' + e.clientY + 'px,0)'; };
    window.addEventListener('pointermove', lgMove, { passive:true });
  }
  cv.__stop = function(){ var e = document.getElementById('lgShine'); if (e) e.remove(); var g = document.getElementById('lgGlow'); if (g) g.remove(); };
}
