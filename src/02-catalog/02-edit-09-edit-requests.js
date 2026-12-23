/* Data-correction requests from the field (fixreqs) and their review. */
var GED = null;
var GED_REG = {
  rk:  { t:'خطر',           del:'rkdel',  list:function(){ return risksList(); },  key:'id',  save:function(){ riskSave(); }, may:'settings',

         f:[['t','الخطر'], ['ctx','الوضع الآن'], ['p','الاحتمال (١–٥)','n'], ['i','الأثر (١–٥)','n'], ['plan','الإجراء'], ['own','المسؤول'], ['due','الموعد','d'], ['ref','المرجع'], ['cat','الفئة'], ['resp','الاستجابة']] },
  ls:  { t:'درس مستفاد',     del:'lsdel',  list:function(){ return lessList(); },   key:'#',   save:function(){ lessSave(); }, may:'settings',
         f:[['p','المرحلة'], ['w','ما وقع'], ['a','ما نفعله بعده']] },
  es:  { t:'قاعدة تصعيد',    del:'esdel',  list:function(){ return escList(); },    key:'#',   save:function(){ escSave(); }, may:'settings',
         f:[['w','الحالة'], ['days','بعد كم يوم','n'], ['who','المسؤول'], ['to','يُصعَّد إلى'], ['act','الإجراء']] },
  rc:  { t:'نشاط في المصفوفة', del:'rcdel', list:function(){ return raciList(); },   key:'#',   save:function(){ raciSave(); }, may:'settings',
         f:[['a','النشاط'], ['R','المنفّذ'], ['A','المحاسَب'], ['C','المستشار'], ['I','المُبلَّغ']] },
  jb:  { t:'وظيفة',          del:'jbdel',  list:function(){ return jobsList(); },   key:'id',  save:function(){ jobSave(); }, may:'users',
         f:[['n','اسم الوظيفة'], ['d','الوصف']] },
  vk:  { t:'نوع سيارة',      del:'vkdel',  list:function(){ return vehKinds(); },   key:'id',  save:function(){ vehKindSave(); }, may:'settings',
         f:[['n','اسم النوع'], ['d','الوصف'], ['cap','السعة','n']] },
  ty:  { t:'نوع نقطة',       del:'tydel',  list:function(){ return typesList(); },  key:'@',   save:function(){ typesSave(); }, may:'settings',
         f:[['l','الاسم المعروض'], ['i','الرمز'], ['c','اللون']] },
  vh:  { t:'سيارة',          del:'vhdel',  list:function(){ return STATE.vehicles || {}; }, key:'@', save:function(id, x){ vehSave(x); }, may:'fleet',
         f:[['plate','رقم اللوحة'], ['model','الموديل'], ['year','سنة الصنع'], ['lic','رقم الرخصة'], ['licExp','انتهاء الرخصة'], ['insExp','انتهاء التأمين'], ['own','الملكية'], ['cost','التكلفة الشهرية','n'], ['note','ملاحظة']] },
  sh:  { t:'شحنة',           del:'shdel',  list:function(){ return STATE.ships || {}; },    key:'@', save:function(id, x){ shipSave(x); }, may:'inventory',
         f:[['ref','رقم الشحنة'], ['item','الصنف'], ['qty','الكمية','n'], ['sup','المورّد'], ['sent','تاريخ الإرسال'], ['eta','الوصول المتوقع']] },
  bn:  { t:'نقاط زيادة',     del:'bndel',  list:function(){ return STATE.bonus || {}; },    key:'@', save:function(id, x){ CORE.set('bonus', id, x); statBump(); }, may:'approve',
         f:[['tech','الفني'], ['pts','النقاط','n'], ['note','السبب']] },
  it:  { t:'صنف',            del:'itdel',  list:function(){ return itemsList(); },  key:'code', save:function(id, x){ itemSave(); cfgSet('itPts', id, +x.pts || 0); cfgSet('itPrice', id, +x.price || 0); }, may:'settings',
         f:[['name','اسم الصنف'], ['pts','النقاط','n'], ['price','السعر','n']] }
};

GED_REG.tr = { t:'تجربة', del:'trdel', list:function(){ return trialRows(); }, key:'id', save:function(){ trialSave(); }, may:'settings',
  f:[['n','اسم التجربة'], ['date','التاريخ'], ['hours','الساعات','n'], ['rep','رابط التقرير']] };
