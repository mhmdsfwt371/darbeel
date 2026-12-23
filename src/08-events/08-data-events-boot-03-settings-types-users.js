/* Settings: point types, moving points between categories, users from the database, user log, delete/duplicate accounts, passwords, login-name change and on-device account creation. */
var TYPES_NORM = null;

PV.TYPES_OLD_L = { 'LPR':['قراءة اللوحات', 'كاميرات قراءة اللوحات', 'كاميرات LPR', 'كاميرات الهيئة — LPR'], 'كاميرا':['كاميرات الهيئة الذكيّة', 'كاميرات فالهيئة', 'كاميرات الهيئة'] };

PV.W_ALIAS = { 'كاميرات المتابعة':['كاميرات الهيئة', 'كاميرات فالهيئة', 'كاميرات الهيئة الذكيّة'], 'مراكز التوجيه':['كاميرات الهيئة — LPR', 'كاميرات قراءة اللوحات', 'كاميرات LPR'] };
function typeCopy(v){
  var o = { l:v.l, i:v.i, c:v.c };
  if (v.s) o.s = v.s;
  return o;
}
function typesNormalize(T){
  var gone = {};
  Object.keys(T).forEach(function(k){
    var v = T[k];
    if (k.charAt(0) === '_' || !v || typeof v !== 'object'){ delete T[k]; return; }
    if (v.gone){ gone[k] = 1; delete T[k]; return; }
    var b = CAT_DEF_BASE[k];
    if (b && PV.TYPES_OLD_L[k] && PV.TYPES_OLD_L[k].indexOf(v.l) > -1) v.l = b.l;
    if (b && !v.s && b.s) v.s = b.s;

    if (!v.i) v.i = (b && b.i) || '\u25CF';
    if (!v.c) v.c = (b && b.c) || '#8A94A6';
    if (!v.l) v.l = (b && b.l) || k;
  });
  Object.keys(CAT_DEF_BASE).forEach(function(k){
    if (!T[k] && !gone[k]) T[k] = typeCopy(CAT_DEF_BASE[k]);
  });
  STATE.typesGone = gone;
  TYPES_NORM = T;
  Object.keys(T).forEach(function(k){ CAT_DEF[k] = typeCopy(T[k]); });
  Object.keys(gone).forEach(function(k){ if (CAT_DEF[k] && !typeUsed(k)) delete CAT_DEF[k]; });
}
function typesList(){
  if (!STATE.types || typeof STATE.types !== 'object') STATE.types = {};
  if (TYPES_NORM !== STATE.types) typesNormalize(STATE.types);
  return STATE.types;
}
function typesSave(){
  var T = typesList();
  Object.keys(T).forEach(function(k){ CAT_DEF[k] = typeCopy(T[k]); });
  Object.keys(CAT_DEF).forEach(function(k){ if (!T[k]) delete CAT_DEF[k]; });

  var W = {};
  Object.keys(T).forEach(function(k){ W[k] = T[k]; });
  Object.keys(STATE.typesGone || {}).forEach(function(k){ if (!T[k]) W[k] = { gone:true }; });
  CORE.set('cfg', 'types', W);
  SITE_IX = null; SITE_TOK = null;
  statBump();
}
function typeUsed(k){
  return (STATE.sites || []).filter(function(x){ return x.type === k; }).length;
}
function typeSet(k, patch){
  if (!may('settings')){ toast(t('الأنواع للمهندس وحده')); return; }
  var T = typesList();
  if (!T[k]) return;
  Object.keys(patch).forEach(function(p){ T[k][p] = patch[p]; });
  typesSave();
}

function typeDel(k){
  if (!may('settings')){ toast(t('الأنواع للمهندس وحده')); return; }
  var u = typeUsed(k);
  if (u){ toast(t('عليه') + ' ' + nm(u) + ' ' + t('موقعًا — لا يُحذَف')); return; }
  var T = typesList();
  if (!T[k]) return;
  delete T[k];
  (STATE.typesGone = STATE.typesGone || {})[k] = 1;
  typesSave();
  logEvent('حذف نوع نقطة — ' + k);
  toast(t('حُذف النوع'));
  render(1);
}

