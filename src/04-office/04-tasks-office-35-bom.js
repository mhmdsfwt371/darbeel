PV.BOM_ITEMS = [
  ['rdr4', 'قارئ ٤ منافذ', 'RD-4'],
  ['rdr8', 'قارئ ٨ منافذ', 'RD-8'],
  ['antS', 'هوائي ٩ دي بي آي A09', 'AN-9'],
  ['antL', 'هوائي ١٢ دي بي آي A12', 'AN-12'],

  ['camC', 'كاميرا المجمع', 'CM-C4K'],
  ['camR', 'كاميرا الممرات', 'CM-P4K'],
  ['camJ', 'كاميرا المدرجات', 'CM-PTZ'],
  ['camL', 'كاميرا قراءة اللوحات', 'CM-LPR'],
  ['camM', 'كاميرا متابعة', ''],
  ['rtr',  'راوتر', 'RT-35'],
  ['gw',   'جيت واي', 'GW-65'],
  ['sens', 'حساس', 'SN-TH'],
  ['scr',  'شاشة توجيه', ''],
  ['led',  'ليد', '']
];

PV.BOM_KIT = {
  camp:  { name:'منظومة المجمع', kit:{ rdr4:1, rtr:1, antS:4, camC:1 }, pt:{} },
  cor:   { name:'منظومة الممر', kit:{ rdr8:1, rtr:1, antL:8, camR:1 }, pt:{} },
  train: { name:'منظومة قطار القطاعات', kit:{ rdr4:1, rtr:1, antL:3, camR:1 }, pt:{} },
  theatre: { name:'منظومة باب المسرح', kit:{ rdr4:1, rtr:1, antL:2, camR:1 }, pt:{} },

  jmr:   { name:'منظومة منشأة المدرجات', kit:{ rdr8:1, rtr:1, antL:8, camJ:1 }, pt:{} },
  lpr:   { name:'منظومة كاميرا قراءة اللوحات', kit:{ camL:1 }, pt:{} },
  mcam:  { name:'منظومة كاميرا متابعة', kit:{ camM:1 }, pt:{} }
};

PV.BOM_RTR_CAM = [['tfw', 'كاميرات مراكز التوجيه', 1], ['mcam', 'كاميرات متابعة الهيئة', 1], ['arf', 'كاميرات التلال الجديدة', 0], ['ocam', 'كاميرات أخرى جديدة', 0]];

PV.BOM_MAP = { gw:{ ty:'جيت واي', iot:'g', lab:'الجيت واي على الخريطة' }, sens:{ ty:'حساس حرارة ورطوبة', iot:'s', lab:'الحساسات على الخريطة' },

  scr:{ ty:'مجمع', z:['التلال'], lab:'مجمعات التلال على الخريطة' }, led:{ ty:'مجمع', z:['البساتين', 'التلال'], lab:'مجمعات البساتين والتلال على الخريطة' } };
PV.BOM_OPEN = 0;

