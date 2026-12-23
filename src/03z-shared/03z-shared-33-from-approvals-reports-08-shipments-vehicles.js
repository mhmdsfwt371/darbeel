PV.SHIP_Q = '';

function shipList(){
  var S = STATE.ships || {};
  return Object.keys(S).map(function(k){ return S[k]; }).filter(Boolean)
    .sort(function(a, b){ return (b.at || 0) - (a.at || 0); });
}

function shipSave(x){ STATE.ships = STATE.ships || {}; STATE.ships[x.id] = x; CORE.set('ships', x.id, x); statBump(); }

function shipLate(x){
  if (x.got || !x.eta) return 0;
  var d = Math.floor((Date.now() - new Date(x.eta + 'T12:00:00').getTime()) / 86400000);
  return d > 0 ? d : 0;
}

function shipWatch(){
  shipList().forEach(function(x){
    var late = shipLate(x);
    if (!late) return;
    if (x.warned === todayISO()) return;
    x.warned = todayISO();
    shipSave(x);
    notifPush('توريد', 'شحنة متأخرة: ' + x.ref + ' — ' + nm(late) + ' يومًا بعد الموعد المتوقَّع',
              { lv:'عاجل' });
  });
}

PV.ASN_LABEL = { srv:'زيارة', ins:'تركيب', dis:'فك', buy:'مشتريات', prep:'تهيئة', asm:'تجميع' };

function todayISO(){ return dayKey(); }

function msDay(ms){ return ms ? dayKey(+ms) : '—'; }

PV.VEH_KINDS_SEED = [
  { id:'pickup', n:'بيك أب — للعدّة', d:'تحمل العدّة والقطع إلى الموقع', cap:2 },
  { id:'sedan',  n:'سيدان — للتنقّل', d:'ينتقل بها الفريق بين النقاط',   cap:4 },
  { id:'van',    n:'فان',             d:'فريق كامل وعدّتُه معًا',        cap:7 },
  { id:'truck',  n:'شاحنة',           d:'نقل توريدٍ ثقيلٍ إلى المستودع',  cap:2 }
];

PV.VEH_Q = ''; PV.VEH_EDIT = '';

function vehKinds(){
  if (!Array.isArray(STATE.vehKinds) || !STATE.vehKinds.length)
    STATE.vehKinds = PV.VEH_KINDS_SEED.map(function(k){ return Object.assign({}, k); });
  return STATE.vehKinds;
}

function vehKindName(id){
  var k = vehKinds().filter(function(x){ return x.id === id; })[0];
  return (k && k.n) || id || '—';
}

function vehList(){
  var V = STATE.vehicles || {};
  return Object.keys(V).map(function(k){ return V[k]; }).filter(Boolean)
    .sort(function(a, b){ return arCmp(a.plate || '', b.plate || ''); });
}

function vehOf(id){ return (STATE.vehicles || {})[id] || null; }

function vehAsnList(){
  var A = STATE.vehAsn || {};
  return Object.keys(A).map(function(k){ return A[k]; })
    .filter(function(x){ return x && !x.end; });
}

function vehAsnOf(vid){
  return vehAsnList().filter(function(a){ return a.veh === vid; })[0] || null;
}

function vehSave(v){
  if (!STATE.vehicles) STATE.vehicles = {};
  STATE.vehicles[v.id] = v;
  CORE.set('vehicles', v.id, v);
  statBump();
}

function vehAsnAll(){
  var A = STATE.vehAsn || {};
  return Object.keys(A).map(function(k){ return A[k]; }).filter(Boolean);
}

PV.VEH_FIT = {
  ins:  ['pickup','van','truck'],
  dis:  ['pickup','van','truck'],
  prep: ['pickup','van'],
  asm:  ['pickup','van'],
  srv:  ['sedan','van','pickup'],
  buy:  ['pickup','truck','sedan','van']
};

function vehFits(kindVeh, kindWork){
  var ok = PV.VEH_FIT[kindWork];
  return !ok || ok.indexOf(kindVeh) > -1;
}

PV.VLOG_D = ''; PV.VLOG_Q = '';
