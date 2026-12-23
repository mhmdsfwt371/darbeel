PV.SCOPE = [['react', 'إعادة تفعيل', '#19B5A5'], ['new', 'تركيب جديد', '#FF8A3D'], ['none', 'غير محدد', '#8A939D']];

PV.SCOPE_REACT_WORK = { 'إعادة تركيب ٢٠٢٦':1, 'تفعيل كاميرا قائمة':1 };
PV.SCOPE_COL = 0;

function scopeOf(x){
  if (!x) return 'none';
  if (x.scope === 'react' || x.scope === 'new') return x.scope;
  var w = String(x.work || '').trim();
  if (PV.SCOPE_REACT_WORK[w]) return 'react';

  if (x.type === 'مجمع' && taxOf(x).g === 'البساتين') return 'react';

  if (x.type === 'LPR' && (x.zone === 'السدرة' || taxOf(x).t === 'السدرة')) return 'react';
  return w ? 'new' : 'none';
}
function scopeDef(k){ return PV.SCOPE.filter(function(g){ return g[0] === k; })[0] || PV.SCOPE[2]; }
function scopeColor(x){ return scopeDef(scopeOf(x))[2]; }

function scopeGroups(list){
  var G = {}; PV.SCOPE.forEach(function(g){ G[g[0]] = { n:0, t:{} }; });
  (list || []).forEach(function(x){ var d = G[scopeOf(x)], ty = taxOf(x).t; d.n++; d.t[ty] = (d.t[ty] || 0) + 1; });
  return G;
}

function scopeFiltCounts(){
  var keep = FILT.scope, c = {};
  FILT.scope = '';
  try { STATE.sites.forEach(function(x){ if (filtPass(x)){ var k = scopeOf(x); c[k] = (c[k] || 0) + 1; } }); }
  finally { FILT.scope = keep; }
  return c;
}

function scopeLegendHtml(){
  var c = {}; (typeof filtered === 'function' ? filtered() : STATE.sites).forEach(function(x){ var k = scopeOf(x); c[k] = (c[k] || 0) + 1; });
  return '<div style="font-weight:700;margin:0 0 6px">' + esc(t('نطاق العمل')) + '</div>'
    + PV.SCOPE.filter(function(g){ return c[g[0]]; }).map(function(g){
        return '<div><span class="dot" style="background:' + g[2] + '"></span>' + esc(t(g[1])) + ' <b class="num">' + nm(c[g[0]]) + '</b></div>'; }).join('');
}
