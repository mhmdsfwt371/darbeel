PV.CAP_F = null;
PV.CAP_ALL = false;
PV.CAP_SHOW = 12;

function capSites(){ return (STATE.sites || []).filter(capScope); }

function capRecTxt(x){
  var c = typeof camNetOf === 'function' ? camNetOf(x) : null, k = typeof camKind === 'function' ? camKind(x) : '';
  var kind = k && typeof camKindLabel === 'function' ? camKindLabel(k) : '';
  var models = c && Array.isArray(c.cams) ? c.cams.map(function(m){ return String(m.model || ''); }).filter(Boolean) : [];
  return [kind, models.filter(function(m, i){ return models.indexOf(m) === i; }).join(' · ')].filter(Boolean).join(' — ');
}
function capStatusTxt(d){ return d === 'ok' ? 'اعتمدها قسم الكاميرات' : d === 'no' ? 'رفضها قسم الكاميرات' : 'بانتظار قرار قسم الكاميرات'; }

function capChecksTxt(o){
  return PV.CAP_KEYS.map(function(K){ var v = o && o[K[0]]; return t(K[1]) + ': ' + (v === 'ok' ? t(K[2]) : v === 'no' ? t(K[3]) : '—'); }).join(' · ');
}

function capPopHtml(s){
  if (!s || !capScope(s)) return '';
  var o = capOf(s.id) || {}, d = capDecision(s.id), me = capMay(), id = esc(s.id), F = PV.CAP_F && PV.CAP_F.id === s.id ? PV.CAP_F : null;
  var head = d === 'ok' ? '<span class="pill ok">✓ ' + esc(t('اعتمدها قسم الكاميرات')) + '</span>'
    : d === 'no' ? '<span class="pill bad">✕ ' + esc(t('رفضها قسم الكاميرات')) + '</span>'
    : '<span class="pill">' + esc(t('بانتظار قرار قسم الكاميرات')) + '</span>';
  var meta = (d || o.loc) && o.by ? '<span class="hint" style="margin:0">' + esc(dispName(o.by)) + (o.at ? ' · ' + esc(stepAgo(o.at)) : '') + '</span>' : '';
  var rows = !F && (o.loc || o.mdl || o.run) ? '<div style="margin:6px 0 0;font-size:13.5px;line-height:1.8">' + PV.CAP_KEYS.map(function(K){
      var v = o[K[0]];
      return '<div>' + (v === 'ok' ? '✓' : v === 'no' ? '✕' : '—') + ' ' + esc(t(K[1])) + ': <b>' + esc(v === 'ok' ? t(K[2]) : v === 'no' ? t(K[3]) : '—') + '</b>'
        + (K[0] === 'mdl' && v === 'no' && o.mdlTxt ? ' — ' + esc(t('الصحيح')) + ': ' + bdi(o.mdlTxt) : '') + '</div>'; }).join('') + '</div>' : '';
  var why = F ? '' : d === 'no' ? '<div style="margin:6px 0 0;font-size:13.5px"><b>' + esc(t(o.why || '')) + '</b>' + (o.note ? ' — ' + esc(o.note) : '') + '</div>'
    : (o.note ? '<div class="hint" style="margin:6px 0 0">' + esc(o.note) + '</div>' : '');
  var acts = '';
  if (me && F) acts = capFormHtml(s, F);
  else if (me) acts = '<div class="actions" style="margin:8px 0 0;gap:6px;flex-wrap:wrap">'
    + btn(d ? '✎ ' + t('عدل القرار') : '' + t('سجل الاعتماد'), d ? 'btn-secondary btn-sm' : 'btn-primary btn-sm', ' data-capedit="' + id + '"')
    + (d ? btn('↺ ' + t('تراجع عن القرار'), 'btn-quiet btn-sm', ' data-capundo="' + id + '"') : '') + '</div>';
  return '<div class="card" id="capCard" style="margin:8px 0;padding:10px 12px;border-inline-start:4px solid ' + PV.CAP_COL[d] + '">'
    + '<div class="hint" style="margin:0 0 6px;font-weight:700">' + esc(t('اعتماد قسم كاميرات الهيئة')) + '</div>'
    + '<div class="wt-row" style="gap:8px;flex-wrap:wrap;align-items:center">' + head + meta + '</div>' + rows + why + acts + '</div>';
}