function typesCard(){ if (prjGen()) return '';

  var T = typesList(), keys = Object.keys(T);
  return cardFlush(t('أنواع النقاط') + ' — ' + nm(keys.length),
      table(['النوع','الاسم المعروض','الرمز','اللون','الشكل على الخريطة','مواقع',''],
        keys.map(function(k){
          var u = typeUsed(k);

          var fixed = TYPE_SHAPE_DEF[k], sh = typeShape(k);

          var al = function(col){ return ' aria-label="' + esc(t(col) + ' \u2014 ' + typeShort(k)) + '"'; };

          return [(LANG === 'ar' ? '<strong>' + esc(k) + '</strong>' : '<strong>' + esc(t(k)) + '</strong>'),
                  '<input value="' + esc(T[k].l) + '" data-tyl="' + esc(k) + '" dir="auto"' + al('الاسم المعروض') + '>',
                  '<input value="' + esc(T[k].i || '') + '" data-tyi="' + esc(k) + '" style="max-width:70px" dir="ltr"' + al('الرمز') + '>',
                  '<input type="color" value="' + esc(T[k].c || '#8A939D') + '" data-tyc="' + esc(k) + '" style="width:48px;min-height:34px;padding:2px"' + al('اللون') + '>',
                  fixed
                    ? shapeSvg(mapShapeOf(k), T[k].c) + ' <span class="hint" style="margin:0">' + esc(t('شكل ثابت')) + '</span>'
                    : shapeSvg(sh, T[k].c) + ' <select data-tys="' + esc(k) + '" style="max-width:110px"' + al('الشكل على الخريطة') + '>'
                      + SHAPES.map(function(o){ return '<option value="' + esc(o[0]) + '"' + (sh === o[0] ? ' selected' : '') + '>' + esc(t(o[1])) + '</option>'; }).join('')
                      + '</select>',
                  u ? pill(nm(u), 'acc') : N(0),
                  (may('settings')
                    ? (u ? '<select id="tyMv_' + esc(k) + '" aria-label="' + esc(t('انقل نقاطه إلى')) + '" style="max-width:150px"><option value="">' + esc(t('انقل نقاطه إلى…')) + '</option>'
                           + keys.filter(function(o){ return o !== k; }).map(function(o){ return '<option value="' + esc(o) + '">' + esc(t(T[o].l || o)) + '</option>'; }).join('') + '</select> '
                           + btn('انقل واحذف','btn-quiet btn-sm',' data-tymove="' + esc(k) + '"')
                         : btn('حذف','btn-quiet btn-sm',' data-tydel="' + esc(k) + '"'))
                    : '')];
        })))
    + (may('settings')
      ? card('إضافة نوع',
          '<div class="grid cols-3">'
          + '<div class="field"><label>' + esc(t('النوع')) + ' <span class="req">*</span></label>'
          +   '<input id="tyK" dir="auto" placeholder="' + esc(t('مبنى خدمات')) + '"></div>'
          + '<div class="field"><label>' + esc(t('الاسم المعروض')) + '</label>'
          +   '<input id="tyL" dir="auto" placeholder="' + esc(t('مباني الخدمات')) + '"></div>'
          + '<div class="field"><label>' + esc(t('الرمز')) + '</label>'
          +   '<input id="tyI" dir="ltr" placeholder="\u25CF"></div>'
          + '<div class="field"><label>' + esc(t('اللون')) + '</label>'
          +   '<input id="tyC" type="color" value="#8A939D"></div>'
          + '<div class="field"><label>' + esc(t('الشكل على الخريطة')) + '</label><select id="tyS">'
          +   SHAPES.map(function(sh){ return '<option value="' + esc(sh[0]) + '">' + esc(t(sh[1])) + '</option>'; }).join('')
          + '</select></div>'
          + '</div>',
          btn('➕ إضافة نوع','btn-primary btn-sm',' data-tyadd="1"'))
      : '')
    + '<p class="hint">' + esc(t('إضافة نوعٍ تُنشئ صفوفَه في القطاعات الثلاثة، فيُضبَط وزنُه قبل أن تأتي أول نقطةٍ منه. والنوع الذي عليه مواقع لا يُحذَف — مواقعُه تحمل اسمَه.')) + '</p>';
}

PV.MX_ZONES = prjGen() ? prjZones() : ['البساتين','التلال','المروج'];

