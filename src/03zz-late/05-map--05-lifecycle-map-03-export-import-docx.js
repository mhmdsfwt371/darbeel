function exlLoad(){
  if (PV.EXLJS_READY || (typeof window !== 'undefined' && window.ExcelJS)){ PV.EXLJS_READY = true; return Promise.resolve(true); }
  if (PV.EXLJS_LOADING){ if (typeof toast === 'function') toast('\u23F3 ' + t('يُجهَّز محرّك الإكسل…')); return PV.EXLJS_LOADING; }
  if (typeof toast === 'function') toast('\u23F3 ' + t('يُجهَّز محرّك الإكسل…'));
  PV.EXLJS_LOADING = libLoad('vendor/exceljs/4.4.0/exceljs.min.js', '', 15000)
    .then(function(ok){ ok = !!(ok && window.ExcelJS); PV.EXLJS_READY = ok; if (!ok) setTimeout(function(){ PV.EXLJS_LOADING = null; }, 60000); return ok; });
  return PV.EXLJS_LOADING;
}
