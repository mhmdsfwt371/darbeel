function briefSet(id, st, d, ph){
  if (!briefMay()){ toast(t('الخلاصة للميدان والمهندس والهيئة')); return false; }
  ph = ph || briefPhase();
  var r = briefRec(id, ph), col = ph === 'install' ? 'inss' : ph === 'dis' ? 'diss' : 'recs';
  if (!r){ toast(t(ph === 'install' ? 'تُكتَب بعد التركيب' : ph === 'dis' ? 'تُكتَب بعد الفك' : 'تُكتَب بعد نزول الميدان إلى النقطة')); return false; }
  if (st) r.bst = st;
  if (d !== null && d !== undefined) r.brief = String(d).trim();
  r.briefBy = STATE.meta.name || ''; r.briefAt = Date.now();

  CORE.set(col, id, r);
  logEvent('الخلاصة (' + (ph === 'install' ? 'التركيب' : ph === 'dis' ? 'الفك' : 'المسح') + ') — ' + id + (st ? ' · ' + st : ''), id);
  toast(t('حُفظت التفاصيل')); render(1);
  if (MAP) mapPaint();
  return true;
}
