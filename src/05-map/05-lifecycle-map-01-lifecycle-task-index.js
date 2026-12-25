/* Point lifecycle (one state read by all), task index by point and type, and stacked points on one coordinate. */
var LIFE = {
  todo:      { c:'#9FB0AA', n:'لم تُزر',                 d:'لم تُسجَّل زيارتُها بعد.' },
  stuck:     { c:'#8D6E63', n:'تحتاج زيارة أخرى', d:'تمت الزيارة ولم يستكمل المسح (الطريق مغلق أو لا تصريح أو منع الدخول أو الموقع غير مطابق) — تزار مرة أخرى، والسبب في سجل النقطة.' },
  tech:      { c:'#E67E22', n:'تحتاج زيارة تقنية', d:'تحت كوبري أو عند بداية نفق، أو ممر بلا سطح تثبيت — زيارة تقنية قبل التركيب.' },
  assigned:  { c:'#C9A27E', n:'زيارة مُسندة',            d:'أُسندت لمشرفٍ ولم تُزر بعد.' },
  tomorrow:  { c:'#B388FF', n:'مجدولة غدًا',             d:'موعد زيارتها غدًا.' },
  visited:   { c:'#4FA3FF', n:'زيارة تمّت — تنتظر الاعتماد', d:'المشرف زارها وحفظ، والمهندس لم يراجعها بعد.' },
  revisit:   { c:'#FF8FA3', n:'أعادها المهندس — زيارة أخرى', d:'ردَّها المهندس بسببٍ مكتوب، وعادت إلى مهام المشرف.' },
  minwait:   { c:'#F2B134', n:'بانتظار اعتماد إدارة التوجيه', d:'نقطة ممرٍّ في البساتين أو التلال تنتظر قرار إدارة التوجيه قبل أن تُجدوَل للتركيب.' },
  minback:   { c:'#E5484D', n:'رفضتها إدارة التوجيه', d:'لن تُركَّب — السبب والتعليق في بطاقتها.' },

  camwait:   { c:'#06B6D4', n:'بانتظار اعتماد قسم الكاميرات', d:'كاميرا اعتمد المهندس مسحها، وتنتظر قرار قسم كاميرات الهيئة قبل جدولة تركيبها.' },
  camback:   { c:'#BE123C', n:'رفضها قسم الكاميرات', d:'لن تجدول حتى يراجع القرار. السبب والتعليق في بطاقتها.' },
  ready:     { c:'#FF8C42', n:'معتمدة — بانتظار الجدولة', d:'اكتمل اعتمادُها (والممر في البساتين والتلال اعتمدته إدارة التوجيه)، وتنتظر إسناد تركيب.' },
  sched:     { c:'#7C5CFF', n:'مجدولة للتركيب',            d:'أُسند تركيبُها لفريقٍ بموعد.' },

  inprog:    { c:'#F2B134', n:'قيد التركيب',               d:'بدأ تركيبُها ولم يُكتمل بعد.' },
  insfail:   { c:'#E05252', n:'تعذّر التركيب',             d:'سُجِّل تعذُّر تركيبها — السبب في سجل النقطة.' },
  installed: { c:'#3AD6A0', n:'مُركّبة',                  d:'اكتمل تركيبُها واعتُمد — تنتظر التسليم.' },
  handed:    { c:'#12A594', n:'سُلِّمت للعميل',            d:'حُرِّر محضر تسليمها وبدأ ضمانُها — ومنها يُتاح الفك.' },
  maint:     { c:'#F5D547', n:'صيانة مُسندة',            d:'أُسندت لها زيارة صيانةٍ في أثناء الموسم.' },
  dis:       { c:'#E01B1B', n:'فك مُسند أو تم',         d:'أُسند فكُّها بعد الموسم أو تم فعلًا.' }
};
var LIFE_ORDER = ['todo','stuck','tech','assigned','tomorrow','visited',   'revisit','minwait','minback','camwait','camback','ready','sched','inprog','insfail','installed','handed','maint','dis'];

