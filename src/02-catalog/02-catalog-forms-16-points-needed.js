PV.PTS_GATE = 2;
PV.PTS_SPAN = 15;
PV.PTS_BAND_KITS = { cor1:1, cor2:2, cor3:3, cor4:3 };

PV.PTS_ALLOC = { cor1:20, cor2:20, cor3:18, cor4:47 };
PV.PTS_JMR_KITS = 2;

PV.PTS_JMR_FLOOR_KITS = [3, 3, 3, 2, 2];

PV.PTS_ROWS = [['tard', 'مجمعات ترددية'], ['camp', 'مجمعات عادية'], ['cor1', 'ممرات حتى ١٥ مترا'], ['cor2', 'ممرات من ١٥ إلى ٣٠ مترا'], ['cor3', 'ممرات من ٣٠ إلى ٤٥ مترا'],
               ['cor4', 'ممرات من ٤٥ إلى ٧٠ مترا'], ['jmr', 'نقاط منشأة المدرجات'], ['train', 'قطار القطاعات'], ['theatre', 'أبواب المسرح الكبير']];

function ptsNeed(x){
  if (!x) return null;
  if (x.type === 'مجمع'){
    var g = siteTard(x) ? siteTbar(x) : 0;
    return siteTard(x) ? { n:1 + PV.PTS_GATE * g, band:'tard', g:g, wait:false } : { n:1, band:'camp', wait:false };
  }

  if (x.type === 'جسر'){ var fl = siteFloor(x), fk = fl != null ? PV.PTS_JMR_FLOOR_KITS[fl] : null;
    return { n:fk || PV.PTS_JMR_KITS, band:'jmr', fl:fl, jmr:true, wait:false }; }
  if (x.type === 'ممر'){
    var r = (STATE.recs || {})[x.id] || {}, w = +r.corr_w > 0 ? +r.corr_w : (+r.wid_m > 0 ? +r.wid_m : 0);
    if (!(w > 0)) return { n:0, band:'est', w:0, est:true };
    var bd = 'cor' + Math.min(4, Math.max(1, Math.ceil(w / PV.PTS_SPAN)));
    return { n:PV.PTS_BAND_KITS[bd], band:bd, w:w, wait:false };
  }
  if (taxOf(x).t === 'محطات قطار') return { n:1, band:'train', wait:false };
  if (hrmIs(x)){ var e = hrmN(x); return { n:Math.max(1, e), band:'theatre', e:e }; }

  if (x.type === 'كاميرا' || x.type === 'LPR'){
    var cg = taxOf(x).g;
    return { n:1, cam:true, band:cg === 'كاميرات المتابعة' ? 'mcam' : cg === 'مراكز التوجيه' ? 'tfw' : cg === 'التلال' ? 'arf' : 'ocam' };
  }
  return null;
}
function ptsHowTxt(p){
  if (!p) return '';
  if (p.cam) return t('منظومة كاميرا واحدة');

  if (p.est) return t('ضمن شرائح العرض في خطة المشروع');
  if (p.band === 'theatre') return p.e ? t('منظومة لكل مدخل') + ' — ' + nm(p.e) + ' ' + t('مدخلا') : t('منظومة لكل مدخل');
  if (p.band === 'tard') return t('منظومة للمجمع') + ' + ' + nm(PV.PTS_GATE) + ' × ' + nm(p.g) + ' ' + t('بوابة توجيه');
  if (p.jmr) return p.fl != null ? floorName(p.fl) + ' — ' + nm(p.n) + ' ' + t('منظومات') : t('نقطة المدرجات بمنظومتين');
  if (p.w) return t('عرض الممر') + ' ' + nm(p.w) + ' ' + t('متر');
  return t('منظومة واحدة');
}

function ptsNewSites(L){ return (L || STATE.sites || []).filter(function(x){ var p = ptsNeed(x); return !!p && !p.cam && scopeOf(x) === 'new'; }); }
PV.PTS_CAMS = [['tfw', 'كاميرات مراكز التوجيه'], ['arf', 'كاميرات التلال'], ['mcam', 'كاميرات متابعة الهيئة'], ['ocam', 'كاميرات أخرى']];

function ptsGroups(L){
  var G = { n:0, kits:0, est:0, gates:0, b:{}, g:{} };
  ptsNewSites(L).forEach(function(x){
    var p = ptsNeed(x), zg = taxOf(x).g, a = G.b[p.band] = G.b[p.band] || { n:0, kits:0, est:0, gates:0 }, z = G.g[zg] = G.g[zg] || { n:0, kits:0, est:0, gates:0, k:{} };
    [G, a, z].forEach(function(o){ o.n++; o.kits += p.n; if (p.est) o.est++; if (p.g) o.gates += p.g; });
    var kind = p.band === 'tard' || p.band === 'camp' ? 'camps' : p.band === 'train' ? 'train' : p.band === 'theatre' ? 'theatre' : 'cor'; z.k[kind] = (z.k[kind] || 0) + p.n;
  });

  var U = G.b.est ? G.b.est.n : 0, A = ptsAlloc(U), ak = 0, zs = Object.keys(G.g).filter(function(z){ return G.g[z].est; });
  G.alloc = A; G.allocKits = 0;
  Object.keys(PV.PTS_ALLOC).forEach(function(k){ if (!A[k]) return; var a = G.b[k] = G.b[k] || { n:0, kits:0, est:0, gates:0 };
    a.alloc = A[k]; a.n += A[k]; a.kits += A[k] * PV.PTS_BAND_KITS[k]; ak += A[k] * PV.PTS_BAND_KITS[k]; });
  G.allocKits = ak; G.kits += ak;
  ptsShare(ak, zs.map(function(z){ return G.g[z].est; })).forEach(function(v, i){ var z = G.g[zs[i]]; z.kits += v; z.k.cor = (z.k.cor || 0) + v; });
  return G;
}

function ptsShare(total, W){
  var sum = W.reduce(function(a, b){ return a + b; }, 0), out = W.map(function(){ return 0; }); if (!(sum > 0) || !(total > 0)) return out;
  var fr = W.map(function(w, i){ var q = total * w / sum; out[i] = Math.floor(q); return { i:i, f:q - Math.floor(q) }; }), left = total - out.reduce(function(a, b){ return a + b; }, 0);
  fr.sort(function(a, b){ return b.f - a.f || b.i - a.i; }).slice(0, left).forEach(function(o){ out[o.i]++; });
  return out;
}

function ptsAlloc(u){
  var K = Object.keys(PV.PTS_ALLOC), S = ptsShare(u, K.map(function(k){ return PV.PTS_ALLOC[k]; })), A = {};
  K.forEach(function(k, i){ A[k] = S[i]; }); return A;
}

function ptsRecon(L){
  var R = {}, kindOf = function(p){ return p.cam ? p.band : p.band === 'tard' || p.band === 'camp' ? 'camps' : p.band === 'train' ? 'train' : p.band === 'theatre' ? 'theatre' : 'cor'; };
  (L || STATE.sites || []).forEach(function(x){ var p = ptsNeed(x); if (!p) return; var k = kindOf(p), o = R[k] = R[k] || { all:0, 'new':0, react:0, none:0 }, sc = scopeOf(x);
    o.all++; o[sc === 'new' || sc === 'react' ? sc : 'none']++; });
  return R;
}
