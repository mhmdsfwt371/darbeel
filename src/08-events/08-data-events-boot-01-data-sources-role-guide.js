/* Where data comes from and where it is read, page usage, and the role guide generated from permissions. */
PV.PROV = {
  names:   ['تُولَّد آليًّا من أسماء الحسابات والشركات — لا تُخزَّن؛ يُخزَّن تصحيحُك اليدوي وحدَه',
            'كل شاشةٍ وتقريرٍ يعرض اسمًا بالواجهة الإنجليزية'],
  jobs:    ['الوظائف تُعرَّف هنا، والأشخاص من «الحسابات»',
            'رؤية الشاشات (الدور من الوظيفة) ودورة كل شخص وأدلة الأدوار'],
  users:   ['تُنشأ الحسابات هنا — بالاسم والوظيفة والمشرف؛ لا مكان ثانيًا يُضاف فيه اسم',
            'قوائم الإسناد والفرق والأداء و«مهامي» — كل من يظهر اسمُه في النظام'],
  assignRole:['الحسابات — دور كل حساب', 'كل شاشةٍ تُفتَح أو تُحجَب'],
  crewman: ['أعضاء الفريق أسماء من «الحسابات» — لا يُخلَق شخص من هنا',
            'إسناد التركيب والفك للفرق، وتقارير أداء الفريق'],
  mywork:  ['المهام التي تُسنَد إليك من الخريطة ومن «الطلبات والتوزيع»، وحالة كل زيارةٍ من قرار المهندس في «اعتماد الزيارات»',
            'الخريطة (لون نقاطك) و«أمس · الآن · غدًا»'],
  svappr:  ['ما حفظه المشرفون في نموذج المسح — بصوره وقياساته وتحريك النقطة',
            'حل التركيب (لا حل إلا لمعتمَدة) ونقاط المشرف و«أمس · الآن · غدًا»'],
  solution:['زيارات اعتمدتَها في «اعتماد الزيارات» + كتالوج القطع من «الكتالوج والقوائم»',
            'طبقة التركيب على الخريطة وطلبات التركيب (DR) وإجمالي المشتريات المتوقَّع'],
  invb:    ['الشحنات والتوريد يزيدان، ونموذج التركيب يستهلك — كلُّه عبر دفتر الحركة',
            'اختيار القطع في الحل، وعُهدة كل منفِّذ، والملخّص المالي'],
  invmv:   ['كل حركةٍ: استلام شحنةٍ، صرف، استهلاك تركيبٍ من النموذج، إرجاع فك',
            'الأرصدة والعُهدة — لا يُخصَم شيء مرتين'],
  perf:    ['سجلات المسح والتركيب والفك والورشة المعتمدة — لا يُحتسَب غير المعتمَد',
            'ترتيب «شغلي ← أدائي» والمستحقّات والتقارير التنفيذية'],
  now:     ['سجلات اليوم والمهام المفتوحة ومواعيد الغد — لحظيًّا لا أرقامًا تُكتَب',
            'شاشة الهيئة والاجتماع الصباحي'],
  pace:    ['المواعيد من «التخطيط ← المواعيد والأزمنة» والإنجاز من اللقطات اليومية',
            'قرار «هنلحق؟» وتوزيع الفرق'],
  fleetLog:['إسنادات السيارات — الجاري والمنتهي بتواريخه',
            'المخالفات والمساءلة: من كانت معه اللوحة في ذلك اليوم']
};
function provHtml(id){
  var pv = PV.PROV[id];
  if (!pv) return '';
  return '<p class="hint" style="margin:-6px 0 14px">'
    + '' + esc(t('تأتي من')) + ': ' + esc(t(pv[0]))
    + '<br>' + esc(t('تُقرأ في')) + ': ' + esc(t(pv[1])) + '</p>';
}
PV.TAB_GROUPS = { mfu:[['الموقف', ['mfu','over','now','mdaily','pace','reg']], ['المسح والتركيب', ['msurv','svdash','minst','inst','mcamps','mpts']],
  ['الجهات والاعتمادات', ['mcos','mreq','mtaf','mtafr','mtafcat','mhrm','mcam','mcamap']], ['المهام والمعوقات', ['mweek','mobs','mchal','kiosk']]] };
function tabGroupOf(pid, id){ return (PV.TAB_GROUPS[pid] || []).filter(function(g){ return g[1].indexOf(id) > -1; })[0]; }
function tabGroups(pid, cur, all){
  var L = (PV.TAB_GROUPS[pid] || []).map(function(g){ return [g[0], all.filter(function(tb){ return tb[5] !== 'hidden' && g[1].indexOf(tb[0]) > -1; })]; }).filter(function(g){ return g[1].length; });
  if (L.length < 2) return '';
  return '<div class="tgroups" role="group">' + L.map(function(g){ var on = g[1].some(function(tb){ return tb[0] === cur; });
    return '<button type="button" class="' + (on ? 'on' : '') + '" aria-pressed="' + on + '" data-ptab="' + pid + ':' + (on ? cur : g[1][0][0]) + '">' + esc(t(g[0])) + '</button>'; }).join('') + '</div>';
}
function tabHead(pid){
  var cur = tabCur(pid), all = tabsOf(pid), grp = tabGroupOf(pid, cur), vis = all.filter(function(tb){ return tb[5] !== 'hidden' && (!grp || grp[1].indexOf(tb[0]) > -1); });
  var chips = vis.length < 2 ? '' :
    '<div class="chips" role="tablist">' + (grp ? vis : all).map(function(tb){
      return '<button type="button" class="chip' + (cur === tb[0] ? ' on' : '') + '" role="tab"' + (tb[5] === 'hidden' ? ' hidden' : '')
        + ' aria-selected="' + (cur === tb[0] ? 'true' : 'false') + '"'
        + ' data-ptab="' + pid + ':' + tb[0] + '">' + esc(t(tb[1])) + '</button>';
    }).join('') + '</div>';

  return tabGroups(pid, cur, all) + chips;
}

