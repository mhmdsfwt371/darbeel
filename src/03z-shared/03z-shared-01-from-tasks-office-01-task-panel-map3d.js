var MAP_3D = false, M3 = null, M3_READY = false; PV.M3_LOADING = null; PV.M3_ERR = '';

function m3Enter(id){
  if (!MAP_3D || !M3) return false;
  var x = siteFind(id); if (!x || !(+x.lat && +x.lng)) return false;
  var ring = campFoot(x), cy = +x.lat, cx = +x.lng;
  if (ring && ring.length >= 3){ cy = 0; cx = 0; ring.forEach(function(q){ cx += +q[0]; cy += +q[1]; }); cx /= ring.length; cy /= ring.length; }
  var g0 = typeof iotFieldGate === 'function' ? iotFieldGate(id) : null, at = g0 ? { lat:g0[0], lng:g0[1] } : { lat:+x.lat, lng:+x.lng };
  var bearing = Math.atan2((cx - at.lng) * Math.cos(at.lat * Math.PI / 180), cy - at.lat) * 180 / Math.PI;
  if (m3Enter.last === id) bearing += 180;
  m3Enter.last = id;
  try { M3.flyTo({ center:[at.lng, at.lat], zoom:20, pitch:80, bearing:bearing, duration:1600, essential:true }); } catch (e){ LS_ERR = e; return false; }
  return true;
}

function tentCfg(){ return { size:8, aisle:1.5, body:3.2, roof:4.4, fenceH:2.2, fenceW:0.3, max:400, fabric:'#F3F0E7', roofC:'#E4DFD1', fence:'#B4AD9E', plinth:0.5 }; }

function m3Base(x){ var f = typeof siteFloor === 'function' ? siteFloor(x) : null; return f != null && f > 0 ? f * 4.2 : 0; }
function m3Height(x){
  var r = STATE.recs[x.id] || {}, h = +r.hgt || 0;
  if (h > 0) return Math.max(2, Math.min(25, h));
  return x.type === 'مجمع' ? 1.2 : (x.type === 'كاميرا' ? 8 : 6);
}

var M3_FOOT = {};

function m3Points(){
  var LIST = (typeof layerFiltered === 'function') ? layerFiltered() : (STATE.sites || []);
  M3_FOOT = {};
  return LIST.filter(function(x){ return +x.lat && +x.lng; }).map(function(x){
    var picked = (typeof selHas === 'function') && selHas(x.id);

    var ring = campFoot(x);
    if (ring) M3_FOOT[x.id] = ring;
    var foot = ring ? 1 : 0;
    return { type:'Feature', geometry:{ type:'Point', coordinates:[+x.lng, +x.lat] },
      properties:{ id:x.id, color:mapColorOf(x), h:(ring && typeof tentOn === 'function' && tentOn() && M3 && M3.getZoom && M3.getZoom() >= 18) ? tentCfg().plinth : m3Height(x), base:m3Base(x), sel:picked ? 1 : 0,
        ring:picked ? '#ffffff' : (briefRing(x.id) || '#0b1220'), foot:foot } };
  });
}

function m3Cols(P){

  return P.filter(function(f){ return (f.properties.foot && M3_FOOT[f.properties.id] && M3_FOOT[f.properties.id].length >= 3) || +f.properties.base > 0; }).map(function(f){
    var p = f.properties, c = f.geometry.coordinates, lng = c[0], lat = c[1];
    var FR = p.foot ? M3_FOOT[p.id] : null;
    if (FR && FR.length >= 3){
      var R = FR.map(function(q){ return [+q[0], +q[1]]; });
      var a0 = R[0], aN = R[R.length - 1];
      if (a0[0] !== aN[0] || a0[1] !== aN[1]) R.push([a0[0], a0[1]]);
      return { type:'Feature', properties:p, geometry:{ type:'Polygon', coordinates:[R] } };
    }
    var d = 0.9, dy = d / 111320, dx = d / (111320 * Math.cos(lat * Math.PI / 180));
    p = Object.assign({}, p, { h:1 });
    return { type:'Feature', properties:p,
      geometry:{ type:'Polygon', coordinates:[[[lng - dx, lat - dy], [lng + dx, lat - dy], [lng + dx, lat + dy], [lng - dx, lat + dy], [lng - dx, lat - dy]]] } };
  });
}

function m3Count(P){
  var lb = document.getElementById('mapCount');
  if (!lb || !MAP_3D || !M3) return;
  try {
    var b = M3.getBounds(), inV = P.filter(function(f){ return b.contains(f.geometry.coordinates); }).length, out = P.length - inV;
    lb.textContent = nm(inV) + ' / ' + nm(P.length) + ' ' + t('في الإطار') + (out > 0 ? ' \u00b7 ' + nm(out) + ' ' + t('خارج الإطار') : '');
  } catch (e){ LS_ERR = e; }
}

function m3Paint(){
  if (!M3 || !M3.getSource) return;
  var P = m3Points();
  try {
    var s1 = M3.getSource('drb');  if (s1) s1.setData({ type:'FeatureCollection', features:P });
    var s2 = M3.getSource('drbc'); if (s2) s2.setData({ type:'FeatureCollection', features:m3Cols(P) });
  } catch (e){ LS_ERR = e; }
  try { if (typeof m3IotPaint === 'function') m3IotPaint(); } catch (e2){ LS_ERR = e2; }
  try { if (typeof dtwPaint === 'function') dtwPaint(); } catch (e3){ LS_ERR = e3; }
  try { covPaint3d(); } catch (e4){ LS_ERR = e4; }
  try { heatPaint3d(); } catch (e5){ LS_ERR = e5; }
  try { if (typeof tentPaint === 'function') tentPaint(); } catch (e6){ LS_ERR = e6; }
  try { if (typeof phPinPaint === 'function') phPinPaint(); } catch (e7){ LS_ERR = e7; }
  try { if (typeof teMaybe === 'function') teMaybe(true); } catch (e8){ LS_ERR = e8; }
  try { if (typeof m3ovPaint === 'function') m3ovPaint(); } catch (e9){ LS_ERR = e9; }
  m3Count(P);
}

function m3PopOpen(ll, html, maxW){
  m3PopClose();
  if (typeof M3 === 'undefined' || !M3 || !window.maplibregl) return null;
  try {
    var p = new maplibregl.Popup({ closeButton:true, closeOnClick:true, closeOnMove:false, maxWidth:maxW || '280px', className:'m3-pop' })
      .setLngLat(ll).setHTML('<div class="iot-pop" dir="auto">' + html + '</div>').addTo(M3);
    p.on('close', function(){ if (m3PopOpen.p === p) m3PopOpen.p = null; });
    m3PopOpen.p = p; m3PopOpen.at = Date.now();
    if (!m3PopOpen.wired){ m3PopOpen.wired = true;
      document.addEventListener('pointerdown', function(e){
        if (!m3PopOpen.p || (e.target && e.target.closest && e.target.closest('.maplibregl-popup'))) return;
        if (Date.now() - (m3PopOpen.at || 0) < 250) return;
        m3PopClose();
      }, true);
    }
    return p;
  } catch (e){ LS_ERR = e; return null; }
}
function m3PopClose(){
  var p = m3PopOpen.p; m3PopOpen.p = null;
  if (p){ try { p.remove(); } catch (e){ LS_ERR = e; } }
  if (typeof m3Hover === 'function'){ try { m3Hover(null); } catch (e2){ LS_ERR = e2; } }
}

function m3HoverOk(){ try { return !!(window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches); } catch (e){ LS_ERR = e; return false; } }
