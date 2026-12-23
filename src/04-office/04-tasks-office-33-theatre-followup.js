function hrmByEnt(L){
  var E = {}, ord = [];
  hrmSites(L).forEach(function(x){ var k = hrmEnt(x) || '', e = E[k]; if (!e){ e = E[k] = { k:k, n:0, ent:0, kits:0, seen:0 }; ord.push(e); }
    e.n++; e.ent += hrmN(x); e.kits += ptsNeed(x).n; if (svVisited((STATE.recs || {})[x.id])) e.seen++; });
  return ord.sort(function(a, b){ return (a.k === '') - (b.k === '') || b.n - a.n || arCmp(a.k, b.k); });
}
function hrmReg(){
  var mk = function(key, title, test){
    MFU.lists[key] = { title:t('أبواب المسرح الكبير') + ' — ' + title,
      base:function(){ var L = hrmSites(svListSites()); return { n:L.length, name:t('أبواب المسرح الكبير'), zones:svZoneTot(L) }; },
      head:['النقطة', 'اسم الباب', 'الجهة المسؤولة', 'عدد المداخل', 'مقاسات المداخل', 'الحالة'],
      rows:function(){ return hrmSites(svListSites()).filter(test).map(function(x){
        return [x.id, String(x.name || ''), hrmEnt(x), hrmN(x) || '', hrmDimsTxt(x), t((LIFE[lifeOf(x)] || {}).n || '')]; }); } };
  };
  mk('hrm|all', t('كل الأبواب'), function(){ return true; });
  mk('hrm|seen', t('تمت زيارتها'), function(x){ return svVisited((STATE.recs || {})[x.id]); });
  hrmByEnt(svListSites()).forEach(function(e, i){ mk('hrm|e|' + i, e.k || t('لم تسجل الجهة'), function(x){ return (hrmEnt(x) || '') === e.k; }); });
}
function mfuTheatre(){
  hrmReg();
  var L = hrmSites(svListSites());
  if (!L.length) return alertBox('info', 'لم تسجل أبواب للمسرح الكبير بعد. يضيفها الفريق من الميدان بالنوع «أبواب المسرح الكبير».');
  var E = hrmByEnt(svListSites()), seen = L.filter(function(x){ return svVisited((STATE.recs || {})[x.id]); }).length;
  var ent = 0, kits = 0; L.forEach(function(x){ ent += hrmN(x); kits += ptsNeed(x).n; });
  var tile = function(key, label, v, sub){
    return '<div class="mfu-kpi"' + (key ? ' data-svlist="' + key + '" role="button" tabindex="0" style="cursor:pointer" title="' + esc(t('اضغط للقائمة والتصدير')) + '"' : '') + '>'
      + '<div class="mfu-kpi-l">' + esc(t(label)) + (key ? ' ›' : '') + '</div><div class="mfu-kpi-v">' + nm(v) + '</div><div class="hint" style="margin:2px 0 0">' + sub + '</div></div>'; };
  var link = function(key, v){ return '<span role="button" tabindex="0" data-svlist="' + key + '" style="cursor:pointer" class="num">' + nm(v) + ' ›</span>'; };
  return '<div class="mfu-kpis" id="mfuTheatre">'
      + tile('hrm|all', 'أبواب المسرح الكبير', L.length, esc(t('الأبواب المسجلة من الميدان')))
      + tile('hrm|seen', 'تمت زيارتها', seen, esc(t('من')) + ' ' + nm(L.length))
      + tile('', 'عدد المداخل', ent, esc(t('كما سجلها الفريق في المسح')))
      + tile('pts|b|theatre', 'المنظومات المطلوبة', kits, esc(t('منظومة لكل مدخل')))
    + '</div>'
    + card(t('الأبواب حسب الجهة المسؤولة'), table(['الجهة المسؤولة', 'الأبواب', 'تمت زيارتها', 'عدد المداخل', 'عدد المنظومات'],
        E.map(function(e, i){ return [e.k ? bdi(e.k) : '<span class="hint" style="margin:0">' + esc(t('لم تسجل الجهة')) + '</span>', link('hrm|e|' + i, e.n), N(e.seen), N(e.ent), N(e.kits)]; })))
    + card(t('الأبواب بابا بابا'), table(['الباب', 'الجهة المسؤولة', 'عدد المداخل', 'مقاسات المداخل (طول × عرض × ارتفاع)', 'الحالة'],
        L.slice().sort(function(a, b){ return arCmp(String(a.name || ''), String(b.name || '')); }).map(function(x){
          return [siteIdHtml(x) + ' ' + bdi(x.name || ''), hrmEnt(x) ? bdi(hrmEnt(x)) : '—', hrmN(x) ? N(hrmN(x)) : '—', hrmDimsTxt(x) ? '<span class="num">' + esc(hrmDimsTxt(x)) + '</span>' : '—', esc(t((LIFE[lifeOf(x)] || {}).n || ''))]; })));
}