function bomOf(L){
  var G = ptsGroups(L), RC = ptsRecon(L), B = function(k){ return G.b[k] || { n:0, kits:0 }; };
  var cor = ['cor1', 'cor2', 'cor3', 'cor4'].reduce(function(a, k){ return { n:a.n + B(k).n, kits:a.kits + B(k).kits }; }, { n:0, kits:0 });
  var newOf = function(k){ return RC[k] ? RC[k]['new'] : 0; };
  var K = {
    camp:  { n:B('tard').n + B('camp').n, kits:B('tard').kits + B('camp').kits, lab:'المجمعات' },
    cor:   { n:cor.n, kits:cor.kits, lab:'الممرات' },
    train: { n:B('train').n, kits:B('train').kits, lab:'قطار القطاعات' },
    jmr:   { n:B('jmr').n, kits:B('jmr').kits, lab:'نقاط منشأة المدرجات الجديدة' },
    theatre: { n:B('theatre').n, kits:B('theatre').kits, lab:'أبواب المسرح الكبير' },
    lpr:   { n:newOf('tfw') + newOf('arf') + newOf('ocam'), kits:newOf('tfw') + newOf('arf') + newOf('ocam'), lab:'الكاميرات الجديدة' },
    mcam:  { n:newOf('mcam'), kits:newOf('mcam'), lab:'كاميرات المتابعة الجديدة' }
  };
  var q = {}, src = {};
  Object.keys(PV.BOM_KIT).forEach(function(k){
    var D = PV.BOM_KIT[k], o = K[k]; if (!o || !o.kits) return;
    [['kit', o.kits], ['pt', o.n]].forEach(function(P){
      Object.keys(D[P[0]] || {}).forEach(function(it){ var per = D[P[0]][it], v = per * P[1]; if (!v) return;
        q[it] = (q[it] || 0) + v; (src[it] = src[it] || []).push({ lab:o.lab, n:P[1], per:per, unit:P[0] }); });
    });
  });
  PV.BOM_RTR_CAM.forEach(function(c){ var o = RC[c[0]], n = o ? o['new'] + (c[2] ? o.react : 0) : 0; if (!n) return;
    q.rtr = (q.rtr || 0) + n; (src.rtr = src.rtr || []).push({ lab:c[1], n:n, per:1, unit:'map' }); });
  var nvr = bomNvrN(); if (nvr){ q.rtr = (q.rtr || 0) + nvr; (src.rtr = src.rtr || []).push({ lab:'أجهزة التسجيل NVR', n:nvr, per:1, unit:'map' }); }

  var jr = (L || []).filter(function(x){ return x && x.type === 'جسر' && scopeOf(x) === 'react'; }), jrK = jr.reduce(function(a, x){ var p = ptsNeed(x); return a + (p ? p.n : 0); }, 0);
  if (jrK){ q.camJ = (q.camJ || 0) + jrK; (src.camJ = src.camJ || []).push({ lab:'تغيير كاميرات نقاط المدرجات القائمة', n:jrK, per:1, unit:'map' }); }
  K.jmrR = { n:jr.length, kits:jrK };
  var IO = bomIot();
  Object.keys(PV.BOM_MAP).forEach(function(it){ var M = PV.BOM_MAP[it], n = (L || []).filter(function(x){ return x && x.type === M.ty && (!M.z || M.z.indexOf(taxOf(x).g) > -1); }).length;
    if (M.iot) n += IO[M.iot];
    q[it] = n; src[it] = [{ lab:M.lab, n:n, per:1, unit:'map' }]; });
  return { q:q, src:src, K:K, G:G, iotWait:!IO.ready };
}

function bomNvrN(){ var n = Math.floor(+(CFG.bomNvr || 0)); return n > 0 ? n : 0; }
function bomNvrSet(v){
  if (!bomMayEdit()){ toast(t('تعديل الكميات لمدير المشروع وحده')); return false; }
  var n = String(v == null ? '' : v).trim() === '' ? 0 : Math.floor(+v);
  if (!(n >= 0) || !isFinite(n)){ toast(t('اكتب عددا صحيحا')); return false; }
  var was = bomNvrN(); cfgSet('bomNvr', null, n);
  logEvent('أجهزة التسجيل NVR: ' + nm(was) + ' ← ' + nm(n));
  return true;
}

function bomIot(){
  var ready = !!(typeof IOT !== 'undefined' && IOT.data);
  if (!ready && typeof iotLoad === 'function') iotLoad();
  var g = 0, s = 0;
  if (typeof iotCampIds === 'function') iotCampIds().forEach(function(id){ var c = iotOf(id); if (c){ g += 1 + (c.gws || []).length; s += (c.sensors || []).length; } });
  return { g:g, s:s, ready:ready };
}

function bomKitTxt(k){
  var D = PV.BOM_KIT[k], I = {}; PV.BOM_ITEMS.forEach(function(r){ I[r[0]] = r; });
  var part = function(o, per){ return Object.keys(o || {}).map(function(it){ var r = I[it];
    return (o[it] > 1 ? nm(o[it]) + ' × ' : '') + t(r[1]) + (r[2] ? ' ' + r[2] : '') + (per ? ' (' + t('لكل نقطة') + ')' : ''); }); };
  return part(D.kit).concat(part(D.pt, true)).join(' + ');
}

function bomMayEdit(){ return (typeof effRole === 'function' ? effRole(ROLE) : ROLE) === 'admin' || (typeof isBossHere === 'function' && isBossHere()); }

