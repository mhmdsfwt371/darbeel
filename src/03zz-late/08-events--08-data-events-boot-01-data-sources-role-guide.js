function CLICK_NEXT(){}

function roleGuide(k){
  var x = ROLES[k];
  if (!x) return '';
  var caps = Object.keys(x.can || {}).filter(function(c){ return x.can[c]; });

  var ids = (x.nav === '*') ? pageIds() : x.nav.filter(pageMeta);
  var byGroup = {};
  ids.forEach(function(id){
    var p = pageMeta(id);
    if (!p) return;
    var cap = PAGE_CAP[id];
    if (cap && !x.can[cap]) return;
    (byGroup[p.m] = byGroup[p.m] || []).push(p);
  });
  var groups = Object.keys(byGroup);
  var nScreens = groups.reduce(function(a, g){ return a + byGroup[g].length; }, 0);

  var sops = SOPS.filter(function(sp){ return (sp.own || '').indexOf(x.n) > -1; });

  return stats([['شاشاتُه', N(nScreens), 'acc'],
                ['مجموعات في قائمته', N(groups.length)],
                ['قدراتُه', N(caps.length), caps.length ? '' : 'wrn']])

    + card(t(x.n),
        '<p class="lede" style="margin:0 0 12px">' + esc(t(x.d || '')) + '</p>'
        + (caps.length
          ? '<div class="chips">' + caps.map(function(c){
              return '<span class="chip on">' + esc(t(CAP_SAY[c] || c)) + '</span>'; }).join('') + '</div>'
          : alertBox('info','عرض فقط — لا يكتب في النظام شيئًا.')))

    + groups.map(function(g){
        var open = PV.GUIDE.g === g;
        return card('',
          '<button type="button" class="btn btn-quiet" data-guideg="' + esc(open ? '' : g) + '" style="width:100%;justify-content:space-between;font-weight:700">'
          + '<span>' + (open ? '\u25BE ' : '\u25B8 ') + esc(t(g)) + '</span><span class="num">' + nm(byGroup[g].length) + '</span></button>'
          + (open
            ? table(['الشاشة','ما يفعله فيها'],
                byGroup[g].map(function(p){
                  return [(p.sub ? esc(t(p.sub)) + ' \u2190 ' : '') + esc(t(p.t)), esc(t(p.l || ''))]; }))
            : ''));
      }).join('')

    + (sops.length
      ? cardFlush(t('دورات عمله') + ' — ' + nm(sops.length),
          table(['الدورة','ما يبدؤها','خطواتها'],
            sops.map(function(sp){
              return [sp.i + ' ' + esc(t(sp.n)), esc(t(sp.trig || '')), N(sp.steps.length)];
            })))
      : '');
}
