/* Single source of configurable values (CFG): rates, weights keyed by zone and type, numeric constants edited from Settings and synced to every device. */
PV.CFG_PULLED = false;
var CFG = {

  w:  {},
  dw: {},

  tgtSurvey:0, tgtInsCamp:0, tgtInsCor:0,
  tgtPrepCamp:0, tgtPrepCor:0, tgtAsmCamp:0, tgtAsmCor:0, tgtDis:0,

  insCamp:0, insCor:0, disOk:0, disBad:0,
  insType:{},
  nameEn:{},

  ph:0, otRate:0, warranty:0, days:0, hours:0, daysWeek:0,
  queueTtl:7,

  budgetAlert:0,

  alObsDays:14, alPermitDays:7, alRevisitDays:3, alNoPhotoDays:2, alAssignDays:3, alStaleDays:21,

  lists:{},

  avgRooms:{},
  stgCfg:0, stgVal:0, stgIns:0,

  dueSurvey:0, dueInstall:0, minCamp:0, minCor:0,

  minType:{},

  budCap:0, budApp:0, reservePct:0,

  bomQ:{},

  bomS:{},

  bomNvr:0,

  itPts:{}, itPrice:{}, itPrep:{}, itAsm:{},

  crewSup:{}, crewTech:{}, crewGear:{}, crewRate:{}
};

function cfgN(v){ var n = parseFloat(v); return isFinite(n) ? n : 0; }
function cfgKey(k){ return (k === undefined || k === null || k === '') ? null : String(k); }

PV.WKEY_CACHE = { lang:'', n:-1, map:null };
function wKeyNorm(k){
  if (LANG === 'ar' || !k) return k;
  var n = Object.keys(CAT_DEF).length;
  if (PV.WKEY_CACHE.lang !== LANG || PV.WKEY_CACHE.n !== n || !PV.WKEY_CACHE.map){
    var m = {}; Object.keys(CAT_DEF).forEach(function(ty){ var d = CAT_DEF[ty]; if (d && d.l){ m[t(d.l)] = d.l; } });
    PV.WKEY_CACHE = { lang:LANG, n:n, map:m };
  }
  var M = PV.WKEY_CACHE.map, i = k.indexOf('|');
  if (i < 0) return M[k] || k;
  var lab = k.slice(i + 1); return k.slice(0, i) + '|' + (M[lab] || lab);
}
function cfgGet(path, key){
  var k = cfgKey(key), o = CFG[path];
  if (k !== null && (path === 'w' || path === 'dw')){
    k = wKeyNorm(k);
    if (o && o[k] == null){
      var bar = k.indexOf('|'), z = bar < 0 ? '' : k.slice(0, bar + 1), lab = bar < 0 ? k : k.slice(bar + 1), al = PV.W_ALIAS[lab] || [];
      for (var ai = 0; ai < al.length; ai++){ if (o[z + al[ai]] != null) return cfgN(o[z + al[ai]]); }
    }
  }
  if (k === null) return cfgN(o);
  return cfgN(o && o[k]);
}
function cfgSet(path, key, val){
  if (typeof CFG_VER === 'number') CFG_VER++;
  var k = cfgKey(key);
  if (k !== null && (path === 'w' || path === 'dw')) k = wKeyNorm(k);
  if (k === null) CFG[path] = cfgN(val);
  else { if (!CFG[path] || typeof CFG[path] !== 'object') CFG[path] = {}; CFG[path][k] = cfgN(val); }
  cfgPushSoon(path);
}

PV._cfgT = 0; PV._cfgTouched = {};
function cfgPushSoon(path){
  PV._cfgTouched[path] = 1;
  if (typeof may !== 'function' || !may('settings')) return;
  if (PV._cfgT) return;
  PV._cfgT = setTimeout(function(){ PV._cfgT = 0; cfgPush(); }, 1200);
}
function cfgPush(){
  var doc = {};
  Object.keys(PV._cfgTouched).forEach(function(k){ if (k in CFG) doc[k] = CFG[k]; });
  if (!Object.keys(doc).length) return;
  CORE.dirty('cfg', 'points', doc);
}

function cfgWk(monthly){
  var d = cfgGet('days'), w = cfgGet('daysWeek');
  return d ? Math.round(cfgN(monthly) * (w / d)) : 0;
}

function cfgInput(path, key, opt){
  opt = opt || {};
  var v = cfgGet(path, key);
  return '<input type="number" inputmode="' + (opt.dec ? 'decimal' : 'numeric') + '"'
    + ' step="' + (opt.step || (opt.dec ? '0.5' : '1')) + '" min="0"'
    + (opt.max ? ' max="' + opt.max + '"' : '')
    + ' value="' + v + '"'
    + ' data-cfg="' + path + '"'
    + (cfgKey(key) !== null ? ' data-cfgk="' + esc(key) + '"' : '')
    + (opt.style ? ' style="' + opt.style + '"' : '')
    + '>';
}

function cfgDerived(v){
  return '<input type="number" value="' + v + '" readonly tabindex="-1"'
    + ' style="background:var(--surface-2);color:var(--ink-soft)">';
}

function T(){
  return {
    survey:   cfgGet('tgtSurvey'),
    insCamp:  cfgGet('tgtInsCamp'),  insCor:  cfgGet('tgtInsCor'),
    prepCamp: cfgGet('tgtPrepCamp'), prepCor: cfgGet('tgtPrepCor'),
    asmCamp:  cfgGet('tgtAsmCamp'),  asmCor:  cfgGet('tgtAsmCor'),
    dis:      cfgGet('tgtDis'),
    ins:      cfgGet('tgtInsCamp')  + cfgGet('tgtInsCor'),
    prep:     cfgGet('tgtPrepCamp') + cfgGet('tgtPrepCor'),
    asm:      cfgGet('tgtAsmCamp')  + cfgGet('tgtAsmCor')
  };
}
function K(){
  return {
    ph:cfgGet('ph'), days:cfgGet('days'), hours:cfgGet('hours'), daysWeek:cfgGet('daysWeek'),
    insCamp:cfgGet('insCamp'), insCor:cfgGet('insCor'),
    disOk:cfgGet('disOk'), disBad:cfgGet('disBad'),
    stgCfg:cfgGet('stgCfg'), stgVal:cfgGet('stgVal'), stgIns:cfgGet('stgIns')
  };
}

function itPts(id){ return cfgGet('itPts', id); }
function itPrice(id){ return cfgGet('itPrice', id); }
function itPrep(id){ return cfgGet('itPrep', id); }
function itAsm(id){ return cfgGet('itAsm', id); }

function crewVal(k, f){ return cfgGet('crew' + f, k); }
