function swLater(){
  swCancel();

  setTimeout(function(){ if (SW_STATE.waiting && !SW_RELOADED) swApply(); }, 180000);
  toast(t('أُجّل — يُطبَّق عند الفتح القادم'));
}

PV.VER_FORCE_MS = 20000;
function verCheck(){
  toast(t('يُفحَص التحديث…'));
  return fetch('sw.js?ts=' + Date.now(), { cache:'reload' })
    .then(function(r){ return r.ok ? r.text() : ''; })
    .then(function(txt){
      var m = /darbeel-v(\d+\.\d+)/.exec(txt || '');
      var there = m ? ('V' + m[1]) : '', mine = appVer();
      if (SW_STATE.reg && SW_STATE.reg.update) { try { SW_STATE.reg.update(); } catch (e){ LS_ERR = e; } }
      if (there && mine && verNum(there) > verNum(mine)){
        var b = document.querySelector('.ver-tag');
        if (b) b.classList.add('upd');
        toast(t('نسخة') + ' ' + verShow(there) + ' ' + t('نزلت — تُحمَّل الآن'));

        if (SW_STATE.waiting || (SW_STATE.reg && SW_STATE.reg.waiting)){ verForce(there); return 'apply'; }
        setTimeout(function(){ verForce(there); }, PV.VER_FORCE_MS);
        return 'newer';
      }
      if (SW_STATE.waiting){ swNow(); return 'apply'; }
      toast(t('أنت على أحدث نسخة') + (mine ? ' — ' + verShow(mine) : ''));
      return 'current';
    })
    .catch(function(){ toast(t('تعذّر الفحص — لا شبكة')); return 'offline'; });
}

function verForce(there){
  if (SW_RELOADED || verNum(appVer()) >= verNum(there)) return 'done';
  if (typeof swBusy === 'function' && swBusy()){ setTimeout(function(){ verForce(there); }, PV.VER_FORCE_MS); return 'busy'; }
  SW_RELOADED = true;
  var go = function(){ try { location.reload(); } catch (e){ LS_ERR = e; } };
  if (navigator.serviceWorker && navigator.serviceWorker.getRegistration)
    navigator.serviceWorker.getRegistration().then(function(r){ return r ? r.unregister() : null; }).then(go, go);
  else go();
  return 'reload';
}
function quotaEstimate(){
  var users = cfgGet('users') || 150;
  var perDay = { survey:20, install:8, syncs:8 };
  var writes = users * (perDay.survey * 3 + perDay.install * 5 + 6 );

  var docs   = Object.keys(STATE.recs).length + Object.keys(STATE.inss).length
             + Object.keys(STATE.tasks).length;
  var firstPull = Math.max(60, Math.round(docs / Math.max(1, users)));
  var delta     = Math.round(users * 0.6);
  var reads  = users * (firstPull + (perDay.syncs - 1) * delta);
  var photos = users * (perDay.survey * 2 + perDay.install * 2);
  return {
    users:users, writes:writes, reads:reads, photos:photos,
    writeCap:20000, readCap:50000,
    writeOver: writes > 20000, readOver: reads > 50000,
    storeDay: Math.round(photos * 180 / 1024)
  };
}

function swClear(){
  if (SW_STATE.reg && SW_STATE.reg.active) SW_STATE.reg.active.postMessage('clear');
  if (typeof caches !== 'undefined') caches.keys().then(function(ks){ ks.filter(ownCache).forEach(function(k){ caches.delete(k); }); });
  toast(t('أُفرغ الكاش'));
}

function pwaInstall(){
  if (pwaStandalone()){ toast(t('التطبيق مثبَّت سلفًا — أنت تعمل عليه الآن')); return; }
  if (INSTALL_EVT){ INSTALL_EVT.prompt(); INSTALL_EVT = null; return; }

  if (pwaIOS()){ PV.POP_HELP = 'ios'; render(1); return; }
  if (pwaAndroid()){ lsSet('drb14.iosNudge', '0'); render(1); return; }
  toast(t('افتح قائمة المتصفّح واختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية»'));
}
