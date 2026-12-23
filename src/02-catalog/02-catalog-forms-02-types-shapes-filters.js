/* Point classification and map shapes per type, owner taxonomy (five zones, eleven types), path filters, authority camera details, dispatch layer, camp path and the filter bar. */
var SHAPES = [['circle','دائرة'], ['square','مربّع'], ['diamond','معيّن'], ['triangle','مثلّث'],
              ['star','نجمة'], ['drop','قطرة']];

var SHAPE_UNIT = (function(){
  var U = {
    square:   [[-1,-1],[1,-1],[1,1],[-1,1]],
    diamond:  [[0,-1.25],[1.25,0],[0,1.25],[-1.25,0]],
    triangle: [[0,-1.35],[1.2,0.95],[-1.2,0.95]],
    star: [], drop: [[0,-1.6]]
  };
  for (var i = 0; i < 10; i++){
    var a = -Math.PI / 2 + i * Math.PI / 5, rr = (i % 2) ? 0.68 : 1.6;
    U.star.push([Math.cos(a) * rr, Math.sin(a) * rr]);
  }
  for (var g = -30; g <= 210; g += 30){
    var b = g * Math.PI / 180;
    U.drop.push([Math.cos(b) * 1.05, 0.35 + Math.sin(b) * 1.05]);
  }
  return U;
})();
function typeShape(ty){
  var d = typesList()[ty], b = CAT_DEF[ty];
  return (d && d.s) || (b && b.s) || 'circle';
}

(function(){
  var ring = function(n, r, rot){ var o = []; for (var i = 0; i < n; i++){ var a = rot + i * 2 * Math.PI / n; o.push([Math.cos(a) * r, Math.sin(a) * r]); } return o; };
  SHAPE_UNIT.tridown = [[0, 1.35], [1.2, -0.95], [-1.2, -0.95]];
  SHAPE_UNIT.hexagon = ring(6, 1.2, 0);
  SHAPE_UNIT.pentagon = ring(5, 1.3, -Math.PI / 2);
  var w = 0.42, l = 1.3;
  SHAPE_UNIT.plus = [[-w,-l],[w,-l],[w,-w],[l,-w],[l,w],[w,w],[w,l],[-w,l],[-w,w],[-l,w],[-l,-w],[-w,-w]];
})();
SHAPES.push(['tridown', 'مثلث مقلوب'], ['hexagon', 'سداسي'], ['pentagon', 'خماسي'], ['plus', 'زائد']);

(function(){
  SHAPE_UNIT.camera = [[-1.45,-0.9],[0.45,-0.9],[0.45,-0.3],[1.5,-0.9],[1.5,0.9],[0.45,0.3],[0.45,0.9],[-1.45,0.9]];
  var P = [[0, 1.65]];
  for (var g = -30; g <= 210; g += 30){ var b = g * Math.PI / 180; P.push([Math.cos(b) * 1.1, -0.4 - Math.sin(b) * 1.1]); }
  SHAPE_UNIT.pin = P;
})();
SHAPES.push(['camera', 'كاميرا'], ['pin', 'دبوس']);

(function(){
  var G = [[-1.3, 1.3], [-1.3, -0.15]], a, i;
  for (i = 0; i <= 6; i++){ a = Math.PI - i * Math.PI / 16; G.push([Math.cos(a) * 1.3, -0.15 - Math.sin(a) * 1.3]); }
  G.push([0, -1.85]);
  for (i = 10; i <= 16; i++){ a = Math.PI - i * Math.PI / 16; G.push([Math.cos(a) * 1.3, -0.15 - Math.sin(a) * 1.3]); }
  G.push([1.3, 1.3], [0.55, 1.3], [0.55, 0.05]);
  for (i = 0; i <= 6; i++){ a = i * Math.PI / 16; G.push([Math.cos(a) * 0.55, 0.05 - Math.sin(a) * 0.55]); }
  G.push([0, -0.75]);
  for (i = 10; i <= 16; i++){ a = i * Math.PI / 16; G.push([Math.cos(a) * 0.55, 0.05 - Math.sin(a) * 0.55]); }
  G.push([-0.55, 1.3]);
  SHAPE_UNIT.gate = G;
})();
SHAPES.push(['gate', 'بوابة']);
var TYPE_SHAPE_DEF = { 'ممر':'square', 'كاميرا':'camera', 'LPR':'pin', 'جيت واي':'star', 'حساس حرارة ورطوبة':'drop',
                       'بوابة':'diamond', 'محطة':'hexagon', 'جسر':'pentagon', 'مبنى':'plus', 'باب مسرح':'gate' };
function mapShapeOf(ty){ return TYPE_SHAPE_DEF[ty] || typeShape(ty); }

function siteShapeOf(x){ return mapShapeOf(x && x.type); }

function shapeSvg(shape, col){
  var U = SHAPE_UNIT[shape], f = esc(col || '#C6CFD7');
  var body = U
    ? '<polygon points="' + U.map(function(p){ return (p[0] * 6.2).toFixed(1) + ',' + (p[1] * 6.2).toFixed(1); }).join(' ') + '"/>'
    : '<circle r="6"/>';
  return '<svg class="lg-svg" viewBox="-10 -10 20 20" aria-hidden="true"><g fill="' + f + '">' + body + '</g></svg>';
}

PV.TAX_ALIAS = { 'كاميرات الرصد':'كاميرات المتابعة', 'المتابعة':'كاميرات المتابعة', 'محطات التوجيه':'مراكز التوجيه', 'كاميرات رصد':'كاميرات المتابعة' };
var TAX_G = ['البساتين', 'التلال', 'المروج', 'مراكز التوجيه', 'كاميرات المتابعة', 'المسرح الكبير'];
var TAX_T = ['مجمعات', 'مجمعات ترددية', 'ممرات', 'محطات قطار', 'كاميرات المتابعة', 'كاميرات قراءة اللوحات', 'أبواب المسرح الكبير', 'منشأة المدرجات', 'مبنى السرو', 'السدرة', 'محطات طريق الساحل', 'النخيل'];
PV.TAX_V = 3;

PV.TAX_TYPE_T = { 'مجمع':'مجمعات', 'ممر':'ممرات', 'محطة':'محطات قطار', 'جسر':'منشأة المدرجات', 'بوابة':'مبنى السرو', 'كاميرا':'كاميرات المتابعة', 'LPR':'كاميرات قراءة اللوحات', 'باب مسرح':'أبواب المسرح الكبير', 'مبنى':'مجمعات' };
function taxCalc(x){
  var z = String(x.zone || ''), ty = String(x.type || ''), nm0 = String(x.name || ''), cam = (ty === 'كاميرا' || ty === 'LPR');
  var t = PV.TAX_TYPE_T[ty] || (TAX_T.indexOf(ty) > -1 ? ty : 'مجمعات');

  if (ty === 'بوابة' && /^DRB-TRN-/.test(String(x.id || ''))) t = 'محطات قطار';
  if (t === 'مجمعات' && siteTard(x)) t = 'مجمعات ترددية';
  var g;
  if (ty === 'باب مسرح'){ g = 'المسرح الكبير'; }
  else if (/السدر/.test(z + ' ' + nm0)){ g = 'مراكز التوجيه'; t = 'السدرة'; }
  else if (/الساحل/.test(z + ' ' + nm0)){ g = 'مراكز التوجيه'; t = 'محطات طريق الساحل'; }
  else if (/النخيل/.test(z + ' ' + nm0)){ g = 'مراكز التوجيه'; t = 'النخيل'; }
  else if (/التوجيه/.test(z)){ g = 'مراكز التوجيه'; }
  else if (z === 'المدرجات' || (cam && (/المدرجات/.test(String(x.region || '')) || /^DRB-STD-/.test(String(x.id || ''))))){ g = cam ? 'كاميرات المتابعة' : 'البساتين'; t = 'منشأة المدرجات'; }
  else if (z === 'البساتين'){ g = cam ? 'كاميرات المتابعة' : 'البساتين'; }
  else if (z === 'التلال' || z === 'مبنى السرو'){ g = 'التلال'; if (z === 'مبنى السرو') t = 'مبنى السرو'; }
  else if (/المروج/.test(z)){ g = 'المروج'; }
  else if (/قطار/.test(z)){ t = 'محطات قطار'; g = /المروج/.test(nm0) ? 'المروج' : (/التلال/.test(nm0) ? 'التلال' : 'البساتين'); }
  else g = TAX_G.indexOf(z) > -1 ? z : 'البساتين';
  return { g:g, t:t };
}
function taxOf(x){ if (prjGen()) return { g:(x && x.zone) || '', t:x ? (typesList()[x.type] || {}).l || x.type : '' };
  if (!x) return { g:'', t:'' };
  var ctC = ((STATE.recs || {})[x.id] || {}).ctype || '';
  if (x._tax && x._taxV === PV.TAX_V && x._taxC === ctC) return x._tax;
  var r = taxCalc(x);
  var tg = PV.TAX_ALIAS[x.tg] || x.tg, tt = PV.TAX_ALIAS[x.tt] || x.tt;
  if (tg && TAX_G.indexOf(tg) > -1) r.g = tg;
  if (tt && TAX_T.indexOf(tt) > -1) r.t = tt;
  x._tax = r; x._taxV = PV.TAX_V; x._taxC = ctC; return r;
}
PV.TAX_DEF = { 'مجمعات':{ l:'مجمعات', i:'\u{1F3D8}', c:'#3ED598' }, 'ممرات':{ l:'ممرات', i:'\u{1F6E3}', c:'#4FA3FF' }, 'محطات قطار':{ l:'محطات قطار', i:'\u{1F686}', c:'#F2C960' }, 'كاميرات المتابعة':{ l:'كاميرات المتابعة', i:'\u{1F4F7}', c:'#C77DFF' }, 'منشأة المدرجات':{ l:'منشأة المدرجات', i:'\u{1F309}', c:'#E8873A' }, 'مبنى السرو':{ l:'مبنى السرو', i:'\u{1F3DB}', c:'#38B2AC' }, 'السدرة':{ l:'السدرة', i:'\u{1F693}', c:'#FF6B6B' }, 'محطات طريق الساحل':{ l:'محطات طريق الساحل', i:'\u{1F693}', c:'#FF8E53' }, 'النخيل':{ l:'النخيل', i:'\u{1F693}', c:'#FFB347' } };

PV.TAX_DEF['أبواب المسرح الكبير'] = { l:'أبواب المسرح الكبير', i:'\u{1F3AD}', c:'#D4A017' };
PV.TAX_DEF['كاميرات قراءة اللوحات'] = { l:'كاميرات قراءة اللوحات', i:'\u{1F694}', c:'#FF6B6B' };
PV.TAX_DEF['مجمعات ترددية'] = { l:'مجمعات ترددية', i:'\u{1F3D8}', c:'#F59E0B' };

function catDefOf(x){ var d = CAT_DEF[x && x.type] || { l:(x && x.type) || '', i:'\u25CF', c:'#8A939D' }; return (typeof egIsGate === 'function' && egIsGate(x)) ? { l:'بوابات القطار', i:'\u{1F6AA}', c:'#F2C960' } : d; }
var CAT_DEF = {
  'مجمع':   { l:'مجمعات',          i:'\u{1F3D8}', c:'#3ED598' },
  'ممر':    { l:'ممرات',           i:'\u{1F6E3}', c:'#4FA3FF' },
  'جسر':    { l:'منشأة المدرجات',   i:'\u{1F309}', c:'#E8873A' },
  'كاميرا': { l:'كاميرات المتابعة', i:'\u{1F4F7}', c:'#C77DFF' },
  'محطة':   { l:'محطات القطار',    i:'\u{1F686}', c:'#F2C960' },
  'بوابة':  { l:'مبنى السرو',       i:'\u{1F3DB}', c:'#38B2AC' },
  'مبنى':   { l:'منشآت التسكين',   i:'\u{1F3E2}', c:'#B8C4BF' },

  'باب مسرح': { l:'أبواب المسرح الكبير', i:'\u{1F3AD}', c:'#D4A017' },

  'LPR':    { l:'مراكز التوجيه', i:'\u{1F694}', c:'#FF6B6B' },

  'جيت واي':           { l:'جيت واي',                 i:'\u{1F4E1}', c:'#22D3EE', s:'star' },
  'حساس حرارة ورطوبة': { l:'حساسات الحرارة والرطوبة', i:'\u{1F321}', c:'#F472B6', s:'drop' }
};