function capFormHtml(s, F){
  var rec = capRecTxt(s);
  var grp = function(K){
    return '<div style="margin:8px 0 0"><div class="hint" style="margin:0 0 4px;font-weight:700">' + esc(t(K[1])) + '</div><div class="chips">'
      + ['ok', 'no'].map(function(v){ return '<button type="button" class="chip' + (F[K[0]] === v ? ' on' : '') + '" data-capk="' + K[0] + ':' + v + '">'
          + (v === 'ok' ? '✓ ' + esc(t(K[2])) : '✕ ' + esc(t(K[3]))) + '</button>'; }).join('') + '</div>'
      + (K[0] === 'mdl' ? (rec ? '<div class="hint" style="margin:4px 0 0">' + esc(t('المسجل في المنصة')) + ': ' + bdi(rec) + '</div>' : '')
          + (F.mdl === 'no' ? '<input id="capMdl" data-capin="mdlTxt" dir="auto" style="width:100%;margin-top:6px" placeholder="' + esc(t('النوع والطراز الصحيحان — إلزامي')) + '" value="' + esc(F.mdlTxt || '') + '">' : '') : '')
      + '</div>'; };
  return '<div style="margin:6px 0 0">' + PV.CAP_KEYS.map(grp).join('')
    + '<div style="margin:10px 0 0"><div class="hint" style="margin:0 0 4px;font-weight:700">' + esc(t('القرار')) + '</div><div class="chips">'
    +   '<button type="button" class="chip' + (F.d === 'ok' ? ' on' : '') + '" data-capd="ok">✓ ' + esc(t('اعتماد')) + '</button>'
    +   '<button type="button" class="chip' + (F.d === 'no' ? ' on' : '') + '" data-capd="no">✕ ' + esc(t('رفض')) + '</button></div>'
    +   (F.d === 'no' ? '<div class="chips" style="margin:6px 0 0">' + PV.CAP_WHY.map(function(w){ return '<button type="button" class="chip' + (F.why === w ? ' on' : '') + '" data-capwhy="' + esc(w) + '">' + esc(t(w)) + '</button>'; }).join('') + '</div>' : '')
    +   '<textarea id="capNote" data-capin="note" dir="auto" rows="2" style="width:100%;margin-top:6px" placeholder="' + esc(t(F.d === 'no' ? 'التعليق — إلزامي عند الرفض' : 'ملاحظة — اختيارية')) + '">' + esc(F.note || '') + '</textarea></div>'
    + '<div class="actions" style="margin:8px 0 0">' + btn('' + t('احفظ القرار'), 'btn-primary btn-sm', ' data-capsave="' + esc(s.id) + '"') + btn(t('إلغاء'), 'btn-quiet btn-sm', ' data-capcancel="1"') + '</div></div>';
}
function capStart(id){
  if (!capMay()){ toast(t('الاعتماد لقسم الكاميرات والمهندس ومدير المشروع')); return false; }
  if (!capInScope(id)){ toast(t('الاعتماد لكاميرات المتابعة')); return false; }
  var o = capOf(id) || {};
  PV.CAP_F = { id:id, loc:o.loc || '', mdl:o.mdl || '', run:o.run || '', mdlTxt:o.mdlTxt || '', d:o.d || '', why:o.why || '', note:o.note || '', dSet:o.d ? 1 : 0 };
  return true;
}

