function ptsReg(){
  var mk = function(key, title, test){
    MFU.lists[key] = { title:t('المنظومات المطلوبة') + ' — ' + title,
      base:function(){ var L = ptsNewSites(svListSites()); return { n:L.length, name:t('نقاط التركيب الجديد'), zones:svZoneTot(L) }; },
      head:['النقطة', 'الاسم', 'القطاع', 'الفئة', 'أساس الحساب', 'عدد المنظومات'],
      rows:function(){ return ptsNewSites(svListSites()).filter(test).map(function(x){ var c = taxOf(x), p = ptsNeed(x);
        return [x.id, String(x.name || ''), t(c.g), t(c.t), ptsHowTxt(p), p.est ? '' : p.n]; }); } };
  };
  mk('pts|all', t('كل النقاط'), function(){ return true; });
  mk('pts|cor', t('ممرات'), function(x){ return x.type === 'ممر' || x.type === 'جسر'; });
  PV.PTS_ROWS.forEach(function(R){ mk('pts|b|' + R[0], t(R[1]), function(x){ return ptsNeed(x).band === R[0]; }); });
  mk('pts|b|est', t('ممرات ضمن شرائح العرض في خطة المشروع'), function(x){ return ptsNeed(x).band === 'est'; });

  var scT = function(x){ var sc = scopeOf(x); return t(sc === 'new' ? 'تركيب جديد' : sc === 'react' ? 'إعادة تفعيل' : 'لم يحدد نطاقها'); };
  PV.PTS_CAMS.forEach(function(R){ var of = function(){ return svListSites().filter(function(x){ var p = ptsNeed(x); return !!p && p.band === R[0]; }); };
    MFU.lists['pts|c|' + R[0]] = { title:t('منظومات الكاميرات') + ' — ' + t(R[1]),
      base:function(){ var L = of(); return { n:L.length, name:t(R[1]), zones:svZoneTot(L) }; },
      head:['النقطة', 'الاسم', 'القطاع', 'الفئة', 'نطاق العمل', 'عدد المنظومات'],
      rows:function(){ return of().map(function(x){ var c = taxOf(x); return [x.id, String(x.name || ''), t(c.g), t(c.t), scT(x), scopeOf(x) === 'new' ? 1 : 0]; }); } }; });
  TAX_G.forEach(function(g){ mk('pts|g|' + g, t(g), function(x){ return taxOf(x).g === g; }); });
}
function mfuPts(){
  ptsReg();
  var G = ptsGroups(svListSites());
  if (!G.n) return alertBox('info', 'لا نقاط تركيب جديد في السجل.');
  var B = function(k){ return G.b[k] || { n:0, kits:0, est:0, gates:0 }; };
  var cor = { n:0, kits:0 }; ['cor1', 'cor2', 'cor3', 'cor4', 'jmr'].forEach(function(k){ cor.n += B(k).n; cor.kits += B(k).kits; });

  var tile = function(key, label, v, sub, col, more){
    return '<div class="mfu-kpi" ' + (key === 'bom' ? 'data-ptsbom="1"' : 'data-svlist="' + key + '"') + ' role="button" tabindex="0" style="cursor:pointer" title="' + esc(t(key === 'bom' ? 'اضغط لإجمالي المكونات المطلوبة' : 'اضغط للقائمة والتصدير')) + '">'
      + '<div class="mfu-kpi-l">' + esc(t(label)) + ' ›</div><div class="mfu-kpi-v"' + (col ? ' style="color:' + col + '"' : '') + '>' + nm(v) + '</div>'
      + '<div class="hint" style="margin:2px 0 0">' + sub + '</div>' + (more || '') + '</div>'; };

  var NS = ptsNewSites(svListSites()), ZC = PV.BENTO_C || ['#7A3F82', '#C9A24B', '#E0A32E', '#8FD3A6', '#C9A27E', '#9FB0AA'];
  var zcol = function(g){ return ZC[Math.max(0, TAX_G.indexOf(g)) % ZC.length]; };
  var split = function(Z){ var zk = TAX_G.filter(function(g){ return Z[g]; }), n = zk.reduce(function(a, g){ return a + Z[g]; }, 0); if (!n) return '';
    return '<div class="pts-split" style="display:flex;height:6px;border-radius:4px;overflow:hidden;margin:8px 0 5px">' + zk.map(function(g){ return '<i style="display:block;width:' + (Z[g] / n * 100).toFixed(2) + '%;background:' + zcol(g) + '"></i>'; }).join('') + '</div>'
      + '<div class="pts-zones" style="display:flex;flex-wrap:wrap;gap:2px 10px;font-size:12px">' + zk.map(function(g){
          return '<span style="white-space:nowrap"><i style="display:inline-block;width:8px;height:8px;border-radius:50%;background:' + zcol(g) + ';margin-inline-end:4px"></i>' + esc(t(g)) + ' <b class="num">' + nm(Z[g]) + '</b></span>'; }).join('') + '</div>'; };
  var byZone = function(test){ var Z = {}; NS.forEach(function(x){ if (test(ptsNeed(x))){ var g = taxOf(x).g; Z[g] = (Z[g] || 0) + 1; } }); return Z; };
  var kitLine = function(k){ return PV.BOM_KIT && PV.BOM_KIT[k] && typeof bomKitTxt === 'function' ? '<div class="hint pts-kit" style="margin:6px 0 0;font-size:11.5px">' + esc(t('المنظومة الواحدة')) + ': ' + esc(bomKitTxt(k)) + '</div>' : ''; };
  var link = function(key, v){ return v ? '<span role="button" tabindex="0" data-svlist="' + key + '" style="cursor:pointer" class="num">' + nm(v) + ' ›</span>' : '<span class="num">' + nm(0) + '</span>'; };
  var x1 = function(n, k){ return nm(n) + ' × ' + nm(k); };
  var tardHow = nm(B('tard').n) + ' ' + esc(t('مجمعا')) + ' + ' + nm(B('tard').gates) + ' ' + esc(t('بوابة توجيه')) + ' × ' + nm(PV.PTS_GATE);

  var KB = PV.PTS_BAND_KITS;
  var corBands = '<div class="pts-bands" style="margin:8px 0 0;font-size:12px;line-height:1.8">' + ['cor1', 'cor2', 'cor3', 'cor4', 'jmr'].filter(function(k){ return B(k).n; }).map(function(k){
      var R = PV.PTS_ROWS.filter(function(r){ return r[0] === k; })[0];
      return '<div style="display:flex;justify-content:space-between;gap:8px"><span>' + esc(t(R[1])) + '</span><span class="num" style="white-space:nowrap">' + (k === 'jmr' ? nm(B(k).n) + ' ' + esc(t('نقطة')) : nm(B(k).n) + ' × ' + nm(KB[k])) + ' = <b>' + nm(B(k).kits) + '</b></span></div>'; }).join('') + '</div>';
  var kz0 = {}; TAX_G.forEach(function(g){ if (G.g[g] && G.g[g].kits) kz0[g] = G.g[g].kits; });
  var how = { tard:tardHow, camp:x1(B('camp').n, 1), cor1:x1(B('cor1').n, KB.cor1), cor2:x1(B('cor2').n, KB.cor2), cor3:x1(B('cor3').n, KB.cor3),
              cor4:x1(B('cor4').n, KB.cor4), jmr:esc(t('٣ منظومات للأرضي والأول والثاني، ومنظومتان للثالث والرابع')), train:x1(B('train').n, 1), theatre:esc(t('منظومة لكل مدخل')) };
  var rows = PV.PTS_ROWS.filter(function(R){ return B(R[0]).n; }).map(function(R){ var o = B(R[0]);

    return [esc(t(R[1])), N(o.n), '<span class="num">' + how[R[0]] + '</span>', o.alloc ? '<span class="num">' + nm(o.kits) + '</span>' : link('pts|b|' + R[0], o.kits)]; });
  rows.push(['<b>' + esc(t('الإجمالي')) + '</b>', '<b class="num">' + nm(G.n) + '</b>', '', '<b class="num">' + nm(G.kits) + '</b>']);
  var BR = bomOf(svListSites());
  var RC = ptsRecon(svListSites()), rcN = { camps:'مجمعات', cor:'ممرات', train:'قطار القطاعات', theatre:'أبواب المسرح الكبير' };
  var zones = TAX_G.filter(function(g){ return G.g[g]; }), kz = function(z, k){ return G.g[z].k[k] ? N(G.g[z].k[k]) : '—'; };
  return bomModal() + '<h3 style="margin:4px 2px 8px">' + esc(t('الملخص')) + '</h3>'
    + '<div class="mfu-kpis" id="mfuPts" style="grid-template-columns:repeat(auto-fill,minmax(230px,1fr))">'
      + tile('bom', 'إجمالي المنظومات المطلوبة', G.kits, esc(t('لتغطية')) + ' ' + nm(G.n) + ' ' + esc(t('نقطة تركيب جديد')) + ' — ' + esc(t('اضغط لتفاصيل المكونات')), PV.SCOPE[1][2], split(kz0))
      + tile('pts|b|tard', 'مجمعات ترددية', B('tard').kits, tardHow, '', split(byZone(function(p){ return p.band === 'tard'; })) + kitLine('camp'))
      + tile('pts|b|camp', 'مجمعات عادية', B('camp').kits, nm(B('camp').n) + ' ' + esc(t('مجمعا')) + ' — ' + esc(t('منظومة لكل مجمع')), '', split(byZone(function(p){ return p.band === 'camp'; })) + kitLine('camp'))
      + tile('pts|cor', 'ممرات', cor.kits, nm(cor.n) + ' ' + esc(t('ممرا')) + ' — ' + esc(t('بحسب عرض الممر')), '', corBands + split(byZone(function(p){ return /^cor\d$|^est$/.test(p.band); })) + kitLine('cor'))
      + tile('pts|b|train', 'قطار القطاعات', B('train').kits, nm(B('train').n) + ' ' + esc(t('نقطة')) + ' — ' + esc(t('منظومة لكل نقطة')), '', split(byZone(function(p){ return p.band === 'train'; })) + kitLine('train'))
      + (B('theatre').n ? tile('pts|b|theatre', 'أبواب المسرح الكبير', B('theatre').kits, nm(B('theatre').n) + ' ' + esc(t('بابا')) + ' — ' + esc(t('منظومة لكل مدخل')), '', kitLine('theatre')) : '')
    + '</div>'
    + bomTiles(BR)
    + card(t('ملخص المنظومات المطلوبة'), table(['البند', 'النقاط', 'أساس الحساب', 'عدد المنظومات'], rows)
        + '<p class="hint" style="margin:8px 2px 0">' + esc(t('المنظومة: قارئ بهوائياته. النقطة الواحدة تغطيها منظومة أو أكثر بحسب عرضها أو عدد بوابات التوجيه فيها. العد لنقاط التركيب الجديد في المجمعات والممرات وقطار القطاعات وأبواب المسرح الكبير.')) + '</p>')
    + (function(){ var rc = PV.PTS_CAMS.filter(function(R){ return RC[R[0]]; }); if (!rc.length) return '';
        return card(t('منظومات الكاميرات'), '<div id="mfuPtsCam">' + table(['البند', 'كل النقاط في السجل', 'إعادة تفعيل', 'تركيب جديد', 'منظومات الكاميرا المطلوبة'],
          rc.map(function(R){ var o = RC[R[0]]; return [esc(t(R[1])), link('pts|c|' + R[0], o.all), N(o.react), N(o['new']), '<b class="num">' + nm(o['new']) + '</b>']; })) + '</div>'
          + '<p class="hint" style="margin:8px 2px 0">' + esc(t('كل نقطة كاميرا منظومة كاميرا واحدة. تحسب للتركيب الجديد وحده، ولا تدخل إجمالي منظومات القراءة أعلاه.')) + '</p>'); })()
    + card(t('مطابقة الأعداد مع سجل النقاط'), table(['البند', 'كل النقاط في السجل', 'تركيب جديد', 'إعادة تفعيل', 'لم يحدد نطاقها'],
        ['camps', 'cor', 'train', 'theatre'].filter(function(k){ return RC[k]; }).map(function(k){ var o = RC[k]; return [esc(t(rcN[k])), N(o.all), '<b>' + N(o['new']) + '</b>', N(o.react), N(o.none)]; }))
        + '<p class="hint" style="margin:8px 2px 0">' + esc(t('المنظومات المطلوبة تحسب لنقاط التركيب الجديد وحدها. نقاط إعادة التفعيل مركبة من الموسم الماضي ولا تدخل الطلب.')) + '</p>')
    + '<h3 style="margin:14px 2px 8px">' + esc(t('التفصيل')) + '</h3>'
    + card(t('المنظومات المطلوبة حسب القطاع والبند'), table(['القطاع', 'مجمعات', 'ممرات', 'قطار القطاعات', 'أبواب المسرح الكبير', 'الإجمالي'],
        zones.map(function(z){ return [esc(t(z)), kz(z, 'camps'), kz(z, 'cor'), kz(z, 'train'), kz(z, 'theatre'), link('pts|g|' + z, G.g[z].kits)]; }))
        + '<p class="hint" style="margin:8px 2px 0">' + esc(t('اضغط أي رقم لتفتح قائمته نقطة بنقطة بأساس حساب كل منها، وصدرها إكسل.')) + '</p>');
}