function mxExtra(){
  if (!Array.isArray(CFG.mxExtra)) CFG.mxExtra = [];
  return CFG.mxExtra;
}

function mxRows(){
  var S = siteStats(), out = [], seen = {};
  Object.keys(S.byKey).forEach(function(k){
    var p = k.split('|'), lbl = (CAT_DEF[p[1]] || {}).l || p[1];
    var key = p[0] + '|' + lbl;
    if (seen[key]) return;
    seen[key] = 1;
    out.push([p[0], lbl, S.byKey[k]]);
  });

  mxExtra().forEach(function(key){
    if (seen[key]) return;
    var p = key.split('|');
    seen[key] = 1;
    out.push([p[0], p.slice(1).join('|'), 0]);
  });

  return out.sort(function(a, b){
    return arCmp(a[0], b[0]) || b[2] - a[2];
  });
}

function cfgAddStage(path, pg){
  var get = path === 'itPrep' ? itPrep : itAsm;
  var off = itemsList().filter(function(i){ return !get(i.code); });
  if (!off.length) return '';
  return card(t(pg === 'prep' ? 'أضِف جهازًا للتهيئة' : 'أضِف مكوّنًا للتجميع') + ' — ' + nm(off.length),
    '<p class="hint" style="margin:0 0 11px">' + esc(t('اكتب نقاطًا لأي صنفٍ أدناه فيدخل المرحلة، واتركه صفرًا فيبقى خارجها.')) + '</p>'
    + table(['الصنف','المنطقة','النقاط'],
        off.map(function(i){
          return [esc(i.name), esc(t(i.z==='cor'?'ممر':'مجمع')), cfgInput(path, i.code, { dec:1 })];
        })));
}

function tgtBlock(kCamp, kCor){
  var camp = cfgGet(kCamp), cor = cfgGet(kCor);
  return card('التارجت',
    '<div class="grid cols-2">'
    + '<div class="field"><label>' + esc(t('تارجت المجمعات — الشهري')) + '</label>'
    +   cfgInput(kCamp) + '</div>'
    + '<div class="field"><label>' + esc(t('الأسبوعي')) + '</label>'
    +   cfgDerived(cfgWk(camp)) + '</div>'
    + '<div class="field"><label>' + esc(t('تارجت الممرات — الشهري')) + '</label>'
    +   cfgInput(kCor) + '</div>'
    + '<div class="field"><label>' + esc(t('الأسبوعي')) + '</label>'
    +   cfgDerived(cfgWk(cor)) + '</div>'
    + '</div>'
    + '<div class="alert info" style="margin:4px 0 0"><span>'
    +   esc(t('الإجمالي الشهري')) + ' <b>' + nm(camp+cor) + '</b> · '
    +   esc(t('الأسبوعي')) + ' <b>' + nm(cfgWk(camp+cor)) + '</b></span></div>'
    + '<p class="hint">' + esc(t('الإجمالي والأسبوعي يُشتقّان ولا يُكتبان — والشهري وحده ما تكتبه.')) + '</p>');
}

var USR = { q:'', edit:'', role:'', log:'' };

function canSeeUser(u){
  if (!u) return false;
  var meR = effRole(ROLE), uR = roleOfUser(u);
  if (u.name && u.name === STATE.meta.name) return true;
  if (meR === 'viewer') return uR === 'viewer';

  if (uR === 'viewer') return rankOf(meR) >= rankOf('engineer');
  if (meR === 'exec' || isBossHere()) return true;
  return rankOf(meR) >= rankOf(uR);
}

