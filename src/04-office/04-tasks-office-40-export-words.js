/* Files that leave the app speak the language of the screen and the words of the open project: every workbook, document, slide and map file passes through here. */
function xSay1(v){ var r = LANG === 'ar' ? t(v) : (PV.I18N_TR ? PV.I18N_TR(v) : null); return r == null ? (LANG === 'ar' ? v : null) : r; }
function xSay(v){
  if (typeof v !== 'string') return v; if (LANG === 'ar' && !PV.SAY) return v;
  if (!/[\u0621-\u064A]/.test(v)) return LANG === 'en' ? v.replace(/\u060C/g, ',').replace(/[\u0660-\u0669]/g, function(c){ return String(c.charCodeAt(0) - 0x660); }) : v;
  var r = xSay1(v), m; if (r != null && (LANG !== 'en' || !/[\u0621-\u064A]/.test(r))) return r;
  if ((m = /^([\d.,%\u066A\u0660-\u0669]+) \u0645\u0646 ([\d.,\u0660-\u0669]+)(.*)$/.exec(v))) return m[1] + ' ' + t('\u0645\u0646') + ' ' + m[2] + xSay(m[3]);
  var P = (r || v).split(/(\s*[\u00b7|\u2014\n]\s*|: |\u060C |\. |\(|\))/); if (P.length > 1) return P.map(function(x, i){ return i % 2 ? (LANG === 'en' ? x.replace('\u060C', ',') : x) : x && /[\u0621-\u064A]/.test(x) && x !== v ? xSay(x) : x; }).join('');
  var h = /^(\d+ |▲ \+\d+ |▼ -?\d+ |= )?(مسح|تركيب|نقاط|تُعالَج من خلال|عن الأسبوع الماضي|نقطة)( .*)?$/.exec(r || v); if (h && LANG !== 'ar') return (h[1] || '') + t(h[2]) + (h[3] ? ' ' + xSay(h[3].trim()) : '');
  return r || v;
}
function xName(n){ if (!prjGen()) return n; return String(n).replace(/قارئات-البطاقات|البطاقات/g, t(PV.PRJ.name).replace(/[\\\/:*?"<>|]+/g, ' ').trim()).replace('التحديث-الأسبوعي', t('التحديث الأسبوعي')).replace(/^المقاول — /, ''); }
/* A workbook about to be written: its cells, sheet names and reading direction. */
function xBook(wb){
  if (LANG === 'ar' && !PV.SAY) return wb; var used = {}, map = {};
  wb.SheetNames.forEach(function(n){ var ws = wb.Sheets[n]; Object.keys(ws).forEach(function(k){ var c = ws[k]; if (k.charAt(0) === '!' || !c || c.t !== 's' || typeof c.v !== 'string') return; var o = xSay(c.v); if (o !== c.v){ c.v = o; delete c.w; delete c.h; delete c.r; } });
    var m = String(xSay(n)).replace(/[\\\/\?\*\[\]:]/g, ' ').trim().slice(0, 28) || n, b = m, i = 1; while (used[m.toLowerCase()]) m = b + ' ' + (++i); used[m.toLowerCase()] = 1; map[n] = m; });
  var S = {}; wb.SheetNames.forEach(function(n){ S[map[n]] = wb.Sheets[n]; }); wb.Sheets = S; wb.SheetNames = wb.SheetNames.map(function(n){ return map[n]; });
  wb.Workbook = Object.assign({}, wb.Workbook, { Views:[{ RTL:LANG !== 'en' }] }); return wb;
}
/* Printable pages: the text between tags, and the direction. */
function xHtml(h){ if (LANG === 'ar' && !PV.SAY) return h; h = String(h).replace(/>([^<>]*[\u0621-\u064A][^<>]*)</g, function(m, a){ return '>' + esc(xSay(xUn(a))) + '<'; }); return LANG === 'en' ? h.replace('<html lang="ar" dir="rtl"', '<html lang="en" dir="ltr"').replace(/text-align:right/g, 'text-align:left') : h; }
function xUn(s){ return String(s).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&'); }
function xXml(x, tag){ if (LANG === 'ar' && !PV.SAY) return x; return String(x).replace(new RegExp('(<' + tag + '(?: [^>]*)?>)([^<]*[\\u0621-\\u064A][^<]*)(</' + tag + '>)', 'g'), function(m, a, b, c){ return a + pxE(xSay(xUn(b))) + c; }); }
function xSlide(x){ x = xXml(x, 'a:t'); return LANG === 'en' ? x.replace(/ rtl="1"/g, ' rtl="0"').replace(/ algn="r"/g, ' algn="l"').replace(/ rtlCol="1"/g, ' rtlCol="0"').replace(/lang="ar-SA"/g, 'lang="en-GB"') : x; }
function xWord(x){ x = xXml(x, 'w:t'); return LANG === 'en' ? x.replace(/<w:bidi\/>|<w:bidiVisual\/>|<w:rtl\/>/g, '').replace(/<w:jc w:val="right"\/>/g, '<w:jc w:val="left"/>') : x; }
/* The sections of the weekly report that fit any project. */
function mfuSecs(){
  if (!prjGen()) return MFU.sections; var S = [['stages', 'مراحل المشروع', ['المرحلة', 'البداية المخطّطة', 'النهاية المخطّطة', 'البداية الفعلية', 'النهاية الفعلية', 'الإنجاز', 'فرق الأيام']], ['crit', 'معايير النجاح', ['المعيار', 'القيمة', 'المستهدف', 'النتيجة']]];
  MFU.sections.forEach(function(s){ if (/^(jmr|cos|req)$/.test(s[0])) return; if (s[0] === 'weeks') s = ['weeks', s[1], ['الأسبوع', 'تمت الزيارة', 'التركيب', 'المعوقات']]; if (s[0] === 'blocks') s = ['blocks', 'أعمال الأسبوع', s[2]]; S.push(s); if (s[0] === 'brief') S.push(S.shift(), S.shift()); }); return S;
}
function mfuGen(R){
  if (!prjGen()) return R; var E = evData(), S = E.S, p = function(a){ return (S.n ? Math.floor(a / S.n * 100) : 0) + '٪'; };
  R.hijri = t(PV.PRJ.name); R.kpis = [R.kpis[0], R.kpis[1], ['التركيب', p(S.ins), S.ins + ' من ' + S.n, null], ['التسليم', p(S.hand), S.hand + ' من ' + S.n, null]].concat(R.kpis.slice(4).filter(function(k){ return !/شركات|طلبات/.test(k[0]); })).concat(E.ok != null ? [['بلا أعطال بعد التسليم', evN(E.ok, 1) + '٪', '', null]] : []);
  R.stages = E.st.map(function(x){ return [t(x.n), x.ps || '', x.pe || '', x.as || '', x.ae || '', (x.tot ? Math.floor(x.got / x.tot * 100) : 0) + '٪', x.v == null ? '' : x.v]; }); R.crit = E.crit.map(function(x){ return [t(x.c.n), evU(x.c, x.v), (x.c.op === '>=' ? '≥ ' : '≤ ') + evU(x.c, x.c.v), t(x.ok ? 'تحقق' : 'لم يتحقق')]; });
  R.weeks = (R.weeks || []).map(function(w){ return [w[0], w[1], (+w[2] || 0) + (+w[3] || 0), w[4]]; }); return R;
}
function mfuGenSlides(S, R){
  if (!prjGen()) return S; var tb = function(h, r, c){ return pxTable(PX.X0, PX.Y0, PX.W, h, r, { cols:c }); }, L = pmoList('lessons');
  S[0][0] = 'ملخص المشروع'; S[4][0] = 'حالة أبرز المهام'; S[5][0] = 'أعمال الأسبوع';
  S[3] = ['مراحل المشروع', tb(['المرحلة', 'البداية المخطّطة', 'النهاية المخطّطة', 'البداية الفعلية', 'النهاية الفعلية', 'الإنجاز', 'فرق الأيام'], R.stages, [2, 1.4, 1.4, 1.4, 1.4, 1, 1])];
  S[7] = ['معايير النجاح', tb(['المعيار', 'القيمة', 'المستهدف', 'النتيجة'], R.crit, [3, 1.2, 1.2, 1.2])];
  S[10] = ['الدروس', tb(['الدرس', 'الإجراء', 'المسؤول'], L.slice(0, 9).map(function(x){ return [t(x.t), t(x.a || '') || '—', t(x.o || '') || '—']; }), [3, 3, 1.3])]; return S;
}
function xKml(x){ if (prjGen()) x = x.replace(/شاخص/g, LANG === 'ar' ? 'رقم' : 'الرقم'); return x.replace(/>([^<>\[\]]*[\u0621-\u064A][^<>\[\]]*)</g, function(m, a){ return '>' + xmlEsc(xSay(xUn(a))) + '<'; }).replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, function(m, a){ return '<![CDATA[' + a.split(/(<[^>]*>)/).map(function(s, i){ return i % 2 ? s : xSay(s); }).join('') + ']]>'; }); }
