/* Al Sectors train: the nine stations and their 62 E-GATE points (registry points at the station reference, owner decision Q-023), the station card listing its gates and the per-gate verification editor. */
function egSeed(){ return egSeed.v || (egSeed.v = {"rev": "2026-10-19", "drawing": "gate drawings; 32 pages", "stations": {"DRB-TRN-STN-0101": {"code": "AR1", "pages": [1], "n": 10}, "DRB-TRN-STN-0102": {"code": "AR2", "pages": [2, 3], "n": 10}, "DRB-TRN-STN-0103": {"code": "AR3", "pages": [4, 5, 6], "n": 10}, "DRB-TRN-STN-0104": {"code": "MZ1", "pages": [7, 8], "n": 4}, "DRB-TRN-STN-0105": {"code": "MZ2", "pages": [9, 10, 11], "n": 4}, "DRB-TRN-STN-0106": {"code": "MZ3", "pages": [12, 13, 14, 15], "n": 4}, "DRB-TRN-STN-0107": {"code": "MN1", "pages": [16, 17, 18], "n": 8}, "DRB-TRN-STN-0108": {"code": "MN2", "pages": [19, 20, 21, 22], "n": 8}, "DRB-TRN-STN-0109": {"code": "MN3", "pages": [23, 24, 25, 26, 27, 28, 29], "n": 5}}}); }
function egIsStation(x){ if (prjGen()) return false; return !!x && x.type === 'محطة' && !!egSeed().stations[x.id]; }
function egIsGate(x){ if (prjGen()) return false; return !!x && x.type === 'بوابة' && /^DRB-TRN-EGT-/.test(String(x.id || '')); }

function egList(stationId){
  var S = egSeed().stations[stationId]; if (!S) return [];
  return STATE.sites.filter(function(x){ return egIsGate(x) && x.sq === S.code; }).map(egOf);
}

function egOf(x){
  if (typeof x === 'string') x = siteFind(x);
  if (!x) return null;
  var ov = (STATE.siteOv && STATE.siteOv[x.id]) || {}, g = function(k){ return ov[k] !== undefined ? ov[k] : (x[k] || ''); };
  var st = STATE.sites.filter(function(s){ return egIsStation(s) && egSeed().stations[s.id].code === x.sq; })[0];
  var moved = !!(ov.lat && ov.lng);
  return { id:x.id, label:x.sign || x.id, stn:st ? st.id : '', pages:(st && egSeed().stations[st.id].pages) || [], lat:+x.lat, lng:+x.lng, moved:moved,
           no:g('gateNo'), readers:g('readers'), op:g('opStatus'), draw:g('drawRef'), note:g('gateNote'), at:ov.gateAt || 0, by:ov.gateBy || '' };
}
function egOps(){ return ['غير مركّبة', 'قيد التركيب', 'تعمل', 'معطّلة', 'ملغاة']; }