if (prjGen()){ CAT_DEF = prjTypes(); TYPE_SHAPE_DEF = {}; TAX_G = prjZones(); TAX_T = Object.keys(CAT_DEF).map(function(k){ return CAT_DEF[k].l; }); PV.TAX_DEF = {}; Object.keys(CAT_DEF).forEach(function(k){ PV.TAX_DEF[CAT_DEF[k].l] = CAT_DEF[k]; }); PV.TAX_ALIAS = {}; }
var CAT_DEF_BASE = JSON.parse(JSON.stringify(CAT_DEF));

var FILT = { zone:'', type:'', work:'', life:'', route:'', floor:'', mck:'', mcr:'' };
function routesList(){
  var r = {};
  (STATE.sites || []).forEach(function(x){ if (x && x.route) r[x.route] = (r[x.route] || 0) + 1; });
  return r;
}

function tardBarStats(zone){
  var o = { conf:0, withBar:0, bars:0, noCount:0, pending:0, normal:0 };
  (STATE.sites || []).forEach(function(x){
    if (x.type !== 'مجمع' || x.hidden || x.deleted) return;
    if (zone && taxOf(x).g !== zone) return;
    var r = (STATE.recs || {})[x.id], ct = r && !r.deleted ? r.ctype : '';
    if (siteTard(x)){ o.conf++; var n = siteTbar(x); if (n > 0){ o.withBar++; o.bars += n; } else o.noCount++; }
    else if (ct === 'عادي') o.normal++;
  });
  return o;
}
function tardBarHtml(){ if (prjGen()) return '';
  var S = tardBarStats();
  var pill = function(n, l, c){ return '<span class="pill" style="border-color:' + c + ';color:' + c + '"><b class="num">' + nm(n) + '</b> ' + esc(t(l)) + '</span>'; };
  return '<div class="card" style="margin:0 0 10px;border-inline-start:4px solid #F59E0B"><div class="hint" style="margin:0 0 2px">' + esc(t('المجمعات')) + ' \u00b7 ' + esc(t('من المسح الميداني')) + '</div>'
    + '<div style="font-weight:800;font-size:18px;margin:0 0 4px">' + esc(t('حصر بوابات التوجيه')) + ': <span class="num">' + nm(S.bars) + '</span> ' + esc(t('بوابة')) + ' <span class="hint" style="font-size:13px;margin:0">' + esc(t('في')) + ' ' + nm(S.withBar) + ' ' + esc(t('مجمعا ترددي')) + '</span></div>'
    + '<div class="hint" style="margin:0 0 6px">' + esc(t('الحاجز التنظيمي للتوجيه — المجمع الذي فيه بوابة توجيهٍ ترددي، يختاره الفني أو المشرف في نموذج المسح ويكتب عدد بواباته')) + '</div>'
    + '<div style="display:flex;flex-wrap:wrap;gap:6px">' + pill(S.conf, 'مجمع ترددي', '#F59E0B') + pill(S.noCount, 'ترددي بلا عدد بوابات بعد', '#EF4444') + '</div>'

    + '<table class="tbl" style="margin:8px 0 0"><thead><tr><th>' + esc(t('القطاع')) + '</th><th>' + esc(t('مجمع ترددي')) + '</th><th>' + esc(t('بوابات التوجيه')) + '</th><th>' + esc(t('ترددي بلا عدد بوابات بعد')) + '</th><th>' + esc(t('عادي')) + '</th></tr></thead><tbody>'
    + ['البساتين', 'التلال', 'المروج'].map(function(z){ var Z = tardBarStats(z); if (!Z.conf && !Z.normal) return ''; return '<tr><td>' + esc(t(z)) + '</td><td class="num">' + nm(Z.conf) + '</td><td class="num"><b>' + nm(Z.bars) + '</b></td><td class="num">' + nm(Z.noCount) + '</td><td class="num">' + nm(Z.normal) + '</td></tr>'; }).join('')
    + '</tbody></table></div>';
}

function taxUsersChanged(){ PV.TAX_V++; FILT_CACHE = null; }
function ctNameRole(name){ var U = STATE.users || {}; for (var k in U) if (U[k] && U[k].name === name) return U[k].role || ''; return ''; }
function ctSrc(r, key){
  if (!r || r.deleted || r[key] == null || r[key] === '') return null;
  var last = null; (Array.isArray(r.edits) ? r.edits : []).forEach(function(e){ if (e && e.k === key) last = e; });
  var by = '', at = 0, via = '', stB = r[key + 'By'], stA = r[key + 'At'] || 0;
  if (stB && (!last || stA >= (last.at || 0))){ by = stB; at = stA; via = 'form'; }
  else if (last && String(last.v) === String(r[key])){ by = last.by || ''; at = last.at || 0; via = 'edit'; }

  else if (r.by){ by = r.by; at = r.at || 0; via = 'visit'; }
  return { v:r[key], by:by, at:at, via:via, field:!!by && isFieldRole(ctNameRole(by)) };
}
function ctypeSrc(x){ return x ? ctSrc((STATE.recs || {})[x.id], 'ctype') : null; }

function tardHills(x){ if (prjGen()) return false; return !!x && x.type === 'مجمع' && x.zone === 'التلال'; }
function tardGates(x){ var ts = x ? ctSrc((STATE.recs || {})[x.id], 'tbar') : null, n = ts && ts.field ? Math.floor(+ts.v || 0) : 0; return n > 0 ? n : 0; }
function siteTard(x){ if (prjGen()) return false;
  if (!x) return false;
  if (tardHills(x)){ var r = (STATE.recs || {})[x.id]; return !!(r && !r.deleted && r.ctype === 'ترددي' && tardGates(x) > 0); }
  var cs = ctypeSrc(x); return !!(cs && cs.field && cs.v === 'ترددي');
}
function siteTbar(x){ return siteTard(x) ? tardGates(x) : 0; }
function filtOn(){ return !!(FILT.zone || FILT.type || FILT.work || FILT.life || FILT.stg || FILT.exec || FILT.ccg || FILT.taf || FILT.scope || FILT.demo || FILT.mck || FILT.mcr || FILT.route || (FILT.floor !== '' && FILT.floor != null) || PV.CO_SEL.length); }

function modeStageOf(x, mode){ return (mode === 'dis' ? disDone(x.id) : insDone(x.id)) ? 'done' : (asnOf(x.id) ? 'asn' : 'wait'); }

function filtTafIs(x, k){
  if (typeof tafPhase !== 'function' || !tafPlanMeta() || !(tafScopeOk(x) || tafPlan(x.id))) return false;
  return (tafPhase(x.id) || 'none') === k;
}
function filtPass(x){
  if (FILT.zone && taxOf(x).g !== FILT.zone) return false;
  if (FILT.type && taxOf(x).t !== FILT.type) return false;
  if (FILT.work && x.work !== FILT.work) return false;
  if (FILT.route && x.route !== FILT.route) return false;

  if ((FILT.mck || FILT.mcr) && (taxOf(x).g !== 'كاميرات المتابعة' || !mcPass(x, FILT.mck, FILT.mcr))) return false;
  if (FILT.floor !== '' && FILT.floor != null && (FILT.floor === '*' ? siteFloor(x) == null : siteFloor(x) !== +FILT.floor)) return false;

  if (FILT.life && typeof lifeOf === 'function' && lifeOf(x) !== FILT.life) return false;
  if (FILT.stg){ var sp = String(FILT.stg).split(':'); if (sp[0] === FIELD_MODE && modeStageOf(x, sp[0]) !== sp[1]) return false; }
  if (FILT.exec && typeof execStatusMemo === 'function'){ var exL = execLabelOf(execStatusMemo(x)); if (FILT.exec === '*' ? execIsNone(exL) : exL !== FILT.exec) return false; }
  if (FILT.ccg && typeof ccGroupsOfSite === 'function'){ var cgs = ccGroupsOfSite(x); if (FILT.ccg === '*' ? !cgs.length : cgs.indexOf(FILT.ccg) < 0) return false; }
  if (FILT.taf && !filtTafIs(x, FILT.taf)) return false;
  if (FILT.scope && scopeOf(x) !== FILT.scope) return false;
  if (FILT.demo && !x.pilot) return false;

  if (PV.CO_SEL.length && PV.CO_SEL.indexOf(x.co) < 0) return false;
  return true;
}

function catCounts(){
  var z = {}, ty = {}, wk = {}, n = 0;
  for (var i = 0; i < STATE.sites.length; i++){
    var x = STATE.sites[i];
    var tx = taxOf(x), okZ = !FILT.type || tx.t === FILT.type;
    var okT = !FILT.zone || tx.g === FILT.zone;
    if (okZ) z[tx.g] = (z[tx.g] || 0) + 1;
    if (okT) ty[tx.t] = (ty[tx.t] || 0) + 1;
    if (filtPass(x)){ n++; if (x.work) wk[x.work] = (wk[x.work] || 0) + 1; }
  }
  return { zone:z, type:ty, work:wk, shown:n };
}