function bomQty(R, k){
  var a = R.q[k] || 0, s = CFG.bomS && CFG.bomS[k] != null ? +CFG.bomS[k] : -1, o = CFG.bomQ && CFG.bomQ[k] != null ? +CFG.bomQ[k] : -1;
  var sp = s >= 0 ? s : (o >= 0 ? Math.max(0, o - a) : 0);
  return { auto:a, sp:sp, v:a + sp };
}

function bomQSet(k, v){
  if (!bomMayEdit()){ toast(t('تعديل الكميات لمدير المشروع وحده')); return false; }
  var I = PV.BOM_ITEMS.filter(function(r){ return r[0] === k; })[0]; if (!I) return false;
  var n = String(v == null ? '' : v).trim() === '' ? -1 : Math.floor(+v);
  if (!(n >= -1) || !isFinite(n)){ toast(t('اكتب عددا صحيحا')); return false; }
  var R = bomOf(svListSites()), was = bomQty(R, k).sp;
  cfgSet('bomS', k, n); if (CFG.bomQ && CFG.bomQ[k] >= 0) cfgSet('bomQ', k, -1);
  logEvent('إسبير — ' + t(I[1]) + (I[2] ? ' ' + I[2] : '') + ': ' + nm(was) + ' ← ' + nm(Math.max(0, n)));
  return true;
}

function bomRows(R){
  return PV.BOM_ITEMS.map(function(r){ var Q = bomQty(R, r[0]);
    var how = (R.src[r[0]] || []).map(function(s){ return s.unit === 'map' ? t(s.lab) + ' ' + nm(s.n) : t(s.lab) + ' ' + nm(s.n) + ' ' + t(s.unit === 'pt' ? 'نقطة' : 'منظومة') + (s.per > 1 ? ' × ' + nm(s.per) : ''); }).join(' + ');
    return [r[0], t(r[1]), r[2], Q.auto, Q.sp, Q.v, how]; }).filter(function(r){ return r[3] || r[4] || PV.BOM_MAP[r[0]]; });
}

function bomTiles(R){
  var rows = bomRows(R); if (!rows.length) return '';
  return '<h3 style="margin:14px 2px 8px">' + esc(t('المكونات المطلوبة')) + '</h3><div class="mfu-kpis" id="mfuBomTiles">'
    + rows.map(function(r){
        return '<div class="mfu-kpi" data-ptsbom="' + esc(r[0]) + '" role="button" tabindex="0" style="cursor:pointer" title="' + esc(t('اضغط لإجمالي المكونات المطلوبة')) + '">'
          + '<div class="mfu-kpi-l">' + esc(r[1]) + (r[2] ? ' <bdi dir="ltr">' + esc(r[2]) + '</bdi>' : '') + ' ›</div>'

          + '<div class="mfu-kpi-v">' + (R.iotWait && PV.BOM_MAP[r[0]] && PV.BOM_MAP[r[0]].iot ? '…' : nm(r[3])) + '</div>'
          + '<div class="hint" style="margin:2px 0 0">' + (r[4] ? esc(t('إسبير')) + ' ' + nm(r[4]) + ' · ' + esc(t('الإجمالي')) + ' ' + nm(r[5]) : '') + '</div></div>'; }).join('')
    + '</div>';
}