GED_REG.hse = { t:'حادث سلامة', del:'hsedel', list:function(){ return HSE.incidents; }, key:'#', may:'approve',
  save:function(id, x){ CORE.dirty('hse', 'INC-' + (HSE.incidents.length - (+id)), x); if (typeof hseRecount === 'function') hseRecount(); },
  f:[['why','الوصف والإجراء'], ['kind','النوع'], ['site','النقطة'], ['lost','أيام ضائعة','n']] };
GED_REG.depmem = { t:'عضو فريق', del:'depmemrm', list:function(){ var tm = teamOf(CTEAM_CUR); return tm ? tm.members : []; }, key:'#', may:'users',
  save:function(){ var tm = teamOf(CTEAM_CUR); if (tm) CORE.dirty('teams', tm.id, tm); },
  f:[['role','الدور في الفريق'], ['share','الحصة ٪','n']] };
GED_REG.tk = { t:'فني', del:'tkdel', list:function(){ return techsList(true); }, key:'n', may:'users', req:false,
  save:function(id, x){ var u = STATE.users && STATE.users[x.u]; if (!u) return; u.ph = x.ph; u.sup = x.sup; u.dept = x.dept; CORE.set('users', x.u, u); },
  f:[['ph','الجوال'], ['sup','المشرف'], ['dept','القسم']] };
GED_REG.depteam = { t:'فريق فرعي', del:'depteamdel', list:function(){ return TEAMS; }, key:'id', may:'users',
  save:function(id, x){ CORE.dirty('teams', id, x); }, f:[['n','اسم الفريق الفرعي']] };
GED_REG.role = { t:'دور', del:'roledel', list:function(){ return (CFG.roles && CFG.roles.r) || {}; }, key:'@', may:'roles',
  save:function(){ CFG.roles.v = (CFG.roles.v || 0) + 1; CFG.roles.at = Date.now(); CORE.set('cfg', 'roles', CFG.roles); },
  f:[['n','اسم الدور']] };

GED_REG.sup = { t:'مورّد', del:'suprm', list:function(){ return supList(); }, key:'=', save:function(){ CORE.set('cfg', 'sups', supList().slice()); }, may:'money', f:[['=','الاسم']] };
GED_REG.cat = { t:'فئة مشتريات', del:'catrm', list:function(){ return catList(); }, key:'=', save:function(){ CORE.set('cfg', 'cats', catList().slice()); }, may:'money', f:[['=','الاسم']] };

function gedPerm(R){ return typeof may === 'function' && (may(R.may) || may('settings')); }

function gedFind(k, id){
  var R = GED_REG[k]; if (!R) return null; var L = R.list(); if (!L) return null;
  if (R.key === '#'){ var i = +id; return L[i] ? { x:L[i], i:i } : null; }
  if (R.key === '@') return L[id] ? { x:L[id], i:id } : null;
  if (R.key === '='){ var j = L.indexOf(id); return j > -1 ? { x:L[j], i:j } : null; }
  for (var n = 0; n < L.length; n++) if (L[n] && String(L[n][R.key]) === String(id)) return { x:L[n], i:n };
  return null;
}