var CAM_INFO = {"DRB-BSN-CAM-0001":[1,[["F",1]],"إشارة جيدة — خط رؤيةٍ واضح","NORTH",0],"DRB-BSN-CAM-0002":[1,[["F",1]],"إشارة جيدة — خط رؤيةٍ واضح","NORTH",1],"DRB-BSN-CAM-0003":[1,[["P",1]],"إشارة جيدة — خط رؤيةٍ واضح","NORTH",0],"DRB-BSN-CAM-0004":[1,[["F",1]],"خلل في إعداد الشبكة (VLAN)","NORTH",0],"DRB-BSN-CAM-0005":[1,[["F",1]],"إشارة جيدة — خط رؤيةٍ واضح","NORTH",0],"DRB-BSN-CAM-0006":[1,[["F",1]],"لا تصلها الشبكة — لا خط رؤية","NORTH",0],"DRB-BSN-CAM-0007":[1,[["F",1]],"إشارة جيدة — خط رؤيةٍ واضح","NORTH",0],"DRB-BSN-CAM-0008":[1,[["F",1]],"إشارة ضعيفة","NORTH",0],"DRB-BSN-CAM-0009":[1,[["F",1]],"إشارة جيدة — خط رؤيةٍ واضح","NORTH",1],"DRB-BSN-CAM-0010":[1,[["F",1]],"إشارة ضعيفة","NORTH",1],"DRB-BSN-CAM-0011":[1,[["F",1]],"إشارة جيدة — خط رؤيةٍ واضح","NORTH",1],"DRB-BSN-CAM-0012":[1,[["F",1]],"إشارة جيدة — خط رؤيةٍ واضح","NORTH",1],"DRB-BSN-CAM-0013":[1,[["F",1]],"خلل في إعداد الشبكة (VLAN)","NORTH",0],"DRB-BSN-CAM-0014":[1,[["F",1]],"إشارة ضعيفة — يلزم استبدال الهوائي بطراز Power Beam","NORTH",0],"DRB-BSN-CAM-0015":[1,[["F",1]],"خلل في إعداد الشبكة (VLAN)","NORTH",0],"DRB-BSN-CAM-0016":[1,[["P",1]],"خلل في إعداد الشبكة (VLAN)","NORTH",1],"DRB-BSN-CAM-0017":[1,[["F",1]],"إشارة ضعيفة","NORTH",0],"DRB-BSN-CAM-0018":[1,[["F",1]],"إشارة ضعيفة","NORTH",0],"DRB-BSN-CAM-0019":[2,[["P",2]],"إشارة جيدة — خط رؤيةٍ واضح","NORTH",0],"DRB-BSN-CAM-0020":[1,[["F",1]],"إشارة جيدة — خط رؤيةٍ واضح","NORTH",1],"DRB-BSN-CAM-0021":[1,[["F",1]],"إشارة ضعيفة","NORTH",0],"DRB-BSN-CAM-0022":[1,[["F",1]],"إشارة ضعيفة","NORTH",0],"DRB-BSN-CAM-0023":[1,[["F",1]],"إشارة ضعيفة","NORTH",0],"DRB-BSN-CAM-0024":[1,[["P",1]],"إشارة جيدة — خط رؤيةٍ واضح","NORTH",0],"DRB-BSN-CAM-0025":[1,[["F",1]],"إشارة جيدة — خط رؤيةٍ واضح","NORTH",0],"DRB-BSN-CAM-0026":[1,[["F",1]],"لا تصلها الشبكة — لا خط رؤية","NORTH",0],"DRB-BSN-CAM-0027":[1,[["F",1]],"إشارة جيدة — خط رؤيةٍ واضح","NORTH",1],"DRB-BSN-CAM-0028":[1,[["F",1]],"إشارة جيدة — خط رؤيةٍ واضح","EAST 2",1],"DRB-BSN-CAM-0029":[1,[["P",1]],"إشارة جيدة — خط رؤيةٍ واضح","EAST 1",0],"DRB-BSN-CAM-0030":[1,[["F",1]],"إشارة جيدة — خط رؤيةٍ واضح","EAST 2",0],"DRB-BSN-CAM-0031":[1,[["F",1]],"إشارة جيدة — خط رؤيةٍ واضح","EAST 1",0],"DRB-BSN-CAM-0032":[1,[["F",1]],"إشارة جيدة — خط رؤيةٍ واضح","EAST 2",0],"DRB-BSN-CAM-0033":[1,[["F",1]],"إشارة ضعيفة — يلزم استبدال الهوائي بطراز Power Beam","EAST 1",1],"DRB-BSN-CAM-0034":[1,[["F",1]],"إشارة جيدة — خط رؤيةٍ واضح","EAST 2",0],"DRB-BSN-CAM-0035":[2,[["F",2]],"إشارة جيدة — خط رؤيةٍ واضح","EAST 1",0],"DRB-BSN-CAM-0036":[2,[["P",2]],"إشارة ضعيفة — يلزم استبدال الهوائي بطراز Power Beam","EAST 2",1],"DRB-BSN-CAM-0037":[2,[["F",2]],"إشارة ضعيفة","EAST 1",0],"DRB-BSN-CAM-0038":[2,[["P",2]],"لا تصلها الشبكة — لا خط رؤية","EAST 2",0],"DRB-BSN-CAM-0039":[1,[["P",1]],"إشارة جيدة — خط رؤيةٍ واضح","EAST 1",1],"DRB-BSN-CAM-0040":[1,[["P",1]],"إشارة ضعيفة","EAST 2",1],"DRB-BSN-CAM-0041":[1,[["F",1]],"إشارة جيدة — خط رؤيةٍ واضح","EAST 1",0],"DRB-BSN-CAM-0042":[1,[["F",1]],"إشارة جيدة — خط رؤيةٍ واضح","EAST 2",0],"DRB-BSN-CAM-0043":[1,[["F",1]],"إشارة ضعيفة — يلزم استبدال الهوائي بطراز Power Beam","EAST 1",1],"DRB-BSN-CAM-0044":[1,[["F",1]],"إشارة ضعيفة — يلزم استبدال الهوائي بطراز Power Beam","EAST 2",0],"DRB-BSN-CAM-0045":[1,[["P",1]],"إشارة ضعيفة","EAST 1",1],"DRB-BSN-CAM-0046":[1,[["F",1]],"إشارة ضعيفة — يلزم استبدال الهوائي بطراز Power Beam","EAST 2",0],"DRB-BSN-CAM-0047":[2,[["P",2]],"إشارة ضعيفة — يلزم استبدال الهوائي بطراز Power Beam","EAST 1",0],"DRB-BSN-CAM-0048":[1,[["F",1]],"إشارة جيدة — خط رؤيةٍ واضح","EAST 2",0],"DRB-BSN-CAM-0049":[1,[["F",1]],"إشارة جيدة — خط رؤيةٍ واضح","WEST",1],"DRB-BSN-CAM-0050":[1,[["P",1]],"إشارة جيدة — خط رؤيةٍ واضح","WEST",0],"DRB-BSN-CAM-0051":[1,[["P",1]],"إشارة ضعيفة — يلزم استبدال الهوائي بطراز Power Beam","WEST",0],"DRB-BSN-CAM-0052":[1,[["F",1]],"إشارة جيدة — خط رؤيةٍ واضح","WEST",0],"DRB-BSN-CAM-0053":[1,[["F",1]],"إشارة جيدة — خط رؤيةٍ واضح","WEST",0],"DRB-BSN-CAM-0054":[1,[["P",1]],"إشارة ضعيفة","WEST",1],"DRB-BSN-CAM-0055":[1,[["F",1]],"إشارة ضعيفة — يلزم استبدال الهوائي بطراز Power Beam","WEST",1],"DRB-BSN-CAM-0056":[1,[["F",1]],"إشارة جيدة — خط رؤيةٍ واضح","WEST",0],"DRB-BSN-CAM-0057":[1,[["F",1]],"إشارة جيدة — خط رؤيةٍ واضح","WEST",0],"DRB-BSN-CAM-0058":[1,[["F",1]],"إشارة ضعيفة — يلزم استبدال الهوائي بطراز Power Beam","WEST",0],"DRB-BSN-CAM-0059":[1,[["F",1]],"إشارة ضعيفة","WEST",0],"DRB-STD-CAM-0001":[2,[["P",2]],"إشارة جيدة — خط رؤيةٍ واضح","NORTH",0],"DRB-STD-CAM-0002":[1,[["F",1]],"إشارة جيدة — خط رؤيةٍ واضح","STANDS",0],"DRB-STD-CAM-0003":[1,[["F",1]],"إشارة جيدة — خط رؤيةٍ واضح","STANDS",0],"DRB-STD-CAM-0004":[1,[["F",1]],"إشارة ضعيفة","STANDS",0],"DRB-STD-CAM-0005":[1,[["P",1]],"لا تصلها الشبكة — لا خط رؤية","NORTH",0],"DRB-STD-CAM-0006":[1,[["F",1]],"إشارة جيدة — خط رؤيةٍ واضح","STANDS",0],"DRB-STD-CAM-0007":[1,[["F",1]],"خلل في إعداد الشبكة (VLAN)","STANDS",0],"DRB-STD-CAM-0008":[1,[["F",1]],"إشارة ضعيفة","STANDS",1],"DRB-STD-CAM-0009":[1,[["P",1]],"إشارة جيدة — خط رؤيةٍ واضح","NORTH",0],"DRB-STD-CAM-0010":[1,[["F",1]],"إشارة ضعيفة — يلزم استبدال الهوائي بطراز Power Beam","STANDS",1],"DRB-STD-CAM-0011":[1,[["F",1]],"إشارة جيدة — خط رؤيةٍ واضح","STANDS",0],"DRB-STD-CAM-0012":[1,[["F",1]],"خلل في إعداد الشبكة (VLAN)","STANDS",1],"DRB-STD-CAM-0013":[1,[["P",1]],"إشارة جيدة — خط رؤيةٍ واضح","NORTH",0],"DRB-STD-CAM-0014":[1,[["F",1]],"إشارة جيدة — خط رؤيةٍ واضح","STANDS",0],"DRB-STD-CAM-0015":[1,[["F",1]],"إشارة جيدة — خط رؤيةٍ واضح","STANDS",1],"DRB-STD-CAM-0016":[1,[["F",1]],"إشارة جيدة — خط رؤيةٍ واضح","STANDS",1],"DRB-STD-CAM-0017":[1,[["P",1]],"إشارة ضعيفة","NORTH",0],"DRB-STD-CAM-0018":[1,[["F",1]],"إشارة جيدة — خط رؤيةٍ واضح","STANDS",0],"DRB-STD-CAM-0019":[1,[["F",1]],"إشارة ضعيفة","STANDS",0],"DRB-STD-CAM-0020":[1,[["F",1]],"لا تصلها الشبكة — لا خط رؤية","STANDS",0]};