function egCard(x){
  if (!egIsStation(x)) return '';
  var L = egList(x.id), S = egSeed().stations[x.id], done = L.filter(function(g){ return g.no; }).length, can = typeof maySiteEditBasic === 'function' && maySiteEditBasic();
  var head = alertBox('warn', t('جرد أوّلي من مراجعة الرسومات (صفحات') + ' ' + S.pages.map(nm).join('، ') + ') — ' + t('كل بوابةٍ في موضعها المقروء من مخطط سار (صفحةً صفحة — دقّة ±٢٠ م لأن المخطط غير مرجَّعٍ جغرافيًّا) حتى يثبّت المسح موقعَها؛ ورقمُها هو رقم الرسمة'));
  var rows = L.map(function(g){
    var open = egCard.open === g.id;
    var line = '<div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:6px 0;border-top:1px solid var(--line)">'
      + '<b class="num">' + esc(g.label) + '</b>'
      + (g.no ? pill(t('رقم الرسمة') + ' ' + g.no, 'acc') : (/^(E-GATE|PATH)/.test(g.label) ? pill(t('من الرسمة') + ' \u2014 ' + t('يُؤكَّد ميدانيًّا'), 'info') : pill('غير مطابَق', 'warn')))
      + (g.moved ? pill('' + t('موقع محدَّد بالمسح'), 'ok') : pill('موقع تقريبي من المخطط', ''))
      + (g.op ? pill(g.op, g.op === 'تعمل' ? 'ok' : g.op === 'معطّلة' ? 'bad' : 'info') : '')
      + (g.readers ? '<span class="hint" style="margin:0">' + esc(t('قرّاء')) + ': ' + esc(g.readers) + '</span>' : '')
      + '<span style="margin-inline-start:auto"></span>'
      + btn('\u25C8', 'btn-quiet btn-sm', ' data-fly="' + esc(g.id) + '" title="' + esc(t('على الخريطة')) + '"')
      + btn('\u{1F4C4}', 'btn-quiet btn-sm', ' data-site="' + esc(g.id) + '" title="' + esc(t('تفاصيل الموقع')) + '"')
      + (can ? btn(open ? t('إغلاق') : '\u270E ' + t('تحقيق'), 'btn-quiet btn-sm', ' data-egopen="' + esc(open ? '' : g.id) + '"') : '')
      + '</div>';
    if (!open) return line;
    var inp = function(id, lbl, v, ph){ return '<div class="field"><label>' + esc(t(lbl)) + '</label><input id="' + id + '" value="' + esc(v || '') + '" placeholder="' + esc(ph || '') + '"></div>'; };
    return line + '<div class="grid cols-2" style="margin:4px 0 8px">'
      + inp('egNo', 'الرقم الرسمي على الرسمة', g.no, 'كما هو مطبوع على الرسمة')
      + inp('egDraw', 'مرجع الرسمة', g.draw || (g.pages.length ? 'ص ' + g.pages.join('، ') : ''), 'رقم الصفحة أو اللوحة')
      + inp('egReaders', 'القرّاء المربوطة', g.readers, 'أرقام القرّاء التسلسلية — بفاصلة')
      + '<div class="field"><label>' + esc(t('الحالة التشغيلية')) + '</label><select id="egOp">' + [''].concat(egOps()).map(function(o){ return '<option value="' + esc(o) + '"' + (o === g.op ? ' selected' : '') + '>' + esc(o ? t(o) : '\u2014') + '</option>'; }).join('') + '</select></div>'
      + '</div><div class="field"><label>' + esc(t('ملاحظة')) + '</label><input id="egNote" value="' + esc(g.note) + '"></div>'
      + '<p class="hint" style="margin:0 0 6px">' + esc(t('موقع البوابة يُصحَّح من صفحة النقطة نفسِها (تعديل البيانات أو سحب الدبّوس على الخريطة)')) + '</p>'
      + '<div class="actions">' + btn('\u2713 ' + t('احفظ التحقيق'), 'btn-primary btn-sm', ' data-egsave="' + esc(g.id) + '"') + btn(t('إلغاء'), 'btn-quiet btn-sm', ' data-egopen=""') + '</div>';
  }).join('');
  var xq = 'إكسل للبوابات في محطات قطار محطة ' + S.code;
  return card('' + t('البوابات الإلكترونية') + ' \u2014 ' + nm(L.length) + ' \u00b7 ' + nm(done) + ' ' + t('مطابَقة على الرسمة'),
    head + rows + '<div class="actions">' + btn('\u2B07 ' + t('إكسل بوابات المحطة'), 'btn-secondary btn-sm', ' data-assistq="' + esc(xq) + '"') + '</div><p class="hint" style="margin:8px 0 0">' + esc(t('المصدر')) + ': ' + esc(egSeed().drawing) + ' \u00b7 ' + esc(t('مراجعة')) + ' ' + esc(egSeed().rev) + ' \u00b7 ' + esc(t('بوابة لم تكن في الجرد تُضاف كنقطةٍ غير مسجّلةٍ من الميدان')) + '</p>');
}