function userPresence(name){
  var P = STATE.presence || {}, best = null;
  Object.keys(P).forEach(function(k){
    var p = P[k] || {};
    if ((p.name || '') !== name) return;
    if (!best || (+p.at || 0) > (+best.at || 0)) best = p;
  });
  return best;
}
function userLog(name, cap){
  var out = [], push = function(at, what, kind, site){
    if (!at) return; out.push({ at:+at || 0, what:what, kind:kind || '', site:site || '' });
  };
  Object.keys(STATE.recs || {}).forEach(function(id){
    var r = STATE.recs[id] || {};
    if (r.by === name) push(r.at, 'زيارة ميدانية', 'visit', id);
    if (r.apprBy === name) push(r.apprAt || r.at, 'اعتماد تقني', 'ok', id);
    if (r.minBy === name) push(r.minAt, 'قرار الهيئة', 'ok', id);
    if (r.revisitBy === name) push(r.revisitAt, 'رد لزيارةٍ أخرى', 'back', id);
    if (r.briefBy === name) push(r.briefAt, 'خلاصة الزيارة', 'note', id);
  });
  Object.keys(STATE.inss || {}).forEach(function(id){ var x = STATE.inss[id] || {}; if (x.by === name) push(x.at, 'تركيب', 'ins', id); if (x.briefBy === name) push(x.briefAt, 'خلاصة التركيب', 'note', id); });
  Object.keys(STATE.diss || {}).forEach(function(id){ var x = STATE.diss[id] || {}; if (x.by === name) push(x.at, 'فك', 'dis', id); if (x.briefBy === name) push(x.briefAt, 'خلاصة الفك', 'note', id); });
  Object.keys(STATE.photos || {}).forEach(function(k){ var p = STATE.photos[k] || {}; if (p.by === name) push(p.at, 'رفع صورة', 'photo', p.site || ''); });
  Object.keys(STATE.tasks || {}).forEach(function(k){
    var x = STATE.tasks[k] || {};
    if (x.by === name) push(x.at, 'إسناد مهمة', 'task', x.site || '');
    if (x.to === name && x.status === 'مُنجز') push(x.doneAt || x.at, 'إنجاز مهمة', 'task', x.site || '');
  });

  Object.keys(STATE.buys || {}).forEach(function(k){
    var b = STATE.buys[k] || {};
    if (b.by === name) push(b.at, t('شراء') + (b.item ? ' — ' + b.item : '') + (b.amt ? ' \u00b7 ' + nm(+b.amt) + ' ' + t('ريال') : ''), 'buy', b.site || '');
    if (b.apprBy === name) push(b.apprAt || b.at, 'اعتماد شراء' + (b.item ? ' — ' + b.item : ''), 'ok', b.site || '');
  });
  Object.keys(STATE.moves || {}).forEach(function(k){
    var m = STATE.moves[k] || {};
    if (m.by === name) push(m.at, 'حركة مخزون' + (m.item ? ' — ' + m.item : '') + (m.qty ? ' \u00b7 ' + nm(+m.qty) : ''), 'inv', m.site || '');
  });
  Object.keys(STATE.ipc || {}).forEach(function(k){
    var x = STATE.ipc[k] || {};
    if (x.by === name) push(x.at, 'مستخلص' + (x.no ? ' — ' + x.no : ''), 'ipc', '');
    if (x.apprBy === name) push(x.apprAt || x.at, 'اعتماد مستخلص' + (x.no ? ' — ' + x.no : ''), 'ok', '');
  });
  Object.keys(STATE.ships || {}).forEach(function(k){
    var sh = STATE.ships[k] || {};
    if (sh.by === name) push(sh.at, 'شحنة' + (sh.ref ? ' — ' + sh.ref : '') + (sh.st ? ' \u00b7 ' + t(sh.st) : ''), 'ship', '');
  });
  Object.keys(STATE.maints || {}).forEach(function(k){
    var mm = STATE.maints[k] || {};
    if (mm.by === name) push(mm.at, 'صيانة' + (mm.fault ? ' — ' + String(mm.fault).slice(0, 40) : ''), 'fix', k);
  });
  evAll().forEach(function(e){ if (evActor(e).name === name) push(e.ts, e.what, 'ev', e.site || ''); });
  out.sort(function(a, b){ return b.at - a.at; });
  var seen = {}, uniq = [];
  out.forEach(function(x){ var k = x.at + '|' + x.what; if (!seen[k]){ seen[k] = 1; uniq.push(x); } });
  return cap ? uniq.slice(0, cap) : uniq;
}
function userStats(name){
  var L = userLog(name), c = {};
  L.forEach(function(x){ c[x.kind] = (c[x.kind] || 0) + 1; });
  return { n:L.length, last:L.length ? L[0].at : 0, byKind:c };
}

