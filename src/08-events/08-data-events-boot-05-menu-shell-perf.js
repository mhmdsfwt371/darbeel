/* Menu and shell, scroll position kept across renders, measured performance and browser vitals, focus kept in fields. */
/* The menu follows the project itself: plan, site survey, execution, handover, evaluation. */
var NAV = [
  { id:'home', icon:'', label:'اليوم', solo:true, field:true },
  { id:'map',  icon:'\u25C8', label:'الخريطة', solo:true, field:true },
  { g:'يومي', items:[['mywork','شغلي'],['wtask','المهام الأسبوعية'],['chat','المحادثات']] },
  { g:'التخطيط', step:1, items:[['prj','إعدادات المشروع'],['plan','التخطيط والمخاطر'],['wbs','الخطة التفصيلية'],['org','التنظيم والسلامة'],['trials','التجارب']] },
  { g:'المسح الميداني', step:2, items:[['sites','المواقع'],['survey','متابعة العمل الميداني'],['req','الطلبات والتوزيع'],['sel','الطبقات والمحدَّد'],['tfwdraw','رسم المسارات من وإلى المدرجات']] },
  { g:'التنفيذ', step:3, items:[['ipc','المشتريات','buys'],['inv','المخزون'],['pts','التجميع','asm'],['pts','نقاط المراحل'],['forms','النماذج الميدانية'],['survey','التدقيق الهندسي','qa'],['survey','عدم المطابقة','ncr'],['iotdash','الحساسات والجيت واي'],['ipc','الشؤون المالية'],['fleet','السيارات']] },
  { g:'التسليم', step:4, items:[['forms','التسليم والضمان','hand'],['plan','المعالم والتسليم','miles']] },
  { g:'التقييم', step:5, items:[['eval','نتيجة المشروع'],['eval','الأجهزة بعد التسليم','evdev'],['forms','الصيانة','maintForm'],['sys','صحة الأجهزة','hb'],['eval','أداء الجهات','evpar'],['eval','للمشروع القادم','evnext'],['dis','الفك والمراحل']] },
  { g:'المتابعة والتقارير', items:[['mfu','متابعة الهيئة'],['exec','التقارير التنفيذية'],['co','الشركات'],['perf','الفرق والأداء'],['expo','الإكسبو']] },
  { g:'الإدارة', items:[['users','المستخدمون والأدوار'],['items','الكتالوج والقوائم'],['ev','السجلات والإشعارات'],['exp','التصدير والاستيراد'],['recs','السجلات'],['tools','الأدوات'],['sys','صحة النظام']] },
  { g:'المساعدة', items:[['guide','الأدلة'],['acct','حسابي']] }
];
/* A menu item may open one tab of a page: [page, label, tab]. */
function navSees(i){ return seesPage(i[0]) && (!i[2] || tabsOf(i[0]).some(function(x){ return x[0] === i[2]; })); }
function navOn(i){
  if (CUR !== i[0]) return false;
  var tab = TABS[CUR] ? tabCur(CUR) : '';
  if (i[2]) return tab === i[2];
  return !NAV.some(function(s){ return (s.items || []).some(function(o){ return o[0] === i[0] && o[2] && o[2] === tab; }); });
}
function navGroupOf(id){
  var tab = TABS[id] ? tabCur(id) : '', page = '', exact = '';
  NAV.forEach(function(s){ (s.items || []).forEach(function(i){ if (i[0] !== id) return; if (i[2] ? i[2] === tab : false) exact = exact || s.g; if (!i[2]) page = page || s.g; }); });
  return exact || page;
}

PV.NAV_ICO = {
  'يومي':'<rect x="4" y="4" width="16" height="16" rx="3"/><path d="m8.5 12 2.5 2.5 4.5-5"/>',
  'المتابعة والتقارير':'<path d="M4 20h16"/><path d="M7 16v-4M12 16V7M17 16v-7"/>',
  'الإدارة':'<path d="M4 6.5h9M17 6.5h3M4 12h3M11 12h9M4 17.5h11M19 17.5h1"/><circle cx="15" cy="6.5" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="17.5" r="2"/>',
  home:'<path d="m4 11 8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>',
  map:'<path d="M9 4 3 6.5v13.5l6-2.5 6 2.5 6-2.5V4.5L15 7 9 4z"/><path d="M9 4v13.5M15 7v13.5"/>',
  'المساعدة':'<circle cx="12" cy="12" r="8.5"/><path d="M9.6 9.4a2.5 2.5 0 1 1 3.4 2.3c-.7.3-1 .8-1 1.6"/><path d="M12 16.6v.1"/>'
};
function navIco(s){
  var p = PV.NAV_ICO[s.id || s.g];
  if (s.step) return '<b class="nstep">' + nm(s.step) + '</b>';
  return p ? '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" focusable="false">' + p + '</svg>' : s.icon;
}