function gedInject(){
  Object.keys(GED_REG).forEach(function(k){
    var R = GED_REG[k]; if (!gedPerm(R)) return;
    document.querySelectorAll('[data-' + R.del + ']').forEach(function(b){
      if (b.previousElementSibling && b.previousElementSibling.hasAttribute('data-ged')) return;
      var e = document.createElement('button'); e.type = 'button'; e.className = 'btn btn-quiet btn-sm'; e.setAttribute('data-ged', k + '|' + b.getAttribute('data-' + R.del));
      e.textContent = '\u270E ' + t('تعديل'); e.style.marginInlineEnd = '4px'; b.parentNode.insertBefore(e, b);
    });
  });
}
function gedHtml(){
  if (!GED) return '';
  var R = GED_REG[GED.k], F = gedFind(GED.k, GED.id); if (!R || !F){ GED = null; return ''; }
  var val = function(f){ return f[0] === '=' ? F.x : (F.x[f[0]] == null ? '' : F.x[f[0]]); };
  return '<div class="pop" id="gedPop" style="width:min(460px,94vw)"><div class="pop-head"><div><h3>\u270E ' + esc(t('تعديل')) + ' — ' + esc(t(R.t)) + '</h3></div>'
    + '<button type="button" class="btn btn-quiet btn-sm" data-gedx="0" aria-label="' + esc(t('إغلاق')) + '">\u2715</button></div>'
    + '<div class="pop-body">' + R.f.map(function(f, n){ return '<div class="field"><label class="mini">' + esc(t(f[1])) + '</label><input id="gedF' + n + '" dir="auto"' + (f[2] === 'n' ? ' type="number"' : (f[2] === 'd' ? ' type="date"' : '')) + ' value="' + esc(val(f)) + '"></div>'; }).join('') + '</div>'
    + '<div class="pop-foot actions"><button type="button" class="btn btn-primary btn-sm" data-gedsave="1">' + esc(t('احفظ')) + '</button>'
    + '<button type="button" class="btn btn-quiet btn-sm" data-gedx="0">' + esc(t('إلغاء')) + '</button></div></div>';
}

PV.GDEL_REG = {
  ncr: { t:'بلاغ عدم مطابقة', anchor:'ncrok', may:'approve', run:function(i){ var x = NCRS[+i]; if (!x) return ''; x.st = 'ملغى'; x.cancelBy = STATE.meta.name || ''; x.cancelAt = Date.now(); CORE.dirty('ncr', 'NCR-' + (+i + 1), x); return x.cat || ('NCR-' + (+i + 1)); } },
  ipc: { t:'مستخلص', anchor:'ipcok', may:'money', run:function(i){ var x = IPCS[+i]; if (!x || x.st !== 'مقدَّم') return ''; x.st = 'ملغى'; x.cancelBy = STATE.meta.name || ''; x.cancelAt = Date.now(); CORE.dirty('ipc', 'IPC-' + (+i + 1), x); return x.period || ('IPC-' + (+i + 1)); } },
  chg: { t:'طلب تغيير', anchor:'chgok', may:'approve', run:function(i){ var x = CHANGES[+i]; if (!x || x.st !== 'مقدَّم') return ''; x.st = 'ملغى'; x.cancelBy = STATE.meta.name || ''; x.cancelAt = Date.now(); CORE.dirty('changes', 'CR-' + (+i + 1), x); return x.kind || ('CR-' + (+i + 1)); } },

  mv:  { t:'حركة مخزون', anchor:'mvdel', direct:true, may:'inventory', run:function(id){ var L = STATE.moves || [], i = -1; L.forEach(function(m, k){ if (m && m.id === id) i = k; });
         if (i < 0) return ''; var m = L[i]; if (m.kind === 'استهلاك' || Date.now() - (+m.at || 0) >= 864e5) return ''; L.splice(i, 1); CORE.set('moves', id, null); return m.kind + ' · ' + m.item + ' × ' + m.qty; } },
  va:  { t:'إسناد سيارة', anchor:'vaend', may:'fleet', run:function(id){ var a = (STATE.vehAsn || {})[id]; if (!a) return ''; delete STATE.vehAsn[id]; CORE.set('vehAsn', id, null); return a.to || a.who || id; } }
};
function gdelInject(){
  Object.keys(PV.GDEL_REG).forEach(function(k){
    var R = PV.GDEL_REG[k]; if (R.direct || !(typeof may === 'function' && (may(R.may) || may('settings')))) return;
    document.querySelectorAll('[data-' + R.anchor + ']').forEach(function(b){
      if (b.nextElementSibling && b.nextElementSibling.hasAttribute('data-gdel')) return;
      var e = document.createElement('button'); e.type = 'button'; e.className = 'btn btn-quiet btn-sm'; e.style.color = '#E05252';
      e.setAttribute('data-gdel', k + '|' + b.getAttribute('data-' + R.anchor)); e.textContent = '' + t('حذف');
      b.parentNode.insertBefore(e, b.nextSibling);
    });
  });
}

PV.CAT_NEW = { why:[], cc:[] };

PV.CAT_DRAFT = {};
function catDraftCatch(e){ var el = e.target; if (!el || !el.getAttribute) return;
  ['data-vcn', 'data-vcw', 'data-vcp', 'data-vco'].forEach(function(a){ var id = el.getAttribute(a); if (id != null) PV.CAT_DRAFT[a + '|' + id] = el.type === 'checkbox' ? el.checked : el.value; }); }