function userLogHtml(uid){
  var u = (STATE.users || {})[uid] || {}, name = u.name || '';
  var p = userPresence(name), st = userStats(name), L = userLog(name, 200);
  var KIND = { visit:'\u{1F4CD}', ins:'\u{1F527}', dis:'\u{1F9E9}', photo:'\u{1F4F7}', ok:'\u2705',
               back:'\u21A9', note:'\u{1F5E8}', task:'\u{1F4CB}', ev:'\u2022',
               buy:'\u{1F6D2}', inv:'\u{1F4E6}', ipc:'\u{1F9FE}', ship:'\u{1F69B}', fix:'\u{1F6E0}' };
  return '<div class="wt-back" data-ulclose="0"></div>'
    + '<div class="pop wt-sheet" id="ulSheet" role="dialog" aria-label="' + esc(t('سجل المستخدم')) + '">'
    + '<div class="pop-head"><div style="min-width:0">'
    +   '<div class="pid hint" style="margin:0">' + esc(t(roleName(u.role) || u.role || '')) + '</div>'
    +   '<h3 style="margin-top:3px">' + esc(name || u.user || '') + '</h3></div>'
    +   '<button type="button" class="btn btn-quiet btn-sm pop-x" data-ulclose="0" aria-label="' + esc(t('إغلاق')) + '">\u2715</button></div>'
    + '<div class="pop-body">'
    +   stats([['آخر ظهور', p ? esc(stepAgo(p.at)) : esc(t('لم يظهر بعد')), p && (Date.now() - (+p.at || 0) < 3600000) ? 'ok' : ''],
              ['الأفعال المسجَّلة', N(st.n)],
              ['آخر فعل', st.last ? esc(stepAgo(st.last)) : '—']])
    +   (p ? '<p class="hint" style="margin:0 0 8px">' + esc(t('الجهاز')) + ': ' + esc(p.dev || p.uid || '—')
            + (p.ver ? ' \u00b7 ' + esc(p.ver) : '') + (p.role ? ' \u00b7 ' + esc(t(roleName(p.role) || p.role)) : '')
            + (p.reads ? ' \u00b7 ' + esc(t('قراءات')) + ' ' + nm(p.reads) : '') + '</p>' : '')
    +   (st.n
        ? '<div class="chips" style="margin:0 0 8px">'
          + Object.keys(st.byKind).map(function(k){
              return '<span class="chip">' + (KIND[k] || '\u2022') + ' <span class="num">' + nm(st.byKind[k]) + '</span></span>'; }).join('')
          + '</div>'
          + '<div class="wt-log">' + L.map(function(x){
              return '<div class="wt-le"><span class="hint num" style="margin:0">' + esc(fmtDT(x.at)) + '</span> '
                + (KIND[x.kind] || '\u2022') + ' ' + esc(t(x.what))
                + (x.site ? ' <a href="#" data-ulsite="' + esc(x.site) + '">' + esc(x.site) + '</a>' : '') + '</div>';
            }).join('') + '</div>'
          + ''
        : '<p class="hint" style="margin:0">' + esc(t('لا أفعال مسجَّلةً لهذا الحساب بعد — أو لم يُجلَب سجل الأحداث.')) + '</p>')
    +   '<p class="hint" style="margin:8px 0 0">' + esc(t('مقروء ممّا هو مسجَّل أصلًا: الحضور والزيارات والتركيبات والصور والمهام وسجل الأحداث.')) + '</p>'
    + '</div></div>';
}
function usersList(){
  var U = STATE.users || {}, out = [];
  Object.keys(U).forEach(function(uid){
    var u = U[uid] || {};
    if (!canSeeUser(u)) return;
    if (USR.role && u.role !== USR.role) return;
    var hay = (u.name || '') + ' ' + (u.user || '') + ' ' + (u.role || '');
    if (USR.q && hay.indexOf(USR.q) < 0) return;
    out.push([uid, u]);
  });
  return out.sort(function(a, b){ return arCmp(a[1].name || '', b[1].name || ''); });
}

function uidLike(k){ return /^[A-Za-z0-9]{20,}$/.test(String(k || '')); }

function usrDupes(){
  var U = STATE.users || {}, by = {};
  Object.keys(U).forEach(function(k){
    var un = String((U[k] || {}).user || '').toLowerCase(); if (!un) return;
    (by[un] = by[un] || []).push(k);
  });
  var out = {};
  Object.keys(by).forEach(function(un){ if (by[un].length > 1) out[un] = by[un]; });
  return out;
}

