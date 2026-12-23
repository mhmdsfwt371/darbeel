/* GeoJSON export, offline basemap, device map for outages, authority buildings and dispatch places layers, Gardens sensor planning and camp-boundary editing. */
var BASEMAP = { manifest:null, have:null, layer:null, arc:null, busy:null, loading:false };
PV.BASEMAP_CACHE = 'darbeel-basemap'; PV.BASEMAP_FILE = 'maps/sectors.pmtiles'; var BASEMAP_MAX = 30 * 1024 * 1024;

var BASEMAP_JS = ['vendor/protomaps/pmtiles-4.5.0.js', 'vendor/protomaps/protomaps-leaflet-5.1.0.js'];
function basemapWarm(){
  if (typeof caches !== 'object' || !caches.open) return Promise.resolve(false);
  return caches.open(PV.BASEMAP_CACHE).then(function(c){ return Promise.all(BASEMAP_JS.map(function(u){ return c.match(u).then(function(h){ return h || c.add(u); }); })); }).then(function(){ return true; }).catch(function(){ return false; });
}
function basemapManifest(){
  if (BASEMAP.manifest) return Promise.resolve(BASEMAP.manifest);
  if (PV.MAP_DRAWN || typeof fetch !== 'function'){ BASEMAP.manifest = { bytes:0 }; return Promise.resolve(BASEMAP.manifest); }
  return fetch('maps/manifest.json', { cache:'no-store' }).then(function(r){ return r.ok ? r.json() : null; })
    .then(function(m){ BASEMAP.manifest = m || { bytes:0 }; if (CUR === 'tools' || CUR === 'acct') render(1); return BASEMAP.manifest; }).catch(function(){ BASEMAP.manifest = { bytes:0 }; return BASEMAP.manifest; });
}
function basemapHave(){
  if (typeof caches !== 'object' || !caches.open) return Promise.resolve(false);
  return caches.open(PV.BASEMAP_CACHE).then(function(c){ return c.match(PV.BASEMAP_FILE); }).then(function(r){ var was = BASEMAP.have; BASEMAP.have = !!r; if (was === null && (CUR === 'tools' || CUR === 'acct')) render(1); return !!r; }).catch(function(){ BASEMAP.have = false; return false; });
}

function basemapAuto(){
  if (BASEMAP.auto) return; BASEMAP.auto = true;
  if (PV.MAP_DRAWN) return;

  if (typeof dlIOS === 'function' && dlIOS()){ bootStage('basemap-skip-ios'); return; }

  try { basemapHave().then(function(h){
    if (h){ basemapWarm(); if (basemapWant()) try { basemapAttach(); } catch (e){ LS_ERR = e; }
      basemapStale().then(function(st){ if (st && basemapNetOk()) basemapDownload(); });
      return; }
    basemapManifest().then(function(m){ if (m && m.bytes > 0 && basemapNetOk()) basemapDownload(); });
  }); } catch (e){ LS_ERR = e; }
}

function basemapWant(){

  if (PV.MAP_DRAWN) return false;
  return BASEMAP.netDown === true || (typeof navigator === 'object' && navigator.onLine === false);
}

function basemapStale(){
  if (typeof caches !== 'object' || !caches.open) return Promise.resolve(false);
  return Promise.all([basemapManifest(), caches.open(PV.BASEMAP_CACHE).then(function(c){ return c.match(PV.BASEMAP_FILE); })]).then(function(a){
    var m = a[0], r = a[1], n = r ? +(r.headers.get('content-length') || 0) : 0;
    return !!(m && m.bytes > 0 && n > 0 && n !== m.bytes);
  }).catch(function(){ return false; });
}

var POIL = { on:{ authority:false, dispatch:false }, data:null, busy:false, layer:null };
PV.POIL_C = { authority:'#8E44AD', dispatch:'#E67E22' };

function poiPaint(){
  if (typeof MAP === 'undefined' || !MAP || typeof L === 'undefined') return;
  try {
    if (POIL.layer && POIL.layer._map !== MAP) POIL.layer = null;
    if (POIL.layer) POIL.layer.clearLayers(); else POIL.layer = L.layerGroup().addTo(MAP);
  } catch (e){ LS_ERR = e; return; }
  if (!POIL.data) return;
  Object.keys(POIL.on).forEach(function(k){
    var g = POIL.data[k]; if (!POIL.on[k] || !g || !g.items) return;
    g.items.forEach(function(p){
      if (!(+p.lat) || !(+p.lng)) return;
      L.circleMarker([+p.lat, +p.lng], { renderer:MAP_CV || undefined, radius:7, color:'#fff', weight:2, fillColor:PV.POIL_C[k], fillOpacity:.95, bubblingMouseEvents:false })
        .bindPopup('<b>' + esc(p.name) + '</b><br><span class="hint">' + esc(t(g.name)) + '</span>')
        .addTo(POIL.layer);
    });
  });
}

var IOT = { on:false, data:null, busy:false, layer:null, Z:16, edit:null };
var IOT_C = { gw:'#F5A623', sensor:'#2EC4B6' };

function mayIot(){ var b = (typeof effRole === 'function') ? effRole(ROLE) : ROLE; return b === 'engineer' || b === 'admin' || b === 'supervisor'; }
