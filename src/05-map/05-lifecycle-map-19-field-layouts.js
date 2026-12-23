function iotFieldLoad(){
  if (iotFieldLoad.d || iotFieldLoad.busy || typeof fetch !== 'function') return Promise.resolve(iotFieldLoad.d || null);
  iotFieldLoad.busy = true;
  return fetch('layers/iot-field-2027.json').then(function(r){ return r.ok ? r.json() : null; })
    .then(function(d){ iotFieldLoad.busy = false; iotFieldLoad.d = d || { camps:{} }; if (typeof tentPaint === 'function'){ tentPaint.cache = {}; tentPaint(); } if (typeof dtwPaint === 'function') dtwPaint(); if (IOT.edit) render(1); return iotFieldLoad.d; })
    .catch(function(e){ iotFieldLoad.busy = false; LS_ERR = e; return null; });
}
function iotFieldOf(id){ var d = iotFieldLoad.d; return (d && d.camps && d.camps[id]) || null; }

function iotFieldGate(id){ var F = iotFieldOf(id); return F && F.gate && F.gate.at ? [+F.gate.at[0], +F.gate.at[1]] : null; }
function iotFieldEntrances(id){ var F = iotFieldOf(id); return (F && F.entrances || []).filter(function(e){ return e && e.at; }); }
function iotFieldCount(F){ var n = 0; (F && F.spots || []).forEach(function(s){ n += (s.dev || []).length; }); return n; }

function iotFieldApply(){
  var E = IOT.edit, F = E && iotFieldOf(E.id); if (!F) return false;
  var S = [], M = [], k = 0;
  (F.spots || []).slice().sort(function(a, b){ return a.n - b.n; }).forEach(function(sp){
    (sp.dev || []).forEach(function(dv){
      k++; S.push([+dv.at[0], +dv.at[1]]);
      M.push({ id:E.id + '-S' + iotPad(k), status:'مُركّب', model:dv.model || '', tag:dv.tag || '', note:t('الموقع') + ' ' + sp.n, field:1 });
    });
  });
  if (!S.length) return false;
  E.sensors = S; E.sm = M; E.sel = null; E.fieldAt = Date.now();

  if (F.gate && F.gate.at){ E.gw = [+F.gate.at[0], +F.gate.at[1]]; E.gm[0] = Object.assign({}, E.gm[0] || {}, { status:'مُركّب', note:t(F.gate.box || ''), field:1 }); }
  iotPaint(); render(1);
  toast(t('وُضعت الأجهزة الفعلية في المحرّر — راجعها ثم اضغط «احفظ»'));
  return true;
}

function iotFieldBanner(E){
  if (!E) return '';
  var F = iotFieldOf(E.id); if (!F){ iotFieldLoad(); return ''; }
  var gwOff = F.gate && F.gate.at && E.gw && iotM(E.gw, F.gate.at) > 1.5;
  if (E.sm.some(function(m){ return m && m.field; }) && !gwOff) return '';
  return '<div class="hint" style="margin:6px 0;padding:8px 10px;border:1px dashed var(--line);border-radius:10px">\u{1F4CD} '
    + esc(t('مواقع الأجهزة الفعلية من الميدان متاحة')) + ': <b class="num">' + nm(iotFieldCount(F)) + '</b> ' + esc(t('جهازًا في')) + ' <b class="num">' + nm((F.spots || []).length) + '</b> ' + esc(t('مواقع'))
    + '<br><span style="opacity:.85">' + esc(t(F.src || '')) + '</span>'
    + '<div class="actions" style="margin-top:6px">' + btn('\u2714 ' + t('طبّق المواقع الفعلية'), 'btn-secondary btn-sm', ' data-iotfield="1"') + '</div></div>';
}
