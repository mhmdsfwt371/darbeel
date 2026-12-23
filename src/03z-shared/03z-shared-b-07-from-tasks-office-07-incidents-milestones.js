function hseSet(i, patch){
  if (!may('approve')){ toast(t('تصحيح سجل الحوادث للمهندس وحده')); return; }
  var x = HSE.incidents[i];
  if (!x) return;
  Object.keys(patch).forEach(function(k){ x[k] = patch[k]; });
  x.editBy = STATE.meta.name || '';
  x.editAt = Date.now();
  hseRecount();
  CORE.dirty('hse', 'INC-' + (HSE.incidents.length - i), x);
  logEvent('تعديل حادث — ' + x.kind + ' \u00b7 ' + Object.keys(patch).join('،'));
}

PV.MILE_EDIT = ''; PV.MILE_NEW = false;

function mileDateSet(id, d){
  if (!may('settings')){ toast(t('مواعيد المعالم للمهندس وحده')); return; }
  var L = mileDates().filter(function(x){ return x.id !== id; });
  if (d) L.push({ id:id, d:d });
  STATE.mileDates = L;
  CORE.set('cfg', 'miles', L.slice());
  logEvent('موعد معلَم — ' + id + ' \u00b7 ' + (d || 'أُعيد إلى الاشتقاق'), id);
}
