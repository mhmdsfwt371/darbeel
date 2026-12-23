PV.AL_RULES = [
  ['al_obs',     'alObsDays',     'معوّق مفتوح منذ أكثر من',  function(x, r, d){ return !!(r && svDone(r) && svHasChal(r)) && !(STATE.inss[x.id] && STATE.inss[x.id].status === 'مُركّب') && ageDays(r.at) > d; }],
  ['al_permit',  'alPermitDays',  'تصريح دخول معلّق منذ أكثر من', function(x, r, d){ return !!(r && r.access === 'يحتاج تصريح') && ageDays(r.at) > d; }],
  ['al_revisit', 'alRevisitDays', 'أُعيدت للزيارة ولم تُزَر منذ أكثر من', function(x, r, d){ return !!(r && r.review === 'revisit') && ageDays(r.revAt || r.at) > d; }],
  ['al_nophoto', 'alNoPhotoDays', 'ممسوحة بلا صور منذ أكثر من', function(x, r, d){ return !!(r && svDone(r)) && !recIsQuick(r) && !!svPhotoState(x, r) && ageDays(r.at) > d; }],
  ['al_assign',  'alAssignDays',  'مُسندة ولم تُزَر منذ أكثر من', function(x, r, d){ if (r) return false; var tk = taskKindOf(x.id, 'visit'); return !!(tk && tk.at && tk.status !== 'منجز' && ageDays(tk.at) > d); }],
  ['al_stale',   'alStaleDays',   'تحتاج زيارة أخرى ولم تُعَد منذ أكثر من', function(x, r, d){ return !!(r && r.access && r.access !== 'تم الوصول') && ageDays(r.at) > d; }]
];

function ageDays(ts){ return ts ? Math.floor((Date.now() - (+ts || 0)) / 864e5) : 0; }

PV.SV_PHO = '';

PV.SV_SHOW = 80;

var SV_VIEW = 'dash';

var SV_ZF = '';

PV.SV_WHY = [
  { ks:['mount'], e:'\u{1F3D7}', n:'يحتاج هيكل' }, { ks:['entry', 'multi'], e:'\u{1F6AA}', n:'المدخل' }, { ks:['beam', 'wide'], e:'\u{1F4CF}', n:'العارضة' },
  { ks:['block', 'legacy'], e:'\u{1F6A7}', n:'عائق' }, { ks:['height'], e:'\u2B06\uFE0F', n:'ارتفاع' }, { ks:['review'], e:'\u2753', n:'قيد المراجعة' }
];

PV.SV_WHY_ORDER = [3, 0, 1, 2, 4, 5];

function svPrimWhyAny(rec){
  if (!rec || rec.deleted) return -1; var cc = chalCats(rec); if (!cc.length) return -1;
  for (var q = 0; q < PV.SV_WHY_ORDER.length; q++){ var w = PV.SV_WHY[PV.SV_WHY_ORDER[q]]; if (w.ks.some(function(k){ return cc.indexOf(k) > -1; })) return PV.SV_WHY_ORDER[q]; }
  return 5;
}

PV.SV_STACK = [];

var SV_SUB = '';

PV.SV_COB_T = { ready:'مجمعات الشركات الجاهزة', prep:'مجمعات الشركات اللي فيها تجهيز', coord:'مجمعات الشركات المحتاجة تنسيق', todo:'مجمعات الشركات اللي لسه' };

function mfuObstaclesF(){ var O = mfuObstacles(); if (!MFU.flt.z && !MFU.flt.t) return O; return O.filter(function(o){ var tx = taxOf(o.x); return (!MFU.flt.z || tx.g === MFU.flt.z) && (!MFU.flt.t || tx.t === MFU.flt.t); }); }
