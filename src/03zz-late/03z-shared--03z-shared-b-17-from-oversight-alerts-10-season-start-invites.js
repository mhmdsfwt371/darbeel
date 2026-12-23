function ghRunNow(quiet){
  if (!may('provision')){ if (!quiet) toast(t('إنشاء الحسابات من المشرف فصاعدًا')); return Promise.resolve(false); }
  var tk = ghToken();
  if (!tk){

    if (!quiet) toast(t('لا مفتاح تشغيلٍ على هذا الجهاز — يحفظه مدير المشروع في ثوابت النظام، ثم يعمل الزر من هنا لكل من يُنشئ الحسابات'));
    return Promise.resolve(false);
  }
  toast(t('يُطلَب تشغيل الخادم…'));
  return fetch('https://api.github.com/repos/' + GH_REPO + '/actions/workflows/provision.yml/dispatches', {
    method:'POST',
    headers:{ 'Authorization':'Bearer ' + tk, 'Accept':'application/vnd.github+json', 'Content-Type':'application/json' },
    body:JSON.stringify({ ref:'main' })
  }).then(function(r){
    if (r.status === 204){
      PV.GH_RAN = Date.now();
      logEvent('تشغيل خادم الحسابات يدويًّا');
      toast(t('انطلق الخادم — الحسابات خلال دقيقة، وتصلك «تم» هنا فورًا'));
      render(1); return true;
    }
    if (r.status === 401 || r.status === 403){
      CFG.gh = Object.assign({}, CFG.gh || {}, { bad:Date.now(), badCode:r.status });
      toast(t('الخادم لم يُشغَّل (مفتاح التشغيل منتهٍ). اضغط «أنشئه من هذا الجهاز الآن» بجوار الحساب في القائمة'));
      logEvent('مفتاح تشغيل الحسابات رُفض — ' + r.status);
      render(1); return false;
    }
    toast(t('رفض GitHub التشغيل') + ' \u2014 ' + r.status);
    return false;
  }).catch(function(e){ toast(t('تعذّر الاتصال بـ GitHub') + ' \u2014 ' + String(e && e.message || '').slice(0, 40)); return false; });
}