function capSet(k, v){
  var F = PV.CAP_F; if (!F) return false;
  if (k === 'd'){ F.d = v === 'no' ? 'no' : 'ok'; F.dSet = 1; if (F.d === 'ok') F.why = ''; else if (!F.why) F.why = capWhyOf(F); }
  else if (k === 'why'){ if (PV.CAP_WHY.indexOf(v) > -1) F.why = v; }
  else if (k === 'mdlTxt' || k === 'note'){ F[k] = String(v || ''); }
  else if (k === 'loc' || k === 'mdl' || k === 'run'){ F[k] = v === 'no' ? 'no' : 'ok'; }
  if (!F.dSet && F.loc && F.mdl && F.run){ F.d = capChecksOk(F) ? 'ok' : 'no'; F.why = F.d === 'no' ? capWhyOf(F) : ''; }
  return true;
}
function capWhyOf(F){ return F.loc === 'no' ? PV.CAP_WHY[0] : F.mdl === 'no' ? PV.CAP_WHY[1] : F.run === 'no' ? PV.CAP_WHY[2] : PV.CAP_WHY[3]; }
function capSave(id){
  if (!capMay()){ toast(t('الاعتماد لقسم الكاميرات والمهندس ومدير المشروع')); return false; }
  if (!capInScope(id)){ toast(t('الاعتماد لكاميرات المتابعة')); return false; }
  var F = PV.CAP_F && PV.CAP_F.id === id ? PV.CAP_F : null; if (!F) return false;
  if (!F.loc || !F.mdl || !F.run){ toast(t('أجب عن البنود الثلاثة أولا')); return false; }
  var mdlTxt = String(F.mdlTxt || '').trim(), note = String(F.note || '').trim();
  if (F.mdl === 'no' && !mdlTxt){ toast(t('اكتب النوع والطراز الصحيحين')); return false; }
  if (F.d !== 'ok' && F.d !== 'no'){ toast(t('اختر القرار: اعتماد أو رفض')); return false; }
  if (F.d === 'no' && (!F.why || !note)){ toast(t('اكتب سبب الرفض والتعليق')); return false; }
  capWrite(id, { loc:F.loc, mdl:F.mdl, mdlTxt:F.mdl === 'no' ? mdlTxt : '', run:F.run, d:F.d, why:F.d === 'no' ? F.why : '', note:note, by:STATE.meta.name || '', at:Date.now() });
  PV.CAP_F = null;
  toast(t(F.d === 'ok' ? 'اعتمدت الكاميرا' : 'رفضت الكاميرا — يصل المهندس إشعار'));
  render(1); return true;
}

function capWrite(id, v){
  STATE.camap = STATE.camap || {}; STATE.camap[id] = v; if (DB.memo) DB.memo.life = null;
  if (typeof statBump === 'function') statBump();
  var patch = {}; patch[id] = v;
  var pend = capPending(); Object.keys(pend).forEach(function(k){ if (!patch[k]) patch[k] = pend[k]; });
  CORE.set('cfg', 'camappr', { m:patch, at:Date.now() });
  if (typeof FB === 'undefined' || !FB.ready || !FB.db || (typeof navigator !== 'undefined' && navigator.onLine === false)) toast(t('حُفظ على الجهاز — يُرفَع حين يعود الاتصال'));
  logEvent((v.d === 'ok' ? 'اعتماد قسم الكاميرات' : v.d === 'no' ? 'رفض قسم الكاميرات' : 'تراجع عن قرار قسم الكاميرات') + ' — ' + id + (v.why ? ' · ' + v.why : '') + (v.note ? ' · ' + String(v.note).slice(0, 80) : ''), id);
  if (typeof mapPaint === 'function'){ try { mapPaint(); } catch (e){ LS_ERR = e; } }
  return true;
}

function capUndo(id){
  if (!capMay()){ toast(t('الاعتماد لقسم الكاميرات والمهندس ومدير المشروع')); return false; }
  var o = capOf(id); if (!o || !o.d) return false;
  capWrite(id, Object.assign({}, o, { d:'', why:'', by:STATE.meta.name || '', at:Date.now() }));
  PV.CAP_F = null; toast(t('ألغي القرار — الكاميرا بانتظار القرار')); render(1); return true;
}

