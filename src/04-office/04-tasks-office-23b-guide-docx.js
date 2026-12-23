/* Word guides and data sheets written on the device from the same text the pages show, so there is no file to ship or keep in step. */
function docxText(blocks){
  var x = function(v){ return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); };
  var rtl = LANG !== 'en';
  var run = function(s, o){ return '<w:r><w:rPr>' + (o.b ? '<w:b/><w:bCs/>' : '') + (o.c ? '<w:color w:val="' + o.c + '"/>' : '') + '<w:sz w:val="' + (o.sz || 22) + '"/><w:szCs w:val="' + (o.sz || 22) + '"/>' + (rtl ? '<w:rtl/>' : '') + '</w:rPr><w:t xml:space="preserve">' + x(s) + '</w:t></w:r>'; };
  var para = function(s, o){ o = o || {}; return '<w:p><w:pPr>' + (rtl ? '<w:bidi/>' : '') + '<w:spacing w:before="' + (o.before || 0) + '" w:after="' + (o.after == null ? 100 : o.after) + '"/>' + (o.ind ? '<w:ind w:start="360"/>' : '') + '<w:jc w:val="start"/></w:pPr>' + run(s, o) + '</w:p>'; };
  var table = function(head, rows){
    var w = Math.floor(9600 / head.length), cell = function(s, h){ return '<w:tc><w:tcPr><w:tcW w:w="' + w + '" w:type="dxa"/>' + (h ? '<w:shd w:val="clear" w:color="auto" w:fill="4A1D4F"/>' : '') + '</w:tcPr>' + para(s, h ? { b:1, c:'FFFFFF', sz:20, after:40, before:40 } : { sz:20, after:40, before:40 }) + '</w:tc>'; };
    return '<w:tbl><w:tblPr>' + (rtl ? '<w:bidiVisual/>' : '') + '<w:tblW w:w="9600" w:type="dxa"/><w:tblBorders><w:top w:val="single" w:sz="4" w:color="C9A24B"/><w:bottom w:val="single" w:sz="4" w:color="C9A24B"/><w:insideH w:val="single" w:sz="2" w:color="E0E0E0"/></w:tblBorders></w:tblPr><w:tblGrid>' + head.map(function(){ return '<w:gridCol w:w="' + w + '"/>'; }).join('') + '</w:tblGrid>'
      + '<w:tr><w:trPr><w:tblHeader/></w:trPr>' + head.map(function(h){ return cell(h, 1); }).join('') + '</w:tr>'
      + rows.map(function(r){ return '<w:tr>' + r.map(function(c){ return cell(c, 0); }).join('') + '</w:tr>'; }).join('') + '</w:tbl>' + para('', { after:120 });
  };
  if (prjGen()) blocks = blocks.map(function(b){ var ok = function(s){ return !PV.CUE.test(String(s || '')); }; return b.li ? Object.assign({}, b, { li:b.li.filter(ok) }) : b.rows ? Object.assign({}, b, { rows:b.rows.filter(function(r){ return r.every(ok); }) }) : ok(b.h1 || b.h2 || b.h3 || b.p) ? b : null; }).filter(Boolean);
  return blocks.map(function(b){
    if (b.h1) return para(b.h1, { b:1, sz:40, c:'4A1D4F', after:60 });
    if (b.h2) return para(b.h2, { b:1, sz:28, c:'8A6414', before:240, after:80 });
    if (b.h3) return para(b.h3, { b:1, sz:24, before:120, after:60 });
    if (b.li) return b.li.map(function(s, i){ return para((b.num ? nm(i + 1) + '. ' : '\u2022 ') + s, { ind:1, after:50 }); }).join('');
    if (b.rows) return table(b.head, b.rows);
    return para(b.p || '');
  }).join('');
}
function docxSave(name, blocks){
  var xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' + docxText(blocks)
    + '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1100" w:right="1100" w:bottom="1100" w:left="1100" w:header="500" w:footer="500" w:gutter="0"/></w:sectPr></w:body></w:document>';
  var files = [
    { name:'[Content_Types].xml', data:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>' },
    { name:'_rels/.rels', data:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>' },
    { name:'word/document.xml', data:xml }];
  var ok = dl(new Blob([zipMany(files)], { type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }), name + '.docx');
  toast(t(ok ? 'صُدّر ملف وورد' : 'تعذّر التصدير'));
  return ok;
}
function guideSop(sp){
  var out = [{ h3:t(sp.n) }]; if (sp.trig) out.push({ p:t(sp.trig) });
  var st = (sp.steps || sp.s || []).map(function(s){ return t(Array.isArray(s) ? s.filter(Boolean).map(function(q){ return t(String(q)); }).join(' \u2014 ') : typeof s === 'object' ? (s.d || s.n || '') : s); }).filter(Boolean);
  if (st.length) out.push({ li:st, num:1 });
  return out;
}
function guideBlocks(k){
  var x = ROLES[k]; if (!x) return [];
  var ids = ((x.nav === '*') ? pageIds() : x.nav.filter(pageMeta)).filter(function(id){ return !prjGen() || !PV.GEN_OFF[id]; }), by = {};
  ids.forEach(function(id){ var p = pageMeta(id); if (!p || (PAGE_CAP[id] && !x.can[PAGE_CAP[id]])) return; (by[p.m] = by[p.m] || []).push([id, p]); });
  var out = [{ h1:t('دليل') + ' ' + t(x.n) }, { p:t(x.d || '') }, { p:t('نسخة') + ' ' + appVer() + ' \u00b7 ' + dayKey(Date.now()) }];
  var caps = Object.keys(x.can || {}).filter(function(c){ return x.can[c]; });
  out.push({ h2:t('الصلاحيات') }, { li:caps.length ? caps.map(function(c){ return t(CAP_SAY[c] || c); }) : [t('عرض فقط — لا يكتب في النظام شيئًا.')] });
  Object.keys(by).forEach(function(g){ out.push({ h2:t(g) }, { head:[t('الشاشة'), t('ما يفعله فيها')], rows:by[g].map(function(r){ return [t(r[1].t), t(r[1].l || '')]; }) }); });
  if (typeof HELP_STEPS === 'object') ids.forEach(function(id){ var s = HELP_STEPS[id], p = pageMeta(id); if (s && p) out.push({ h3:t(p.t) }, { li:s.map(t), num:1 }); });
  var S = SOPS.filter(function(sp){ return (sp.own || '').indexOf(x.n) > -1; });
  if (S.length){ out.push({ h2:t('إجراءات العمل') }); S.forEach(function(sp){ out = out.concat(guideSop(sp)); }); }
  return out;
}
PV.GUIDE_DOCS = {
  role:function(k){ return [t('دليل') + ' ' + t((ROLES[k] || {}).n || ''), guideBlocks(k)]; },
  full:function(){ var out = []; Object.keys(ROLES).forEach(function(k){ out = out.concat(guideBlocks(k)); }); return [t('الدليل الكامل'), out]; },
  system:function(){
    var out = [{ h1:t('دليل النظام') }, { p:t('نسخة') + ' ' + appVer() + ' \u00b7 ' + dayKey(Date.now()) }, { h2:t('الأدوار') },
      { head:[t('الدور'), t('الوصف'), t('شاشاتُه')], rows:Object.keys(ROLES).map(function(k){ var r = ROLES[k]; return [t(r.n), t(r.d || ''), nm(r.nav === '*' ? pageIds().length : r.nav.length)]; }) }, { h2:t('الشاشة') },
      { head:[t('القائمة'), t('الشاشة'), t('ما يفعله فيها')], rows:pageIds().map(function(id){ var p = pageMeta(id) || {}; return [t(p.m || ''), t(p.t || id), t(p.l || '')]; }) }, { h2:t('إجراءات العمل') }];
    SOPS.forEach(function(sp){ out = out.concat(guideSop(sp)); }); return [t('دليل النظام'), out]; },
  tech:function(){
    return [t('المواصفة التقنية'), [{ h1:t('المواصفة التقنية') }, { p:t('نسخة') + ' ' + appVer() }, { h2:t('الصلاحيات') },
      { head:[t('المجموعة'), t('الاسم'), t('الصلاحيات')], rows:PM_COLS.map(function(c){ var o = c[2] || {}; return [c[0], t(c[1]), Object.keys(o).map(function(q){ return q + ': ' + o[q]; }).join(' \u00b7 ')]; }) },
      { h2:t('المواصفات الفنية للأجهزة') }].concat(specBlocks())]; },
  specs:function(){ return [t('المواصفات الفنية للأجهزة'), [{ h1:t('المواصفات الفنية للأجهزة') }].concat(specBlocks())]; },
  scope:function(){ return [t('نطاق العمل الفني لنقاط الممرات'), [{ h1:t('نطاق العمل الفني لنقاط الممرات') }, { h2:t('طريقة عمل نقطة الممر') }, { li:PV.TAF_METHOD.map(t) }, { h2:t('المواصفات الفنية للأجهزة') }].concat(specBlocks())]; }
};
function specBlocks(){ var out = []; PV.TAF_SPECS.forEach(function(d){ out.push({ h3:t(d[0]) + ' \u2014 ' + d[1] }, { li:d[3].map(t) }); }); return out; }
document.addEventListener('click', function(e){
  var b = e.target.closest && e.target.closest('[data-guidedoc]'); if (!b) return;
  var a = b.getAttribute('data-guidedoc').split(':'), f = PV.GUIDE_DOCS[a[0]]; if (!f) return;
  try { var r = f(a[1]); docxSave(r[0], r[1]); } catch (x){ softErr('docx', x, 'تعذّر التصدير'); }
});
