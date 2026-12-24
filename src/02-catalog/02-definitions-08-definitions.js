/* Canonical definitions used everywhere: visit/survey/installation states, challenge categories (chalCats), location choices (locOpts/locApplies), helper predicates. Define a definition here only. */
function svVisited(r){ return !!r && !r.deleted; }

function svReached(r){ return !!r && !r.deleted && (!r.access || r.access === 'تم الوصول'); }
function svStuck(r){ return !!r && !r.deleted && !svReached(r); }
function svDone(r){ return svReached(r) && r.review !== 'revisit'; }
function svHasChal(r){ return chalKeys((r && r.chals) || []).some(function(k){ return k && k !== 'لا توجد تحديات'; }); }
function svNeedsRevisit(r){ return svVisited(r) && (svStuck(r) || r.review === 'revisit'); }

function svHasChalAny(r){ return !!r && chalCats(r).length > 0; }
function svClean(r){ return svVisited(r) && ((r.id && insDone(r.id)) || (svDone(r) && !svHasChalAny(r))); }
function svObstacle(r){ return svVisited(r) && !svClean(r); }

PV.CHAL_SHOW = { 'المدخل غير واضح — لم يُستدل عليه':'المدخل غير واضح — يحتاج تحديد', 'أخرى':'ملاحظات فنية متنوعة' };
function chalShow(k){ return t(PV.CHAL_SHOW[k] || k); }

function insStatusIs(v, want){ var n = function(x){ return String(x || '').replace(/[\u064B-\u0652\u0670]/g, '').trim(); }; return n(v) === n(want); }

function insCanon(v){
  var L = ['مُركّب', 'قيد التركيب', 'متعذّر', 'مُعاد', 'مسودّة', 'مجدول'];
  var strip = function(x){ return String(x || '').replace(/[\u064B-\u0652\u0670]/g, '').trim(); }, n = strip(v);
  for (var i = 0; i < L.length; i++) if (strip(L[i]) === n) return L[i];
  return v;
}
function insCanonApply(){
  var I = STATE.inss || {};
  Object.keys(I).forEach(function(k){ var r = I[k]; if (r && r.status){ var c = insCanon(r.status); if (c !== r.status) r.status = c; } });
}
function insDone(id){
  var r = STATE.inss[id];
  return !!(r && insStatusIs(r.status, 'مُركّب'));
}
function handOf(id){
  var r = STATE.inss[id];
  return (r && r.hand) || null;
}
function handDone(id){ return !!handOf(id); }
function disDone(id){
  var r = STATE.diss ? STATE.diss[id] : null;
  return !!(r && r.status === 'تم الفك');
}

function siteKey(x){
  if (!x) return '';

  if (x.type === 'مجمع' && x.sign){
    var sg = String(x.sign).trim();
    if (sg && !/[?]|null/i.test(sg)) return sg;
  }
  if (x.type === 'ممر' && x.work === 'إعادة تركيب ٢٠٢٦'){ var m = /ممر\s+([A-Za-z][\w\-.]*)/.exec(String(x.name || '')); if (m) return m[1]; }
  return x.id;
}

function siteOf(o){ if (!o) return o; if (o.type) return o; if (o.site && o.site.id) return o.site; return (typeof siteFind === 'function' && siteFind(o.id)) || o; }
function siteShared(x){
  if (!x || x.type !== 'مجمع' || !x.sign) return 1;
  var U = siteShared.u; if (!U || U.n !== (STATE.sites || []).length){ U = siteShared.u = { n:(STATE.sites || []).length, c:{} }; (STATE.sites || []).forEach(function(y){ if (y.type === 'مجمع' && y.sign){ var k = y.zone + '|' + String(y.sign).trim(); U.c[k] = (U.c[k] || 0) + 1; } }); }
  return U.c[x.zone + '|' + String(x.sign).trim()] || 1;
}
function siteIdHtml(x){ if (!x) return ''; var k = siteKey(x), sh = siteShared(x) > 1 && x.co;

  return '<b class="num" data-fly="' + esc(x.id) + '" role="link" title="' + esc(t('على الخريطة')) + '" style="cursor:pointer;text-decoration:underline dotted">' + bdi(k) + '</b>' + (sh ? '<div class="hint" style="margin:0;font-size:12px">' + esc(x.co) + '</div>' : '') + (k !== x.id ? '<div class="num hint" style="margin:0;font-size:12px">' + bdi(x.id) + '</div>' : ''); }
function siteKeyLabel(x){ return x && x.type === 'مجمع' ? 'رقم الشاخص' : (x && x.type === 'ممر' && siteKey(x) !== x.id ? 'الاسم في ٢٠٢٦' : 'المعرّف'); }

function siteLocked(id){
  if (insDone(id)) return 'رُكّبت';
  if (handDone(id)) return 'سُلّمت';
  if (STATE.diss && STATE.diss[id]) return 'لها سجل فك';
  if (STATE.maints && STATE.maints[id]) return 'لها سجل صيانة';
  return '';
}

function siteOvDec(v){
  if (!v || typeof v.iotJ !== 'string') return v;
  var o = Object.assign({}, v); try { o.iot = JSON.parse(v.iotJ); } catch (e){ LS_ERR = e; } delete o.iotJ; return o;
}
function siteOvIncoming(id, v){
  if (!id || !v) return false;
  v = siteOvDec(v);
  STATE.siteOv = STATE.siteOv || {};
  var before = !!(STATE.siteOv[id] && STATE.siteOv[id].hidden);
  STATE.siteOv[id] = Object.assign({}, STATE.siteOv[id] || {}, v);
  STATE.sites = (STATE.sites || []).concat(STATE.hiddenSites || []);
  siteOvApply();
  if (before !== !!STATE.siteOv[id].hidden){ CORE.saveSoon(); if (typeof mapPaint === 'function' && CUR === 'map') mapPaint(); }
  return true;
}