function pageMeta(id){
  var p = (typeof FIELD_PAGES === 'object' && FIELD_PAGES[id]) || PAGE[id];
  if (p) return { id:id, m:p.m || '', t:p.t || '', l:p.l || '', sub:'' };
  var par = PARENT[id];
  if (!par || !PAGE[par]) return null;
  var tb = TABS[par].filter(function(x){ return x[0] === id; })[0];
  return { id:id, m:PAGE[par].m || '', t:tb[1], l:tb[3] || '', sub:PAGE[par].t };
}

function pageIds(){
  var out = [];
  Object.keys(PAGE).forEach(function(id){
    if (TABS[id]) TABS[id].forEach(function(tb){ out.push(tb[0]); });
    else out.push(id);
  });
  if (typeof FIELD_PAGES === 'object') Object.keys(FIELD_PAGES).forEach(function(id){ out.push(id); });
  return out;
}

function goPage(id){
  if (typeof SVQ !== 'undefined' && SVQ.id) SVQ = { id:'', key:'', tmp:null };
  if (TABS[id] && PARENT[id] === id) PTAB[id] = id;
  if (id !== 'map' && typeof POP_OPEN !== 'undefined' && POP_OPEN) POP_OPEN = false;
  if (CUR !== id){ try { var dh = document.documentElement; dh.classList.remove('ds-enter'); void dh.offsetWidth; dh.classList.add('ds-enter'); clearTimeout(goPage.dsT); goPage.dsT = setTimeout(function(){ dh.classList.remove('ds-enter'); }, 800); } catch (eDS){ PV.DS_ERR = eDS; } }
  if (CUR !== id) PV.DS_REV = 1;
  backMark(id); CUR = id;
  try { pageTick(id); } catch (e){ if (typeof softErr === 'function') softErr('pageTick', e, ''); }
  try { boxNote('pg', id); } catch (e){ PV.BOX_ERR = e; }
}

PV.PG_USE = null;
function pageUse(){
  var day = dayKey();
  if (!PV.PG_USE || PV.PG_USE.day !== day){
    var raw = null; try { raw = JSON.parse(lsGet('drb14.pg') || 'null'); } catch (e){ LS_ERR = e; }
    PV.PG_USE = (raw && raw.day === day && raw.n) ? raw : { day:day, n:{} };
  }
  return PV.PG_USE;
}

function pageHist(){
  if (!pageHist.m){ try { pageHist.m = JSON.parse(lsGet('drb14.pgh') || '{}') || {}; } catch (e){ LS_ERR = e; pageHist.m = {}; } }
  return pageHist.m;
}
function pghLast(n){ var h = pageHist(), o = {}; Object.keys(h).sort().slice(-(n || 7)).forEach(function(k){ o[k] = h[k]; }); return JSON.stringify(o); }
function pageTick(id){
  if (!id) return;
  var h = pageHist(), dk = dayKey(), dm = h[dk] = h[dk] || {};
  if (dm[id] != null || Object.keys(dm).length < 60) dm[id] = (dm[id] || 0) + 1;
  var hk = Object.keys(h).sort(); if (hk.length > 14) hk.slice(0, hk.length - 14).forEach(function(k){ delete h[k]; });
  try { lsSet('drb14.pgh', JSON.stringify(h)); } catch (e){ LS_ERR = e; }
  var u = pageUse(); u.n[id] = (u.n[id] || 0) + 1;
  if (Object.keys(u.n).length > 60) return;
  try { lsSet('drb14.pg', JSON.stringify(u)); } catch (e){  PV.PG_USE.noStore = 1; }
}
function seesRaw(id){ if (id === 'home') return true; if (PV.GEN_OFF[id] && prjGen()) return false; if (PV.EV_SEE[id]) return PV.EV_SEE[id].indexOf(effRole(ROLE)) > -1 && !(typeof roleOnly === 'function' && roleOnly()); if (PV.PRJ_ONLY[id] && !prjGen()) return false; var n = R().nav; var cap = PAGE_CAP[id]; if (cap && !may(cap)) return false;
  return n === '*' || n.indexOf(id) > -1;
}
function seesPage(id){
  if (TABS[id]) return tabsOf(id).length > 0;
  return seesRaw(id);
}

var CAP_SAY = {
  edit:'يُسجّل ويعدّل', approve:'يعتمد ويرد', settings:'يضبط الإعدادات',
  money:'يرى المال', inventory:'يحرّك المخزون', workshop:'يعمل في الورشة',
  exportAll:'يصدّر الكل', importAll:'يستورد', delete:'يحذف',
  users:'يدير الحسابات', phones:'يرى الهواتف', roles:'يدير الأدوار', fleet:'يدير الأسطول',
  perms:'يضبط صلاحيات القاعدة',
  propose:'يقترح نقاطًا جديدة', provision:'يفعّل الحسابات الجديدة',
  minapprove:'يعتمد للهيئة'
};

PV.GUIDE = { g:'', role:'' };

;