PV.CAM_NET = {"DRB-BSN-CAM-0001":{"cpe":"1","ant":"10.90.17.21","sector":"NORTH","secAnt":"WEST 10.90.17.9","status":"Good Signal Clear LOS","cams":[{"n":"2","kind":"F","model":"BULLET-8MP","ip":"10.90.20.3","vlan":"1"}]},"DRB-BSN-CAM-0002":{"cpe":"2","ant":"10.90.17.22","sector":"NORTH","secAnt":"WEST 10.90.17.9","status":"Good Signal Clear LOS","cams":[{"n":"4","kind":"F","model":"BULLET-8MP","ip":"10.90.20.5","vlan":"1"}]},"DRB-BSN-CAM-0003":{"cpe":"3","ant":"10.90.17.23","sector":"NORTH","secAnt":"WEST 10.90.17.9","status":"Good Signal Clear LOS","cams":[{"n":"6","kind":"P","model":"PTZ-8MP","ip":"10.90.20.7","vlan":"1"}]},"DRB-BSN-CAM-0004":{"cpe":"4","ant":"10.90.17.24","sector":"NORTH","secAnt":"WEST 10.90.17.9","status":"VLAN ISSUE","cams":[{"n":"8","kind":"F","model":"BULLET-8MP","ip":"10.90.20.9","vlan":"1"}]},"DRB-BSN-CAM-0005":{"cpe":"5","ant":"10.90.17.25","sector":"NORTH","secAnt":"WEST 10.90.17.9","status":"Good Signal Clear LOS","cams":[{"n":"10","kind":"F","model":"BULLET-8MP","ip":"10.90.20.11","vlan":"1"}]},"DRB-BSN-CAM-0006":{"cpe":"6","ant":"10.90.17.26","sector":"NORTH","secAnt":"WEST 10.90.17.9","status":"NOT REACHABLE NO LINE OF SIGHT","cams":[{"n":"12","kind":"F","model":"BULLET-8MP","ip":"10.90.20.13","vlan":"1"}]},"DRB-BSN-CAM-0007":{"cpe":"7","ant":"10.90.17.27","sector":"NORTH","secAnt":"WEST 10.90.17.9","status":"Good Signal Clear LOS","cams":[{"n":"14","kind":"F","model":"BULLET-8MP","ip":"10.90.20.15","vlan":"1"}]},"DRB-BSN-CAM-0008":{"cpe":"8","ant":"10.90.17.28","sector":"NORTH","secAnt":"WEST 10.90.17.9","status":"Week Signal","cams":[{"n":"16","kind":"F","model":"BULLET-8MP","ip":"10.90.20.17","vlan":"1"}]},"DRB-BSN-CAM-0009":{"cpe":"9","ant":"10.90.17.29","sector":"NORTH","secAnt":"WEST 10.90.17.9","status":"Good Signal Clear LOS","cams":[{"n":"18","kind":"F","model":"BULLET-8MP","ip":"10.90.20.19","vlan":"1"}]},"DRB-BSN-CAM-0010":{"cpe":"10","ant":"10.90.17.30","sector":"NORTH","secAnt":"WEST 10.90.17.9","status":"Week Signal","cams":[{"n":"20","kind":"F","model":"BULLET-8MP","ip":"10.90.20.21","vlan":"1"}]},"DRB-BSN-CAM-0011":{"cpe":"11","ant":"10.90.17.31","sector":"NORTH","secAnt":"WEST 10.90.17.9","status":"Good Signal Clear LOS","cams":[{"n":"22","kind":"F","model":"BULLET-8MP","ip":"10.90.20.23","vlan":"1"}]},"DRB-BSN-CAM-0012":{"cpe":"12","ant":"10.90.17.32","sector":"NORTH","secAnt":"WEST 10.90.17.9","status":"Good Signal Clear LOS","cams":[{"n":"24","kind":"F","model":"BULLET-8MP","ip":"10.90.20.25","vlan":"1"}]},"DRB-BSN-CAM-0013":{"cpe":"13","ant":"10.90.17.33","sector":"NORTH","secAnt":"WEST 10.90.17.9","status":"VLAN ISSUE","cams":[{"n":"26","kind":"F","model":"BULLET-8MP","ip":"10.90.20.27","vlan":"1"}]},"DRB-BSN-CAM-0014":{"cpe":"14","ant":"10.90.17.34","sector":"NORTH","secAnt":"WEST 10.90.17.9","status":"Week Signal (Need to replace the antenna by Power beam model)","cams":[{"n":"28","kind":"F","model":"BULLET-8MP","ip":"10.90.20.29","vlan":"1"}]},"DRB-BSN-CAM-0015":{"cpe":"15","ant":"10.90.17.35","sector":"NORTH","secAnt":"WEST 10.90.17.9","status":"VLAN ISSUE","cams":[{"n":"30","kind":"F","model":"BULLET-8MP","ip":"10.90.20.31","vlan":"1"}]},"DRB-BSN-CAM-0016":{"cpe":"16","ant":"10.90.17.36","sector":"NORTH","secAnt":"WEST 10.90.17.9","status":"VLAN ISSUE","cams":[{"n":"32","kind":"P","model":"PTZ-8MP","ip":"10.90.20.33","vlan":"1"}]},"DRB-BSN-CAM-0017":{"cpe":"17","ant":"10.90.17.37","sector":"NORTH","secAnt":"WEST 10.90.17.9","status":"Week Signal","cams":[{"n":"34","kind":"F","model":"BULLET-8MP","ip":"10.90.20.35","vlan":"1"}]},"DRB-BSN-CAM-0018":{"cpe":"18","ant":"10.90.17.38","sector":"NORTH","secAnt":"WEST 10.90.17.9","status":"Week Signal","cams":[{"n":"36","kind":"F","model":"BULLET-8MP","ip":"10.90.20.37","vlan":"1"}]},"DRB-BSN-CAM-0019":{"cpe":"19","ant":"10.90.17.39","sector":"NORTH","secAnt":"WEST 10.90.17.9","status":"Good Signal Clear LOS","cams":[{"n":"38","kind":"P","model":"PTZ-8MP","ip":"10.90.20.39","vlan":"1"},{"n":"39","kind":"P","model":"PTZ-8MP","ip":"10.90.20.40","vlan":"1"}]},"DRB-BSN-CAM-0020":{"cpe":"20","ant":"10.90.17.40","sector":"NORTH","secAnt":"WEST 10.90.17.9","status":"Good Signal Clear LOS","cams":[{"n":"40","kind":"F","model":"BULLET-8MP","ip":"10.90.20.41","vlan":"1"}]},"DRB-BSN-CAM-0021":{"cpe":"21","ant":"10.90.17.41","sector":"NORTH","secAnt":"WEST 10.90.17.9","status":"Week Signal","cams":[{"n":"42","kind":"F","model":"BULLET-8MP","ip":"10.90.20.43","vlan":"1"}]},"DRB-BSN-CAM-0022":{"cpe":"22","ant":"10.90.17.42","sector":"NORTH","secAnt":"WEST 10.90.17.9","status":"Week Signal","cams":[{"n":"44","kind":"F","model":"BULLET-8MP","ip":"10.90.20.45","vlan":"1"}]},"DRB-BSN-CAM-0023":{"cpe":"23","ant":"10.90.17.43","sector":"NORTH","secAnt":"WEST 10.90.17.9","status":"Week Signal","cams":[{"n":"46","kind":"F","model":"BULLET-8MP","ip":"10.90.20.47","vlan":"1"}]},"DRB-BSN-CAM-0024":{"cpe":"24","ant":"10.90.17.44","sector":"NORTH","secAnt":"WEST 10.90.17.9","status":"Good Signal Clear LOS","cams":[{"n":"48","kind":"P","model":"PTZ-8MP","ip":"10.90.20.49","vlan":"1"}]},"DRB-BSN-CAM-0025":{"cpe":"25","ant":"10.90.17.45","sector":"NORTH","secAnt":"WEST 10.90.17.9","status":"Good Signal Clear LOS","cams":[{"n":"50","kind":"F","model":"BULLET-8MP","ip":"10.90.20.51","vlan":"1"}]},"DRB-BSN-CAM-0026":{"cpe":"26","ant":"10.90.17.46","sector":"NORTH","secAnt":"WEST 10.90.17.9","status":"NOT REACHABLE NO LINE OF SIGHT","cams":[{"n":"52","kind":"F","model":"BULLET-8MP","ip":"10.90.20.53","vlan":"1"}]},"DRB-BSN-CAM-0027":{"cpe":"27","ant":"10.90.17.47","sector":"NORTH","secAnt":"WEST 10.90.17.9","status":"Good Signal Clear LOS","cams":[{"n":"54","kind":"F","model":"BULLET-8MP","ip":"10.90.20.55","vlan":"1"}]},"DRB-BSN-CAM-0028":{"cpe":"28","ant":"10.90.17.48","sector":"EAST 2","secAnt":"","status":"Good Signal Clear LOS","cams":[{"n":"56","kind":"F","model":"BULLET-8MP","ip":"10.90.20.57","vlan":"1"}]},"DRB-BSN-CAM-0029":{"cpe":"29","ant":"10.90.17.49","sector":"EAST 1","secAnt":"","status":"Good Signal Clear LOS","cams":[{"n":"58","kind":"P","model":"PTZ-8MP","ip":"10.90.20.59","vlan":"1"}]},"DRB-BSN-CAM-0030":{"cpe":"30","ant":"10.90.17.50","sector":"EAST 2","secAnt":"","status":"Good Signal Clear LOS","cams":[{"n":"60","kind":"F","model":"BULLET-8MP","ip":"10.90.20.61","vlan":"1"}]},"DRB-BSN-CAM-0031":{"cpe":"31","ant":"10.90.17.51","sector":"EAST 1","secAnt":"","status":"Good Signal Clear LOS","cams":[{"n":"62","kind":"F","model":"BULLET-8MP","ip":"10.90.20.63","vlan":"1"}]},"DRB-BSN-CAM-0032":{"cpe":"32","ant":"10.90.17.52","sector":"EAST 2","secAnt":"","status":"Good Signal Clear LOS","cams":[{"n":"64","kind":"F","model":"BULLET-8MP","ip":"10.90.20.65","vlan":"1"}]},"DRB-BSN-CAM-0033":{"cpe":"33","ant":"10.90.17.53","sector":"EAST 1","secAnt":"","status":"Week Signal (Need to replace the antenna by Power beam model)","cams":[{"n":"66","kind":"F","model":"BULLET-8MP","ip":"10.90.20.67","vlan":"1"}]},"DRB-BSN-CAM-0034":{"cpe":"34","ant":"10.90.17.54","sector":"EAST 2","secAnt":"","status":"Good Signal Clear LOS","cams":[{"n":"68","kind":"F","model":"BULLET-8MP","ip":"10.90.20.69","vlan":"1"}]},"DRB-BSN-CAM-0035":{"cpe":"35","ant":"10.90.17.55","sector":"EAST 1","secAnt":"","status":"Good Signal Clear LOS","cams":[{"n":"70","kind":"F","model":"BULLET-8MP","ip":"10.90.20.71","vlan":"1"},{"n":"71","kind":"F","model":"BULLET-8MP","ip":"10.90.20.72","vlan":"1"}]},"DRB-BSN-CAM-0036":{"cpe":"36","ant":"10.90.17.56","sector":"EAST 2","secAnt":"","status":"Week Signal (Need to replace the antenna by Power beam model)","cams":[{"n":"72","kind":"P","model":"PTZ-8MP","ip":"10.90.20.73","vlan":"1"},{"n":"73","kind":"P","model":"PTZ-8MP","ip":"10.90.20.74","vlan":"1"}]},"DRB-BSN-CAM-0037":{"cpe":"37","ant":"10.90.17.57","sector":"EAST 1","secAnt":"","status":"Week Signal","cams":[{"n":"74","kind":"F","model":"BULLET-8MP","ip":"10.90.20.75","vlan":"1"},{"n":"75","kind":"F","model":"BULLET-8MP","ip":"10.90.20.76","vlan":"1"}]},"DRB-BSN-CAM-0038":{"cpe":"38","ant":"10.90.17.58","sector":"EAST 2","secAnt":"","status":"NOT REACHABLE NO LINE OF SIGHT","cams":[{"n":"76","kind":"P","model":"PTZ-8MP","ip":"10.90.20.77","vlan":"1"},{"n":"77","kind":"P","model":"PTZ-8MP","ip":"10.90.20.78","vlan":"1"}]},"DRB-BSN-CAM-0039":{"cpe":"39","ant":"10.90.17.59","sector":"EAST 1","secAnt":"","status":"Good Signal Clear LOS","cams":[{"n":"78","kind":"P","model":"PTZ-8MP","ip":"10.90.20.79","vlan":"1"}]},"DRB-BSN-CAM-0040":{"cpe":"40","ant":"10.90.17.60","sector":"EAST 2","secAnt":"","status":"Week Signal","cams":[{"n":"80","kind":"P","model":"PTZ-8MP","ip":"10.90.20.81","vlan":"1"}]},"DRB-BSN-CAM-0041":{"cpe":"41","ant":"10.90.17.61","sector":"EAST 1","secAnt":"","status":"Good Signal Clear LOS","cams":[{"n":"82","kind":"F","model":"BULLET-8MP","ip":"10.90.20.83","vlan":"1"}]},"DRB-BSN-CAM-0042":{"cpe":"42","ant":"10.90.17.62","sector":"EAST 2","secAnt":"","status":"Good Signal Clear LOS","cams":[{"n":"84","kind":"F","model":"BULLET-8MP","ip":"10.90.20.85","vlan":"1"}]},"DRB-BSN-CAM-0043":{"cpe":"43","ant":"10.90.17.63","sector":"EAST 1","secAnt":"","status":"Week Signal (Need to replace the antenna by Power beam model)","cams":[{"n":"86","kind":"F","model":"BULLET-8MP","ip":"10.90.20.87","vlan":"1"}]},"DRB-BSN-CAM-0044":{"cpe":"44","ant":"10.90.17.64","sector":"EAST 2","secAnt":"","status":"Week Signal (Need to replace the antenna by Power beam model)","cams":[{"n":"88","kind":"F","model":"BULLET-8MP","ip":"10.90.20.89","vlan":"1"}]},"DRB-BSN-CAM-0045":{"cpe":"45","ant":"10.90.17.65","sector":"EAST 1","secAnt":"","status":"Week Signal","cams":[{"n":"90","kind":"P","model":"PTZ-8MP","ip":"10.90.20.91","vlan":"1"}]},"DRB-BSN-CAM-0046":{"cpe":"46","ant":"10.90.17.66","sector":"EAST 2","secAnt":"","status":"Week Signal (Need to replace the antenna by Power beam model)","cams":[{"n":"92","kind":"F","model":"BULLET-8MP","ip":"10.90.20.93","vlan":"1"}]},"DRB-BSN-CAM-0047":{"cpe":"47","ant":"10.90.17.67","sector":"EAST 1","secAnt":"","status":"Week Signal (Need to replace the antenna by Power beam model)","cams":[{"n":"94","kind":"P","model":"PTZ-8MP","ip":"10.90.20.95","vlan":"1"},{"n":"95","kind":"P","model":"PTZ-8MP","ip":"10.90.20.96","vlan":"1"}]},"DRB-BSN-CAM-0048":{"cpe":"48","ant":"10.90.17.68","sector":"EAST 2","secAnt":"","status":"Good Signal Clear LOS","cams":[{"n":"96","kind":"F","model":"BULLET-8MP","ip":"10.90.20.97","vlan":"1"}]},"DRB-BSN-CAM-0049":{"cpe":"49","ant":"10.90.17.69","sector":"WEST","secAnt":"","status":"Good Signal Clear LOS","cams":[{"n":"98","kind":"F","model":"BULLET-8MP","ip":"10.90.20.99","vlan":"1"}]},"DRB-BSN-CAM-0050":{"cpe":"50","ant":"10.90.17.70","sector":"WEST","secAnt":"","status":"Good Signal Clear LOS","cams":[{"n":"100","kind":"P","model":"PTZ-8MP","ip":"10.90.20.101","vlan":"1"}]},"DRB-BSN-CAM-0051":{"cpe":"51","ant":"10.90.17.71","sector":"WEST","secAnt":"","status":"Week Signal (Need to replace the antenna by Power beam model)","cams":[{"n":"102","kind":"P","model":"PTZ-8MP","ip":"10.90.20.103","vlan":"1"}]},"DRB-BSN-CAM-0052":{"cpe":"52","ant":"10.90.17.72","sector":"WEST","secAnt":"","status":"Good Signal Clear LOS","cams":[{"n":"104","kind":"F","model":"BULLET-8MP","ip":"10.90.20.105","vlan":"1"}]},"DRB-BSN-CAM-0053":{"cpe":"53","ant":"10.90.17.73","sector":"WEST","secAnt":"","status":"Good Signal Clear LOS","cams":[{"n":"106","kind":"F","model":"BULLET-8MP","ip":"10.90.20.107","vlan":"1"}]},"DRB-BSN-CAM-0054":{"cpe":"54","ant":"10.90.17.74","sector":"WEST","secAnt":"","status":"Week Signal","cams":[{"n":"108","kind":"P","model":"PTZ-8MP","ip":"10.90.20.109","vlan":"1"}]},"DRB-BSN-CAM-0055":{"cpe":"55","ant":"10.90.17.75","sector":"WEST","secAnt":"","status":"Week Signal (Need to replace the antenna by Power beam model)","cams":[{"n":"110","kind":"F","model":"BULLET-8MP","ip":"10.90.20.111","vlan":"1"}]},"DRB-BSN-CAM-0056":{"cpe":"56","ant":"10.90.17.76","sector":"WEST","secAnt":"","status":"Good Signal Clear LOS","cams":[{"n":"112","kind":"F","model":"BULLET-8MP","ip":"10.90.20.113","vlan":"1"}]},"DRB-BSN-CAM-0057":{"cpe":"57","ant":"10.90.17.77","sector":"WEST","secAnt":"","status":"Good Signal Clear LOS","cams":[{"n":"114","kind":"F","model":"BULLET-8MP","ip":"10.90.20.115","vlan":"1"}]},"DRB-BSN-CAM-0058":{"cpe":"58","ant":"10.90.17.78","sector":"WEST","secAnt":"","status":"Week Signal (Need to replace the antenna by Power beam model)","cams":[{"n":"116","kind":"F","model":"BULLET-8MP","ip":"10.90.20.117","vlan":"1"}]},"DRB-BSN-CAM-0059":{"cpe":"59","ant":"10.90.17.79","sector":"WEST","secAnt":"","status":"Week Signal","cams":[{"n":"118","kind":"F","model":"BULLET-8MP","ip":"10.90.20.119","vlan":"1"}]},"DRB-STD-CAM-0001":{"cpe":"60","ant":"10.90.17.80","sector":"NORTH","secAnt":"WEST 10.90.17.9","status":"Good Signal Clear LOS","cams":[{"n":"120","kind":"P","model":"PTZ-8MP","ip":"10.90.20.121","vlan":"1"},{"n":"121","kind":"P","model":"PTZ-8MP","ip":"10.90.20.122","vlan":"1"}]},"DRB-STD-CAM-0002":{"cpe":"61","ant":"10.90.17.81","sector":"STANDS","secAnt":"","status":"Good Signal Clear LOS","cams":[{"n":"122","kind":"F","model":"BULLET-8MP","ip":"10.90.20.123","vlan":"1"}]},"DRB-STD-CAM-0003":{"cpe":"62","ant":"10.90.17.82","sector":"STANDS","secAnt":"","status":"Good Signal Clear LOS","cams":[{"n":"124","kind":"F","model":"BULLET-8MP","ip":"10.90.20.125","vlan":"1"}]},"DRB-STD-CAM-0004":{"cpe":"63","ant":"10.90.17.83","sector":"STANDS","secAnt":"","status":"Week Signal","cams":[{"n":"126","kind":"F","model":"BULLET-8MP","ip":"10.90.20.127","vlan":"1"}]},"DRB-STD-CAM-0005":{"cpe":"64","ant":"10.90.17.84","sector":"NORTH","secAnt":"WEST 10.90.17.9","status":"NOT REACHABLE NO LINE OF SIGHT","cams":[{"n":"128","kind":"P","model":"PTZ-8MP","ip":"10.90.20.129","vlan":"1"}]},"DRB-STD-CAM-0006":{"cpe":"65","ant":"10.90.17.85","sector":"STANDS","secAnt":"","status":"Good Signal Clear LOS","cams":[{"n":"130","kind":"F","model":"BULLET-8MP","ip":"10.90.20.131","vlan":"1"}]},"DRB-STD-CAM-0007":{"cpe":"66","ant":"10.90.17.86","sector":"STANDS","secAnt":"","status":"VLAN ISSUE","cams":[{"n":"132","kind":"F","model":"BULLET-8MP","ip":"10.90.20.133","vlan":"1"}]},"DRB-STD-CAM-0008":{"cpe":"67","ant":"10.90.17.87","sector":"STANDS","secAnt":"","status":"Week Signal","cams":[{"n":"134","kind":"F","model":"BULLET-8MP","ip":"10.90.20.135","vlan":"1"}]},"DRB-STD-CAM-0009":{"cpe":"68","ant":"10.90.17.88","sector":"NORTH","secAnt":"WEST 10.90.17.9","status":"Good Signal Clear LOS","cams":[{"n":"136","kind":"P","model":"PTZ-8MP","ip":"10.90.20.137","vlan":"1"}]},"DRB-STD-CAM-0010":{"cpe":"69","ant":"10.90.17.89","sector":"STANDS","secAnt":"","status":"Week Signal (Need to replace the antenna by Power beam model)","cams":[{"n":"138","kind":"F","model":"BULLET-8MP","ip":"10.90.20.139","vlan":"1"}]},"DRB-STD-CAM-0011":{"cpe":"70","ant":"10.90.17.90","sector":"STANDS","secAnt":"","status":"Good Signal Clear LOS","cams":[{"n":"140","kind":"F","model":"BULLET-8MP","ip":"10.90.20.141","vlan":"1"}]},"DRB-STD-CAM-0012":{"cpe":"71","ant":"10.90.17.91","sector":"STANDS","secAnt":"","status":"VLAN ISSUE","cams":[{"n":"142","kind":"F","model":"BULLET-8MP","ip":"10.90.20.143","vlan":"1"}]},"DRB-STD-CAM-0013":{"cpe":"72","ant":"10.90.17.92","sector":"NORTH","secAnt":"WEST 10.90.17.9","status":"Good Signal Clear LOS","cams":[{"n":"144","kind":"P","model":"PTZ-8MP","ip":"10.90.20.145","vlan":"1"}]},"DRB-STD-CAM-0014":{"cpe":"73","ant":"10.90.17.93","sector":"STANDS","secAnt":"","status":"Good Signal Clear LOS","cams":[{"n":"146","kind":"F","model":"BULLET-8MP","ip":"10.90.20.147","vlan":"1"}]},"DRB-STD-CAM-0015":{"cpe":"74","ant":"10.90.17.94","sector":"STANDS","secAnt":"","status":"Good Signal Clear LOS","cams":[{"n":"148","kind":"F","model":"BULLET-8MP","ip":"10.90.20.149","vlan":"1"}]},"DRB-STD-CAM-0016":{"cpe":"75","ant":"10.90.17.95","sector":"STANDS","secAnt":"","status":"Good Signal Clear LOS","cams":[{"n":"150","kind":"F","model":"BULLET-8MP","ip":"10.90.20.151","vlan":"1"}]},"DRB-STD-CAM-0017":{"cpe":"76","ant":"10.90.17.96","sector":"NORTH","secAnt":"WEST 10.90.17.9","status":"Week Signal","cams":[{"n":"152","kind":"P","model":"PTZ-8MP","ip":"10.90.20.153","vlan":"1"}]},"DRB-STD-CAM-0018":{"cpe":"77","ant":"10.90.17.97","sector":"STANDS","secAnt":"","status":"Good Signal Clear LOS","cams":[{"n":"154","kind":"F","model":"BULLET-8MP","ip":"10.90.20.155","vlan":"1"}]},"DRB-STD-CAM-0019":{"cpe":"78","ant":"10.90.17.98","sector":"STANDS","secAnt":"","status":"Week Signal","cams":[{"n":"156","kind":"F","model":"BULLET-8MP","ip":"10.90.20.157","vlan":"1"}]},"DRB-STD-CAM-0020":{"cpe":"79","ant":"10.90.17.99","sector":"STANDS","secAnt":"","status":"NOT REACHABLE NO LINE OF SIGHT","cams":[{"n":"158","kind":"F","model":"BULLET-8MP","ip":"10.90.20.159","vlan":"1"}]}};