var TK_IX = null;

function taskIndex(){

  if (TK_IX) return TK_IX;
  var T = STATE.tasks || {}, ix = {};
  for (var k in T){
    var x = T[k];
    if (!x || !x.site || x.status === 'معتمد') continue;
    var key = x.site + '|' + x.kind;
    if (!ix[key]) ix[key] = x;
    if (!ix['*|' + x.site]) ix['*|' + x.site] = x;
  }
  TK_IX = ix;
  return ix;
}
function taskKindOf(id, kind){ return taskIndex()[id + '|' + kind] || null; }
function lifeOf(x){

  var m = MK.lifeMemo || (DB.memo && x && x.id ? DB.memo.life : null);
  if (!m) return lifeOfRaw(x);
  var v = m[x.id];
  if (v === undefined){ v = lifeOfRaw(x); m[x.id] = v; }
  return v;
}
function lifeOfRaw(x){
  var id = x.id;
  if (disDone(id) || taskKindOf(id, 'dis')) return 'dis';
  if (taskKindOf(id, 'maint')) return 'maint';
  if (handDone(id)) return 'handed';
  if (insDone(id)) return 'installed';
  if (typeof tafDecision === 'function' && tafDecision(id) === 'no' && tafInScope(id)) return 'minback';
  if (typeof capDecision === 'function' && capDecision(id) === 'no' && capScope(x)) return 'camback';

  var insQ = STATE.inss[id];
  if (insQ && insStatusIs(insQ.status, 'متعذّر')) return 'insfail';
  if (insQ && insStatusIs(insQ.status, 'قيد التركيب')) return 'inprog';
  if (taskKindOf(id, 'install')) return 'sched';
  var r = STATE.recs[id], rv = (typeof svReview === 'function') ? svReview(r) : '';

  if (svStuck(r)) return 'stuck';
  if (rv !== 'approved' && rv !== 'revisit' && typeof techVisit === 'function' && techVisit(x, r)) return 'tech';
  if (rv === 'approved'){
    var ms = minState(r), cam = typeof capScope === 'function' && capScope(x);
    if (ms === 'returned') return cam ? 'camback' : 'minback';
    if (ms !== 'approved') return cam ? 'camwait' : 'minwait';
    return 'ready';
  }
  if (rv === 'revisit') return 'revisit';
  if (rv === 'pending') return 'visited';
  var tk = taskKindOf(id, 'visit');
  if (tk) return (tk.when && tk.when > dayKey(Date.now())) ? 'tomorrow' : 'assigned';
  return 'todo';
}
function lifeColor(x){ return (LIFE[lifeOf(x)] || LIFE.todo).c; }

function mapColorOf(x){
  if (timeState().on) return timeColorOf(x);
  if (liveState().on) return liveColorOf(x);
  if (FILT.demo && x.pilot) return demoColor(x);
  if (PV.SCOPE_COL) return scopeColor(x);

  if ((CO_OPEN || PV.CO_MODE) && x.co) return coColor(x.co);
  if (PV.CO_SEL.length && x.co) return coColor(x.co);

  if (FILT.type && FIELD_MODE !== 'survey' && typeof CAT_DEF === 'object' && catDefOf(x)) return catDefOf(x).c;

  if (FIELD_MODE === 'survey' && typeof lifeOf === 'function') return lifeColor(x);

  if (typeof LAYERS === 'object' && LAYERS[FIELD_MODE]){
    var L = LAYERS[FIELD_MODE];
    if (L.done(x)) return L.c;

    if (FIELD_MODE === 'install') return asnOf(x.id) ? LIFE.sched.c : LIFE.ready.c;
    if (asnOf(x.id)) return '#FF8C42';
    return '#E8C34B';
  }
  if (FIELD_MODE === 'survey')
    return PV.MAP_COL.survey[STATE.recs[x.id] ? 'تمت الزيارة' : 'لم يُزر'];
  var st = (STATE.inss[x.id] || {}).status || x.fstat || 'لم يبدأ';
  return PV.MAP_COL.install[st] || PV.MAP_COL.install['لم يبدأ'];
}

