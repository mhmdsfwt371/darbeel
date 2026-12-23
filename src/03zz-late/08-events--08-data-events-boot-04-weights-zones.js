function zoneCode(zone){
  if (PV.ZONE_CODE[zone]) return PV.ZONE_CODE[zone];
  var en = (D.en && D.en[zone]) || '';
  var a = String(en).replace(/[^A-Za-z]/g, '').toUpperCase();
  return a ? a.slice(0, 3) : 'NEW';
}

function mxDeclareGo(){
  if (!may('settings')){ toast(t('القطاعات للمهندس وحده')); return; }
  var g = function(id){ var e = document.getElementById(id); return e ? String(e.value || '').trim() : ''; };
  var zSel = g('mxdZ'), zone = zSel === '__new' ? g('mxdZn') : zSel;
  var tk = g('mxdT'), T = typesList();
  if (!zone){ toast(t('اكتب اسم القطاع')); return; }
  if (!T[tk]){ toast(t('اختر نوعًا')); return; }
  mxDeclare(zone, T[tk].l);
}
