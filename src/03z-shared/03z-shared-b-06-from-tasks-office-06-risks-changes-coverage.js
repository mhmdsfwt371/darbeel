function riskSet(id, patch){
  if (!may('settings')){ toast(t('سجل المخاطر للمهندس وحده')); return; }
  var r = risksList().filter(function(x){ return x.id === id; })[0];
  if (!r) return;
  Object.keys(patch).forEach(function(k){ r[k] = patch[k]; });
  if (patch.st === 'مغلق') r.closedAt = Date.now();
  r.at = Date.now();
  riskSave();
  logEvent('خطر — ' + id + ' \u00b7 ' + Object.keys(patch).join('،'), id);
}
