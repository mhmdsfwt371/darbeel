PV.HRM_MAX = 12;
function hrmIs(x){ return !!x && x.type === 'باب مسرح'; }
function hrmRec(x){ var r = x ? (STATE.recs || {})[x.id] : null; return r && !r.deleted ? r : null; }
function hrmEnt(x){ var r = hrmRec(x); return r ? String(r.hrm_ent || '').replace(/\s+/g, ' ').trim() : ''; }

function hrmN(x){ var r = hrmRec(x), v = r && +r.hrm_n > 0 ? r.hrm_n : (x && x.hrm_n), n = Math.floor(+v || 0); return n > 0 ? Math.min(n, PV.HRM_MAX) : 0; }

function hrmDims(x){
  var r = hrmRec(x), out = []; if (!r) return out;
  for (var i = 1; i <= hrmN(x); i++) out.push({ i:i, l:+r['hrm_l' + i] || 0, w:+r['hrm_w' + i] || 0, h:+r['hrm_h' + i] || 0 });
  return out;
}
function hrmDimsTxt(x){
  return hrmDims(x).map(function(d){ return t('مدخل') + ' ' + nm(d.i) + ': ' + [d.l, d.w, d.h].map(function(v){ return v ? nm(v) : '—'; }).join(' × '); }).join(' · ');
}
function hrmSites(L){ return (L || STATE.sites || []).filter(hrmIs); }

function hrmFormCard(){
  var n = Math.min(PV.HRM_MAX, Math.max(0, Math.floor(+FORM.hrm_n || 0))), rows = '';
  for (var i = 1; i <= n; i++) rows += '<div style="grid-column:1/-1;font-weight:700;margin:6px 0 0">' + esc(t('مدخل')) + ' ' + nm(i) + '</div>'
    + svNum('hrm_l' + i, 'الطول (متر)') + svNum('hrm_w' + i, 'العرض (متر)') + svNum('hrm_h' + i, 'الارتفاع (متر)');
  return card('بيانات باب المسرح',
      '<div class="grid cols-2">'
      + svTxt('hrm_ent', 'الجهة المسؤولة عن الباب', 'اختياري — اسم الجهة التي يتبعها الباب كما تعرفه في الموقع، ويضاف متى عرف')
      + '<div class="field"><label>' + esc(t('عدد المداخل')) + '</label><input type="number" min="1" max="' + PV.HRM_MAX + '" step="1" inputmode="numeric" data-form="hrm_n" value="' + esc(FORM.hrm_n == null ? '' : FORM.hrm_n) + '">'
      +   '<p class="hint">' + esc(t('كل مدخل تغطيه منظومة قراءة — اكتب العدد فتظهر مقاسات كل مدخل')) + '</p></div>'
      + rows
      + svSel('fit','هل الموقع مناسب للتركيب؟', PV.SV_FIT)
      + '</div>');
}

function hrmFormNeed(){
  var need = [], n = Math.min(PV.HRM_MAX, Math.max(0, Math.floor(+FORM.hrm_n || 0))), ok = n > 0;
  if (!n) need.push('عدد المداخل');
  for (var i = 1; i <= n; i++) if (!cfgN(FORM['hrm_l' + i]) || !cfgN(FORM['hrm_w' + i]) || !cfgN(FORM['hrm_h' + i])) ok = false;
  if (n && !ok) need.push('مقاسات كل مدخل: الطول والعرض والارتفاع');
  return need;
}