PV.PROV_KICK = 0; PV.PROV_LAST = 0; PV.PROV_QUIET = false;

PV.PW_FLOW = null; PV.PW_POLL = 0;

function pwFlowHtml(){
  if (!PV.PW_FLOW) return '';
  var f = PV.PW_FLOW, big = '<div style="font:700 26px/1.4 ui-monospace,monospace;letter-spacing:.06em;direction:ltr;text-align:center;padding:10px;border:1px dashed rgba(255,255,255,.25);border-radius:10px;user-select:all">' + esc(f.pass) + '</div>';
  var wa = 'https://wa.me/?text=' + encodeURIComponent(t('اسم المستخدم') + ': ' + f.user + '\n' + t('كلمة المرور') + ': ' + f.pass + '\n' + t('تُبدّلها أوّل دخول') + '\n' + location.origin + location.pathname);
  var body = '<p class="hint" style="margin:0 0 8px">' + esc(dispName(f.name)) + ' \u00b7 <span dir="ltr">' + esc(f.user) + '</span></p>' + big
    + '<div class="actions" style="margin-top:10px">'
    + btn('' + t('انسخ'),'btn-secondary btn-sm',' data-pwcopy="1"')
    + '<a class="btn btn-primary btn-sm" href="' + esc(wa) + '" target="_blank" rel="noopener">' + esc(t('أرسل عبر واتساب')) + '</a>'
    + btn(t('إغلاق'),'btn-quiet btn-sm',' data-pwclose="1"')
    + '</div>';
  var st = { writing:['warn','يُكتَب الطلب في القاعدة…'], run:['warn','يُشغَّل الخادم… الكلمة تُضبَط خلال دقيقة'], wait:['warn','الخادم يعمل — انتظر، تظهر «تم» هنا'],
             done:['ok','تم — الكلمة صالحة الآن. أرسلها لصاحبها؛ يبدّلها أوّل دخول'], error:['bad','رُفض: ' + (f.why || '')], slow:['bad','تأخّر الخادم أكثر من ثلاث دقائق — اضغط «شغّل الخادم الآن» في طلبات الإنشاء وعُد'],
             nokey:['bad','كُتب الطلب — لا مفتاح لتشغيل الخادم من التطبيق: اضغط «شغّل الخادم الآن» في طلبات الإنشاء'] }[f.st] || ['warn', f.st];
  return card('' + t('كلمة مرورٍ جديدة'), alertBox(st[0], st[1]) + body);
}