PV.CAM_NET_POLES = {"POLE 21":{"cpe":"91","ant":"10.90.17.138","sector":"WEST","secAnt":"","status":"VLAN ISSUE","cams":[{"n":"183","kind":"F","model":"BULLET-8MP","ip":"10.90.21.7","vlan":"300"}]}};
function camNetOf(x){
  if (!x) return null;
  if (x.camx) return x.camx;
  if (typeof PV.CAM_NET === 'object' && PV.CAM_NET[x.id]) return PV.CAM_NET[x.id];
  var nmx = String(x.name || '').toUpperCase(), hit = null;
  Object.keys(PV.CAM_NET_POLES).forEach(function(p){
    var c = PV.CAM_NET_POLES[p];
    if (new RegExp('\\b' + p.replace(/\s+/g, '\\s*') + '\\b').test(nmx) || c.cams.some(function(k){ return new RegExp('CAM\\s*' + k.n + '(?!\\d)').test(nmx); })) hit = c;
  });
  return hit;
}
PV.CAM_SPEC = { 'DH-IPC-HFW7842H-Z-X':'8MP (4K) · 2.7–12mm', 'DH-IPC-HFW7842H-Z-S2':'8MP (4K) · 2.7–12mm', 'DH-SD49425XB-HNR':'4MP · 25x (4.8–120mm)',
  'DH-SD8A840N-HNF-PA':'8MP (4K) · 40x', 'IPC-HFW2531T-ZS-S2':'5MP · 2.7–13.5mm', 'IPC-HFW5431E-ZE':'4MP · 2.7–13.5mm', 'IPC-HFW5541E-ZE':'5MP · 2.7–13.5mm' };