var VISIT_WHY = [
  { k:'closed',  n:'الطريق أو البوابة مغلقة',             who:'الشركة أو الحراسة', photo:true, sup:[{ p:'الشركة أو الحراسة', s:'فتح الطريق أو البوابة وتسهيل دخول الفريق' }] },
  { k:'denied',  n:'منعتنا جهة (حراسة أو شركة أو أمن)',    who:'الشركة أو الحراسة', photo:true, sup:[{ p:'الشركة أو الحراسة', s:'إذن دخول الفريق للموقع' }] },
  { k:'permit',  n:'يحتاج تصريحًا أو تواصلًا رسميًّا',      who:'الهيئة', sup:[{ p:'الهيئة', s:'تصريح أو خطاب رسمي للجهة المعنية' }] },
  { k:'missing', n:'الموقع غير موجود أو غير مطابق للسجل',  who:'الهيئة — تصحيح السجل' },
  { k:'other',   n:'تحت الإنشاء أو منشأة جهة أخرى',        who:'الجهة المالكة', sup:[{ p:'الجهة المالكة', s:'التنسيق قبل التركيب' }] }
];
var CHAL_CATS = [
  { k:'mount',  n:'لا يوجد سطح تثبيت — يحتاج هيكلًا أو عمودًا',  who:'المقاول — تصنيع هيكل' },
  { k:'beam',   n:'العارضة ناقصة أو عليها ديكور أو لافتات',      who:'المقاول — تصنيع هيكل' },
  { k:'entry',  n:'المدخل غير واضح — يحتاج تحديد',                who:'المقاول — زيارة تقنية' },
  { k:'multi',  n:'مداخل متعددة أو مدخل مشترك',                  who:'المقاول — دراسة الموقع' },
  { k:'wide',   n:'المسار أو البوابة أعرض من طقم واحد',          who:'المقاول — طقم إضافي' },
  { k:'block',  n:'عائق في الموقع (إنشائي أو درج أو حواجز أو حفر أو نفق أو كوبري)', who:'الشركة أو الجهة المالكة', sup:[{ p:'الشركة أو الجهة المالكة', s:'إزالة العائق أو الإذن بالتركيب' }] },
  { k:'height', n:'ارتفاع صعب أو مبنى متعدد الأدوار',             who:'المقاول — معدات' },
  { k:'legacy', n:'منظومة قائمة لجهة أخرى',                       who:'الجهة المالكة', sup:[{ p:'الجهة المالكة', s:'التنسيق مع منظومتها القائمة' }] }
];
if (prjGen()){ VISIT_WHY = PV.PRJ.why || PV.TPL_WHY; CHAL_CATS = PV.PRJ.cc || PV.TPL_CC; }
function arKey(s){ return String(s || '').replace(/[\u064B-\u0652\u0640\u200f\u200e]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة(?=\s|$)/g, 'ه').replace(/ى(?=\s|$)/g, 'ي').replace(/\s+/g, ' ').trim(); }

PV.WHY_RULES = [
  ['permit',  /تصريح|تواصل رسمي|التصوير ممنوع/],
  ['denied',  /منعنا|تم منع|منع الدخول من|من قبل شرك|حراس|الامن|امن الدول/],
  ['closed',  /مغلق|مقفل|اغلاق|مسدود/],
  ['missing', /غير موجود|لم يستدل|غير صحيح|لا يوجد شاخص|لا يوجد مجمع|ملامح|رصدت مرتين|الرقم/],
  ['other',   /انشاء|الدفاع المدني|هيئه|قوات|ربوه|خدمات فقط|المطور/]
];
function visitWhy(r){
  if (!r || r.deleted || !svStuck(r)) return null;
  if (r.why && whyList().some(function(o){ return o.k === r.why; })) return r.why;
  var txt = arKey([r.note, r.chal_note, r.chalNote].join(' '));
  for (var i = 0; i < PV.WHY_RULES.length; i++) if (PV.WHY_RULES[i][1].test(txt)) return PV.WHY_RULES[i][0];
  return { 'منع دخول':'denied', 'غير موجود':'missing', 'يحتاج تصريح':'permit' }[r.access] || null;
}

PV.CHAL_FROM = { 'العارضة الحديدية ناقصة أو غير مكتملة':'beam', 'يوجد ديكور أو لافتات على العارضة':'beam', 'المدخل غير واضح — لم يُستدل عليه':'entry',
  'المدخل مشترك مع مجمع آخر':'multi', 'المسار أعرض من طقم واحد':'wide', 'عائق إنشائي':'block', 'المسار تحت كوبري':'block', 'المسار داخل نفق':'block',
  'تصميم المدخل لا يسمح بالتركيب':'block', 'ازدحام دائم يمنع العمل نهارًا':'block', 'لا يوجد مسار كابل':'block', 'ارتفاع صعب الوصول':'height', 'مبنى متعدد الأدوار (أبراج)':'height' };
PV.CHAL_RULES = [
  ['legacy', /كاميرا (واحده )?متحرك|متحركه|قارئات لشرك|تركيبات قارئ/],
  ['wide',   /عرض|عرضها|واسع|كاميرتين|اتنين كاميرا|اتني كاميرا|عدد اتن/],
  ['multi',  /بوابات|بوابتين|مدخلين|مداخل|منفصل|مجمعين|مشترك|بوابه ممر|اكثر من بوابه|اكثر من مدخل|دراسه/],
  ['entry',  /مختلف|لم يستدل|استدلال|لا يوجد لوحه|شاخص|ملامح|سور|الخريطه|غير صحيح|الرقم|يستدل/],
  ['beam',   /شاسي|عارضه/],
  ['block',  /درج|كونتينر|حفر|صبات|مظله|انارات|عائق|مائل|ضيق|المطبخ|مغلق|مقفل/],
  ['mount',  /قائم|هيكل|عمود|عامود|لوح|سطح|تثبيت/]
];
PV.CHAL_NONE_RX = /يمكن التركيب عليها مباشره|دون الحاجه الي هيكل|دون هيكل|^\(? ?ربوه مني ?\)?$/;
PV.CC_MEMO = (typeof WeakMap === 'function') ? new WeakMap() : null;
function chalCats(r){
  if (!r || r.deleted) return [];
  if (PV.CC_MEMO){ var mm = PV.CC_MEMO.get(r), ver = typeof CFG_VER === 'number' ? CFG_VER : 0; if (mm && mm.v === ver) return mm.c.slice(); var cc = chalCats0(r); PV.CC_MEMO.set(r, { v:ver, c:cc }); return cc.slice(); }
  return chalCats0(r);
}

