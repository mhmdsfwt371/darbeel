/* Authority hall screen, completion forecast, progress map, far points, satellite in the authority screen, week sentence and the hall view. */
var KK_ZONE = 'البساتين';

function geoOutliers(P){
  if (P.length < 8) return { core:P, far:[] };
  var med = function(a){ a = a.slice().sort(function(x, y){ return x - y; }); var m = a.length >> 1; return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2; };
  var mla = med(P.map(function(x){ return +x.lat; })), mlo = med(P.map(function(x){ return +x.lng; }));
  var kx = Math.cos(mla * Math.PI / 180);
  var dist = function(x){ return Math.sqrt(Math.pow(((+x.lng) - mlo) * kx, 2) + Math.pow((+x.lat) - mla, 2)) * 111320; };
  var ds = P.map(dist).sort(function(a, b){ return a - b; }), q3 = ds[Math.floor(ds.length * 0.75)];
  var limit = Math.max(3000, q3 * 3);
  var core = [], far = [];
  P.forEach(function(x){ (dist(x) <= limit ? core : far).push(x); });
  return { core:core, far:far };
}

var PM_VIEW = { zone:'', z:1, cx:0.5, cy:0.5, W:1000, H:600 };

function pmViewBox(){
  var V = PM_VIEW, w = V.W / V.z, h = V.H / V.z;
  var x = Math.min(Math.max(V.cx * V.W - w / 2, 0), V.W - w), y = Math.min(Math.max(V.cy * V.H - h / 2, 0), V.H - h);
  return [x.toFixed(1), y.toFixed(1), w.toFixed(1), h.toFixed(1)].join(' ');
}
function pmApply(){
  var svg = document.querySelector('.kk-pts'); if (!svg) return;
  svg.setAttribute('viewBox', pmViewBox());
  var r = Math.max(1.2, 5 / Math.sqrt(PM_VIEW.z)).toFixed(2), sw = Math.max(0.2, 0.6 / PM_VIEW.z).toFixed(2);
  var cs = svg.querySelectorAll('circle'); for (var i = 0; i < cs.length; i++){ cs[i].setAttribute('r', r); cs[i].style.strokeWidth = sw; }
  var lab = document.getElementById('pmZoom'); if (lab) lab.textContent = '\u00d7' + nm(Math.round(PM_VIEW.z * 10) / 10);
}
function pmZoomAt(f, fx, fy){
  var V = PM_VIEW, z0 = V.z, z1 = Math.min(40, Math.max(1, z0 * f));
  if (fx != null){

    var wx = V.cx - 0.5 / z0 + fx / z0, wy = V.cy - 0.5 / z0 + fy / z0;
    V.cx = wx - fx / z1 + 0.5 / z1; V.cy = wy - fy / z1 + 0.5 / z1;
  }
  V.z = z1; V.cx = Math.min(Math.max(V.cx, 0), 1); V.cy = Math.min(Math.max(V.cy, 0), 1);
  pmApply();
}

PV.PM_DRAG = null; PV.PM_PINCH = null;
function pmFrac(svg, ev){ var b = svg.getBoundingClientRect(); return { x:(ev.clientX - b.left) / (b.width || 1), y:(ev.clientY - b.top) / (b.height || 1) }; }
if (typeof document === 'object'){
  document.addEventListener('wheel', function(e){
    var svg = e.target && e.target.closest ? e.target.closest('.kk-pts') : null; if (!svg) return;
    e.preventDefault(); var f = pmFrac(svg, e); pmZoomAt(e.deltaY < 0 ? 1.25 : 0.8, f.x, f.y);
  }, { passive:false });
  document.addEventListener('pointerdown', function(e){
    var svg = e.target && e.target.closest ? e.target.closest('.kk-pts') : null; if (!svg) return;
    if (PV.PM_DRAG && PV.PM_DRAG.id !== e.pointerId){ PV.PM_PINCH = { a:PV.PM_DRAG, b:{ id:e.pointerId, x:e.clientX, y:e.clientY }, z:PM_VIEW.z }; return; }
    PV.PM_DRAG = { id:e.pointerId, x:e.clientX, y:e.clientY, cx:PM_VIEW.cx, cy:PM_VIEW.cy, moved:false, svg:svg };
  }, { passive:true });
  document.addEventListener('pointermove', function(e){
    if (PV.PM_PINCH){
      var A = PV.PM_PINCH.a, B = PV.PM_PINCH.b; if (e.pointerId === A.id){ A.x = e.clientX; A.y = e.clientY; } else if (e.pointerId === B.id){ B.x = e.clientX; B.y = e.clientY; } else return;
      if (!PV.PM_PINCH.d0){ PV.PM_PINCH.d0 = Math.hypot(A.x - B.x, A.y - B.y) || 1; return; }
      var d = Math.hypot(A.x - B.x, A.y - B.y); var z = Math.min(40, Math.max(1, PV.PM_PINCH.z * d / PV.PM_PINCH.d0)); PM_VIEW.z = z; pmApply(); return;
    }
    if (!PV.PM_DRAG || e.pointerId !== PV.PM_DRAG.id) return;
    var b = PV.PM_DRAG.svg.getBoundingClientRect(), dx = (e.clientX - PV.PM_DRAG.x) / (b.width || 1), dy = (e.clientY - PV.PM_DRAG.y) / (b.height || 1);
    if (Math.abs(dx) + Math.abs(dy) > 0.01) PV.PM_DRAG.moved = true;
    PM_VIEW.cx = Math.min(Math.max(PV.PM_DRAG.cx - dx / PM_VIEW.z, 0), 1); PM_VIEW.cy = Math.min(Math.max(PV.PM_DRAG.cy - dy / PM_VIEW.z, 0), 1); pmApply();
  }, { passive:true });
  var pmUp = function(e){ if (PV.PM_PINCH && (e.pointerId === PV.PM_PINCH.a.id || e.pointerId === PV.PM_PINCH.b.id)){ PV.PM_PINCH = null; PV.PM_DRAG = null; return; } if (PV.PM_DRAG && e.pointerId === PV.PM_DRAG.id){ if (PV.PM_DRAG.moved) PV.PM_CLICK_SKIP = Date.now(); PV.PM_DRAG = null; } };
  document.addEventListener('pointerup', pmUp, { passive:true }); document.addEventListener('pointercancel', pmUp, { passive:true });
}

var KK_VIEW = 'sat'; PV.KK_MAP = null; PV.KK_MAPV = {}; PV.KK_MAP_ZONE = '';

PV.PM_CLICK_SKIP = 0;

var KIOSK_ON = false, KIOSK_TIMER = null; PV.KIOSK_CYCLE = null; PV.KIOSK_STEP = 0;

PV.KSC = null;
