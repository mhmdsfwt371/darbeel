function seedOnce(key, seed){
  if (!Array.isArray(STATE[key]) || !STATE[key].length) STATE[key] = (seed || []).slice();
  return STATE[key];
}

function itemsList(){
  if (!Array.isArray(STATE.items) || !STATE.items.length){
    STATE.items = (DATA.items || []).map(function(r){
      return { z:r[0], code:r[1], name:r[2], pts:r[3], price:r[4], prep:r[5], asm:r[6] };
    });
  }
  return STATE.items;
}

function itemName(code){
  var x = itemsList().filter(function(i){ return i.code === code; })[0];
  return (x && x.name) || code;
}

var REG_KIND = ''; PV.REG_ST = ''; var REG_Q = ''; PV.REG_EDIT = '';

function regList(){
  var out = [];
  Object.keys(STATE.tasks || {}).forEach(function(k){
    var x = STATE.tasks[k];
    if (x && x.site) out.push(x);
  });
  return out.sort(function(a, b){ return (b.at || 0) - (a.at || 0); });
}

function regStatus(x){
  if (x.status === 'معتمد') return { t:'منجَز', c:'ok' };
  var rv = svReview(STATE.recs[x.site]);
  if (x.kind === 'visit'){
    if (rv === 'revisit') return { t:'مردودة', c:'off' };
    if (rv === 'pending') return { t:'تنتظر الاعتماد', c:'acc' };
  }
  if (x.kind === 'install' && insDone(x.site)) return { t:'رُكِّبت', c:'ok' };
  if (x.kind === 'dis' && disDone(x.site))     return { t:'فُكَّت', c:'ok' };
  if (x.when && x.when < dayKey(Date.now()))   return { t:'متأخّرة', c:'off' };
  return { t:'مطلوبة', c:'warn' };
}

function itemSave(){
  STATE.items = itemsList().slice();
  CORE.set('cfg', 'items', STATE.items);
}

function movesList(){
  return (STATE.moves || []).slice().filter(Boolean)
    .sort(function(a,b){ return (b.at || 0) - (a.at || 0); });
}

function itemKey(v){

  var s0 = String(v == null ? '' : v).trim(); if (!s0) return '\u2014';
  var L = itemsList(), i;
  for (i = 0; i < L.length; i++) if (L[i].code === s0) return L[i].name || s0;
  return s0;
}

function itemCode(v){
  var s0 = String(v == null ? '' : v).trim(), L = itemsList(), i;
  for (i = 0; i < L.length; i++) if (L[i].code === s0) return s0;
  for (i = 0; i < L.length; i++) if (L[i].name === s0) return L[i].code;
  return s0;
}

function movAt(m){ if (!m) return 0; if (typeof m.ts === 'number') return m.ts; var a = m.at; if (typeof a === 'number') return a; var p = Date.parse(a); return isNaN(p) ? 0 : p + 86399999; }
function stockBalance(){
  var bal = {};
  function row(item){
    var k = itemKey(item);
    if (!bal[k]) bal[k] = { item:k, key:k, store:0, custody:0, used:0, scrap:0 };
    return bal[k];
  }

  movesList().slice().sort(function(a, b){ return movAt(a) - movAt(b); }).forEach(function(m){
    var r = row(m.item || '\u2014'), q = +m.qty || 0;
    if (m.kind === 'توريد')      r.store   += q;
    else if (m.kind === 'صرف'){  r.store   -= q; r.custody += q; }
    else if (m.kind === 'استهلاك'){ var fromC = Math.min(q, Math.max(0, r.custody)); r.custody -= fromC; r.store -= (q - fromC); r.used += q; }
    else if (m.kind === 'تصحيح استهلاك'){ r.used -= q; r.custody += q; }

    else if (m.kind === 'إرجاع'){ if (m.dis || /^فك /.test(m.note || '')){ r.used -= q; } else { r.custody -= q; } r.store += q; }
    else if (m.kind === 'شطب'){   if (m.dis || /^فك /.test(m.note || '')){ r.used -= q; } else { r.custody -= q; } r.scrap += q; }
  });
  return Object.keys(bal).map(function(k){ return bal[k]; })
    .sort(function(a,b){ return (b.store + b.custody) - (a.store + a.custody); });
}

function buysSpent(){

  var inC = trialInCost();
  var base = buysList().reduce(function(a,b){
    if (b.st !== 'معتمد') return a;
    if (b.trial && !inC) return a;
    return a + (+b.amt || 0); }, 0);
  return base + (inC ? trialsItemsSpend() : 0);
}
