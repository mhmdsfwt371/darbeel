/* Field questions written for a project: shown on the survey and install forms, required where the project says so, kept with the visit, and read back in reviews and exports. */
function qAns(){ return FORM.q && typeof FORM.q === 'object' ? FORM.q : (FORM.q = {}); }
function qOf(s, st){ return s ? prjQs(s.type).filter(function(q){ return (q.st || 'sv') === st; }) : []; }
function qField(q){
  var a = qAns()[q.k], h, req = q.req ? ' <span class="req">*</span>' : '', u = qUnit(q);
  if (q.kind === 'pick' || q.kind === 'multi') h = '<div class="chips">' + (q.o || []).map(function(o){ var on = Array.isArray(a) ? a.indexOf(o) > -1 : a === o; return '<button type="button" class="chip' + (on ? ' on' : '') + '" aria-pressed="' + on + '" data-qpick="' + esc(q.k) + '|' + esc(o) + '">' + esc(t(o)) + '</button>'; }).join('') + '</div>';
  else if (q.kind === 'num') h = '<input type="number" step="any" inputmode="' + (q.u === 'dBm' || q.u === 'temp' ? 'text' : 'decimal') + '" data-q="' + esc(q.k) + '" value="' + esc(a == null ? '' : a) + '">';
  else h = '<input type="text" dir="auto" data-q="' + esc(q.k) + '" value="' + esc(a == null ? '' : a) + '">';
  return '<div class="field" data-need="q_' + esc(q.k) + '"><label>' + esc(t(q.l)) + (u ? ' (' + esc(t(u)) + ')' : '') + req + '</label>' + h + '</div>';
}
function qHtml(s, st){ return qOf(s, st).map(qField).join(''); }
function qNeed(s, st){ var a = qAns(); return qOf(s, st).filter(function(q){ var v = a[q.k]; return q.req && (v === '' || v == null || (Array.isArray(v) && !v.length)); }).map(function(q){ return ['q_' + q.k, q.l]; }); }
/* Only the answers of this form, numbers as numbers. */
function qTake(s, st, was){ var a = qAns(), o = Object.assign({}, was || {}); qOf(s, st).forEach(function(q){ var v = a[q.k]; if (v === '' || v == null) delete o[q.k]; else o[q.k] = q.kind === 'num' ? cfgN(v) : v; }); return o; }
function qFacts(r){ return !r || !r.q ? [] : Object.keys(r.q).map(function(k){ var q = prjQ(k); return q ? [q.l, qShow(q, r.q[k])] : null; }).filter(function(x){ return x && x[1] !== ''; }); }
function qSet(k, v){ qAns()[k] = v; if (typeof SVD === 'object'){ SVD.dirty = true; svDraftSoon(); } if (typeof formBar === 'function') formBar(); }
/* The survey of a point in a project made from a template: arrival, photos, the project's own questions, what is in the way, and the kit those answers lead to. */
function qSurvey(s, on, chal){
  var K = Object.keys(qTake(s, 'sv')).length ? prjKit(s, { q:qTake(s, 'sv') }) : null;
  return '<section class="card"><div class="card-body">' + qHtml(s, 'sv') + fcChips('fit', 'هل الموقع مناسب للتركيب؟', PV.SV_FIT, 1)
    + '<div class="field" data-need="chals"><label>' + esc(t('تحديات التركيب')) + ' <span class="req">*</span></label><div class="chips">' + chalNames().map(function(c){ return '<button type="button" class="chip' + (FORM.chals.indexOf(c) > -1 ? ' on' : '') + '" data-chal="' + esc(c) + '">' + esc(t(c)) + '</button>'; }).join('') + '</div></div>'
    + (chal ? '<div class="field" data-need="chal_note"><label>' + esc(t('وصف التحدي بالتفصيل')) + (FORM.chals.indexOf(chalOther()) > -1 ? ' <span class="req">*</span>' : '') + '</label><textarea data-form="chal_note" rows="2">' + esc(FORM.chal_note || '') + '</textarea></div>' : '')
    + '<div class="field"><label>' + esc(t('ملاحظة')) + '</label><textarea data-form="note" rows="2">' + esc(FORM.note) + '</textarea></div></div></section>'
    + '<div id="qKit">' + qKitHtml(K) + '</div>' + fmFold('sv', 'صور أخرى', photoCard(['power', 'مصدر الكهرباء', 0], ['chal', 'التحدي', 0]));
}
function qKitHtml(K){ return K && Object.keys(K).length ? '<section class="hm-list"><h3><span>' + esc(t('أجهزة النقطة')) + '</span></h3><div class="pj-kit">' + Object.keys(K).map(function(c){ return '<span>' + esc(t(itemName(c))) + ' <b class="num">\u00d7' + nm(K[c]) + '</b></span>'; }).join('') + '</div></section>' : ''; }
function qKitLive(){ var b = document.getElementById('qKit'), s = formSite(); if (b && s){ var h = qKitHtml(prjKit(s, { q:qTake(s, 'sv') })); if (b.innerHTML !== h){ b.innerHTML = h; if (typeof i18nDomPass === 'function') i18nDomPass(b); } } }
if (typeof document === 'object' && document.addEventListener){
  document.addEventListener('click', function(e){ var x = e.target.closest ? e.target.closest('[data-qpick]') : null; if (!x) return; var v = x.getAttribute('data-qpick').split('|'), q = prjQ(v[0]), a = qAns(), k = v[0];
    if (q && q.kind === 'multi'){ var L = Array.isArray(a[k]) ? a[k].slice() : [], i = L.indexOf(v[1]); if (i > -1) L.splice(i, 1); else L.push(v[1]); qSet(k, L); } else qSet(k, a[k] === v[1] ? '' : v[1]);
    Array.prototype.forEach.call(x.parentNode.children, function(b){ var o = b.getAttribute('data-qpick').slice(k.length + 1), on = Array.isArray(a[k]) ? a[k].indexOf(o) > -1 : a[k] === o; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); }); qKitLive(); });
  document.addEventListener('input', function(e){ var el = e.target; if (el && el.hasAttribute && el.hasAttribute('data-q')){ qSet(el.getAttribute('data-q'), el.value); qKitLive(); } });
}
/* What the survey counted, question by question: totals for numbers and shares for choices. */
function qTotals(){
  var R = Object.keys(STATE.recs || {}).map(function(id){ return STATE.recs[id]; }).filter(function(r){ return r && r.q; }), out = '';
  (PV.PRJ.qs || []).filter(function(q){ return (q.st || 'sv') === 'sv'; }).forEach(function(q){
    var A = R.map(function(r){ return r.q[q.k]; }).filter(function(v){ return v !== '' && v != null; }); if (!A.length) return;
    if (q.kind === 'num'){ var N1 = A.map(Number).filter(isFinite), s = N1.reduce(function(a, b){ return a + b; }, 0), f = function(v){ return '<b class="num">' + esc(qShow(q, Math.round(v * 10) / 10)) + '</b>'; };
      out += card(t(q.l), '<div class="mfu-kpis">' + [['المتوسط', s / N1.length], ['الأقل', Math.min.apply(null, N1)], ['الأكبر', Math.max.apply(null, N1)]].concat(/^(area|len|)$/.test(q.u || '') ? [['المجموع', s]] : []).map(function(x){ return '<div class="mfu-kpi"><div class="mfu-kpi-l">' + esc(t(x[0])) + '</div><div class="mfu-kpi-v">' + f(x[1]) + '</div></div>'; }).join('') + '</div>'); return; }
    var C = {}; A.forEach(function(v){ [].concat(v).forEach(function(k){ C[k] = (C[k] || 0) + 1; }); });
    if (Object.keys(C).length > 12) return;
    out += card(t(q.l), Object.keys(C).sort(function(a, b){ return C[b] - C[a]; }).map(function(k){ var p = Math.round(C[k] / A.length * 100); return '<div class="ev-bar"><span>' + esc(t(k)) + '</span><i><b style="width:' + p + '%"></b></i><em class="num">' + nm(C[k]) + ' \u00b7 ' + nm(p) + '\u066A</em></div>'; }).join(''));
  });
  return out ? '<div class="grid cols-2" style="align-items:start">' + out + '</div>' : card('', '<p class="hint" style="margin:0">' + esc(t('لا زيارات مسجّلة بعد')) + '</p>');
}
