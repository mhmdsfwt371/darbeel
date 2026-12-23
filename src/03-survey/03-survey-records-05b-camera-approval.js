PV.CAP_GROUP = 'كاميرات المتابعة';

PV.CAP_KEYS = [
  ['loc', 'الموقع على الخريطة', 'صحيح', 'غير صحيح'],
  ['mdl', 'النوع والطراز', 'مطابق', 'غير مطابق'],
  ['run', 'حالة التشغيل', 'تعمل', 'لا تعمل']
];
PV.CAP_WHY = ['الموقع غير صحيح', 'النوع أو الطراز غير مطابق', 'لا تعمل', 'سبب آخر'];
PV.CAP_COL = { ok:'#22C55E', no:'#BE123C', '':'#94A3B8' };

function capScope(x){ if (prjGen()) return false;
  if (!x) return false;
  if (typeof onlyPass === 'function') return onlyPass(x, [PV.CAP_GROUP]);
  return typeof taxOf === 'function' && (taxOf(x) || {}).g === PV.CAP_GROUP;
}
function capInScope(id){ return capScope(typeof siteFind === 'function' ? siteFind(id) : null); }
function capOf(id){ return ((STATE.camap || {})[id]) || null; }
function capDecision(id){ var o = capOf(id); return o && (o.d === 'ok' || o.d === 'no') ? o.d : ''; }

function capMay(){
  var r = typeof effRole === 'function' ? effRole(ROLE) : ROLE;
  return ROLE === 'c_mcam' || r === 'engineer' || r === 'admin' || (typeof isBossHere === 'function' && isBossHere());
}

function capPending(){
  var it = (STATE.queue || []).filter(function(q){ return q && q.kind === 'cfg' && q.id === 'camappr'; })[0];
  return (it && it.v && it.v.m && typeof it.v.m === 'object') ? it.v.m : {};
}

function capChecksOk(o){ return !!o && o.loc === 'ok' && o.mdl === 'ok' && o.run === 'ok'; }