function navHome(){
  var L = []; NAV.forEach(function(sec){ if (sec.solo) L.push(sec.id); else (sec.items || []).forEach(function(it){ L.push(it[0]); }); });
  return L.filter(function(k){ return typeof seesPage !== 'function' || seesPage(k); })[0] || 'acct';
}
var CUR = 'home';
PV.OPEN = {};

var NAV_Q = '';

function arNorm(x){
  return String(x || '')
    .replace(/[\u064B-\u0652\u0640]/g, '')
    .replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
    .replace(/^ال/, '').replace(/\s+/g, ' ')
    .toLowerCase().trim();
}

function subseq(hay, needle){
  var i = 0;
  for (var j = 0; j < hay.length && i < needle.length; j++)
    if (hay[j] === needle[i]) i++;
  return i === needle.length;
}

function navMatch(label, key){
  if (!NAV_Q) return true;
  var q = arNorm(NAV_Q);
  if (!q) return true;
  var a = arNorm(label), b = arNorm(t(label)), k = String(key).toLowerCase();
  return a.indexOf(q) > -1 || b.indexOf(q) > -1 || k.indexOf(q) > -1
      || subseq(a, q) || subseq(b, q) || subseq(k, q);
}

function navTabHits(pid){
  if (!NAV_Q || !TABS[pid]) return [];
  var q = arNorm(NAV_Q); if (!q || q.length < 2) return [];
  return tabsOf(pid).filter(function(tb){
    if (tb[0] === pid) return false;
    var hay = [tb[1], t(tb[1]), tb[3] || '', tb[3] ? t(tb[3]) : ''].map(arNorm).join(' ');
    return hay.indexOf(q) > -1;
  });
}
function navTabLinks(pid){
  return navTabHits(pid).map(function(tb){
    return '<a href="#" class="sub nav-tab" data-p="' + esc(pid) + '" data-navtab="' + esc(tb[0]) + '">\u21B3 ' + esc(t(tb[1])) + '</a>';
  }).join('');
}
function navHtml(){
  var box = '<div class="nav-q" style="padding:0 2px 8px">'
    + '<input id="navQ" type="search" value="' + esc(NAV_Q) + '" placeholder="'
    + esc(t('ابحث في القائمة')) + '" '
    + 'style="background:rgba(255,255,255,.07);border-color:rgba(255,255,255,.14);'
    + 'color:var(--sidebar-ink);min-height:38px;font-size:13px" aria-label="'
    + esc(t('ابحث في القائمة')) + '"></div>'
    + (!PV.VIEW_AS && typeof effRole === 'function' && effRole(ROLE) === 'admin' ? '<a href="#" class="sub" data-vaopen="1" style="opacity:.85">' + esc(t('اعرض كمستخدم')) + '</a>' : '');

  var main = navMain(), more = [];
  return box + NAV.map(function(s){
    if (s.solo){
      if (!seesPage(s.id)) return '';
      if (!navMatch(s.label, s.id) && !navTabHits(s.id).length) return '';
      return '<a href="#" class="'+(CUR===s.id?'active':'')+'" data-p="'+s.id+'" aria-label="'+esc(t(s.label))+'">'
        + '<span class="item-icon" aria-hidden="true">'+navIco(s)+'</span><span class="nav-t">'+esc(t(s.label))+'</span></a>' + navTabLinks(s.id);
    }
    var items = s.items.filter(function(i){ return navSees(i) && (navMatch(i[1], i[2] || i[0]) || (!i[2] && navTabHits(i[0]).length)); });
    if (!NAV_Q && main.length){
      items.forEach(function(i){ if (!i[2] && main.indexOf(i[0]) < 0) more.push(i); });
      items = items.filter(function(i){ return i[2] || main.indexOf(i[0]) > -1; });
    }
    if (!items.length) return '';
    var open = NAV_Q ? true : (items.some(navOn) || PV.OPEN[s.g]);
    var hc = items.some(navOn);
    return '<div class="nav-section'+(hc?' has-cur':'')+'" data-open="'+(open?'true':'false')+'" data-g="'+esc(s.g)+'">'
      + '<button type="button" class="group-toggle" data-gt aria-expanded="'+(open?'true':'false')+'" aria-label="'+esc(t(s.g))+'">'
      + '<span class="group-label"><span class="item-icon" aria-hidden="true">'+navIco(s)+'</span><span class="nav-t">'+esc(t(s.g))+'</span></span>'
      + '<span class="chevron" aria-hidden="true"></span></button><div class="group-panel"><div class="gp-head" aria-hidden="true">'+esc(t(s.g))+'</div>'
      + items.map(function(i){
          var bdg = ''; if (i[0] === 'mfu'){ try { var un = mfuUnseen(); if (un) bdg = ' <span class="tb-badge" style="position:static;display:inline-block">' + nm(un) + '</span>'; } catch (e){ LS_ERR = e; } }
          if (i[0] === 'chat' && typeof chUnread === 'function'){ try { var cu = chUnread(); if (cu) bdg = ' <span class="tb-badge" style="position:static;display:inline-block">' + nm(cu) + '</span>'; } catch (e4){ LS_ERR = e4; } }
          return '<a href="#" class="sub'+(navOn(i)?' active':'')+'" data-p="'+i[0]+'"'+(i[2]?' data-navtab="'+i[2]+'"':'')+'>'+esc(t(i[1])) + (!i[2] && navPins()[i[0]] === 'pin' ? ' <span aria-hidden="true" style="opacity:.6">\u{1F4CC}</span>' : '') + bdg + '</a>' + (i[2] ? '' : navTabLinks(i[0]));
        }).join('')
      + '</div></div>';
  }).join('') + navMoreHtml(more);
}