function usersCard(){
  var L = usersList(), U = STATE.users || {};
  var DUP = usrDupes();
  var roleOpts = function(cur){
    return Object.keys(ROLES).map(function(k){
      return '<option value="' + esc(k) + '"' + (cur===k?' selected':'') + '>'
        + esc(t(ROLES[k].n)) + '</option>'; }).join('');
  };
  return cardFlush(t('المستخدمون') + ' — ' + nm(L.length) + (USR.q ? ' / ' + nm(Object.keys(U).length) : ''),
      L.length
        ? table(['الاسم','الدور','الحالة','أُنشئ في','إجراءات'],
            L.map(function(x){
              var uid = x[0], u = x[1], on = u.active !== false;
              if (USR.edit === uid){
                var jbOpts = '<option value="">— ' + esc(t('بلا وظيفة')) + ' —</option>'
                  + jobsList().map(function(j){ return '<option value="' + esc(j.id) + '"'
                      + (u.job === j.id ? ' selected' : '') + '>' + esc(t(j.n)) + '</option>'; }).join('');
                var supOpts = mgrOptions(roleOfUser(u) || u.role, u.sup || '', uid);
                return ['<input data-usrn="' + esc(uid) + '" value="' + esc(u.name || '') + '" dir="auto" style="min-width:150px">'
                        + '<div class="usrEd" style="margin-top:6px">'
                        + '<label class="mini">' + esc(t('اسم الدخول')) + '</label>'
                        + '<input data-usru="' + esc(uid) + '" value="' + esc(u.user || '') + '" dir="ltr" style="min-width:130px">'
                        + btn('' + t('بدّل اسم الدخول'),'btn-quiet btn-sm',' data-usrren="' + esc(uid) + '"')
                        + '<span class="hint" style="margin:0;display:block">' + esc(t('اسم الدخول هوية في المصادقة — يُبدَّل من الخادم بزرِّه، لا بحفظ الصف.')) + '</span></div>',
                        '<div class="usrEd">'
                        + '<label class="mini">' + esc(t('الدور')) + '</label><select data-usrr="' + esc(uid) + '">' + roleOpts(u.role) + '</select>'
                        + '<label class="mini">' + esc(t('الوظيفة')) + '</label><select data-usrj="' + esc(uid) + '">' + jbOpts + '</select>'
                        + '<label class="mini">' + esc(t('القسم')) + '</label><select data-usrd="' + esc(uid) + '">' + deptOptions(u.dept || '') + '</select>'
                        + '<label class="mini">' + esc(t('مديره')) + '</label><select data-usrs="' + esc(uid) + '">' + supOpts + '</select>'

                        + '<label class="mini">' + esc(t('الجوال')) + '</label><input data-usrph="' + esc(uid) + '" value="' + esc(u.ph || '') + '" dir="ltr" inputmode="tel" placeholder="05…" style="min-width:130px">'
                        + '</div>',
                        (on ? pill('نشط', 'ok') : (u.self ? pill(t('ينتظر التفعيل'), 'wrn') : pill('معطل', 'off'))),
                        '<span class="num">' + esc(u.at > 1e11 ? dayKey(u.at) : String(u.at || '').slice(0,10)) + '</span>',
                        btn('احفظ','btn-primary btn-sm',' data-usrsave="' + esc(uid) + '"')
                        + btn('إلغاء','btn-quiet btn-sm',' data-usredit=""')
                        + btn('' + t('حذف الحساب'),'btn-danger btn-sm',' data-usrdel="' + esc(uid) + '"')];
              }
              var dupK = String(u.user || '').toLowerCase(), isDup = !!DUP[dupK];
              return ['<strong>' + esc(u.name || uid) + '</strong><br><span class="hint" dir="ltr" style="margin:0">'
                        + esc(u.user || '') + '</span>'
                        + (isDup ? '<br>' + pill('مكرَّر','off') + (may('users') ? ' ' + btn('' + t('دمج'),'btn-quiet btn-sm',' data-usrmerge="' + esc(dupK) + '"') : '') : '')
                        + (u.provisioning ? '<br>' + pill('يُنشَأ','wrn')
                            + (may('users') && !((STATE.provision || {})[u.user || uid] || {}).status
                                ? ' ' + pill('بلا طلبٍ في القاعدة','off') + ' ' + btn('' + t('أعد الطلب'),'btn-quiet btn-sm',' data-usrreq="' + esc(uid) + '"')
                                : '')
                            + (may('users') ? ' ' + btn('\u26A1 ' + t('أنشئه من هذا الجهاز الآن'),'btn-primary btn-sm',' data-provlocal="' + esc(u.user || uid) + '"') : '')
                            : ''),
                      esc(t((ROLES[u.role] || {}).n || u.role || '—'))
                        + ((u.job && jobOf(u.job)) || u.dept || u.sup
                            ? '<br><span class="hint" style="margin:0">'
                              + (u.job && jobOf(u.job) ? '💼 ' + esc(jobOf(u.job).n) : '')
                              + (u.dept ? ' \u00b7 ' + esc(deptName(u.dept)) : '')
                              + (u.sup ? ' \u00b7 \u2B06 ' + esc(t('مديره')) + ' ' + esc(u.sup) : '')
                              + '</span>' : '')
                        + '<br><span class="hint num" style="margin:0">\u{1F4F1} ' + (u.ph ? esc(u.ph) : '<span style="color:#E05252">' + esc(t('بلا جوال')) + '</span>') + '</span>',
                      (on ? pill('نشط', 'ok') : (u.self ? pill(t('ينتظر التفعيل'), 'wrn') : pill('معطل', 'off'))),
                      '<span class="num">' + esc(u.at > 1e11 ? dayKey(u.at) : String(u.at || '').slice(0,10)) + '</span>',

                      btn('' + t('السجل'),'btn-quiet btn-sm',' data-usrlog="' + esc(uid) + '"')
                      + (canProvision() ? btn(t('تعديل'),'btn-quiet btn-sm',' data-usredit="' + esc(uid) + '"') : '')
                      + (uidLike(uid) && u.user && canProvision() && uid !== myUid()
                            ? btn('' + t('كلمة جديدة'),'btn-quiet btn-sm',' data-usrpw="' + esc(uid) + '" title="' + esc(t('يكتب طلبًا فيضبط الخادم كلمةً جديدةً — لمن نسي كلمتَه')) + '"') : '')
                      + (rankOf(ROLE) >= rankOf('engineer') && uid !== myUid()
                            ? btn('' + t('حذف'),'btn-quiet btn-sm',' data-usrdel="' + esc(uid) + '" style="color:var(--danger, #e5484d)"') : '')
                        + (canProvision() ? btn(on ? t('تعطيل') : t('تفعيل'),'btn-quiet btn-sm',' data-usract="' + esc(uid) + '"') : '')];
            }))
        : '<p class="hint" style="padding:16px">'
          + esc(t(Object.keys(U).length ? 'لا مستخدم يطابق البحث.'
                                        : 'لا حساباتٍ بعد. هذا الجدول هو مكان كل حسابٍ في النظام: منه يُعدَّل الاسم والوظيفة والقسم والمدير، ومنه يُعطَّل الحساب أو يُحذَف. أنشئ أوّل حسابٍ من النموذج أعلاه.')) + '</p>',
      '<form class="inline-form" onsubmit="return false">'
      + '<input type="search" id="usrQ" data-usrq="1" value="' + esc(USR.q) + '" placeholder="'
      +   esc(t('بحث')) + '" dir="auto">'
      + btn('⬇ إكسل','btn-secondary btn-sm',' data-xls="users"')
      + (may('users')
          ? btn('' + t('امسح قوائم الفنيين الموروثة'),'btn-quiet btn-sm',' data-tkpurge="1"'
              + ' title="' + esc(t('يحذف قائمة الفنيين القديمة من السحابة ويُفرغ من الفرق كل اسمٍ لا حساب له — الحسابات لا تُمَس')) + '"')
          : '')
      + '</form>');
}

