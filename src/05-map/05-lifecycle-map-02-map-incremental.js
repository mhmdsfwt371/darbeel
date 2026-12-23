/* Incremental map painting (never rebuilt from scratch), marker cache MK, faster first paint, flying to a point, locate, theme and satellite toggles. */
var MK = { by:{}, pLast:0, pTimer:0, pFull:false, sig:'', gen:0, defer:null };

PV.ShapeMk = null;
function shapeMk(ll, opt, shape){
  if (!PV.ShapeMk && typeof L !== 'undefined' && L.CircleMarker){
    PV.ShapeMk = L.CircleMarker.extend({
      _updatePath: function(){
        var r = this._renderer, U = SHAPE_UNIT[this.options.shape];
        if (!r || !r._ctx || !U || this._empty()) return L.CircleMarker.prototype._updatePath.call(this);
        var ctx = r._ctx, p = this._point, k = this._radius;
        if (r._drawing === false) return;
        r._layers[this._leaflet_id] = this;
        ctx.beginPath();
        for (var i = 0; i < U.length; i++){ var x = p.x + U[i][0] * k, y = p.y + U[i][1] * k; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
        ctx.closePath();
        r._fillStroke(ctx, this);
      },

      _containsPoint: function(p){ var hit = Math.max(this._radius + this._clickTolerance(), 22); return p.distanceTo(this._point) <= hit; }
    });
  }
  opt.shape = shape;
  return PV.ShapeMk ? new PV.ShapeMk(ll, opt) : L.circleMarker(ll, L.extend({ renderer:MAP_CV }, opt));
}
function mapClickFn(id){
  return function(ev){

    if (typeof IOT === 'object' && IOT.edit){ if (ev && ev.latlng) iotMapClick(ev.latlng); return; }
    if (typeof BED !== 'undefined' && BED){ if (BED.sel >= 0){ BED.sel = -1; bedPaint(); render(1); } return; }
    if (typeof MAP_SELECT !== 'undefined' && MAP_SELECT){
      if (!asnOf(id)){ selToggle(id); mapPaint(); render(1); }
      else toast(t('هذه النقطة مُسندة بالفعل'));
      return;
    }

    popOpenAt(id, ev);
  };
}

var MK_PAD = 0.4;
function mkPlace(x, z, r, sun, TOUCH){
  var picked = (typeof selHas === 'function') && selHas(x.id);
  var col = mapColorOf(x);

  var ring = !picked ? briefRing(x.id) : '';
  var pos = mapPosOf(x), posK = pos[0].toFixed(6) + ',' + pos[1].toFixed(6), FT = null, kind, shp = 'circle';

  if (x.type === 'مجمع' && z >= POLY_Z && (FT = campFoot(x))) kind = 'poly';

  if (kind === 'poly'){ var sg = 0; FT.forEach(function(q, qi){ sg += (q[0] * 1e6 % 9973) * (qi + 1) + (q[1] * 1e6 % 7919); }); posK += '|' + FT.length + ':' + Math.round(sg); }
  else { shp = siteShapeOf(x); kind = shp !== 'circle' && SHAPE_UNIT[shp] ? 'shape' : 'circle'; }

  var todoSat = kind === 'poly' && !ring && !picked && MAP_SAT && lifeOf(x) === 'todo';
  var st, rad = picked ? r + 2.5 : r;
  if (!ring && !picked && kind !== 'poly' && typeof taf47 === 'function' && taf47(x)) ring = PV.TAF47_C;
  if (kind === 'poly') st = { color: todoSat ? '#FFB000' : (ring || col), dashArray: todoSat ? '6 4' : null,
      weight: picked ? 2.4 : (ring ? 2 : (todoSat ? 2 : (z >= 15 ? 1.3 : (z >= 13 ? 1 : 0.8)))),
      fillColor:col, fillOpacity: picked ? 0.55 : (todoSat ? 0.18 : (z >= 15 ? 0.4 : 0.55)) };
  else st = { color: picked ? '#fff' : (ring || '#0B1220'), weight: (picked ? 2 : (ring ? 2 : 0.9)) * (sun ? 1.8 : 1),
      fillColor:col, fillOpacity: picked ? 1 : 0.95 };
  if (kind === 'shape') rad = rad * (shp === 'diamond' ? 1.18 : shp === 'gate' ? (z >= 18 ? 1.3 : 1) : 1.05);
  var key = kind + '|' + shp + '|' + posK + '|' + z + '|' + rad + '|' + st.color + '|' + st.weight + '|' + st.fillColor + '|' + st.fillOpacity + '|' + (st.dashArray || '');
  var e = MK.by[x.id];
  if (e && e.key === key) return;
  if (e && e.kind === kind && e.pos === posK && e.shp === shp){

    e.l.setStyle(st);
    if (kind !== 'poly') e.l.setRadius(rad);
    e.key = key; return;
  }
  if (e){ MAP_LAYER.removeLayer(e.l); delete MK.by[x.id]; }
  var mk = null;
  if (kind === 'poly') mk = L.polygon(FT.map(function(p){ return [p[1], p[0]]; }), L.extend({ renderer:MAP_CV }, st));
  else if (kind === 'shape'){ st.radius = rad; mk = shapeMk(pos, L.extend({ renderer:MAP_CV }, st), shp); }
  if (!mk){ st.radius = rad; mk = L.circleMarker(pos, L.extend({ renderer:MAP_CV }, st)); }
  mk.on('click', mapClickFn(x.id));
  mk.addTo(MAP_LAYER);
  if (kind === 'poly'){ try { mk.bringToBack(); } catch (e2){ LS_ERR = e2; } }
  MK.by[x.id] = { l:mk, kind:kind, shp:shp, key:key, pos:posK };
}
PV.MK_FIRST = 400;
function mkDrain(gen, z, r, sun, TOUCH){
  requestAnimationFrame(function(){
    if (gen !== MK.gen || !MK.defer) return;
    var chunk = MK.defer.splice(0, PV.MK_FIRST);
    MK.lifeMemo = {};
    for (var i = 0; i < chunk.length; i++) if (!MK.by[chunk[i].id]) mkPlace(chunk[i], z, r, sun, TOUCH);
    MK.lifeMemo = null;
    if (MK.defer.length) mkDrain(gen, z, r, sun, TOUCH); else MK.defer = null;
  });
}
function mkSweep(want){

  var ids = Object.keys(MK.by);
  for (var q = 0; q < ids.length; q++) if (!want[ids[q]]){ MAP_LAYER.removeLayer(MK.by[ids[q]].l); delete MK.by[ids[q]]; }
}
function mkCount(LIST, inView){
  var lb = document.getElementById('mapCount');
  if (lb && !MAP_3D){
    var out = LIST.length - inView;
    lb.textContent = nm(inView) + ' / ' + nm(LIST.length) + ' ' + t('في الإطار')
      + (out > 0 ? ' · ' + nm(out) + ' ' + t('خارج الإطار') : '');
  }
}

function mapPaintLight(z){
  var b = MAP.getBounds(), keep = b.pad(MK_PAD), LIST = MK.list, inView = 0, want = {};
  var bS = b.getSouth(), bN = b.getNorth(), bW = b.getWest(), bE = b.getEast();
  var kS = keep.getSouth(), kN = keep.getNorth(), kW = keep.getWest(), kE = keep.getEast();
  MK.lifeMemo = {};
  for (var i = 0; i < LIST.length; i++){
    var x = LIST[i];
    if (!x.lat || !x.lng) continue;
    if (x.lat >= bS && x.lat <= bN && x.lng >= bW && x.lng <= bE) inView++;
    if (!(x.lat >= kS && x.lat <= kN && x.lng >= kW && x.lng <= kE)) continue;
    want[x.id] = 1;
    if (!MK.by[x.id]) mkPlace(x, z, MK.r, MK.sun, MK.touch);
  }
  MK.lifeMemo = null;
  mkSweep(want);
  mkCount(LIST, inView);
  if (IOT.on) iotPaint();
  if (covPaint.on) covPaint();
  if (heatPaint.on) heatPaint();
}

function mapPaint(light){
  if (typeof roleScopeApply === 'function') roleScopeApply();
  var now = Date.now();
  if (now - MK.pLast < 80 && MK.pLast && !MAP_3D){
    if (light !== true) MK.pFull = true;
    if (!MK.pTimer) MK.pTimer = setTimeout(function(){ MK.pTimer = 0; var full = MK.pFull; MK.pFull = false; MK.pLast = 0; mapPaint(full ? undefined : true); }, 85 - (now - MK.pLast));
    return;
  }
  MK.pLast = now;

  if (MAP_3D) m3Paint();
  if (!MAP || !MAP_LAYER) return;
  var z = MAP.getZoom();
  if (light === true && MK.z === z && MK.list && !MAP_3D){ mapPaintLight(z); return; }
  if (!MAP_TMP) MAP_TMP = L.layerGroup().addTo(MAP);
  MAP_TMP.clearLayers();
  if (PV.MAP_POLY) PV.MAP_POLY.clearLayers();

  var b = MAP.getBounds(), keep = b.pad(MK_PAD);

  var TOUCH = (typeof L !== 'undefined' && L.Browser && L.Browser.touch) ? 1 : 0;
  var r = z >= 16 ? 7 : (z >= 14 ? 5 : (z >= 12 ? 3.5 : 2.5));
  if (TOUCH) r = Math.max(r + 1.5, 4.5);
  var sun = (typeof SUN_ON !== 'undefined' && SUN_ON && !(typeof KIOSK_ON !== 'undefined' && KIOSK_ON)) ? 1 : 0;
  if (sun) r = r * 1.4 + 1;
  var inView = 0, want = {};

  var LIST = (typeof layerFiltered === 'function') ? layerFiltered() : STATE.sites;
  var bS = b.getSouth(), bN = b.getNorth(), bW = b.getWest(), bE = b.getEast();
  var kS = keep.getSouth(), kN = keep.getNorth(), kW = keep.getWest(), kE = keep.getEast();
  MK.lifeMemo = {};

  var made = 0; MK.gen++;
  MK.defer = (MK.progressive !== false && typeof requestAnimationFrame === 'function' && !(typeof navigator === 'object' && navigator.webdriver)) ? [] : null;
  for (var i = 0; i < LIST.length; i++){
    var x = LIST[i];
    if (!x.lat || !x.lng) continue;
    if (x.lat >= bS && x.lat <= bN && x.lng >= bW && x.lng <= bE) inView++;
    if (!(x.lat >= kS && x.lat <= kN && x.lng >= kW && x.lng <= kE)) continue;
    want[x.id] = 1;
    if (MK.defer && !MK.by[x.id] && made >= PV.MK_FIRST){ MK.defer.push(x); continue; }
    if (!MK.by[x.id]) made++;
    mkPlace(x, z, r, sun, TOUCH);
  }
  MK.lifeMemo = null;
  mkSweep(want);
  if (MK.defer && MK.defer.length) mkDrain(MK.gen, z, r, sun, TOUCH); else MK.defer = null;
  MK.z = z; MK.list = LIST; MK.r = r; MK.sun = sun; MK.touch = TOUCH;

  if (MAP_ME_LL){
    try {
      MAP_ME = L.circleMarker(MAP_ME_LL, { renderer:MAP_CV, interactive:false,
        radius:8, color:'#fff', weight:3, fillColor:'#4FA3FF', fillOpacity:1 }).addTo(MAP_TMP);
    } catch (e){ LS_ERR = e; }
  }

  if (z >= POLY_Z && !POLY) polyLoad();

  try {
    if (typeof PV.TFD === 'object' && PV.TFD.on && MAP_TMP){
      PV.TFD.paths.forEach(function(pl){ L.polyline(pl, { renderer:MAP_CV, color: PV.TFD.d === 'go' ? '#F5C400' : '#D0021B', weight:6, opacity:0.95, dashArray: PV.TFD.d === 'back' ? '8 6' : null, interactive:false }).addTo(MAP_TMP); });
      (PV.TFD.pts || []).forEach(function(n, i){ L.circleMarker(n, { renderer:MAP_CV, radius:6, color:'#fff', weight:2, fillColor: PV.TFD.nodes[i] >= 0 ? '#FF8C42' : '#9B51E0', fillOpacity:1, interactive:false }).addTo(MAP_TMP); });
    }
    if (PV.SPLIT) splitPaint();    if (typeof propMarkers === 'function') propMarkers();    if (typeof ROUTE === 'object' && ROUTE.on && ROUTE.pts.length && MAP_TMP){
      var pts = ROUTE.pts.map(function(p){ return [p[0], p[1]]; });
      var isArea = ROUTE.mode === 'area', isCamp = isArea && ROUTE.type === 'مجمع';
      if (isArea && pts.length > 2){
        L.polygon(pts, { renderer:MAP_CV, color:'#FF8C42', weight:2, fillColor:'#FF8C42', fillOpacity: isCamp ? 0.3 : 0.18, interactive:false }).addTo(MAP_TMP);
      } else if (pts.length > 1){
        L.polyline(pts, { renderer:MAP_CV, color:'#FF8C42', weight:3, opacity: ROUTE.gen ? 0.45 : 0.95, interactive:false }).addTo(MAP_TMP);
      }

      var gen = isArea ? (isCamp ? [] : areaPoints()) : routeGen();
      var drag = !isArea && gen.length <= PV.RT_DRAG_MAX;
      gen.slice(0, drag ? PV.RT_DRAG_MAX : 600).forEach(function(g, gi){
        if (!drag){
          L.circleMarker([g[0], g[1]], { renderer:MAP_CV, radius:3.5, color:'#fff', weight:1,
            fillColor:'#FFD166', fillOpacity:0.95, interactive:false }).addTo(MAP_TMP);
          return;
        }
        var hs = TOUCH ? 34 : 24;
        var pm = L.marker([g[0], g[1]], { draggable:true, autoPan:false, keyboard:false, zIndexOffset:500,
          icon:L.divIcon({ className:'rtPt', iconSize:[hs, hs], iconAnchor:[hs / 2, hs / 2], html:'<i></i>' }) });
        pm.on('dragstart', function(){ routeFreeze(); });
        pm.on('dragend', function(ev){ var ll = ev.target.getLatLng(); routeMovePt(gi, ll.lat, ll.lng); });
        pm.addTo(MAP_TMP);
      });
      pts.forEach(function(p, i){
        if (isArea){

          var vs = TOUCH ? 36 : 26;
          var vm = L.marker(p, { draggable:true, autoPan:false, keyboard:false, zIndexOffset:600,
            icon:L.divIcon({ className:'rtVx', iconSize:[vs, vs], iconAnchor:[vs / 2, vs / 2], html:'<i></i>' }) });
          vm.on('dragend', function(ev){ var ll = ev.target.getLatLng(); routeMoveVx(i, ll.lat, ll.lng); });
          vm.addTo(MAP_TMP);
          return;
        }
        L.circleMarker(p, { renderer:MAP_CV, radius:6, color:'#fff', weight:2,
          fillColor:'#FF8C42', fillOpacity:1, interactive:false }).addTo(MAP_TMP);
      });
    }
  } catch (e){ LS_ERR = e; }

  mkCount(LIST, inView);
  if (IOT.on) iotPaint();
  if (covPaint.on) covPaint();
  if (heatPaint.on) heatPaint();

  if (PV.TAF_LAYER && typeof tafLayerSync === 'function') tafLayerSync();
}

function mapFlySoon(id){
  clearTimeout(mapFlySoon.t); mapFlySoon.id = id; var n = 0;
  (function go(){
    if ((typeof MAP !== 'undefined' && MAP) || (typeof MAP_3D !== 'undefined' && MAP_3D && typeof M3 !== 'undefined' && M3)){ mapFly(id); mapFlySoon.id = ''; return; }
    if (++n < 40){ mapFlySoon.t = setTimeout(go, 250); return; }
    mapFlySoon.id = ''; toast(t('تعذّر فتح الخريطة الآن — اضغط «على الخريطة» مرةً أخرى'));
  })();
}
function mapFly(id){
  var x = siteFind(id);
  if (x && MAP) MAP.setView([x.lat, x.lng], 18);
  if (x && MAP_3D && M3){ try { M3.flyTo({ center:[+x.lng, +x.lat], zoom:17, pitch:60, duration:900 }); } catch (e){ LS_ERR = e; } }
}

function mapTheme(){
  var el = document.getElementById('mapBox');
  if (el) el.classList.toggle('tdark',
    document.documentElement.getAttribute('data-theme') !== 'light');
  basemapSatCls();
}

function mapSat(on){
  MAP_SAT = !!on;
  if (!MAP || !MAP_BASE) return;
  MAP_BASE.setUrl(MAP_SAT ? TILES.esri : TILES.osm);
  MAP_BASE.options.attribution = MAP_SAT ? '&copy; Esri' : '&copy; OpenStreetMap';
  basemapSwap();
  var el = document.getElementById('mapBox');

  if (el) basemapSatCls();
}