PV.FLOOR_NAMES = ['الأرضي', 'الأول', 'الثاني', 'الثالث', 'الرابع'];

function execIsNone(el){ el = String(el || ''); return !el || /^لا توجد تحديات/.test(el) || el === 'تم التركيب'; }
function siteFloor(x){
  if (!x) return null;
  if (x.floor != null && x.floor !== '') return +x.floor;
  var n = String(x.name || ''), m = /الدور\s+(الأرضي|الأول|الثاني|الثالث|الرابع)/.exec(n);
  if (m) return PV.FLOOR_NAMES.indexOf(m[1]);
  var e = /\b(G|1ST|2ND|3RD|4TH)\s*(?:F|FLOOR)\b/i.exec(n);
  return e ? ({ G:0, '1ST':1, '2ND':2, '3RD':3, '4TH':4 })[e[1].toUpperCase()] : null;
}
function floorName(v){ return v == null ? '' : 'الدور ' + (PV.FLOOR_NAMES[v] || String(v)); }

function isJmr(x){ return !!x && (/-STD-/.test(String(x.id || '')) || x.zone === 'المدرجات' || /المدرجات/.test(String(x.name || ''))); }

function jmrFloorAsk(x){ if (prjGen()) return false; return !!x && (x.type === 'جسر' || x.type === 'كاميرا') && isJmr(x); }
function siteGate(x){
  if (!x) return null;
  if (x.gate === 'مدخل' || x.gate === 'مخرج') return x.gate;
  var n = String(x.name || '');
  return /مخرج/.test(n) ? 'مخرج' : (/مدخل/.test(n) ? 'مدخل' : null);
}

function camInfoRows(x, kvf){
  var c = x && CAM_INFO[x.id]; if (!c) return '';
  var kinds = (c[1] || []).map(function(k){ return t(k[0] === 'P' ? 'متحرّكة' : k[0] === 'L' ? 'قارئة لوحات (LPR)' : 'ثابتة') + (k[1] > 1 ? ' \u00d7' + nm(k[1]) : ''); }).join(' \u00b7 ');
  return kvf('الكاميرات', '<b class="num">' + nm(c[0]) + '</b> \u00b7 ' + esc(kinds))
    + (c[2] ? kvf('حالة الربط', esc(t(c[2]))) : '')
    + (c[3] ? kvf('القطاع', '<span dir="ltr">' + esc(c[3]) + '</span>') : '')
    + (c[4] ? kvf('الموقع', '<span class="hint" style="margin:0">' + esc(t('تقريبي داخل الدور — اضبطه بـ«تحريك» عند الزيارة')) + '</span>') : '');
}

var TFW = { f:-1, d:'both', data:null, overlay:null, busy:false };
var TFW_ALL = 5, TFW_COL = ['#F5C400', '#FF7A00', '#3AD6A0', '#4BC9F5', '#C77DFF'];
PV.TFW_FL = ['الأرضي', 'الأول', 'الثاني', 'الثالث', 'الرابع'];
function tfwLoad(){
  if (TFW.data || TFW.busy || typeof fetch !== 'function') return;
  TFW.busy = true;
  fetch('layers/dispatch.json').then(function(r){ return r.ok ? r.json() : null; }).then(function(d){
    TFW.busy = false; if (!d || !d.floors) return;
    TFW.data = d; tfwPaint(); render(1);
  }).catch(function(e){ TFW.busy = false; LS_ERR = e; });
}
function tfwPaint(){
  if (typeof MAP === 'undefined' || !MAP || typeof L === 'undefined') return;
  try { if (TFW.overlay){ MAP.removeLayer(TFW.overlay); TFW.overlay = null; } } catch (e){ LS_ERR = e; }
  try { if (TFW.lines){ TFW.lines.clearLayers(); } } catch (e){ LS_ERR = e; }
  if (TFW.f < 0 || !TFW.data) return;

  if (!MAP.getPane('tfw')){ MAP.createPane('tfw'); MAP.getPane('tfw').style.zIndex = 350; MAP.getPane('tfw').style.pointerEvents = 'none'; }
  if (TFW.f < TFW_ALL) TFW.overlay = L.imageOverlay('layers/dispatch-' + TFW.f + '.png?v=' + (TFW.data.v || 1), TFW.data.bounds, { opacity:0.55, interactive:false, pane:'tfw' }).addTo(MAP);
  tfwLines();
}

function tfwCampsOf(f){ var A = (TFW.data && TFW.data.assign) || {}; return Object.keys(A).filter(function(id){ return f === TFW_ALL ? A[id] != null : +A[id] === f; }); }
function tfwCampsPaint(){
  if (!MAP || !TFW.data || TFW.f < 0 || !TFW.lines) return;
  if (typeof POLY !== 'object' || !POLY){ if (typeof polyLoad === 'function') polyLoad().then(function(ok){ if (ok && TFW.f >= 0) tfwPaint(); }); return; }
  var A = TFW.data.assign || {}, n = 0;
  Object.keys(A).forEach(function(id){
    var f = +A[id]; if (TFW.f !== TFW_ALL && f !== TFW.f) return;
    var x = siteFind(id), ring = campFoot(x || { id:id, type:'مجمع' }); if (!ring) return;
    var col = TFW_COL[f] || '#F5C400';
    L.polygon(ring, { renderer:MAP_CV, color:col, weight:2, opacity:0.95, fillColor:col, fillOpacity:0.28, interactive:false }).addTo(TFW.lines); n++;
  });
  TFW.campsN = n;
}

function tfwLines(){
  if (!MAP || !TFW.data || TFW.f < 0) return;
  if (!TFW.routes){
    if (TFW.rbusy || typeof fetch !== 'function') return;
    TFW.rbusy = true;
    fetch('layers/dispatch-routes.json?v=' + (TFW.data.v || 1)).then(function(r){ return r.json(); }).then(function(d){
      TFW.rbusy = false; TFW.routes = d; tfwLines();
      if (TFW.after){ var fn = TFW.after; TFW.after = null; fn(); }
    }).catch(function(e){ TFW.rbusy = false; LS_ERR = e; });
    return;
  }
  if (!TFW.lines) TFW.lines = L.layerGroup().addTo(MAP);
  TFW.lines.clearLayers();
  tfwCampsPaint();
  var DRW = tfdDrawn();
  if (TFW.camp){
    var cm = [];
    [['back', '#D0021B'], ['go', '#F5C400']].forEach(function(k){ if (TFW.d !== 'both' && TFW.d !== k[0]) return; var ln = L.polyline(TFW.camp[k[0]].pts, { renderer:MAP_CV, color:k[1], weight:6, opacity:0.97, lineCap:'round', lineJoin:'round', interactive:false }); ln.addTo(TFW.lines); cm.push(ln); });
    cm.forEach(function(l){ try { l.bringToBack(); } catch (e){ LS_ERR = e; } });
    Object.keys(MK.by).forEach(function(id){ var e = MK.by[id]; if (e && e.kind === 'poly'){ try { e.l.bringToBack(); } catch (e2){ LS_ERR = e2; } } });
    return;
  }

  var all = TFW.f === TFW_ALL, floors = all ? ['0', '1', '2', '3', '4'] : [String(TFW.f)], made = [];
  floors.forEach(function(fk){
    var fl = (TFW.routes.floors || {})[fk] || {};
    [['back', '#D0021B'], ['go', '#F5C400']].forEach(function(k){
      if (TFW.d !== 'both' && TFW.d !== k[0]) return;
      var drawn = DRW[fk] && DRW[fk][k[0]] && DRW[fk][k[0]].length ? DRW[fk][k[0]] : null;
      (drawn || fl[k[0]] || []).forEach(function(pts){
        if (!pts || pts.length < 2) return;
        var ln = L.polyline(pts, { renderer:MAP_CV, color: all ? TFW_COL[+fk] : k[1], weight: all ? 3.5 : (drawn ? 5 : 4), opacity:0.95, dashArray: k[0] === 'back' ? '7 6' : null,    lineCap:'round', lineJoin:'round', interactive:false });
        ln.addTo(TFW.lines); made.push(ln);
      });
    });

    (fl.train || []).forEach(function(pts){
      if (!pts || pts.length < 2) return;
      var tr = L.polyline(pts, { renderer:MAP_CV, color:'#2F80ED', weight:6, opacity:0.95, dashArray:'14 10', lineCap:'round', lineJoin:'round', interactive:false });
      tr.addTo(TFW.lines); made.push(tr);
    });
  });

  (TFW.routes.maybe || []).forEach(function(m){
    if (!all && String(m.floor) !== String(TFW.f)) return;
    if (!(+m.lat) || !(+m.lng)) return;
    L.circleMarker([+m.lat, +m.lng], { renderer:MAP_CV, radius:7, color:TFW_COL[+m.floor] || '#F5C400', weight:2, dashArray:'3 3', fillColor:'#fff', fillOpacity:0.35, bubblingMouseEvents:false })
      .bindPopup('<b>' + esc(t('احتمال مجمع')) + '</b><br><span class="hint">' + esc(t('طرف مسارٍ في مخطّط الهيئة بلا مجمعٍ مسجَّل — يُتحقَّق ميدانيًّا')) + ' \u00b7 ' + esc(t(floorName(+m.floor))) + '</span>')
      .addTo(TFW.lines);
  });

  made.forEach(function(l){ try { l.bringToBack(); } catch (e){ LS_ERR = e; } });
  Object.keys(MK.by).forEach(function(id){ var e = MK.by[id]; if (e && e.kind === 'poly'){ try { e.l.bringToBack(); } catch (e2){ LS_ERR = e2; } } });
}

var TFW_JIN = [19.302821,51.225973]; PV.TFW_JEX = ['0014', '0017', '0020', '0023', '0026'];

