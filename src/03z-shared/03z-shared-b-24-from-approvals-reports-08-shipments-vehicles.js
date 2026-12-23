function shipSet(id, patch){
  if (!may('inventory') && !may('money')){ toast(t('الشحنات للمشتريات والمستودع')); return; }
  var x = (STATE.ships || {})[id]; if (!x) return;
  Object.keys(patch).forEach(function(k){ x[k] = patch[k]; });

  if (patch.st === 'وصلت المستودع' && !x.got) x.got = todayISO();
  shipSave(x);
}

function vehSet(id, patch){
  if (!may('fleet') && !may('settings')){ toast(t('السيارات للمهندس والمشتريات')); return; }
  var v = vehOf(id); if (!v) return;
  Object.keys(patch).forEach(function(k){ v[k] = patch[k]; });
  vehSave(v);
}
