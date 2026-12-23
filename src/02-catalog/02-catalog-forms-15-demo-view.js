PV.DEMO = [['ok', 'ديمو ناجح', '#27AE60'], ['act', 'ديمو مفعل والتجربة جارية', '#16A085'],
           ['run', 'ديمو مركب والتجربة جارية', '#2E86DE'], ['bad', 'ديمو يحتاج إعادة', '#E05252']];

function demoStateOf(x){
  var tr = typeof trialForSite === 'function' && STATE.trials ? trialForSite(x.id) : null, out = tr && tr.how === 'linked' ? String(tr.row.out || '') : '';
  if (out === 'ناجحة') return 'ok';
  if (out === 'لم تنجح' || out === 'تحتاج إعادة') return 'bad';
  return scopeOf(x) === 'react' ? 'act' : 'run';
}
function demoDef(k){ return PV.DEMO.filter(function(g){ return g[0] === k; })[0] || PV.DEMO[2]; }
function demoColor(x){ return demoDef(demoStateOf(x))[2]; }

function demoLegendHtml(){
  var c = {}; (typeof filtered === 'function' ? filtered() : STATE.sites).forEach(function(x){ if (x.pilot){ var k = demoStateOf(x); c[k] = (c[k] || 0) + 1; } });
  return '<div style="font-weight:700;margin:0 0 6px">' + esc(t('تركيبات الديمو')) + '</div>'
    + PV.DEMO.filter(function(g){ return c[g[0]]; }).map(function(g){
        return '<div><span class="dot" style="background:' + g[2] + '"></span>' + esc(t(g[1])) + ' <b class="num">' + nm(c[g[0]]) + '</b></div>'; }).join('');
}

function popDemoHtml(s){
  var x = siteFind(s.id) || s; if (!x.pilot) return '';
  var i = STATE.inss && STATE.inss[x.id], ins = i && !i.deleted && i.status && i.status !== 'مسودّة' ? i : null;
  var D = demoDef(demoStateOf(x));
  var tr = typeof trialForSite === 'function' && STATE.trials ? trialForSite(x.id) : null, row = tr && tr.how === 'linked' ? tr.row : null;
  var parts = ins && ins.parts ? Object.keys(ins.parts).reduce(function(a, c){ return a + (+ins.parts[c] || 0); }, 0) : 0;
  var revs = ins && typeof insRevs === 'function' ? insRevs(ins) : [];
  var kv = function(k, v){ return v ? '<div><span class="k">' + esc(t(k)) + '</span><span>' + v + '</span></div>' : ''; };
  return '<div id="popDemo" style="margin:10px 0 0;padding:8px 10px;border:1px solid ' + D[2] + ';border-radius:10px">'
    + '<div style="font-weight:700;margin:0 0 6px">' + esc(t('تركيب ديمو')) + ' <span class="pill" style="background:' + D[2] + '22;color:' + D[2] + '">' + esc(t(D[1])) + '</span></div>'
    + '<div class="pop-rows">'
    + kv('حالة التركيب', ins ? esc(t(ins.status)) + (ins.at ? ' · <span class="num">' + esc(dayKey(+ins.at)) + '</span>' : '') : esc(t(scopeOf(x) === 'react' ? 'تم التفعيل' : 'تم التركيب')))
    + kv('نفذه', ins && ins.by ? bdi(typeof dispName === 'function' ? dispName(ins.by) : ins.by) : '')
    + kv('عدد التجهيزات', ins ? nm(revs.length + 1) : '')
    + kv('القطع المركبة', parts ? nm(parts) : '')
    + kv('نتيجة التجربة', row && row.out ? esc(t(row.out)) : '')
    + kv('تاريخ التجربة', row && row.date ? '<span class="num">' + esc(row.date) + '</span>' : '')
    + kv('ملاحظة التجربة', row && row.note ? bdi(row.note) : '')
    + kv('التقرير', row && /^https:\/\//i.test(row.report || '') ? '<a href="' + esc(row.report) + '" target="_blank" rel="noopener">' + esc(t('فتح التقرير')) + '</a>' : '')
    + '</div></div>';
}