function tfwFloorOf(id){ return (TFW.data && TFW.data.assign && TFW.data.assign[id] != null) ? TFW.data.assign[id] : null; }
function tfwRow(){

  var h = '<div class="catrow"><span class="hint" style="margin:0 4px;align-self:center">' + esc(t('مسار التوجيه')) + '</span>'
    + '<button type="button" class="cat' + (TFW.f < 0 ? ' on' : '') + '" data-tfw="-1">' + esc(t('إخفاء')) + '</button>'
    + '<button type="button" class="cat' + (TFW.f >= 0 ? ' on' : '') + '" data-tfw="show">' + esc(t('إظهار')) + '</button>'
    + (TFW.f >= 0 ? '<span class="hint" style="margin:0 4px;align-self:center">' + (TFW.f === TFW_ALL ? esc(t('كل الأدوار — اختر الدور من صف الأدوار')) : esc(t('الدور') + ' ' + t(PV.TFW_FL[TFW.f]))) + '</span>' : '') + '</div>';

  if (TFW.f >= 0) h += '<div class="catrow"><span class="hint" style="margin:0 4px;align-self:center">' + esc(t('الاتجاه')) + '</span>' + [['both', 'الذهاب والعودة'], ['go', 'الذهاب فقط'], ['back', 'العودة فقط']].map(function(o){
      return '<button type="button" class="cat' + (TFW.d === o[0] ? ' on' : '') + '" data-tfwd="' + o[0] + '">' + esc(t(o[1])) + '</button>'; }).join('') + '</div>';
  if (TFW.f >= 0 && TFW.f < TFW_ALL && TFW.data) h += '<div class="tfw-card"><i style="display:inline-block;width:14px;height:14px;border-radius:3px;vertical-align:middle;background:' + (TFW_COL[TFW.f] || '#F5C400') + '55;border:2px solid ' + (TFW_COL[TFW.f] || '#F5C400') + '"></i> ' + esc(t('مجمعات الدور')) + ' ' + esc(t(PV.TFW_FL[TFW.f])) + ': <b>' + nm(tfwCampsOf(TFW.f).length) + '</b> ' + esc(t('مجمعا')) + ' \u2014 ' + esc(t('مظلّلة على الخريطة بلون الدور')) + '</div>';
  if (TFW.f === TFW_ALL) h += '<div class="tfw-card">' + PV.TFW_FL.map(function(n, i){ return '<span style="display:inline-flex;align-items:center;gap:5px;margin-inline-end:12px"><i style="width:18px;height:4px;border-radius:2px;background:' + TFW_COL[i] + '"></i>' + esc(t('الدور') + ' ' + t(n)) + ' <span class="num">' + nm(tfwCampsOf(i).length) + '</span> ' + esc(t('مجمعا')) + '</span>'; }).join('')
      + '<div class="hint" style="margin:4px 0 0;font-size:12px">' + esc(t('الخط المتصل: الذهاب · المتقطع: العودة')) + '</div></div>';
  if (TFW.camp){ var cs = siteFind(TFW.camp.id), mins = function(m){ return nm(Math.max(1, Math.round(m / 60))); };
    h += '<div class="tfw-card"><b>' + esc(t('مسار المجمع')) + ': ' + esc(cs ? siteTitle(cs) : TFW.camp.id) + '</b> \u2014 ' + esc(t('الدور') + ' ' + t(PV.TFW_FL[TFW.camp.f]))
      + '<div style="margin:4px 0 0"><i style="display:inline-block;width:16px;height:4px;border-radius:2px;background:#F5C400;vertical-align:middle"></i> ' + esc(t('الذهاب')) + ' <b class="num">' + nm(TFW.camp.go.len) + '</b> ' + esc(t('م')) + ' \u00b7 ' + mins(TFW.camp.go.len) + ' ' + esc(t('دقيقة مشيا'))
      + ' \u2003 <i style="display:inline-block;width:16px;height:4px;border-radius:2px;background:#D0021B;vertical-align:middle"></i> ' + esc(t('العودة')) + ' <b class="num">' + nm(TFW.camp.back.len) + '</b> ' + esc(t('م')) + ' \u00b7 ' + mins(TFW.camp.back.len) + ' ' + esc(t('دقيقة مشيا')) + '</div>'
      + '<div style="margin:6px 0 0">' + btn('إلغاء', 'btn-quiet btn-sm', ' data-tfwcampx="1"') + '</div></div>'; }
  var F = TFW.f >= 0 && TFW.f < TFW_ALL && TFW.data ? TFW.data.floors[TFW.f] : null;
  if (TFW.f >= 0 && !TFW.data) h += '<p class="hint" style="margin:4px 0 0">' + esc(t('تُحمَّل الطبقة…')) + '</p>';
  if (F){
    var by = Object.keys(F.near.by || {}).map(function(k){ return typeLabel(k) + ' ' + nm(F.near.by[k]); }).join(' \u00b7 ');
    h += '<div class="tfw-card"><b>' + esc(t('الدور') + ' ' + t(F.name)) + '</b> \u2014 ' + nm(F.camps) + ' ' + esc(t('مجمعا من مجمعاتنا يخدمها هذا الدور'))
      + '<div class="hint" style="margin:4px 0 0">' + esc(t('أطول مسارٍ ذهابًا وعودة')) + ' <b class="num">' + nm(F.len) + '</b> ' + esc(t('م')) + ' \u00b7 ' + esc(t('العرض الأدنى')) + ' <b class="num">' + nm(F.width) + '</b> ' + esc(t('م'))
      + ' \u00b7 ' + esc(t('فرق المنسوب')) + ' <b class="num">' + nm(F.elev) + '</b> ' + esc(t('م')) + ' \u00b7 ' + esc(t(F.lift)) + '</div>'
      + '<div style="margin:4px 0 0">' + esc(t('ملاحظة الهيئة')) + ': ' + esc(t(F.note)) + (F.rec && F.rec !== '\u2014' ? ' \u2014 <b>' + esc(t('المقترح')) + ':</b> ' + esc(t(F.rec)) : '') + '</div>'
      + '<div class="hint" style="margin:4px 0 0">' + esc(t('نقاطُنا على مسار هذا الدور (٤٠ م)')) + ': <b class="num">' + nm(F.near.n) + '</b> \u2014 ' + esc(by) + '</div>'
      + '<div class="hint" style="margin:4px 0 0;font-size:12px">' + esc(t('المصدر')) + ': ' + esc(TFW.data.src) + ' \u00b7 ' + esc(t('أصفر: الذهاب · أحمر: العودة')) + '</div></div>';
  }
  return h;
}

PV.FSEC_OPEN = null;
function fsecOpen(){ if (!PV.FSEC_OPEN){ try { PV.FSEC_OPEN = JSON.parse(lsGet('drb14.fsec') || 'null') || { type:1 }; } catch (e){ PV.FSEC_OPEN = { type:1 }; } } return PV.FSEC_OPEN; }

