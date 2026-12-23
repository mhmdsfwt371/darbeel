function scopeReg(){
  PV.SCOPE.forEach(function(g){
    var mk = function(key, ty){
      MFU.lists[key] = { title:t(g[1]) + (ty ? ' — ' + t(ty) : ''),
        base:function(){ var L = svListSites(); return { n:L.length, name:t('كل النقاط'), zones:svZoneTot(L) }; },
        head:['النقطة', 'الاسم', 'القطاع', 'النوع', 'وجه العمل', 'الشركة', 'الحالة'],
        rows:function(){ return svListSites().filter(function(x){ return scopeOf(x) === g[0] && (!ty || taxOf(x).t === ty); }).map(function(x){ var c = taxOf(x);
          return [x.id, String(x.name || ''), t(c.g), t(c.t), x.work ? t(x.work) : '', String(x.co || ''), t((LIFE[lifeOf(x)] || {}).n || '')]; }); } };
    };
    mk('scope|' + g[0], '');
    TAX_T.forEach(function(ty){ mk('scope|' + g[0] + '|' + ty, ty); });
  });
}

function mfuScopeCard(){
  scopeReg();
  var G = scopeGroups(svListSites());
  var col = function(g){
    var d = G[g[0]], kinds = TAX_T.filter(function(ty){ return d.t[ty]; });
    return '<div style="border-inline-start:4px solid ' + g[2] + ';padding:2px 12px">'
      + '<div role="button" tabindex="0" data-svlist="scope|' + g[0] + '" style="cursor:pointer" title="' + esc(t('اضغط للقائمة والتصدير')) + '">'
      +   '<div class="mfu-kpi-l">' + esc(t(g[1])) + ' ›</div>'
      +   '<div class="num" style="font-size:30px;font-weight:800;line-height:1.2;color:' + g[2] + '">' + nm(d.n) + '</div></div>'
      + '<div class="chips" style="margin:6px 0 0">' + kinds.map(function(ty){
          return '<button type="button" class="chip" data-svlist="scope|' + g[0] + '|' + esc(ty) + '">' + esc(t(ty)) + ' <b class="num">' + nm(d.t[ty]) + '</b></button>'; }).join('') + '</div></div>';
  };
  return '<div class="card" id="mfuScope" style="margin:0 0 12px"><div class="pid">' + esc(t('نطاق العمل: إعادة التفعيل والتركيب الجديد')) + '</div>'
    + '<div class="grid cols-2" style="margin-top:10px">' + col(PV.SCOPE[0]) + col(PV.SCOPE[1]) + '</div>'
    + (G.none.n ? '<div class="actions" style="margin:10px 0 0"><button type="button" class="chip" data-svlist="scope|none">' + esc(t('غير محدد')) + ' <b class="num">' + nm(G.none.n) + '</b></button>'
        + '<span class="hint" style="margin:0">' + esc(t('نقاط بلا وجه عمل، يحدد نطاقها من تعديل بيانات النقطة')) + '</span></div>' : '')
    + '<p class="hint" style="margin:10px 0 0">' + esc(t('إعادة التفعيل: نقاط كانت مركبة في موسم ٢٠٢٦ وكاميرات قائمة. التركيب الجديد: نقاط تركب لأول مرة. اضغط أي رقم لعرض قائمته حسب القطاع.')) + '</p></div>';
}