function catD(a, id, def){ var v = PV.CAT_DRAFT[a + '|' + id]; return v === undefined ? def : v; }
function catRow(kind, o){ var id = kind + '|' + o.k;
    var supTxt = (typeof supOf === 'function' ? supOf(o) : []).map(function(x){ return x.p + (x.s ? ': ' + x.s : ''); }).join('\n');
    o = { k:o.k, base:o.base, n:catD('data-vcn', id, o.n || ''), who:catD('data-vcw', id, supTxt), photo:catD('data-vcp', id, !!o.photo), off:!catD('data-vco', id, !o.off) };
    return '<tr><td><input data-vcn="' + esc(id) + '" aria-label="' + esc(t('المسمّى')) + '" value="' + esc(o.n || '') + '" dir="auto" placeholder="' + esc(t(o.base || 'المسمّى')) + '" style="width:100%;min-width:180px"></td>'
      + '<td><textarea data-vcw="' + esc(id) + '" aria-label="' + esc(t('جهات الدعم المطلوب')) + '" rows="' + Math.max(2, (o.who || '').split('\n').length) + '" dir="auto" placeholder="' + esc(t('الجهة: نوع الدعم — سطر لكل جهة')) + '" style="width:100%;min-width:220px">' + esc(o.who || '') + '</textarea></td>'
      + (kind === 'why' ? '<td style="text-align:center"><input type="checkbox" data-vcp="' + esc(id) + '"' + (o.photo ? ' checked' : '') + ' aria-label="' + esc(t('صورة إثبات')) + '"></td>' : '')
      + '<td style="text-align:center"><input type="checkbox" data-vco="' + esc(id) + '"' + (o.off ? '' : ' checked') + ' aria-label="' + esc(t('في قائمة الميدان')) + '"></td></tr>'; }