function pendHasAccount(user){
  var un = String(user || '').toLowerCase(), U = STATE.users || {};
  return Object.keys(U).some(function(k){ return uidLike(k) && String((U[k] || {}).user || '').toLowerCase() === un; });
}

function pendList(){
  var P = STATE.pending || {}, V = STATE.provision || {};

  return Object.keys(P).filter(function(k){ return !V[k] && !pendHasAccount(k); }).map(function(k){ return Object.assign({ user:k }, P[k]); })
    .sort(function(a, b){ return (b.at || 0) - (a.at || 0); });
}

function pendCard(){
  var L = pendList();
  if (!L.length) return '';
  return cardFlush('\u23F3 ' + t('حسابات معلَّقة') + ' \u2014 ' + nm(L.length),
      table(['المستخدم','الاسم','الدور','كلمة مرورٍ جديدة',''],
        L.map(function(x){
          return ['<span class="num" dir="ltr">' + esc(x.user) + '</span>',
                  esc(x.name || ''), esc(t((ROLES[x.role] || {}).n || x.role)),
                  '<input type="password" id="pnd_' + esc(x.user) + '" placeholder="' + esc(t('عشرة أحرفٍ فأكثر')) + '" dir="ltr">',
                  btn('\u26A1 ' + t('فعّله'),'btn-primary btn-sm',' data-pndgo="' + esc(x.user) + '"')
                  + (may('users') ? btn('' + t('احذف'),'btn-quiet btn-sm',' data-pnddel="' + esc(x.user) + '"') : '')];
        }))
      + '<p class="hint" style="margin:8px 0 0">'
      + esc(t('سُجِّلت ولم تُنشَأ في المصادقة — لا يدخل صاحبُها ولا تُرى في جهازٍ آخر إلا هنا. فعّلها بكلمة مرورٍ جديدة؛ القديمة لم تُحفَظ.')) + '</p>');
}

function canProvision(){ return rankOf(ROLE) >= rankOf('supervisor'); }

function canMakeRole(r){ return canProvision() && (may('roles') || rankOf(r) <= rankOf(ROLE)); }
function rolesICanMake(){ return Object.keys(ROLES).filter(canMakeRole); }