function navPins(){ if (!navPins.m){ try { navPins.m = JSON.parse(lsGet('drb14.navpin') || '{}') || {}; } catch (e){ LS_ERR = e; navPins.m = {}; } } return navPins.m; }
function navPinSet(id, v){ var m = navPins(); if (v) m[id] = v; else delete m[id]; try { lsSet('drb14.navpin', JSON.stringify(m)); } catch (e){ LS_ERR = e; } }
function navScores(){
  var h = typeof pageHist === 'function' ? pageHist() : {}, days = Object.keys(h).sort(), recent = days.slice(-7), sc = {}, total = 0;
  days.forEach(function(d){ var w = recent.indexOf(d) > -1 ? 2 : 1; Object.keys(h[d] || {}).forEach(function(id){ var n = +h[d][id] || 0; sc[id] = (sc[id] || 0) + n * w; total += n; }); });
  return { sc:sc, total:total };
}
function navMain(){
  var pins = navPins(), base = [];
  NAV.forEach(function(s){ if (s.solo) base.push(s.id); (s.items || []).forEach(function(i){ if (base.indexOf(i[0]) < 0) base.push(i[0]); }); });
  Object.keys(pins).forEach(function(id){ var i = base.indexOf(id); if (pins[id] === 'pin' && i < 0) base.push(id); if (pins[id] === 'more' && i > -1) base.splice(i, 1); });
  if (base.indexOf('guide') < 0) base.push('guide');
  return base;
}
navMain.MIN = 3; navMain.FLOOR = 30;
function navLiveHint(){
  var S = navScores(); if (S.total >= navMain.FLOOR) return '';
  return '<div class="hint" style="margin:4px 12px 6px;font-size:12px;opacity:.8">' + esc(t('القائمة تترتّب حسب استعمالك بعد')) + ' ' + nm(navMain.FLOOR - S.total) + ' ' + esc(t('فتحة — واضغط مطوّلًا على أي شاشة لتثبيتها فوق أو تحت')) + '</div>';
}