function mapLoad(){
  if (PV.MAP_READY) return Promise.resolve(true);
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (window.L){ PV.MAP_READY = true; return Promise.resolve(true); }
  if (PV.MAP_LOADING) return PV.MAP_LOADING;

  PV.MAP_LOADING = new Promise(function(res){

    var css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = 'vendor/leaflet/leaflet.css';
    document.head.appendChild(css);

    var js = document.createElement('script');
    js.src = 'vendor/leaflet/leaflet.js';
    js.onload  = function(){ PV.MAP_READY = true; res(true); };
    js.onerror = function(){ res(false); };
    document.head.appendChild(js);

    setTimeout(function(){ if (!PV.MAP_READY) res(false); }, 9000);
  });
  return PV.MAP_LOADING;
}

function mapInit(){
  var el = document.getElementById('mapBox');
  if (!el || !window.L) return false;
  if (MAP){
    try{ MAP.invalidateSize(); }catch(e){}
    setTimeout(function(){ try{ MAP.invalidateSize(); mapPaint(true); }catch(e){} }, 60);

    var sig = STAT_VER + '|' + JSON.stringify(FILT) + '|' + (typeof MAP_LAYER === 'undefined' ? '' : MAP_LAYER) + '|' + SEL_N + '|' + PV.CO_SEL.join(',') + '|' + FIELD_MODE + '|' + ((typeof SUN_ON !== 'undefined' && SUN_ON) ? 1 : 0) + '|' + ((typeof KIOSK_ON !== 'undefined' && KIOSK_ON) ? 1 : 0) + '|' + '|' + dayKey(Date.now());
    if (sig === MK.sig && MK.list && !MAP_3D){ mapPaint(true); basemapKick(); gmapsKick(); return true; }
    MK.sig = sig;
    mapPaint();
    basemapKick();
    gmapsKick();
    return true;
  }

  bootStage('map');
  var fz = mapFlySoon.id ? siteFind(mapFlySoon.id) : null;
  MAP = L.map(el, { preferCanvas:true, zoomControl:false, attributionControl:true })
         .setView(fz && fz.lat ? [fz.lat, fz.lng] : PV.MAP_HOME, fz && fz.lat ? 18 : 13);
  /* Open on the whole project: a fixed place and zoom cuts it on a phone, and is the wrong city for a new project. */
  if (!(fz && fz.lat)){ try { var fp = (STATE.sites || []).filter(function(x){ return +x.lat && +x.lng; }).map(function(x){ return [+x.lat, +x.lng]; }); if (fp.length) MAP.fitBounds(fp, { paddingTopLeft:[24, 120], paddingBottomRight:[24, 110], maxZoom:17, animate:false }); } catch (eF){ LS_ERR = eF; } }
  try { MAP.whenReady(vitMapReady); } catch (e){ vitMapReady(); }
  L.control.zoom({ position:'topleft' }).addTo(MAP);

  MAP_BASE = baseTiles(MAP_SAT ? TILES.esri : TILES.osm, {
    maxZoom:19, maxNativeZoom:18, className:'drbBase', crossOrigin:true, keepBuffer:2, updateWhenIdle:true, updateWhenZooming:false, zIndex:1,
    attribution: MAP_SAT ? '&copy; Esri' : '&copy; OpenStreetMap'
  }).addTo(MAP);

  var errs = 0, swapped = false, tBad = 0;

  MAP_BASE.on('tileload', function(){ tBad = 0; });
  MAP_BASE.on('tileerror', function(){ if (++tBad >= 12 && !BASEMAP.netDown){ BASEMAP.netDown = true; try { basemapSwap(); } catch (e){ LS_ERR = e; } } });
  MAP_BASE.on('tileerror', function(){
    if (swapped || ++errs < 8) return;
    swapped = true;
    mapSat(!MAP_SAT); if (CUR === 'map') render(1);
    toast('تعذّر المزوّد — تحوّلنا لبديل');
  });

  MAP_CV    = L.canvas({ padding:0.3, tolerance:12 });
  PV.MAP_POLY  = L.layerGroup().addTo(MAP);
  MAP_LAYER = L.layerGroup().addTo(MAP);
  MAP_TMP   = L.layerGroup().addTo(MAP);
  MK.by = {};
  basemapKick();
  gmapsKick();
  if (POIL.on.authority || POIL.on.dispatch) poiPaint();
  if (IOT.on) iotPaint();
  if (covPaint.on) covPaint();
  if (heatPaint.on) heatPaint();

  MAP.on('zoomend moveend', mapPaintMove);
  MAP.on('click', function(e){
    if (IOT.edit){ iotMapClick(e.latlng); return; }
    if (BED){ if (BED.draw){ bedSnap(); BED.pts.push([+e.latlng.lat.toFixed(6), +e.latlng.lng.toFixed(6)]); bedPaint(); render(1); return; }
      if (BED.sel >= 0){ BED.sel = -1; bedPaint(); render(1); } return; }
    if (typeof PV.TFD === 'object' && PV.TFD.on){ tfdAdd(e.latlng.lat, e.latlng.lng); return; }
    if (PV.CP && PV.CP.src && typeof cpPlace === 'function'){ cpPlace(e.latlng.lat, e.latlng.lng); return; }
    if (typeof MOVE_ID !== 'undefined' && MOVE_ID) moveApply(e.latlng.lat, e.latlng.lng);
    else if (typeof PIN_ON !== 'undefined' && PIN_ON) pinApply(e.latlng.lat, e.latlng.lng);
    else if (typeof ROUTE === 'object' && ROUTE.on) routeAdd(e.latlng.lat, e.latlng.lng);
  });
  mapPaint();
  setTimeout(function(){ try{ MAP.invalidateSize(); mapPaint(true); }catch(e){} }, 120);
  return true;
}