function locChalKeys(r){
  var x = r && typeof siteFind === 'function' ? siteFind(r.id) : null; if (!x || !locApplies(x)) return [];
  var L = locList(r.loc), out = [], can = L.indexOf('على مظلة') > -1;
  if (L.some(function(v){ return v === 'تحت كوبري' || v === 'مدخل نفق' || v === 'مخرج نفق' || v === 'نفق — غير محدد'; })) out.push('block');
  if ((L.indexOf('لوحة استرشادية') > -1 && !can) || L.indexOf('بدون إطار معدني للتثبيت') > -1) out.push('mount');
  return out;
}

function locOnly(x){ if (prjGen()) return false; return !!x && (x.type === 'ممر' || x.type === 'جسر'); }

function recMove(r){
  if (!r) return null; if (r.moved && +r.moved.lat && +r.moved.lng) return r.moved;
  var L = r.loc; if (L && !Array.isArray(L) && +L.lat && +L.lng) return L;
  if (Array.isArray(L)) for (var i = 0; i < L.length; i++) if (L[i] && typeof L[i] === 'object' && +L[i].lat && +L[i].lng) return L[i];
  return null;
}
function chalCats0(r){
  var x0 = r && r.id && typeof siteFind === 'function' ? siteFind(r.id) : null; if (x0 && locOnly(x0)) return locChalKeys(r);
  var lk = locChalKeys(r), mg = function(a){ lk.forEach(function(k){ if (a.indexOf(k) < 0) a.push(k); }); return a; };
  if (Array.isArray(r.chalCats) && r.chalCats.length) return mg(r.chalCats.slice());
  var out = [], add = function(k){ if (out.indexOf(k) < 0) out.push(k); };
  (Array.isArray(r.chals) ? r.chals : []).forEach(function(c){
    c = String(c || '').trim(); if (!c || c === 'لا توجد تحديات') return;
    var cd = ccList().filter(function(o){ return o.n === c || o.base === c; })[0]; if (cd){ add(cd.k); return; }
    if (/^لا يوجد سطح تثبيت/.test(c)){ add('mount'); return; }
    if (PV.CHAL_FROM[c]){ add(PV.CHAL_FROM[c]); return; }
    var nc = arKey(c); if (/^المدخل غير واضح/.test(nc)){ add('entry'); return; }
    if (/^اخري/.test(nc)){
      var txt = arKey(r.chal_note || r.chalNote || r.note || '');
      if (PV.CHAL_NONE_RX.test(txt)) return;
      for (var i = 0; i < PV.CHAL_RULES.length; i++) if (PV.CHAL_RULES[i][1].test(txt)){ add(PV.CHAL_RULES[i][0]); return; }
      add('review'); return;
    }
    add('review');
  });
  return mg(out);
}

if (!('cats' in CFG)) CFG.cats = null;
PV.CAT_LEGACY = { entry:['تحتاج زيارة تقنية — المدخل غير واضح'] };
function catMerge(base, ov){
  var L = base.map(function(o){ return { k:o.k, n:o.n, who:o.who, photo:!!o.photo, base:o.n, sup:o.sup ? o.sup.slice() : null }; });
  (Array.isArray(ov) ? ov : []).forEach(function(o){
    if (!o || !o.k) return; var e = L.filter(function(x){ return x.k === o.k; })[0];
    if (e){ if (o.n && !(PV.CAT_LEGACY[o.k] && PV.CAT_LEGACY[o.k].indexOf(String(o.n)) > -1)) e.n = String(o.n);    if (o.who != null && String(o.who) !== String(e.who)){ e.who = String(o.who); e.sup = null; } if (o.photo != null) e.photo = !!o.photo; e.off = !!o.off;
      if (Array.isArray(o.sup) && o.sup.length) e.sup = o.sup.map(function(x){ return { p:String(x.p || ''), s:String(x.s || '') }; }).filter(function(x){ return x.p; }); }
    else if (o.n) L.push({ k:String(o.k), n:String(o.n), who:String(o.who || ''), photo:!!o.photo, off:!!o.off, extra:true, sup:Array.isArray(o.sup) ? o.sup.map(function(x){ return { p:String(x.p || ''), s:String(x.s || '') }; }).filter(function(x){ return x.p; }) : null });
  });
  return L;
}
function catCached(name, base, ov){ var c = catCached[name]; if (c && c.ref === ov && c.v === CFG_VER) return c.L; var L = catMerge(base, ov); catCached[name] = { ref:ov, v:CFG_VER, L:L }; return L; }
function whyList(){ return catCached('why', VISIT_WHY, CFG.cats && CFG.cats.why); }
function ccList(){ return catCached('cc', CHAL_CATS, CFG.cats && CFG.cats.cc); }

function supOf(o){
  if (!o) return [];
  if (Array.isArray(o.sup) && o.sup.length) return o.sup;
  var w = String(o.who || '').trim(); if (!w) return [];
  var i = w.indexOf(' — '); return [{ p:i > 0 ? w.slice(0, i).trim() : w, s:i > 0 ? w.slice(i + 3).trim() : '' }];
}
function supParties(o){ var seen = {}; return supOf(o).map(function(x){ return x.p; }).filter(function(p){ if (!p || seen[p]) return false; seen[p] = 1; return true; }).join('، '); }
function whyOf(k){ return whyList().filter(function(o){ return o.k === k; })[0] || null; }
function ccOf(k){ return ccList().filter(function(o){ return o.k === k; })[0] || null; }

PV.WHY_ACCESS = { closed:'منع دخول', denied:'منع دخول', permit:'يحتاج تصريح', missing:'غير موجود', other:'منع دخول' };

function chalOther(){ return 'أخرى — اذكرها في وصف التحدي'; }

function appUrl(){ try { return location.origin + location.pathname.replace(/[^\/]*$/, ''); } catch (e){ return './'; } }
function locApplies(x){ if (prjGen()) return false; return !!x && x.type !== 'مجمع' && x.type !== 'LPR'; }