function navMoreHtml(more){
  if (!more.length) return '';
  var g = 'المزيد', hc = more.some(function(i){ return i[0] === CUR; }), open = hc || PV.OPEN[g];
  return '<div class="nav-section'+(hc?' has-cur':'')+'" data-open="'+(open?'true':'false')+'" data-g="'+esc(g)+'">'
    + '<button type="button" class="group-toggle" data-gt aria-expanded="'+(open?'true':'false')+'" aria-label="'+esc(t(g))+'">'
    + '<span class="group-label"><span class="item-icon" aria-hidden="true">\u22EF</span><span class="nav-t">'+esc(t(g))+'</span></span>'
    + '<span class="chevron" aria-hidden="true"></span></button><div class="group-panel"><div class="gp-head" aria-hidden="true">'+esc(t(g))+'</div>'
    + more.map(function(i){ return '<a href="#" class="sub'+(CUR===i[0]?' active':'')+'" data-p="'+i[0]+'">'+esc(t(i[1]))+'</a>' + navTabLinks(i[0]); }).join('')
    + '</div></div>';
}

var FIELD_PAGES = {

  map:   { m:'الميدان', t:'الخريطة', full:true, body:function(){ return ''; } },
  sites: { m:'الميدان', t:'المواقع', l:'الأقرب أولًا — وبحث بالشاخص.', body:function(){ return fieldList() + hiddenSitesCard() + (typeof undelCard === 'function' ? undelCard() : '') + (may('settings') ? (TYPES_OPEN ? typesCard() + '<div class="actions">' + btn('\u25B2 ' + t('إخفاء التصنيفات'), 'btn-quiet btn-sm', ' data-typesopen="0"') + '</div>' : card('' + t('التصنيفات'), '<p class="hint" style="margin:0">' + esc(t('أضف تصنيفًا أو احذفه، وانقل نقاطه إلى غيره. ولنقل نقاطٍ بعينها: حدّدها على الخريطة ثم «أو انقل المحدَّد إلى تصنيف» في لوح الإسناد.')) + '</p>', btn(t('افتح'), 'btn-secondary btn-sm', ' data-typesopen="1"'))) : ''); } },
  recs:  { m:'الميدان', t:'السجلات', l:'ما جرى في الميدان بالترتيب.', body:fieldRecords },
  tools: { m:'الميدان', t:'الأدوات', l:'التصديرات والمزامنة.', body:fieldTools }
};

PV.NAV_HIST = [];

var SCROLL_KEEP = null;