function fsec(key, label, sel, body, forceOpen){
  if (!body) return '';
  var open = !!(forceOpen || fsecOpen()[key]);
  return '<div class="fsec fsec-' + key + (open ? ' open' : '') + '"><button type="button" class="fsec-h" data-fsech="' + key + '" aria-expanded="' + (open ? 'true' : 'false') + '"><span class="fsec-t">' + esc(t(label)) + '</span>'
    + (sel ? '<span class="fsec-s">' + sel + '</span>' : '<span class="fsec-s hint" style="margin:0">' + esc(t('الكل')) + '</span>') + '<span class="fsec-c" aria-hidden="true">\u276F</span></button><div class="fsec-b"' + (open ? '' : ' hidden') + '>' + body + '</div></div>';
}
function catBar(withWork){
  var C = catCounts(), S = siteStats();
  var zones = TAX_G.filter(function(g){ return C.zone[g]; });
  var types = TAX_T.filter(function(ty){ return C.type[ty]; });

  var zoneRow = '<div class="catrow">'
    + '<button type="button" class="cat zone' + (FILT.zone?'':' on') + '" data-fz="">' + esc(t('الكل')) + ' <span class="n">' + nm(S.total) + '</span></button>'
    + zones.map(function(z){ return '<button type="button" class="cat zone' + (FILT.zone===z?' on':'') + '" data-fz="' + esc(z) + '">' + esc(t(z)) + ' <span class="n">' + nm(C.zone[z]) + '</span></button>'; }).join('') + '</div>';

  var typeRow = types.length > 1 || FILT.type ? '<div class="catrow">' + types.map(function(ty){
      var d = PV.TAX_DEF[ty] || { l:ty, i:'\u25CF', c:'#8A939D' }, on = FILT.type === ty;
      if (ty === 'مجمعات' && C.type['مجمعات ترددية']) d = { l:'مجمعات عادية', i:d.i, c:d.c };
      return '<button type="button" class="cat' + (on?' on':'') + '" data-ft="' + esc(ty) + '" style="border-color:' + d.c + (on ? ';background:' + d.c + '22;color:' + d.c : '') + '">' + d.i + ' ' + esc(t(d.l)) + ' <span class="n">' + nm(C.type[ty]) + '</span></button>'; }).join('') + '</div>' : '';
  var typeSel = FILT.type ? esc(t(FILT.type === 'مجمعات' && C.type['مجمعات ترددية'] ? 'مجمعات عادية' : (PV.TAX_DEF[FILT.type] || { l:FILT.type }).l)) : '';

  var routeRow = '', routeSel = '';
  { var RT = routesList(), rks = Object.keys(RT).sort(function(a, b){ return RT[b] - RT[a]; });
    if (rks.length){ routeRow = '<div class="catrow"><button type="button" class="cat' + (FILT.route ? '' : ' on') + '" data-fr="">' + esc(t('كل المسارات')) + '</button>'
      + rks.map(function(k){ return '<button type="button" class="cat' + (FILT.route === k ? ' on' : '') + '" data-fr="' + esc(k) + '">\u{1F6E3} ' + esc(k) + ' <span class="n">' + nm(RT[k]) + '</span></button>'; }).join('') + '</div>'; routeSel = FILT.route ? esc(FILT.route) : ''; } }
  var tfw = CUR === 'map' ? tfwRow() : '';

  var floorRow = '', floorSel = '';
  { var FC = {};
    STATE.sites.forEach(function(x){ var f = siteFloor(x); if (f == null) return; if (FILT.zone && taxOf(x).g !== FILT.zone) return; if (FILT.type && taxOf(x).t !== FILT.type) return; FC[f] = (FC[f] || 0) + 1; });
    var fks = Object.keys(FC).map(Number);
    if (typeof TFW === 'object' && TFW.f >= 0) [0, 1, 2, 3, 4].forEach(function(f){ if (fks.indexOf(f) < 0) fks.push(f); });
    fks.sort(function(a, b){ return a - b; });
    if (fks.length > 1){ var fon = FILT.floor !== '' && FILT.floor != null;
      floorRow = '<div class="catrow"><button type="button" class="cat' + (FILT.floor === '*' ? ' on' : '') + '" data-ffl="*">' + esc(t('كل الأدوار')) + '</button>'
        + fks.map(function(f){ return '<button type="button" class="cat' + (fon && FILT.floor !== '*' && +FILT.floor === f ? ' on' : '') + '" data-ffl="' + f + '">' + esc(t(floorName(f))) + (FC[f] ? ' <span class="n">' + nm(FC[f]) + ' ' + esc(t('نقطة')) + '</span>' : '') + '</button>'; }).join('') + '</div>';
      floorSel = fon ? esc(t(FILT.floor === '*' ? 'كل الأدوار' : floorName(+FILT.floor))) : ''; } }

  var workRow = '', workSel = '';
  if (withWork){ var wks = Object.keys(C.work).sort(function(a,b){ return C.work[b] - C.work[a]; });
    if (wks.length > 1){ workRow = '<div class="catrow"><button type="button" class="cat' + (FILT.work?'':' on') + '" data-fw="">' + esc(t('كل الأوجه')) + '</button>'
      + wks.map(function(k){ return '<button type="button" class="cat' + (FILT.work===k?' on':'') + '" data-fw="' + esc(k) + '">' + esc(t(k)) + ' <span class="n">' + nm(C.work[k]) + '</span></button>'; }).join('') + '</div>'; workSel = FILT.work ? esc(FILT.work) : ''; } }

  var lifeRow = '', lifeSel = '', execRow = '', execSel = '', grpRow = '', grpSel = '';
  if (typeof lifeOf === 'function' && typeof LIFE_ORDER !== 'undefined'){
    var lc = {}, base = STATE.sites.filter(function(x){
      if (FILT.zone && taxOf(x).g !== FILT.zone) return false; if (FILT.type && taxOf(x).t !== FILT.type) return false;
      if (FILT.work && x.work !== FILT.work) return false; if (PV.CO_SEL.length && PV.CO_SEL.indexOf(x.co) < 0) return false; return true; });
    base.forEach(function(x){ var l = lifeOf(x); lc[l] = (lc[l] || 0) + 1; });
    var lifeKeys = LIFE_ORDER.filter(function(k){ return lc[k]; });
    if (typeof execStatusMemo === 'function' && typeof CC_GROUPS !== 'undefined'){
      var ec = {}, gc = {}; base.forEach(function(x){ var el = execLabelOf(execStatusMemo(x)); ec[el] = (ec[el] || 0) + 1; ccGroupsOfSite(x).forEach(function(g){ gc[g] = (gc[g] || 0) + 1; }); });
      var eKeys = []; PV.EXEC_ORDER_L.forEach(function(k){ var el = execLabelOf(k); if (ec[el] && eKeys.indexOf(el) < 0) eKeys.push(el); });
      var exAny = eKeys.reduce(function(n, el){ return n + (execIsNone(el) ? 0 : ec[el]); }, 0);
      if (eKeys.length){ execRow = '<div class="catrow"><button type="button" class="cat' + (FILT.exec === '*' ? ' on' : '') + '" data-fx="*">' + esc(t('الكل')) + ' <span class="num">' + nm(exAny) + '</span></button>'
        + eKeys.map(function(el){ return '<button type="button" class="cat' + (FILT.exec === el ? ' on' : '') + '" data-fx="' + esc(el) + '">' + esc(t(el)) + ' <span class="num">' + nm(ec[el]) + '</span></button>'; }).join('') + '</div>'; execSel = FILT.exec ? esc(t(FILT.exec)) + (ec[FILT.exec] ? ' <b>' + nm(ec[FILT.exec]) + '</b>' : '') : ''; }
      if (FILT.exec === '*') execSel = esc(t('كل التحديات')) + ' <b>' + nm(exAny) + '</b>';
      var gKeys = CC_GROUPS.filter(function(g){ return gc[g.g]; });
      var gAny = base.filter(function(x){ return ccGroupsOfSite(x).length; }).length;
      if (gKeys.length){ grpRow = '<div class="catrow"><button type="button" class="cat' + (FILT.ccg === '*' ? ' on' : '') + '" data-fg="*">' + esc(t('الكل')) + ' <span class="num">' + nm(gAny) + '</span></button>'
        + gKeys.map(function(g){ return '<button type="button" class="cat' + (FILT.ccg === g.g ? ' on' : '') + '" data-fg="' + g.g + '">' + esc(t(g.n)) + ' <span class="num">' + nm(gc[g.g]) + '</span></button>'; }).join('') + '</div>';
        var gSel = CC_GROUPS.filter(function(g){ return g.g === FILT.ccg; })[0]; grpSel = gSel ? esc(t(gSel.n)) + (gc[gSel.g] ? ' <b>' + nm(gc[gSel.g]) + '</b>' : '') : '';  if (FILT.ccg === '*') grpSel = esc(t('كل المعالجات')) + ' <b>' + nm(gAny) + '</b>'; }
    }
    if (lifeKeys.length){ lifeRow = '<div class="catrow"><button type="button" class="cat' + (FILT.life ? '' : ' on') + '" data-fl="">' + esc(t('كل الحالات')) + '</button>'
      + lifeKeys.map(function(k){ var L = LIFE[k], on = FILT.life === k;
        return '<button type="button" class="cat' + (on ? ' on' : '') + '" data-fl="' + esc(k) + '" style="border-color:' + L.c + (on ? ';background:' + L.c + '22;color:' + L.c : '') + '"><span style="display:inline-block;width:8px;height:8px;border-radius:99px;background:' + L.c + ';margin-inline-end:4px"></span>' + esc(t(L.n)) + ' <span class="n">' + nm(lc[k]) + '</span></button>'; }).join('') + '</div>';
      lifeSel = FILT.life && LIFE[FILT.life] ? '<span style="display:inline-block;width:8px;height:8px;border-radius:99px;background:' + LIFE[FILT.life].c + ';margin-inline-end:4px"></span>' + esc(t(LIFE[FILT.life].n)) + (lc[FILT.life] ? ' <b>' + nm(lc[FILT.life]) + '</b>' : '') : ''; }
  }

  var tafRow = '', tafSel = '';
  if (typeof tafPlanMeta === 'function' && tafPlanMeta() && (FILT.taf || FILT.type === 'ممرات' || FILT.type === 'منشأة المدرجات')){
    var tc = {}, tAny = 0;
    STATE.sites.forEach(function(x){ if (FILT.zone && taxOf(x).g !== FILT.zone) return; if (FILT.type && taxOf(x).t !== FILT.type) return; if (!(tafScopeOk(x) || tafPlan(x.id))) return;
      var k = tafPhase(x.id) || 'none'; tc[k] = (tc[k] || 0) + 1; tAny++; });
    var tDefs = PV.TAF_PH.map(function(g){ return [g[0] || 'none', g[1], g[2]]; }).filter(function(g){ return tc[g[0]] || FILT.taf === g[0]; });
    if (tAny){ tafRow = '<div class="catrow"><button type="button" class="cat' + (FILT.taf ? '' : ' on') + '" data-ftaf="">' + esc(t('كل المراحل')) + ' <span class="n">' + nm(tAny) + '</span></button>'
      + tDefs.map(function(g){ var on = FILT.taf === g[0];
          return '<button type="button" class="cat' + (on ? ' on' : '') + '" data-ftaf="' + g[0] + '" style="border-color:' + g[2] + (on ? ';background:' + g[2] + '22;color:' + g[2] : '') + '"><span style="display:inline-block;width:8px;height:8px;border-radius:99px;background:' + g[2] + ';margin-inline-end:4px"></span>' + esc(t(g[1])) + ' <span class="n">' + nm(tc[g[0]] || 0) + '</span></button>'; }).join('') + '</div>';
      var tD = tDefs.filter(function(g){ return g[0] === FILT.taf; })[0]; tafSel = tD ? esc(t(tD[1])) + ' <b>' + nm(tc[tD[0]] || 0) + '</b>' : ''; }
  }

  var scRow = '', scSel = '';
  { var scN = scopeFiltCounts(), scDefs = PV.SCOPE.filter(function(g){ return scN[g[0]] || FILT.scope === g[0]; });
    scRow = '<div class="catrow"><button type="button" class="cat' + (FILT.scope ? '' : ' on') + '" data-fsc="">' + esc(t('الكل')) + '</button>'
      + scDefs.map(function(g){ var on = FILT.scope === g[0];
          return '<button type="button" class="cat' + (on ? ' on' : '') + '" data-fsc="' + g[0] + '" style="border-color:' + g[2] + (on ? ';background:' + g[2] + '22;color:' + g[2] : '') + '"><span style="display:inline-block;width:8px;height:8px;border-radius:99px;background:' + g[2] + ';margin-inline-end:4px"></span>' + esc(t(g[1])) + ' <span class="n">' + nm(scN[g[0]] || 0) + '</span></button>'; }).join('')
      + (CUR === 'map' ? '<button type="button" class="cat' + (PV.SCOPE_COL ? ' on' : '') + '" data-sccol="1">' + esc(t('لون الخريطة بنطاق العمل')) + '</button>' : '')
      + '</div>';
    scSel = FILT.scope ? esc(t(scopeDef(FILT.scope)[1])) + ' <b>' + nm(scN[FILT.scope] || 0) + '</b>' : ''; }

  var dmRow = '', dmSel = '';
  { var dmKeep = FILT.demo, dmN = 0; FILT.demo = ''; try { STATE.sites.forEach(function(x){ if (x.pilot && filtPass(x)) dmN++; }); } finally { FILT.demo = dmKeep; }
    if (dmN || FILT.demo){ dmRow = '<div class="catrow"><button type="button" class="cat' + (FILT.demo ? ' on' : '') + '" data-fdemo="1">' + esc(t('تركيبات الديمو')) + ' <span class="n">' + nm(dmN) + '</span></button></div>';
      dmSel = FILT.demo ? esc(t('تركيبات الديمو')) + ' <b>' + nm(dmN) + '</b>' : ''; } }

  var act = [];
  if (FILT.zone) act.push(['zone', esc(FILT.zone)]); if (FILT.type) act.push(['type', typeSel]); if (FILT.route) act.push(['route', routeSel]);
  if (FILT.floor !== '' && FILT.floor != null) act.push(['floor', floorSel]); if (FILT.work) act.push(['work', workSel]);
  if (FILT.life) act.push(['life', esc(t((LIFE[FILT.life] || { n:FILT.life }).n))]); if (FILT.exec) act.push(['exec', esc(t(FILT.exec))]); if (FILT.ccg) act.push(['ccg', grpSel.replace(/ <b>.*$/, '')]);
  if (FILT.taf) act.push(['taf', tafSel.replace(/ <b>.*$/, '') || esc(t('خطة رصد التوجيه'))]);
  if (FILT.scope) act.push(['scope', esc(t(scopeDef(FILT.scope)[1]))]);
  if (FILT.demo) act.push(['demo', esc(t('تركيبات الديمو'))]);
  if (FILT.mck) act.push(['mck', esc(t((PV.MC_KINDS.filter(function(k){ return k[0] === FILT.mck; })[0] || ['', FILT.mck])[1]))]);
  if (FILT.mcr) act.push(['mcr', esc(t((PV.MC_ROADS.filter(function(r){ return r[0] === FILT.mcr; })[0] || ['', FILT.mcr])[1]))]);
  var mcOn = FILT.zone === 'كاميرات المتابعة' || !!FILT.mck || !!FILT.mcr;
  var passN = act.length ? STATE.sites.filter(function(x){ return filtPass(x); }).length : S.total;
  var sum = act.length ? '<div class="fsum"><span class="hint" style="margin:0">' + esc(t('المختار')) + '</span>'
    + act.map(function(a){ return '<button type="button" class="chip on fsum-x" data-fclr="' + a[0] + '" title="' + esc(t('أزل هذا المرشّح')) + '">' + a[1] + ' \u2715</button>'; }).join('')
    + '<span class="pill acc">' + nm(passN) + ' ' + esc(t('نقطة')) + '</span>' + btn(t('امسح الكل'), 'btn-quiet btn-sm', ' data-fclr="all"') + '</div>' : '';
  return '<div class="catbar">' + sum + zoneRow
    + fsec('type', 'نوع النقطة', typeSel, typeRow, !!FILT.type)
    + fsec('taf', 'خطة رصد التوجيه', tafSel, tafRow, true)
    + fsec('scope', 'نطاق العمل', scSel, scRow, !!FILT.scope || !!PV.SCOPE_COL)
    + (dmRow ? fsec('demo', 'الديمو', dmSel, dmRow, true) : '')
    + (mcOn ? fsec('mcam', 'تصنيف كاميرات المتابعة', '', mcFiltRow(), true) : '')
    + fsec('life', 'الحالة', lifeSel, lifeRow, !!FILT.life)

    + fsec('exec', 'التحديات', execSel, execRow, !!FILT.exec)
    + fsec('ccg', 'معالجة التحديات', grpSel, grpRow, !!FILT.ccg)
    + fsec('floor', 'أدوار منشأة المدرجات', floorSel, floorRow, FILT.floor !== '' && FILT.floor != null)
    + fsec('route', 'المسارات', routeSel, routeRow, !!FILT.route)
    + (tfw ? fsec('tfw', 'مسار التوجيه', '', tfw, false) : '')
    + fsec('work', 'وجه العمل', workSel, workRow, !!FILT.work)
    + '</div>';
}

var FILT_CACHE = null, FILT_KEY = '';

function filtered(){

  var k = Object.keys(FILT).sort().map(function(f){ return f + '=' + FILT[f]; }).join('|')
        + '|' + (FILT.stg ? FIELD_MODE : '') + '|' + (FILT.taf ? ((STATE.taf || {}).__plan || {}).v : '') + '|' + STAT_VER + '|' + PV.TAX_V
        + '|' + PV.CO_SEL.join(',');

  if (FILT_CACHE && FILT_KEY === k && filtered.of === STATE.sites && filtered.n === STATE.sites.length) return FILT_CACHE;
  FILT_KEY = k; filtered.of = STATE.sites; filtered.n = STATE.sites.length;
  FILT_CACHE = filtOn() ? STATE.sites.filter(filtPass) : STATE.sites;
  return FILT_CACHE;
}
