/* The project map drawn on the device from the project's own streets and boundaries. It is the base while PV.MAP_DRAWN is on (invented places have no real streets under them); switch it off to use the online map and imagery. */
PV.MAP_DRAWN = true;
PV.MAP_HOME = [19.3165, 51.1865];
var DRAWN = { data:null, busy:null, look:{
  map:{ ground:'#F3EFE8', dot:'rgba(90,60,30,.05)', wash:{ 'البساتين':'#E4EBD9', 'التلال':'#EFE3CF', 'المروج':'#E2E9E4' }, plot:'#FBF8F3', edge:'#CFC4B4', casing:'#D9CDBC', road:'#FFFFFF', path:'#E9DFD0', rail:'#A79BB0' },
  sat:{ ground:'#8F7B5F', dot:'rgba(50,34,18,.10)', wash:{ 'البساتين':'#847556', 'التلال':'#9A8260', 'المروج':'#86795D' }, plot:'#C9BEA9', edge:'#6E5E48', casing:'#5E513F', road:'#4B443B', path:'#B7A78C', rail:'#3C3746' } } };
function drawnX(lng){ return (lng + 180) / 360; }
function drawnY(lat){ var s = Math.sin(lat * Math.PI / 180); return .5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI); }
function drawnLoad(){
  if (DRAWN.data) return Promise.resolve(DRAWN.data);
  if (DRAWN.busy) return DRAWN.busy;
  var j = function(u){ return fetch(u).then(function(r){ return r.ok ? r.json() : null; }).catch(function(){ return null; }); };
  DRAWN.busy = Promise.all([j(PV.NAMES_FILE), j('layers/sectors-streets.json'), j('poly.json')]).then(function(a){
    var box = function(p){ var b = [9, 9, -9, -9]; p.forEach(function(q){ if (q[0] < b[0]) b[0] = q[0]; if (q[1] < b[1]) b[1] = q[1]; if (q[0] > b[2]) b[2] = q[0]; if (q[1] > b[3]) b[3] = q[1]; }); return b; };
    var ll = function(q){ return [drawnX(q[1]), drawnY(q[0])]; }, D = { roads:[], paths:[], plots:[], rail:[] };
    ((a[0] || {}).lines || []).forEach(function(l){ var p = l[2].map(ll); D.roads.push({ p:p, b:box(p), w:/طريق المشاة/.test(l[0]) ? 9 : /دائري|محور/.test(l[0]) ? 15 : 11, foot:/طريق المشاة/.test(l[0]) }); });
    var S = a[1] || {}; (S.e || []).forEach(function(e){ var p = [ll(S.n[e[0]]), ll(S.n[e[1]])]; D.paths.push({ p:p, b:box(p) }); });
    var st = ((a[0] || {}).points || []).filter(function(q){ return q[1] === 'station'; }).map(function(q){ return ll([q[2], q[3]]); }); if (st.length > 1) D.rail.push({ p:st, b:box(st) });
    var P = a[2] || {}; Object.keys(P).forEach(function(k){ var p = P[k].map(function(q){ return [drawnX(q[0]), drawnY(q[1])]; }); D.plots.push({ p:p, b:box(p), z:/-TLL-/.test(k) ? 'التلال' : 'البساتين' }); });
    DRAWN.data = D; return D;
  });
  return DRAWN.busy;
}
function drawnPaint(cv, x, y, z, look){
  var c = cv.getContext('2d'); if (!c) return;
  var L0 = DRAWN.look[look] || DRAWN.look.map, D = DRAWN.data, n = Math.pow(2, z), S = cv.width, k = n * S, ox = x * S, oy = y * S;
  var mpp = 40075016 * Math.cos(19.3 * Math.PI / 180) / (n * S), px = function(m, min){ return Math.max(min || 0, m / mpp); };
  c.fillStyle = L0.ground; c.fillRect(0, 0, S, S);
  c.fillStyle = L0.dot; for (var i = 0; i < 90; i++){ var h = Math.abs(Math.sin((x * 73.1 + y * 19.7 + i * 7.13)) * 43758.5453), g = Math.abs(Math.sin((x * 11.3 + y * 53.9 + i * 3.71)) * 24634.6345); c.beginPath(); c.arc((h % 1) * S, (g % 1) * S, (S / 256) * (1 + (h * 7 % 1) * 6), 0, 7); c.fill(); }
  if (!D) return;
  var pad = 90 / 40075016, bx = [x / n - pad, y / n - pad, (x + 1) / n + pad, (y + 1) / n + pad], hit = function(o){ return o.b[0] < bx[2] && o.b[2] > bx[0] && o.b[1] < bx[3] && o.b[3] > bx[1]; };
  var path = function(p, close){ c.beginPath(); p.forEach(function(q, i){ var X = q[0] * k - ox, Y = q[1] * k - oy; if (i) c.lineTo(X, Y); else c.moveTo(X, Y); }); if (close) c.closePath(); };
  c.lineJoin = c.lineCap = 'round';
  var plots = D.plots.filter(hit), roads = D.roads.filter(hit), paths = D.paths.filter(hit);
  plots.forEach(function(o){ path(o.p, true); c.strokeStyle = c.fillStyle = L0.wash[o.z]; c.lineWidth = px(70, 2); c.stroke(); c.fill(); });
  if (z >= 14) paths.forEach(function(o){ path(o.p); c.strokeStyle = L0.path; c.lineWidth = px(6, 1); c.stroke(); });
  roads.forEach(function(o){ path(o.p); c.strokeStyle = L0.casing; c.lineWidth = px(o.w + 3, 2.2) + S / 256; c.stroke(); });
  roads.forEach(function(o){ path(o.p); c.strokeStyle = o.foot ? L0.path : L0.road; c.lineWidth = px(o.w, 1.6); c.stroke(); });
  D.rail.filter(hit).forEach(function(o){ path(o.p); c.strokeStyle = L0.rail; c.lineWidth = px(5, 1.6); c.stroke(); c.setLineDash([px(8, 4), px(8, 4)]); c.strokeStyle = L0.ground; c.lineWidth = px(2.5, .7); c.stroke(); c.setLineDash([]); });
  if (z >= 15) plots.forEach(function(o){ path(o.p, true); c.fillStyle = L0.plot; c.fill(); c.strokeStyle = L0.edge; c.lineWidth = px(1, .8); c.stroke(); });
}
function baseTiles(url, opt){
  if (!PV.MAP_DRAWN) return L.tileLayer(url, opt);
  if (!DRAWN.cls) DRAWN.cls = L.GridLayer.extend({
    createTile:function(co, done){ var cv = document.createElement('canvas'), r = Math.min(2, window.devicePixelRatio || 1), me = this; cv.width = cv.height = 256 * r; drawnLoad().then(function(){ drawnPaint(cv, co.x, co.y, co.z, me._look); done(null, cv); }); return cv; },
    setUrl:function(u){ this._look = u === TILES.esri ? 'sat' : 'map'; this.redraw(); return this; } });
  var o = Object.assign({}, opt, { attribution:t('خريطة المشروع') }); delete o.maxNativeZoom; o.maxZoom = 21;
  var ly = new DRAWN.cls(o); ly._look = url === TILES.esri ? 'sat' : 'map'; return ly;
}
/* the same picture for the 3D map */
function drawnStyle3d(sat){
  if (!DRAWN.proto){ DRAWN.proto = true;
    if (maplibregl.addProtocol) maplibregl.addProtocol('drawn', function(rq){ var m = /^drawn:\/\/(\w+)\/(\d+)\/(\d+)\/(\d+)/.exec(rq.url); return drawnLoad().then(function(){ return new Promise(function(res, rej){ var cv = document.createElement('canvas'); cv.width = cv.height = 512; drawnPaint(cv, +m[3], +m[4], +m[2], m[1]); cv.toBlob(function(b){ if (!b) return rej(new Error('tile')); b.arrayBuffer().then(function(d){ res({ data:d }); }, rej); }); }); }); }); }
  return { version:8, sources:{ base:{ type:'raster', tiles:['drawn://' + (sat ? 'sat' : 'map') + '/{z}/{x}/{y}'], tileSize:512, maxzoom:19, attribution:t('خريطة المشروع') } }, layers:[{ id:'ground', type:'background', paint:{ 'background-color':sat ? '#8F7B5F' : '#F3EFE8' } }, { id:'base', type:'raster', source:'base' }] };
}