var SCROLL_SEEN = [], SCROLL_WIN = 0, SCROLL_TOPS = (typeof WeakMap === 'function') ? new WeakMap() : null; PV.SCROLL_SELS = ['#content .pop-body', '#mapUI .pop-body', '#content .sheet-body', '#content [style*="overflow:auto"]', '#mapUI [style*="overflow:auto"]'];
if (typeof document === 'object'){
  document.addEventListener('scroll', function(e){
    var el = e.target;
    if (!el || el === document || el === window){ SCROLL_WIN = window.pageYOffset || document.documentElement.scrollTop || 0; return; }
    if (typeof el.scrollTop !== 'number') return;
    var top = el.scrollTop;
    if (SCROLL_TOPS) SCROLL_TOPS.set(el, top); else el.__drbTop = top;
    if (SCROLL_SEEN.indexOf(el) < 0){ if (SCROLL_SEEN.length > 40) SCROLL_SEEN.shift(); SCROLL_SEEN.push(el); }
  }, { capture:true, passive:true });
}
function scrollGrab(){

  var boxes = [];
  SCROLL_SEEN = SCROLL_SEEN.filter(function(el){ return el.isConnected; });
  SCROLL_SEEN.forEach(function(el){
    var top = SCROLL_TOPS ? SCROLL_TOPS.get(el) : el.__drbTop; if (!top) return;
    for (var q = 0; q < PV.SCROLL_SELS.length; q++){
      var L = document.querySelectorAll(PV.SCROLL_SELS[q]), i = Array.prototype.indexOf.call(L, el);
      if (i > -1){ boxes.push([PV.SCROLL_SELS[q], i, top]); return; }
    }
  });
  var keys = {};
  SCROLL_SEEN.forEach(function(el){ var k = el.getAttribute && el.getAttribute('data-keepscroll'); if (!k) return; var tp = SCROLL_TOPS ? SCROLL_TOPS.get(el) : el.__drbTop; if (tp) keys[k] = tp; });
  SCROLL_KEEP = { win:SCROLL_WIN, boxes:boxes, keys:keys };
}
function scrollBack(sameScreen){
  var K = SCROLL_KEEP; SCROLL_KEEP = null;
  if (!sameScreen || !K){ window.scrollTo(0, 0); return; }
  K.boxes.forEach(function(b){
    var L = document.querySelectorAll(b[0]);
    if (L[b[1]]) L[b[1]].scrollTop = b[2];
  });
  Object.keys(K.keys || {}).forEach(function(k){ var e = document.querySelector('[data-keepscroll="' + k.replace(/"/g, '') + '"]'); if (e) e.scrollTop = K.keys[k]; });
  if (K.win) window.scrollTo(0, K.win);
}

PV.PERF = { r:[], p:[] }; PV.COLD_N = 0;
function perfNote(kind, ms){ var L = PV.PERF[kind]; if (!L) return; L.push(Math.round(ms)); if (L.length > 30) L.shift(); if (kind === 'r'){ try { liteMeasure(ms); } catch (eLM){ LS_ERR = eLM; } } }
function perfAvg(kind){ var L = PV.PERF[kind] || []; return L.length ? Math.round(L.reduce(function(a, b){ return a + b; }, 0) / L.length) : 0; }

var VIT = { day:'', open:null, lcp:[], inp:[], cls:0, lt:0, pages:{}, sup:{} };
function vitDay(){
  var day = dayKey();
  if (VIT.day !== day){ VIT.day = day; VIT.lcp = []; VIT.inp = []; VIT.cls = 0; VIT.lt = 0; VIT.pages = {}; }
  return VIT;
}
function vitPush(list, v){ if (typeof v !== 'number' || !isFinite(v)) return; list.push(Math.round(v)); if (list.length > 300) list.shift(); }
function vitPage(id, ms){ var V = vitDay(); if (!id) return; var L = V.pages[id] = V.pages[id] || []; vitPush(L, ms); }
function vitObserve(type, opts, fn){
  if (typeof PerformanceObserver !== 'function') return false;
  try {
    var sup = PerformanceObserver.supportedEntryTypes;
    if (sup && sup.indexOf(type) < 0) return false;
    var po = new PerformanceObserver(function(l){ try { fn(l.getEntries()); } catch (e){ VIT.err = 1; } });
    po.observe(Object.assign({ type:type, buffered:true }, opts || {}));
    return true;
  } catch (e){ return false; }
}
function perfVitalsInit(){
  vitDay();
  VIT.sup.lcp = vitObserve('largest-contentful-paint', {}, function(es){ es.forEach(function(e){ vitPush(VIT.lcp, e.startTime); }); });
  VIT.sup.inp = vitObserve('event', { durationThreshold:16 }, function(es){ es.forEach(function(e){ if (e.interactionId) vitPush(VIT.inp, e.duration); }); });
  VIT.sup.cls = vitObserve('layout-shift', {}, function(es){ es.forEach(function(e){ if (!e.hadRecentInput && typeof e.value === 'number') VIT.cls += e.value; }); });
  VIT.sup.lt  = vitObserve('longtask', {}, function(es){ VIT.lt += es.length; });
}

function vitMapReady(){
  if (VIT.open !== null) return;
  var t = (typeof performance === 'object' && performance.now) ? performance.now() : (Date.now() - PV.BOOT_AT);
  VIT.open = Math.round(t);
  try { if (typeof performance === 'object' && performance.mark) performance.mark('drb-map-ready'); } catch (e){ VIT.err = 1; }
}
function p75(list){ if (!list || !list.length) return null; var a = list.slice().sort(function(x, y){ return x - y; }); return a[Math.min(a.length - 1, Math.max(0, Math.ceil(a.length * 0.75) - 1))]; }
function vitSum(list){ return list && list.length ? { n:list.length, p75:p75(list), max:Math.max.apply(null, list) } : null; }
function perfSummary(){
  var V = vitDay(), pages = {};
  Object.keys(V.pages).forEach(function(k){ pages[k] = vitSum(V.pages[k]); });
  return { day:V.day, open:V.open, lcp:VIT.sup.lcp ? vitSum(V.lcp) : null, inp:VIT.sup.inp ? vitSum(V.inp) : null,
           cls:VIT.sup.cls ? Math.round(V.cls * 1000) / 1000 : null, lt:VIT.sup.lt ? V.lt : null, pages:pages };
}

function focusGrab(){
  var el = document.activeElement;
  if (!el || !el.tagName) return null;
  var tag = el.tagName.toLowerCase();
  if (tag !== 'input' && tag !== 'textarea') return null;
  var sel = '';
  if (el.id) sel = '#' + el.id;
  else {
    for (var i = 0; i < el.attributes.length; i++){
      var a = el.attributes[i];
      if (a.name.indexOf('data-') === 0){ sel = '[' + a.name + '="' + a.value.replace(/"/g, '\\"') + '"]'; break; }
    }
  }
  if (!sel) return null;
  var pos = null;
  try { pos = el.selectionStart; } catch (e){ pos = null; }
  return { sel:sel, pos:pos };
}
function focusBack(g){
  if (!g) return;
  var el;
  try { el = document.querySelector(g.sel); } catch (e){ return; }
  if (!el || el === document.activeElement) return;
  try {
    el.focus({ preventScroll:true });
    if (g.pos != null && el.setSelectionRange) el.setSelectionRange(g.pos, g.pos);
  } catch (e){ LS_ERR = e; }
}

/* Phone bar: the three screens this role opens most, and the menu, within thumb reach. */
var MBAR = [['home', 'اليوم', '<path d="M4 11.5 12 5l8 6.5"/><path d="M6.5 10v9.5h11V10"/><path d="M10 19.5v-5h4v5"/>'], ['map', 'الخريطة', '<path d="M9 4 3 6.5v13.5l6-2.5 6 2.5 6-2.5V4.5L15 7 9 4z"/><path d="M9 4v13.5M15 7v13.5"/>'],
  ['mywork', 'شغلي', '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="m8.5 12 2.5 2.5 4.5-5"/>'],
  ['sites', 'المواقع', '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/>'],
  ['mfu', 'المتابعة', '<path d="M4 20h16"/><path d="M7 16v-4M12 16V7M17 16v-7"/>'],
  ['exec', 'التقارير', '<path d="M6 3.5h8l4 4v13H6z"/><path d="M9 12h6M9 16h6"/>'],
  ['inv', 'المخزون', '<path d="M3.5 7.5 12 3.5l8.5 4v9L12 20.5l-8.5-4v-9z"/><path d="M3.5 7.5 12 11.5l8.5-4M12 11.5v9"/>'],
  ['fleet', 'السيارات', '<path d="M3 16V8.5h11V16M14 11h4l3 3v2h-7"/><circle cx="7" cy="17" r="1.8"/><circle cx="17.5" cy="17" r="1.8"/>'],
  ['chat', 'المحادثات', '<path d="M4 5h16v11H9l-5 4z"/>']];
function mbarHtml(){
  var ic = function(p){ return '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>'; };
  var L = MBAR.filter(function(m){ return seesPage(m[0]) && !(m[0] === 'mywork' && !isCrewRole(ROLE) && seesPage('sites')); }).slice(0, 4);
  return L.map(function(m){ var on = CUR === m[0]; return '<a href="#" data-p="' + m[0] + '" class="' + (on ? 'on' : '') + '"' + (on ? ' aria-current="page"' : '') + '>' + ic(m[2]) + '<span>' + esc(t(m[1])) + '</span></a>'; }).join('')
    + '<button type="button" data-nav>' + ic('<path d="M4 7h16M4 12h16M4 17h16"/>') + '<span>' + esc(t('القائمة')) + '</span></button>';
}
function mbarSync(){
  var b = document.getElementById('mbar');
  if (!b){ b = document.createElement('nav'); b.id = 'mbar'; document.getElementById('app').appendChild(b); }
  b.setAttribute('aria-label', t('التنقّل السريع'));
  b.innerHTML = mbarHtml();
}
if (typeof document === 'object' && document.addEventListener){
  var mbarKb = function(e){ var f = e.target; document.body.classList.toggle('kb', e.type === 'focusin' && !!f && /^(INPUT|TEXTAREA|SELECT)$/.test(f.tagName) && !/^(checkbox|radio|button|file)$/.test(f.type)); };
  document.addEventListener('focusin', mbarKb); document.addEventListener('focusout', mbarKb);
}