function bomModal(){
  if (!PV.BOM_OPEN) return '';
  var R = bomOf(svListSites()), rows = bomRows(R), ed = bomMayEdit();
  var comp = Object.keys(PV.BOM_KIT).filter(function(k){ return R.K[k] && R.K[k].kits; }).map(function(k){
    return [esc(t(PV.BOM_KIT[k].name)), '<span class="num">' + nm(R.K[k].kits) + '</span>', esc(bomKitTxt(k))]; });
  var appr = function(r){
    if (!ed) return '<span class="num">' + nm(r[4]) + '</span>';
    return '<input type="number" min="0" step="1" inputmode="numeric" data-bomq="' + esc(r[0]) + '" value="' + (r[4] ? r[4] : '') + '" placeholder="0" style="width:100px">'
      + (r[4] ? ' ' + btn(t('بلا إسبير'), 'btn-quiet btn-sm', ' data-bomqx="' + esc(r[0]) + '" title="' + esc(t('ارجع إلى الاحتياج بلا إسبير')) + '"') : '');
  };
  return '<div class="svpop-veil" data-bomclose="1" style="position:fixed;inset:0;background:rgba(0,0,0,.5);z-index:2000"></div>'
    + '<div class="svpop" id="bomPop" role="dialog" aria-modal="true" style="position:fixed;z-index:2001;inset:6vh 4vw auto 4vw;max-height:86vh;overflow:auto;background:var(--surface);color:var(--ink);border:1px solid var(--line);border-radius:14px;padding:14px;box-shadow:0 10px 40px rgba(0,0,0,.35)">'
    + '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap"><h3 style="margin:0">' + esc(t('إجمالي المكونات المطلوبة')) + ' — ' + nm(R.G.kits) + ' ' + esc(t('منظومة')) + '</h3>'
    + '<div class="actions" style="margin:0">' + btn('⬇ ' + t('تصدير إكسل — المكونات'), 'btn-primary btn-sm', ' data-bomxls="1"') + btn('✕ ' + t('إغلاق'), 'btn-quiet btn-sm', ' data-bomclose="1"') + '</div></div>'
    + table(['المكون', 'الطراز', 'الاحتياج', 'الإسبير', 'الإجمالي', 'أساس الحساب'], rows.map(function(r){
        return [esc(r[1]), r[2] ? '<bdi dir="ltr">' + esc(r[2]) + '</bdi>' : '—', '<span class="num">' + nm(r[3]) + '</span>', appr(r), '<b class="num">' + nm(r[5]) + '</b>', '<span class="num">' + esc(r[6]) + '</span>']; }))
    + '<p class="hint" style="margin:8px 2px 0">' + esc(t(ed ? 'الاحتياج يتحدث مع الخريطة. اكتب الإسبير لكل مكون فيضاف إلى الاحتياج في الملخص والتصدير، وامسحه ليعود الإجمالي إلى الاحتياج.'
                                                       : 'الاحتياج يتحدث مع الخريطة، والإسبير يضيفه مدير المشروع.')) + '</p>'
    + (ed ? '<div class="field" style="margin:10px 2px 0;max-width:340px"><label>' + esc(t('عدد أجهزة التسجيل NVR')) + '</label>'
          + '<input type="number" min="0" step="1" inputmode="numeric" data-bomnvr="1" value="' + (bomNvrN() || '') + '" placeholder="0">'
          + '<div class="hint">' + esc(t('لكل جهاز راوتر يضاف إلى الراوترات')) + '</div></div>' : '')
    + '<h4 style="margin:14px 2px 6px">' + esc(t('مكونات المنظومة الواحدة')) + '</h4>'
    + table(['المنظومة', 'العدد المطلوب', 'المكونات'], comp)
    + '<p class="hint" style="margin:8px 2px 0">' + esc(t('الكميات لنقاط التركيب الجديد وحدها، ومنظومات الممرات بحسب شرائح العرض في خطة المشروع.')) + '</p>'
    + '</div>';
}

function bomXls(){
  if (typeof xlsSheets !== 'function'){ toast(t('لحظة — يكتمل تحميل التطبيق')); return; }
  var R = bomOf(svListSites());
  var items = [[t('المكون'), t('الطراز'), t('الاحتياج'), t('الإسبير'), t('الإجمالي'), t('أساس الحساب')]]
    .concat(bomRows(R).map(function(r){ return [r[1], r[2], r[3], r[4], r[5], r[6]]; }));
  var kits = [[t('المنظومة'), t('العدد المطلوب'), t('المكونات')]].concat(Object.keys(PV.BOM_KIT).filter(function(k){ return R.K[k] && R.K[k].kits; })
    .map(function(k){ return [t(PV.BOM_KIT[k].name), R.K[k].kits, bomKitTxt(k)]; }));
  var sum = [[t('البند'), t('النقاط'), t('عدد المنظومات')]].concat(PV.PTS_ROWS.filter(function(r){ return R.G.b[r[0]] && R.G.b[r[0]].n; })
    .map(function(r){ var o = R.G.b[r[0]]; return [t(r[1]), o.n, o.kits]; })).concat([[t('الإجمالي'), R.G.n, R.G.kits]]);
  xlsSheets([[t('المكونات'), items], [t('مكونات المنظومة'), kits], [t('المنظومات'), sum]], 'المقاول — ' + t('المكونات المطلوبة'));
  logEvent('تصدير المكونات المطلوبة');
}