PV.CAP_LISTS = [
  ['all',  'كل الكاميرات',              function(){ return true; }, ''],
  ['ok',   'معتمدة',                    function(x){ return capDecision(x.id) === 'ok'; }, '#22C55E'],
  ['no',   'مرفوضة',                    function(x){ return capDecision(x.id) === 'no'; }, '#BE123C'],
  ['wait', 'بانتظار اعتماد قسم الكاميرات', function(x){ return lifeOf(x) === 'camwait'; }, '#06B6D4'],
  ['left', 'بلا قرار',                  function(x){ return !capDecision(x.id); }, ''],
  ['loc',  'الموقع غير صحيح',           function(x){ return (capOf(x.id) || {}).loc === 'no'; }, ''],
  ['mdl',  'النوع أو الطراز غير مطابق', function(x){ return (capOf(x.id) || {}).mdl === 'no'; }, ''],
  ['run',  'لا تعمل',                   function(x){ return (capOf(x.id) || {}).run === 'no'; }, '']
];
function capReg(){

  var head = ['النقطة', 'الاسم', 'القطاع', 'النوع', 'البنود', 'السبب والتعليق', 'من سجل القرار', 'يوم القرار', 'القرار'];
  var row = function(x){ var o = capOf(x.id) || {}, d = capDecision(x.id), c = taxOf(x);
    return [x.id, String(x.name || ''), t(x.zone || c.g), t(c.t), (o.loc || o.mdl || o.run) ? capChecksTxt(o) : '',
            [o.why ? t(o.why) : '', o.mdl === 'no' && o.mdlTxt ? t('الصحيح') + ': ' + o.mdlTxt : '', o.note || ''].filter(Boolean).join(' — '),
            o.by && (d || o.loc) ? dispName(o.by) : '', o.at && (d || o.loc) ? dayKey(+o.at) : '', t(capStatusTxt(d))]; };
  PV.CAP_LISTS.forEach(function(L){
    MFU.lists['cap|' + L[0]] = { title:t('اعتماد الكاميرات') + ' — ' + t(L[1]),
      base:function(){ var S = capSites(); return { n:S.length, name:t(PV.CAP_GROUP), zones:svZoneTot(S) }; },
      head:head, rows:function(){ return capSites().filter(L[2]).map(row); } };
  });
}