function locOpts(){ return ['لا شيء مما سبق', 'تحت كوبري', 'مدخل نفق', 'مخرج نفق', 'لوحة استرشادية', 'بدون إطار معدني للتثبيت', 'على مظلة']; }

function locList(v){

  if (Array.isArray(v)) return v.filter(function(x){ return typeof x === 'string' && x.trim() && !/^\[object /.test(x); });
  if (v && typeof v === 'object') return [];
  var s0 = String(v || '').trim(); if (!s0) return [];
  if (s0 === 'مدخل أو مخرج نفق') return ['نفق — غير محدد'];
  if (s0 === 'تحت كوبري وعند نفق') return ['تحت كوبري', 'نفق — غير محدد'];
  return [s0];
}
function chalNames(){ return ['لا توجد تحديات'].concat(ccList().filter(function(o){ return !o.off; }).map(function(o){ return o.n; })).concat([chalOther()]); }

function chalsToCats(chals, note){
  var L = Array.isArray(chals) ? chals : [], names = chalNames();
  if (L.every(function(c){ return names.indexOf(c) > -1; })) return L.slice();
  var ks = chalCats({ chals:L, chal_note:note, note:note }).filter(function(k){ return k !== 'review' && ccOf(k); });
  var out = ks.map(function(k){ return ccOf(k).n; });
  if (!out.length && L.indexOf('لا توجد تحديات') > -1) out.push('لا توجد تحديات');
  return out;
}

function stuckAge(r){ return r && svStuck(r) ? Math.floor((Date.now() - (+r.stuckSince || +r.at || Date.now())) / 864e5) : 0; }
function stuckEsc(r){ return !!(r && svStuck(r) && ((+r.tries || 1) >= 3 || stuckAge(r) >= 10)); }

function chalCatNames(r){
  var note = String((r && (r.chal_note || r.chalNote || r.note)) || '').replace(/\s+/g, ' ').trim();
  return chalCats(r).map(function(k){
    if (k !== 'review') return ccOf(k) ? t(ccOf(k).n) : k;
    return note ? (note.length > 70 ? note.slice(0, 70) + '…' : note) : t('تحدٍّ بلا وصف — يراجعه المهندس');
  });
}
function svStateText(r){
  if (!svVisited(r)) return t('لم تُزر بعد');
  if (svStuck(r)){ var w = visitWhy(r); return t('لم يُمسح') + ': ' + (w && whyOf(w) ? t(whyOf(w).n) : t('بلا سبب مسجّل — يصنّفه المهندس')); }
  var cc = chalCatNames(r), pre = r.review === 'revisit' ? t('تحتاج زيارة تقنية — أعادها المهندس') : '';
  return [pre, cc.length ? cc.join('، ') : (pre ? '' : t('لا توجد تحديات'))].filter(Boolean).join(' \u00b7 ');
}

PV.PH_FETCH = {};
function photosFetchSite(siteId){
  if (!siteId || PV.PH_FETCH[siteId] === 'run' || PV.PH_FETCH[siteId] === 'done' || PV.PH_FETCH[siteId] === 'none') return;
  if (!(typeof FB === 'object' && FB.ready && FB.db && typeof DB === 'object')){ PV.PH_FETCH[siteId] = 'err'; return; }
  PV.PH_FETCH[siteId] = 'run';
  DB.col('photos').where('site', '==', siteId).limit(40).get().then(function(sn){
    capSeen(sn, 40, 'صور النقطة');
    FB.readCount = (FB.readCount || 0) + sn.size; STATE.photos = STATE.photos || {};
    sn.forEach(function(d){ STATE.photos[d.id] = photoSlim(Object.assign({}, STATE.photos[d.id] || {}, d.data())); }); if (sn.size) PV.PH_DIRTY = true, phTouch();
    PV.PH_FETCH[siteId] = sn.size ? 'done' : 'none'; if (typeof render === 'function') render(1);
  }).catch(function(e){ PV.PH_FETCH[siteId] = 'err'; LS_ERR = e; if (typeof render === 'function') render(1); });
}

function photosMissingLine(siteId, rec){
  var n = (rec && Array.isArray(rec.photos) ? rec.photos.length : 0) || (rec && +rec.phN) || 0; if (!n) return '';
  var st = PV.PH_FETCH[siteId]; if (!st) { photosFetchSite(siteId); st = PV.PH_FETCH[siteId]; }
  var msg = st === 'run' ? t('جارٍ جلبُها من القاعدة…')
    : st === 'none' ? t('لم تُرفع من جهاز') + ' ' + dispName(rec.by || '') + ' ' + t('بعد — تبقى في طابوره حتى يفتح التطبيق على الشبكة')
    : st === 'err' ? t('تعذّر الجلب الآن — أعد المحاولة على الشبكة') : t('لم تصل هذا الجهاز بعد');
  return '' + t('الصور') + ': ' + nm(n) + ' \u00b7 ' + msg;
}

function phExpected(r){ return r ? Math.max(+r.phN || 0, Array.isArray(r.photos) ? r.photos.length : 0) : 0; }
function phOnDrive(id){ return photosOf(id).filter(function(p){ return !p[1].del && (p[1].driveId || p[1].link); }).length; }
function phGap(r, id){ if (!svVisited(r)) return 0; var n = phExpected(r); return n ? Math.max(0, n - phOnDrive(id)) : 0; }
function photosBackfill(force){
  if (!(typeof FB === 'object' && FB.ready && FB.db && typeof DB === 'object' && DB.col)) return Promise.resolve(0);
  if (!(typeof rankOf === 'function' && rankOf(ROLE) >= rankOf('supervisor'))) return Promise.resolve(0);
  if (!force && STATE.meta.phFull && Date.now() - STATE.meta.phFull < 7 * 864e5) return Promise.resolve(0);
  if (photosBackfill.run) return photosBackfill.run;
  var n = 0, last = null;
  var step = function(){
    var q = DB.col('photos').orderBy('_at').limit(1000); if (last != null) q = q.startAfter(last);
    return q.get().then(function(sn){
      FB.readCount = (FB.readCount || 0) + sn.size; STATE.photos = STATE.photos || {};
      sn.forEach(function(d){ var x = d.data() || {}; STATE.photos[d.id] = photoSlim(Object.assign({}, STATE.photos[d.id] || {}, x)); if (x._at != null) last = x._at; n++; }); if (sn.size) PV.PH_DIRTY = true, phTouch();
      if (sn.size === 1000 && last != null) return step();
      STATE.meta.phFull = Date.now(); if (CORE.saveSoon) CORE.saveSoon(); photosBackfill.run = null;
      if (typeof statBump === 'function') statBump(); if (typeof render === 'function') render(1); return n;
    });
  };
  photosBackfill.run = step().catch(function(e){ photosBackfill.run = null; LS_ERR = e; return 0; });
  return photosBackfill.run;
}

function phQueueAge(){ var Q = (typeof PHOTO_Q === 'object' && PHOTO_Q) || []; if (!Q.length) return 0; var old = Q.reduce(function(m, it){ return Math.min(m, +it.at || Date.now()); }, Date.now()); return Math.floor((Date.now() - old) / 60000); }

PV.TECH_BT_RX = /تحت (ال)?(جسر|كوبري|كبري)|كوبري|كبري|نفق|انفاق/;
function techVisit(x, r){
  if (!x || !r || r.deleted || !svDone(r)) return false;
  if (x.techDone) return false;
  if (typeof insDone === 'function' && insDone(x.id)) return false;
  var cc = chalCats(r);
  if (x.type === 'ممر' && cc.indexOf('mount') > -1) return true;
  if (locList(r.loc).some(function(v){ return /كوبري|نفق/.test(v); })) return true;
  var nm0 = {}; ccList().forEach(function(o){ nm0[o.n] = 1; if (o.base) nm0[o.base] = 1; });
  var parts = (Array.isArray(r.chals) ? r.chals : []).filter(function(c){ return !nm0[c]; });
  return PV.TECH_BT_RX.test(arKey(parts.concat([r.note || '', r.chal_note || '']).join(' ')));
}

function photoSlim(x){ if (x && typeof x.data === 'string' && x.data.length > 500){ x = Object.assign({}, x); delete x.data; } return x; }

function photosPullAllowed(){ return !PV.LITE && typeof rankOf === 'function' && rankOf(ROLE) >= rankOf('supervisor'); }
PV.PH_DIRTY = false;

PV.LITE = typeof BOOT_GUARD === 'object' && BOOT_GUARD && BOOT_GUARD.crashes >= 2;
function liteOff(){ PV.LITE = false; try { bootOk('full'); } catch (e){ LS_ERR = e; } toast(t('عاد الوضع الكامل')); try { location.reload(); } catch (e2){ LS_ERR = e2; } }

function ownCache(k){ return String(k).indexOf('darbeel-') === 0; }
function ownScope(r){ return !!r && r.scope === new URL('./', location.href).href; }
function ownKeysClear(){ try { var L = []; for (var i = 0; i < localStorage.length; i++) L.push(localStorage.key(i)); L.forEach(function(k){ if (/^drb(14)?[.]/.test(k)) localStorage.removeItem(k); }); } catch (e){ LS_ERR = e; } }

function appResetGo(){
  var q = (STATE.queue || []).filter(function(it){ return it && it.kind !== 'presence' && it.kind !== 'stats'; }).length, pq = (typeof PHOTO_Q === 'object' && PHOTO_Q) ? PHOTO_Q.length : 0;
  if (q || pq){
    if (!STATE.meta.online){ toast(t('افتح الشبكة أولًا — على الجهاز') + ' ' + nm(q) + ' ' + t('كتابة و') + nm(pq) + ' ' + t('صورة لم تُرفع')); return false; }
    toast(t('يُرفَع ما على الجهاز أولًا…')); try { if (typeof photoFlush === 'function') photoFlush(); if (CORE.flush) CORE.flush(); } catch (e){ LS_ERR = e; }
    setTimeout(function(){ var q2 = (STATE.queue || []).filter(function(it){ return it && it.kind !== 'presence' && it.kind !== 'stats'; }).length, p2 = (PHOTO_Q || []).length; if (q2 || p2) toast(t('لم يُرفَع كل شيء بعد — أعد المحاولة بعد قليل')); else appResetGo(); }, 6000);
    return false;
  }
  if (!window.confirm(t('إعادة ضبط التطبيق على هذا الجهاز: يُمحى الكاش والمخزن المحلي ويُعاد التحميل نظيفًا. لا يمس السحابة. متأكد؟'))) return false;
  var dev = lsGet('drb14.dev'), done = function(){ try { if (dev) lsSet('drb14.dev', dev); } catch (e){ LS_ERR = e; } try { location.reload(); } catch (e2){ LS_ERR = e2; } };
  Promise.resolve()
    .then(function(){ return (typeof caches === 'object' && caches.keys) ? caches.keys().then(function(ks){ return Promise.all(ks.filter(ownCache).map(function(k){ return caches.delete(k); })); }) : null; })
    .then(function(){ return (navigator.serviceWorker && navigator.serviceWorker.getRegistrations) ? navigator.serviceWorker.getRegistrations().then(function(rs){ return Promise.all(rs.filter(ownScope).map(function(r){ return r.unregister(); })); }) : null; })
    .then(function(){ return new Promise(function(res){ try { var rq = indexedDB.deleteDatabase(PV.IDB_NAME); rq.onsuccess = rq.onerror = rq.onblocked = function(){ res(); }; setTimeout(res, 4000); } catch (e){ LS_ERR = e; res(); } }); })
    .then(function(){ ownKeysClear(); done(); })
    .catch(function(e){ LS_ERR = e; done(); });
  return true;
}

PV.LITE_AUTO = { ms:[], told:false };
function oldOS(){
  var ua = String((typeof navigator === 'object' && navigator.userAgent) || '');
  var ios = /OS (\d+)_\d/.exec(ua); if (ios && +ios[1] && +ios[1] < 15) return 'ios' + ios[1];
  var an = /Android (\d+)/.exec(ua); if (an && +an[1] && +an[1] < 10) return 'android' + an[1];
  return '';
}
function liteMeasure(ms){
  if (PV.LITE || typeof ms !== 'number') return;
  try { var off = +(lsGet('drb14.liteoff') || 0); if (off && Date.now() - off < 864e5) return; } catch (e){ LS_ERR = e; }
  PV.LITE_AUTO.ms.push(ms); if (PV.LITE_AUTO.ms.length > 5) PV.LITE_AUTO.ms.shift();
  var touch = (typeof L !== 'undefined' && L.Browser && L.Browser.touch) || ('ontouchstart' in window);
  var slow = PV.LITE_AUTO.ms.filter(function(x){ return x > 1500; }).length;
  if ((oldOS() && slow >= 1) || (touch && slow >= 3)){ PV.LITE = true; PV.LITE_AUTO.told = true; logEventQuiet && logEventQuiet('الوضع الخفيف تلقائيًّا — ' + (oldOS() || 'رسم بطيء ' + Math.round(Math.max.apply(null, PV.LITE_AUTO.ms)) + 'م.ث')); if (typeof liteSync === 'function') liteSync(); toast(t('الجهاز بطيء — شغّلنا الوضع الخفيف')); }
}
function liteOn(){ PV.LITE = true; try { lsSet('drb14.liteoff', '0'); } catch (e){ LS_ERR = e; } if (typeof liteSync === 'function') liteSync(); toast(t('الوضع الخفيف يعمل')); try { location.reload(); } catch (e){ LS_ERR = e; } }

PV.BUG_FROM_ASSIST = '';
if (!('known' in CFG)) CFG.known = null;

PV.KNOWN_DEFAULT = [
  'القارئ لا يعمل، القارئ مطفي، القارئ ساقط، القارئ مش شغال | افحص الراوتر أولًا: القارئ بلا راوتر حي لا يُرى ولو كان يعمل. لو الراوتر حي والقارئ ساقط فالعطل في القارئ أو منفذه: افصل الكابل دقيقة وأعده، وإن لم يقلع فاستبدله من العُهدة وسجّل المنفذ.',
  'الراوتر ساقط، الراوتر مطفي، مفيش نت في النقطة | تأكد من التيار عند الراوتر نفسه (بالقياس لا بالنظر). لو سقطت نقاط القطاع كلها في الدقيقة نفسها فالعطل في المغذّي أو الراوتر المجمّع: بلاغ واحد للمنبع لا عشرة.',
  'متذبذب، يفصل، بيفصل، يفصل ويرجع، بيقطع كتير، بيقطع | غالبًا جهد متردد أو وصلة رخوة أو حرارة الظهيرة: زيارة نهارية لشد الأطراف وقياس الجهد تحت الحمل وتظليل الجهاز.',
  'الكهرباء بتقطع الفجر، المولد بيطفي | مولّد المجمع يُطفأ فجرًا فهو انقطاع متوقّع — اكتبه في ملاحظة النقطة كي لا يُقرأ عطلًا.',
  'الكابل مقطوع، الكابل في الممر، كابل على الأرض | الكابل العابر لممر المشاة بلا حماية سيُقطع في الزحام: اطلب تثبيتًا علويًا أو مجرى، ولا تعمل على مغذٍّ حي وقت الزحام.',
  'الكاميرا لا تعمل، الكاميرا ساقطة | تتبع الراوتر نفسه: افحص الراوتر ثم كابل الكاميرا ومنفذها، وأعد تشغيلها بفصل الطاقة دقيقة.',
  'تم التركيب، اعتماد التركيب، اقفل التركيب | قبل «تم التركيب»: تثبيت محكم، وتيار مقاس، وكابل محمي، والعناوين الثلاثة (الراوتر والقارئ والكاميرا) مسجّلة، ونبضة خضراء في الصحة، وصورة ما بعد التركيب.',
  'سليم ولا تالف، الفك، الجهاز تالف | سليم: يقلع ولا كسور وأطرافه نظيفة. تالف: كسر أو حرق أو رطوبة داخلية أو منفذ متآكل — واكتب السبب في الملاحظة.',
  'المجمع مقفول، مفيش تصريح، رفضوا الدخول | سجّل الزيارة بسببها («مغلق» أو «بلا تصريح» أو «رفض») فتصير «تحتاج زيارة أخرى» وتظهر للمكتب لتنسيق التصريح.',
  'حدود المجمع غلط، الرسمة غلط | المهندس يعدّلها من نافذة المجمع على الخريطة: «عدّل الحدود» (اسحب الزوايا، أو «ارسم من جديد») ثم «احفظ».',
  'المجمع مش لاقيه، لم يستدل عليه، مفيش شاخص، لا يوجد شاخص، مش لاقي المجمع | افتح النقطة على الخريطة واضغط «اذهب» للملاحة، وابحث عن الشاخص أو رقم المربع. لو لم تجده سجّل الزيارة «غير موجود» مع صورة للمكان وملاحظة بما رأيت — المكتب يراجع الإحداثيات.',
  'التصوير ممنوع، ممنوع التصوير، منعوني اصور | لا تصوّر بالقوة: سجّل الزيارة «يحتاج تصريح» واكتب في الملاحظة «التصوير ممنوع — يحتاج تواصل رسمي»، فتظهر للمكتب في «وصول وتصاريح» للتنسيق.',
  'مجمعين بمدخل واحد، مدخل مشترك، مجمعين منفصلين | اختر تحدي «مداخل متعددة أو مدخل مشترك» واكتب اسم المجمع الآخر في الملاحظة — تدخل «دراسة وزيارة تقنية».',
  'الحفظ المحلي لا يعمل، مش بيحفظ، الحفظ واقف، خطأ قاعدة الجهاز | ده من متصفح آيفون: افتح على نت واستنى الطابور يفضى (شارة المزامنة)، وبعدها «إعادة ضبط التطبيق» من القائمة. ما يضيعش حاجة.',
  'التحديث مش بينزل، فشل التحديث، النسخة مش بتتغير | اقفل التطبيق خالص (اسحبه من التطبيقات المفتوحة) وافتحه على نت. لو فضل قديم: «إعادة ضبط التطبيق».'
].join('\n');

function knownNorm(x){ x = String(x || '').trim(); x = typeof arNorm === 'function' ? arNorm(x) : x; return (' ' + x).replace(/ ال/g, ' ').replace(/ئ|ؤ/g, 'ي').trim(); }

PV.KN_ED = null; PV.KN_ST = ['قائمة', 'حُلّت']; PV.KN_AUD = ['الكل', 'الميدان', 'الهيئة'];
PV.KN_STOP = { 'في':1, 'من':1, 'على':1, 'عن':1, 'الى':1, 'إلى':1, 'مش':1, 'ليه':1, 'ازاي':1, 'إزاي':1, 'هل':1, 'لما':1, 'لو':1, 'انا':1, 'أنا':1, 'ده':1, 'دي':1, 'اللي':1, 'مع':1, 'بعد':1, 'قبل':1, 'او':1, 'أو':1, 'و':1, 'يا':1, 'ما':1, 'لا':1, 'عند':1, 'كده':1 };
function knownParse(l){ var p = String(l || '').split('|'); if (p.length < 2) return null; var kw = p[0].trim(), a = p[1].trim(), m = (p[2] || '').trim(); if (!kw || !a) return null;
  return { kw:kw, a:a, st:/حُلّت|حلت|حُلت/.test(m) ? 'حُلّت' : 'قائمة', v:(m.match(/V\d+\.\d+/) || [''])[0], aud:/الهيئة/.test(m) ? 'الهيئة' : (/الميدان/.test(m) ? 'الميدان' : 'الكل') }; }
function knownLine(k){ var m = []; if (k.st === 'حُلّت') m.push('حُلّت' + (k.v ? ' ' + k.v : '')); if (k.aud && k.aud !== 'الكل') m.push(k.aud); return k.kw + ' | ' + k.a + (m.length ? ' | ' + m.join(' · ') : ''); }
function knownAll(raw){ raw = raw != null ? raw : (CFG.known || PV.KNOWN_DEFAULT); if (!raw) return []; return String(raw).split(/\n+/).map(knownParse).filter(Boolean); }
function knownList(){ return knownAll().filter(function(k){ return k.st !== 'حُلّت'; }); }
function knownMatch(L, q){ q = knownNorm(q); if (q.length < 3) return []; var minis = typeof ROLE !== 'undefined' && ROLE === 'viewer';
  return L.filter(function(k){ return k.st !== 'حُلّت' && (minis ? k.aud !== 'الميدان' && !/تصريح|منع|متعذر|متعذّر|رفض/.test(k.a) : k.aud !== 'الهيئة'); })
    .filter(function(k){ return k.kw.split(/[،,]/).some(function(w){ w = knownNorm(w); return w && q.indexOf(w) > -1; }); }).slice(0, 3); }
function knownHits(q){ return knownMatch(knownList(), q); }
function knownKw(q){
  var w = String(q || '').replace(/[؟?!.،,«»"()]/g, ' ').split(/\s+/).filter(function(x){ return x && x.length > 2 && !PV.KN_STOP[x]; });
  var out = [String(q || '').trim()]; w.forEach(function(x){ if (out.indexOf(x) < 0) out.push(x); }); return out.slice(0, 6).join('، '); }
function knEdInit(){ if (!PV.KN_ED) PV.KN_ED = knownAll().map(function(k){ return Object.assign({}, k); }); return PV.KN_ED; }
function knEdRead(){
  if (!PV.KN_ED || typeof document === 'undefined') return PV.KN_ED;
  PV.KN_ED.forEach(function(k, i){ var g = function(p){ var el = document.getElementById('kn-' + p + '-' + i); return el ? String(el.value || '').trim() : null; };
    var kw = g('kw'), a = g('a'), st = g('st'), aud = g('aud'); if (kw != null) k.kw = kw; if (a != null) k.a = a; if (st != null){ if (st === 'حُلّت' && k.st !== 'حُلّت' && !k.v) k.v = knVer(); k.st = st; } if (aud != null) k.aud = aud; });
  return PV.KN_ED; }
function knVer(){ var m = String(document.documentElement.innerHTML.match(/V\d+\.\d+(?=\s*<\/)/) || '').match(/V\d+\.\d+/); var e = document.querySelector('[aria-label="فحص التحديثات"]'); var v = e && (e.textContent.match(/V\d+\.\d+/) || [])[0]; return v || (m ? m[0] : ''); }
function knEdSave(){
  if (!(typeof may === 'function' && may('settings'))) return false; knEdRead();
  var L = (PV.KN_ED || []).filter(function(k){ return k.kw && k.a; }); CFG.known = L.map(knownLine).join('\n') || null; cfgPushSoon('known');
  CFG_VER = (typeof CFG_VER === 'number' ? CFG_VER : 0) + 1; logEvent('تعديل المشاكل المعروفة — ' + L.length + ' مشكلة · ' + L.filter(function(k){ return k.st !== 'حُلّت'; }).length + ' قائمة');
  PV.KN_ED = null; toast(t('حُفظت — تصل كل الأجهزة مع المزامنة')); return true; }
function knEdAdd(q){ knEdRead(); knEdInit(); PV.KN_ED.unshift({ kw:q ? knownKw(q) : '', a:'', st:'قائمة', v:'', aud:'الكل', fresh:1 }); }
function knCover(L){
  var R = (typeof PV.AQ === 'object' && PV.AQ.rows) || []; if (!R.length) return null; var ok = 0; R.forEach(function(r){ if (knownMatch(L, r.q).length) ok++; }); return { ok:ok, n:R.length, pc:Math.round(100 * ok / R.length) }; }
function knownCard(){
  if (!(typeof may === 'function' && may('settings'))) return '';
  var E = knEdInit(), act = E.filter(function(k){ return k.st !== 'حُلّت'; }).length, cov = knCover(E);
  var sel = function(id, opts, v){ return '<select id="' + id + '" aria-label="' + esc(t(id.indexOf('kn-st') === 0 ? 'الحالة' : 'لمن تظهر')) + '" style="padding:6px 8px;border-radius:8px;border:1px solid var(--line);background:var(--surface);color:var(--ink)">' + opts.map(function(o){ return '<option value="' + esc(o) + '"' + (o === v ? ' selected' : '') + '>' + esc(t(o)) + '</option>'; }).join('') + '</select>'; };
  var cards = E.map(function(k, i){ var done = k.st === 'حُلّت';
    return '<div style="border:1px solid ' + (k.fresh ? '#F5A623' : 'var(--line)') + ';border-radius:12px;padding:10px;margin:8px 0;' + (done ? 'opacity:.6' : '') + '">'
      + '<div class="wt-row" style="gap:6px;flex-wrap:wrap;align-items:center;margin:0"><b style="flex:1;min-width:120px">' + (done ? '\u2705 ' : '\u{1F527} ') + esc(t(done ? 'حُلّت' : 'قائمة')) + (done && k.v ? ' <span class="hint" style="margin:0">' + esc(k.v) + '</span>' : '') + '</b>'
      + sel('kn-st-' + i, PV.KN_ST, k.st) + sel('kn-aud-' + i, PV.KN_AUD, k.aud || 'الكل') + btn('\u{1F5D1}', 'btn-quiet btn-sm', ' data-kndel="' + i + '" title="' + esc(t('احذفها')) + '"') + '</div>'
      + '<label class="hint" for="kn-kw-' + i + '" style="display:block;margin:6px 0 2px">' + esc(t('الكلمات اللي تدل عليها (بفاصلة)')) + '</label><input id="kn-kw-' + i + '" dir="auto" value="' + esc(k.kw) + '" style="width:100%;padding:6px 8px;border-radius:8px;border:1px solid var(--line);background:var(--surface);color:var(--ink)">'
      + '<label class="hint" for="kn-a-' + i + '" style="display:block;margin:6px 0 2px">' + esc(t('الحل')) + '</label><textarea id="kn-a-' + i + '" dir="auto" rows="2" style="width:100%;padding:6px 8px;border-radius:8px;border:1px solid var(--line);background:var(--surface);color:var(--ink)">' + esc(k.a) + '</textarea>' + (LANG !== 'ar' && k.a && t(k.a) !== k.a ? '<div class="hint" style="margin:2px 0 0">' + esc(t(k.a)) + '</div>' : '') + '</div>'; }).join('');
  return '<div id="knownCard">' + card('المساعد — المشاكل المعروفة وحلولها',
    '<p class="hint" style="margin-top:0">' + esc(t('كل مشكلةٍ كرت: كلمات تدل عليها، وحلُّها، وحالتُها، ولمن تظهر. المحلولة تخرج من المساعد وتبقى للتاريخ.')) + ' <b>' + nm(act) + '</b> ' + esc(t('قائمة')) + ' \u00b7 <b>' + nm(E.length - act) + '</b> ' + esc(t('حُلّت')) + '</p>'
    + (cov ? '<div style="background:var(--surface-2);border-radius:12px;padding:10px;margin:0 0 8px"><b>' + esc(t('تغطية المساعد')) + ': <span class="num" style="color:' + (cov.pc >= 70 ? '#3AD6A0' : cov.pc >= 40 ? '#F5A623' : '#E05252') + '">' + nm(cov.pc) + '٪</span></b> <span class="hint" style="margin:0">\u2014 ' + esc(t('يجاوب على')) + ' ' + nm(cov.ok) + ' ' + esc(t('من')) + ' ' + nm(cov.n) + ' ' + esc(t('سؤالًا سأله الفريق آخر ١٤ يومًا')) + '</span></div>' : '')
    + '<div class="wt-row" style="gap:6px;align-items:center;flex-wrap:wrap;margin:0 0 6px"><input id="knTry" dir="auto" aria-label="' + esc(t('جرّب سؤالًا')) + '" placeholder="' + esc(t('جرّب سؤالًا كما يكتبه الفني…')) + '" style="flex:1;min-width:180px;padding:7px 9px;border-radius:8px;border:1px solid var(--line);background:var(--surface);color:var(--ink)">' + btn('' + t('جرّب'), 'btn-secondary btn-sm', ' data-kntry="1"') + '</div><div id="knTryOut" class="hint" style="margin:0 0 8px"></div>'
    + '<div class="actions" style="margin:0">' + btn('\u2795 ' + t('مشكلة جديدة'), 'btn-quiet btn-sm', ' data-knnew="1"') + '</div>'
    + cards,
    btn('حفظ المشاكل المعروفة', 'btn-primary btn-sm', ' data-knownsave="1"')) + '</div>';
}
function knTry(){ knEdRead(); var el = document.getElementById('knTry'), out = document.getElementById('knTryOut'); if (!el || !out) return; var H = knownMatch(PV.KN_ED || knownAll(), el.value);
  out.innerHTML = H.length ? '\u2705 ' + esc(t('هيرد بـ')) + ' ' + nm(H.length) + ': ' + H.map(function(k){ return '<b>' + esc(k.kw.split(/[،,]/)[0]) + '</b> \u2014 ' + esc(k.a.slice(0, 90)); }).join(' · ') : '\u26A0 ' + esc(t('مفيش مشكلة معروفة بتطابق — أضف كلمةً من السؤال لكرتٍ مناسب أو اعمل كرتًا جديدًا')); }

PV.SKINS = [['brand', 'فاتح'], ['ops', 'داكن']];
function skinSet(k){
  k = (k === 'ops') ? 'ops' : 'brand';
  var el = document.documentElement; if (k) el.setAttribute('data-skin', k); else el.removeAttribute('data-skin');
  lsSet('drb14.skin', k);
  if (k === 'ops') setTheme('dark'); else if (k === 'brand') setTheme('light');
  skinRowSync();
}
function skinRowSync(){
  var row = document.getElementById('skinRow'); if (!row) return; var cur = document.documentElement.getAttribute('data-skin') || 'brand';
  var html = PV.SKINS.map(function(x){ return '<button type="button" class="chip' + (x[0] === cur ? ' on' : '') + '" data-skin="' + x[0] + '">' + esc(t(x[1])) + '</button>'; }).join('');
  if (row.getAttribute('data-h') !== cur + '|' + LANG){ row.innerHTML = html; row.setAttribute('data-h', cur + '|' + LANG); row.setAttribute('aria-label', t('المظهر')); }
}