PV._mapT = 0;

PV.MAP_DUP = { v:-1, n:0, k:{} };
function mapDupIndex(){
  var sv = (typeof STAT_VER !== 'undefined') ? STAT_VER : 0, n = (STATE.sites || []).length;
  if (PV.MAP_DUP.v === sv && PV.MAP_DUP.n === n) return PV.MAP_DUP.k;
  var k = {};
  (STATE.sites || []).forEach(function(x){ if (!(+x.lat) || !(+x.lng)) return; var key = (+x.lat).toFixed(5) + ',' + (+x.lng).toFixed(5); (k[key] = k[key] || []).push(x.id); });
  PV.MAP_DUP = { v:sv, n:n, k:k };
  return k;
}
function mapPosOf(x){
  var lat = +x.lat, lng = +x.lng, L0 = mapDupIndex()[lat.toFixed(5) + ',' + lng.toFixed(5)];
  if (!L0 || L0.length < 2 || typeof MAP === 'undefined' || !MAP || !MAP.getZoom) return [lat, lng];
  var i = L0.indexOf(x.id); if (i < 0) return [lat, lng];
  var cs = Math.cos(lat * Math.PI / 180), mpp = 156543.03 * cs / Math.pow(2, MAP.getZoom());
  var off = 13 * mpp, ang = 2 * Math.PI * i / L0.length;
  return [lat + off * Math.sin(ang) / 111320, lng + off * Math.cos(ang) / (111320 * cs)];
}
function mapPaintDebounced(){
  clearTimeout(PV._mapT);
  PV._mapT = setTimeout(mapPaint, 120);
}
PV._mapMoveT = null;
function mapPaintMove(){
  clearTimeout(PV._mapMoveT);
  PV._mapMoveT = setTimeout(function(){ mapPaint(true); }, 120);
}