function capManualLinks(){
  if (!(roleOnly() || may('settings'))) return '';
  return '<div class="actions" style="margin:0 0 10px;gap:8px;flex-wrap:wrap" id="camManual">'
    + '<button type="button" class="btn btn-secondary btn-sm" data-guidedoc="role:' + (ROLES.c_mcam ? 'c_mcam' : ROLE) + '">\u2B07 ' + esc(t('دليل الاستخدام')) + ' — ' + esc(t('وورد')) + '</button></div>';
}
function capDash(){
  capReg();
  var C = capSites();
  if (!C.length) return alertBox('info', 'لا كاميرات متابعة في السجل.');
  var n = {}; PV.CAP_LISTS.forEach(function(L){ n[L[0]] = C.filter(L[2]).length; });
  var tile = function(L, sub){
    return '<div class="mfu-kpi" data-svlist="cap|' + L[0] + '" role="button" tabindex="0" style="cursor:pointer" title="' + esc(t('اضغط للقائمة والتصدير')) + '">'
      + '<div class="mfu-kpi-l">' + esc(t(L[1])) + ' ›</div><div class="mfu-kpi-v"' + (L[3] ? ' style="color:' + L[3] + '"' : '') + '>' + nm(n[L[0]]) + '</div>'
      + (sub ? '<div class="hint" style="margin:2px 0 0">' + sub + '</div>' : '') + '</div>'; };
  var of = esc(t('من')) + ' ' + nm(n.all);
  var Z = {}; C.forEach(function(x){ var g = taxOf(x).t, z = Z[g] = Z[g] || { all:0, ok:0, no:0, left:0 }; z.all++; z[capDecision(x.id) || 'left']++; });
  var zk = Object.keys(Z).sort(function(a, b){ return Z[b].all - Z[a].all; });
  var D = C.filter(function(x){ var o = capOf(x.id); return o && (o.d || o.loc); })
    .sort(function(a, b){ return (+((capOf(b.id) || {}).at) || 0) - (+((capOf(a.id) || {}).at) || 0); });
  var W = C.filter(PV.CAP_LISTS[3][2]).sort(function(a, b){ return String(a.name || a.id).localeCompare(String(b.name || b.id), 'ar', { numeric:true }); });
  var all = PV.CAP_ALL, cut = function(L){ return all ? L : L.slice(0, PV.CAP_SHOW); };
  var more = function(L){ return L.length > PV.CAP_SHOW ? '<div class="actions" style="margin:8px 0 0">' + btn(all ? t('اعرض أقل') : t('اعرض الكل') + ' (' + nm(L.length) + ')', 'btn-quiet btn-sm', ' data-capall="1"') + '</div>' : ''; };
  var mark = function(v){ return v === 'ok' ? '✓' : v === 'no' ? '✕' : '—'; };
  return capManualLinks()
    + '<div class="mfu-kpis" id="capKpis">'
      + tile(PV.CAP_LISTS[0], esc(t('كاميرات المتابعة في السجل')))
      + tile(PV.CAP_LISTS[1], of) + tile(PV.CAP_LISTS[2], of) + tile(PV.CAP_LISTS[3], esc(t('اعتمد المهندس مسحها')))
      + tile(PV.CAP_LISTS[4], of) + tile(PV.CAP_LISTS[5], esc(t('من البنود'))) + tile(PV.CAP_LISTS[6], esc(t('من البنود'))) + tile(PV.CAP_LISTS[7], esc(t('من البنود')))
    + '</div>'
    + (W.length ? card('⏳ ' + t('بانتظار اعتماد قسم الكاميرات') + ' — ' + nm(W.length),
        '<p class="hint" style="margin:0 0 8px">' + esc(t(capMay() ? 'اضغط الكاميرا لتفتح بطاقتها على الخريطة وتسجل قرارها.' : 'اضغط الكاميرا لتفتح بطاقتها على الخريطة.')) + '</p>'
        + '<div class="chips" id="capWait">' + cut(W).map(function(x){ return btn(siteKey(x) + ' · ' + String(x.name || '').slice(0, 30), 'chip', ' data-fly="' + esc(x.id) + '"'); }).join('') + '</div>' + more(W)) : '')
    + card(t('الاعتماد حسب الفئة'), table(['الفئة', 'العدد', 'معتمدة', 'مرفوضة', 'بلا قرار'],
        zk.map(function(g){ var z = Z[g]; return [esc(t(g)), N(z.all), N(z.ok), N(z.no), N(z.left)]; })))
    + card('' + t('قرارات قسم الكاميرات') + ' — ' + nm(D.length),
        D.length ? table(['الكاميرا', 'الموقع · النوع · التشغيل', 'القرار', 'التعليق', 'بواسطة'], cut(D).map(function(x){ var o = capOf(x.id) || {}, d = capDecision(x.id);
            return [siteIdHtml(x) + ' ' + bdi(x.name || ''), '<span class="num">' + mark(o.loc) + ' · ' + mark(o.mdl) + ' · ' + mark(o.run) + '</span>',
                    d ? pill(t(d === 'ok' ? 'معتمدة' : 'مرفوضة'), d === 'ok' ? 'ok' : 'off') : '<span class="hint" style="margin:0">' + esc(t('بلا قرار')) + '</span>',
                    esc([o.why ? t(o.why) : '', o.mdl === 'no' && o.mdlTxt ? t('الصحيح') + ': ' + o.mdlTxt : '', o.note || ''].filter(Boolean).join(' — ')) || '—',
                    esc(dispName(o.by || '')) + (o.at ? ' <span class="num hint" style="margin:0">' + esc(dayKey(+o.at)) + '</span>' : '')]; })) + more(D)
          : '<p class="hint" style="margin:0">' + esc(t('لم يسجل قرار بعد. يسجل من بطاقة الكاميرا على الخريطة.')) + '</p>');
}
