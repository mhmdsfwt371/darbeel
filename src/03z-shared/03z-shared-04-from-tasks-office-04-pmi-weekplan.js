var BASE = null;

function baseDays(){
  if (!BASE) return { elapsed:0, total:0, pct:0 };
  var total = (BASE.months || 4) * (cfgGet('days') || 26);
  var elapsed = Math.min(total, Math.max(0,
    Math.round((Date.now() - BASE.at) / 86400000)));
  return { elapsed:elapsed, total:total, pct: total ? elapsed / total : 0 };
}

function evm(){
  if (!BASE) return null;
  var D = baseDays();
  var PV = Math.round(BASE.bac * D.pct);

  var earned = 0, done = 0;
  STATE.sites.forEach(function(x){
    if (svVisited(STATE.recs[x.id])){ earned += ptsSurvey(x); done++; }
    var r = STATE.inss[x.id];
    if (r && r.status === 'مُركّب' && r.approved) earned += ptsInstall(x);
  });
  var EV = Math.round(earned * BASE.ph), own = prjGen() ? prjEv(BASE.bac) : null; if (own){ EV = own.ev; PV = own.pv; }

  var AC = 0;
  scores().list.forEach(function(e){ AC += e.money; });
  buysList().forEach(function(b){ if (b.st === 'معتمد') AC += (+b.amt || 0); });
  AC = Math.round(own ? buysSpent() : AC);

  var SV = EV - PV, CV = EV - AC;
  var SPI = PV ? (EV / PV) : 0;
  var CPI = AC ? (EV / AC) : 0;
  var EAC = CPI ? Math.round(BASE.bac / CPI) : BASE.bac;
  var ETC = Math.max(0, EAC - AC);
  var VAC = BASE.bac - EAC;
  var TCPI = (BASE.bac - AC) ? ((BASE.bac - EV) / (BASE.bac - AC)) : 0;

  return { PV:PV, EV:EV, AC:AC, SV:SV, CV:CV,
           SPI:Math.round(SPI * 100) / 100, CPI:Math.round(CPI * 100) / 100,
           SPIx:SPI, CPIx:CPI, TCPIx:TCPI,
           EAC:EAC, ETC:ETC, VAC:VAC, TCPI:Math.round(TCPI * 100) / 100,
           BAC:BASE.bac, days:D, doneSites:done };
}

var WPLAN_WK = ''; PV.WPLAN_EDIT = '';

PV.WPLAN_PRI = ['عالية', 'متوسطة', 'منخفضة']; var WPLAN_ACT = null; PV.WPLAN_PREFILL = null;

function wplanUpdates(x){ return (Array.isArray(x.hist) ? x.hist : []).filter(function(h){ return h.f === 'upd' || h.f === 'result' || h.f === 'close'; }); }

function wplanWeek(){ return WPLAN_WK || mfuWeekKey(); }

function wplanItems(wk){ return pmoList('wplan').filter(function(x){ return x.wk === wk; }).sort(function(a, b){ return PV.WPLAN_PRI.indexOf(a.pri || 'متوسطة') - PV.WPLAN_PRI.indexOf(b.pri || 'متوسطة') || (a.at || 0) - (b.at || 0); }); }

function wplanLines(v){ return String(v || '').split(/\n+/).map(function(l){ return l.trim(); }).filter(Boolean); }