function catsCard(){
  if (!(typeof may === 'function' && may('settings'))) return '';
  var row = catRow;
  var tbl = function(kind, L, head){
    var news = PV.CAT_NEW[kind].map(function(k){ return row(kind, { k:k, n:'', who:'', photo:false }); }).join('');
    return '<div class="tablewrap"><table class="tbl"><thead><tr>' + head.map(function(h){ return '<th>' + esc(t(h)) + '</th>'; }).join('') + '</tr></thead><tbody id="catBody-' + kind + '">'
      + L.map(function(o){ return row(kind, o); }).join('') + news + '</tbody></table></div>'
      + '<div class="actions" style="margin:6px 0 14px">' + btn('\uFF0B ' + t(kind === 'why' ? 'سبب جديد' : 'تحدٍّ جديد'), 'btn-quiet btn-sm', ' data-vcadd="' + kind + '"') + '</div>'; };
  return '<div id="catsCard">' + card('تصنيفات الزيارة والمسح — المسميات وجهات الدعم',
    '<p class="hint" style="margin-top:0">' + esc(t('غيّر المسمّى أو جهات الدعم كما تريد أن تراها الهيئة والقاعة. في خانة الجهات: سطر لكل جهة بصيغة «الجهة: نوع الدعم». البند غير المعلَّم يختفي من قائمة الميدان ويبقى عد ما سُجّل به، والاسم الفارغ يعود إلى الأصل.')) + '</p>'
    + '<h4 style="margin:6px 0">' + esc(t('أسباب عدم المسح')) + '</h4>' + tbl('why', whyList(), ['المسمّى', 'جهات الدعم المطلوب — سطر لكل جهة', 'صورة إثبات', 'في قائمة الميدان'])
    + '<h4 style="margin:6px 0">' + esc(t('تحديات التركيب — الفئات')) + '</h4>' + tbl('cc', ccList(), ['المسمّى', 'جهات الدعم المطلوب — سطر لكل جهة', 'في قائمة الميدان']),
    btn('حفظ التصنيفات', 'btn-primary btn-sm', ' data-vcok="1"')) + '</div>';
}
PV.AQ = { at:0, rows:null, busy:false };
function assistQFetch(force){
  if (PV.AQ.busy || !FB.ready || !FB.db || (!force && PV.AQ.rows && Date.now() - PV.AQ.at < 10 * 60000)) return;
  PV.AQ.busy = true; var P0 = 'سؤال المساعد — ';
  DB.col('events').where('what', '>=', P0).where('what', '<', P0 + '\uf8ff').limit(400).get().then(function(sn){
    capSeen(sn, 400, 'أسئلة المساعد');
    FB.readCount = (FB.readCount || 0) + sn.size; var M = {}, wk = Date.now() - 14 * 864e5;
    sn.forEach(function(d){ var x = d.data() || {}; if (+x.ts < wk) return; var w = String(x.what || '').slice(P0.length), no = / · بلا جواب$/.test(w), q = w.replace(/ · بلا جواب$/, '').trim(); if (!q) return;
      var o = M[q] = M[q] || { q:q, n:0, no:false, by:{}, last:0 }; o.n++; if (no) o.no = true; o.by[x.by || '?'] = 1; o.last = Math.max(o.last, +x.ts || 0); });

    var keys = Object.keys(M).sort(function(a, b){ return b.length - a.length; });
    keys.forEach(function(k){ if (!M[k]) return; keys.forEach(function(k2){ if (k2 !== k && M[k2] && k.indexOf(k2) === 0 && k.length - k2.length <= 12){ var a = M[k], b = M[k2]; a.n += b.n; a.no = a.no && b.no; Object.keys(b.by).forEach(function(u){ a.by[u] = 1; }); a.last = Math.max(a.last, b.last); delete M[k2]; } }); });
    PV.AQ.rows = Object.keys(M).map(function(k){ var o = M[k]; o.who = Object.keys(o.by).length; return o; }).sort(function(a, b){ return (b.no - a.no) || (b.n - a.n) || (b.last - a.last); });
    PV.AQ.at = Date.now(); PV.AQ.busy = false; render(1);
  }).catch(function(e){ PV.AQ.busy = false; PV.AQ.rows = PV.AQ.rows || []; softErr('أسئلة المساعد', e, ''); });
}
function assistQCard(){
  if (!(typeof may === 'function' && may('settings'))) return '';
  assistQFetch(false);
  var R = PV.AQ.rows; if (R === null) return card('أسئلة الناس للمساعد', '<p class="hint" style="margin:0">' + esc(t('جارٍ الجلب…')) + '</p>');
  var no = R.filter(function(r){ return r.no; }).length;
  return card('أسئلة الناس للمساعد',
    '<p class="hint" style="margin-top:0">' + esc(t('آخر ١٤ يومًا — ما سأله الفريق، وما لم يجد له المساعد جوابًا أولًا. اضغط «أضفها» لتكتب حلّها مرة واحدة في المشاكل المعروفة.')) + ' <b>' + nm(R.length) + '</b> ' + esc(t('سؤال')) + ' \u00b7 <b>' + nm(no) + '</b> ' + esc(t('بلا جواب')) + '</p>'
    + (R.length ? table(['السؤال', 'مرات', 'أشخاص', ''], R.slice(0, 20).map(function(r){ return [esc(r.q) + (knownHits(r.q).length ? ' ' + pill('له حل الآن', 'ok') : (typeof aqAnswer === 'function' && aqAnswer(r.q) ? ' ' + pill('يُجاب الآن من البيانات', 'ok') : (r.no ? ' ' + pill('بلا جواب', 'bad') : '')))   , '<span class="num">' + nm(r.n) + '</span>', '<span class="num">' + nm(r.who) + '</span>', btn('\u2795 ' + t('أضفها'), 'btn-quiet btn-sm', ' data-knownadd="' + esc(r.q) + '"') + ' ' + btn('' + t('علّمه'), 'btn-quiet btn-sm', ' data-aqteachq="' + esc(r.q) + '"')]; }))
      : alertBox('info', 'لا أسئلة بعد — تظهر هنا أول ما يستعمل الفريق المساعد.'))
    + '<div class="actions">' + btn('\u21BB ' + t('حدّث'), 'btn-quiet btn-sm', ' data-aqref="1"')
    + (R.length ? ' ' + btn('\u2B07 ' + t('إكسل — كل الأسئلة'), 'btn-secondary btn-sm', ' data-aqxls="1"') : '') + '</div>');
}
