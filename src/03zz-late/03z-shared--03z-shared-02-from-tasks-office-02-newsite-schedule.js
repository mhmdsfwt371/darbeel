function typeCode(ty){
  if (PV.TYPE_CODE[ty]) return PV.TYPE_CODE[ty];
  var a = String(ty || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
  return a ? a.slice(0, 4) : 'NEW';
}
