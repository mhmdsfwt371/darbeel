/* Unregistered site added from the field, who decides what it becomes, visit recorded on add, and scheduling visits for office-added points. */
var WR_EDIT = '';

PV.NS_SIGN_RE = /^[0-9A-Za-z\u0621-\u064A]+(?:[-\/][0-9A-Za-z\u0621-\u064A]+)+$/;
PV.NS_SQ_RE = /^[0-9A-Za-z\u0621-\u064A]+(?:-[0-9A-Za-z\u0621-\u064A]+)*$/;

function nsCapture(){
  if (!navigator.geolocation){ toast(t('تعذّر تحديد الموقع')); return; }
  toast(t('يُلتقَط موضعك…'));
  navigator.geolocation.getCurrentPosition(function(p){
    NEWSITE.lat = p.coords.latitude; NEWSITE.lng = p.coords.longitude;
    PV.MYPOS = { lat:NEWSITE.lat, lng:NEWSITE.lng, at:Date.now() };
    toast(t('التُقط'));
    render(1);
  }, function(){ toast(t('تعذّر تحديد الموقع')); }, { enableHighAccuracy:true, timeout:10000 });
}

function nsCoRequest(){
  var el = document.getElementById('nsCoNew');
  var nm0 = el ? String(el.value || '').trim() : '';
  if (!nm0){ toast(t('اكتب اسم الشركة أولًا')); return; }
  if (CO_LIST.indexOf(nm0) > -1){
    NEWSITE.co = nm0; NEWSITE.coReq = ''; NS_CO_OPEN = false;
    toast(t('موجودة في القائمة — اختِيرت'));
    render(1); return;
  }
  if (!STATE.coreqs) STATE.coreqs = {};
  if (STATE.coreqs[nm0]){
    NEWSITE.coReq = nm0; NEWSITE.co = ''; NS_CO_OPEN = false;
    toast(t('سبق إرسال طلبٍ لهذه الشركة — بانتظار اعتماد المهندس'));
    render(1); return;
  }
  NEWSITE.coReq = nm0; NEWSITE.co = '';
  STATE.coreqs[nm0] = { name:nm0, by:STATE.meta.name || '', at:Date.now(), status:'مطلوب' };
  CORE.set('coreqs', nm0, STATE.coreqs[nm0]);
  logEvent('طلب إضافة شركة — ' + nm0);
  notifPush('طلب شركة', 'طلب إضافة شركةٍ بانتظار اعتمادك — ' + nm0, { lv:'مهم' });
  NS_CO_OPEN = false;
  toast(t('أُرسل الطلب — يعتمده المهندس'));
  render(1);
}

function nsName(id){
  if (NEWSITE.type === 'مجمع') return NEWSITE.zone + ' - مربع ' + NEWSITE.sq + ' - شاخص ' + NEWSITE.sign;
  var ty = NEWSITE.type, d = CAT_DEF[ty] || {};
  var tn = /[\u0600-\u06FF]/.test(ty) ? ty : (d.l || ty);
  return tn + ' - ' + NEWSITE.zone + ' - ' + String(id).split('-').pop();
}

function nsVisitRec(id){
  var keys = Object.keys(NEWSITE.photos || {}).filter(function(k){ return NEWSITE.photos[k]; });
  return CORE.set('recs', id, {
    id:id, by:STATE.meta.name || '', at:Date.now(), access:'تم الوصول', review:'pending',
    src:'newsite', photos:keys.map(function(k){ return 'new_' + k; }), phN:keys.length,
    chals:(NEWSITE.chals || []).slice(),
    note:String(NEWSITE.why || '').trim()
  });
}

function visitAsnOpen(ids, quiet){
  ids = (Array.isArray(ids) ? ids : [ids]).filter(function(id){ return !!siteFind(id); });
  if (!ids.length){ toast(t('لا نقطة بهذا المعرِّف')); return false; }
  selClear();
  ids.forEach(function(id){ if (!asnOf(id)){ SEL[id] = 1; SEL_N++; } });
  FIELD_MODE = 'survey'; ASN_KIND = 'visit'; ASN_PICK = false; PV.ASN_BASE = [];
  POP_OPEN = false; MAP_SELECT = false;
  goPage('map'); ASN_OPEN = true;
  if (!quiet) toast(t('جدوِل زيارتَها: اختر من يزورها وموعدَه ثم «أسند»'));
  render(1);
  return true;
}

function nsNextId(pre, tp){
  var rx = new RegExp('^DRB-' + pre + '-' + tp + '-N(\\d+)'), maxN = 0, seen = function(id){ var m = rx.exec(String(id || '')); if (m) maxN = Math.max(maxN, +m[1]); };
  (STATE.sites || []).concat(STATE.hiddenSites || []).forEach(function(x){ seen(x.id); });
  Object.keys(STATE.newsites || {}).forEach(seen); Object.keys(STATE.siteOv || {}).forEach(seen);
  (STATE.props || []).forEach(function(x){ seen(x && x.id); });
  var u = String(STATE.meta.uid || STATE.meta.name || 'x'), h = 0; for (var i = 0; i < u.length; i++) h = (h * 31 + u.charCodeAt(i)) >>> 0;
  var L = 'ABCDEFGHJKLMNPQRSTUVWXYZ', tag = L[h % L.length] + L[Math.floor(h / L.length) % L.length];
  return 'DRB-' + pre + '-' + tp + '-N' + String(maxN + 1).padStart(3, '0') + tag;
}

function nsDupNear(lat, lng, type){
  var best = null, k = 111320, cl = Math.cos(lat * Math.PI / 180);
  (STATE.sites || []).forEach(function(x){
    if (!(+x.lat && +x.lng) || x.deleted) return;
    if (type === 'مجمع' && x.type === 'مجمع' && typeof campFoot === 'function'){
      var r = campFoot(x); if (r && r.length > 2){ var c = false; for (var i = 0, j = r.length - 1; i < r.length; j = i++){ var yi = r[i][1], yj = r[j][1], xi = r[i][0], xj = r[j][0]; if (((yi > lat) !== (yj > lat)) && (lng < (xj - xi) * (lat - yi) / (yj - yi) + xi)) c = !c; }
        if (c){ best = { x:x, d:Math.hypot((x.lat - lat) * k, (x.lng - lng) * k * cl) }; return; } }
    }
    if (x.type !== type) return;
    var d = Math.hypot((x.lat - lat) * k, (x.lng - lng) * k * cl);
    if (d <= 25 && (!best || d < best.d)) best = { x:x, d:d };
  });
  return best;
}

function nsAddedText(x){
  var tp = x.type || 'موقع', where = [x.zone || ''].concat(x.type === 'مجمع' ? [x.sq ? t('مربع') + ' ' + x.sq : '', x.sign ? t('شاخص') + ' ' + x.sign : ''] : [x.name && x.name !== x.id ? x.name : '']).filter(Boolean).join(' \u00b7 ');
  return t('تمت إضافة') + ' ' + t(tp) + ' ' + t(/[\u0629\u0627]$/.test(tp) ? 'جديدة' : 'جديد') + (where ? ' \u2014 ' + where : '') + (x.by ? ' \u2014 ' + x.by : '');
}
function nsSave(){
  var minProp = ROLE === 'viewer', tafProp = effRole(ROLE) === 'dispatch', office = nsOffice() || minProp || tafProp;
  var lat = NEWSITE.lat || (PV.MYPOS && PV.MYPOS.lat), lng = NEWSITE.lng || (PV.MYPOS && PV.MYPOS.lng);
  if (!lat || !lng){ toast(t('التقط موضعك أولًا')); return; }

  NEWSITE.sq   = String(NEWSITE.sq   || '').trim();
  NEWSITE.sign = String(NEWSITE.sign || '').trim();

  if (NEWSITE.type === 'باب مسرح') NEWSITE.zone = 'المسرح الكبير';
  if (!NEWSITE.zone || !NEWSITE.type){ toast(t('اختر القطاع ونوع الموقع')); return; }
  if (NEWSITE.type === 'باب مسرح' && !String(NEWSITE.nm || '').trim()){ toast(t('اسم الباب مطلوب')); return; }
  var hrmEn = NEWSITE.type === 'باب مسرح' ? Math.floor(+NEWSITE.hrm_n || 0) : 0;
  if (NEWSITE.type === 'باب مسرح' && !(hrmEn >= 1 && hrmEn <= PV.HRM_MAX)){ toast(t('اكتب عدد المداخل') + ' (1–' + PV.HRM_MAX + ')'); return; }
  if (NEWSITE.type === 'باب مسرح' && !NEWSITE.reason) NEWSITE.reason = PV.NS_REASONS_PT[0];
  var camp = NEWSITE.type === 'مجمع';

  if (camp){
    if (!NEWSITE.sq){   toast(t('رقم المربع مطلوب')); return; }
    if (!NEWSITE.sign){ toast(t('رقم الشاخص مطلوب')); return; }
    if (!PV.NS_SQ_RE.test(NEWSITE.sq)){
      toast(t('رقم المربع: أرقام أو أرقام-أرقام — مثال 7 أو 7-14')); return; }
    if (!PV.NS_SIGN_RE.test(NEWSITE.sign)){
      toast(t('الصيغة: اسم الغرفة/رقم الشارع — مثال 57/2 أو 12أ/8')); return; }
  } else { NEWSITE.sq = ''; NEWSITE.sign = ''; }
  if (!minProp && camp && NEWSITE.reason !== 'عدم وجود تخصيص' && !NEWSITE.co && !NEWSITE.coReq){
    toast(t('اختر شركة الخدمة من القائمة — أو اطلب إضافتها، أو اختر السبب «عدم وجود تخصيص»')); return; }

  if (NEWSITE.co && CO_LIST.indexOf(NEWSITE.co) < 0
      && !siteCos({ co:NEWSITE.co }).every(function(one){ return CO_LIST.indexOf(one) > -1; })){
    toast(t('اسم الشركة يجب أن يكون من القائمة الموحّدة فقط')); return; }

  NEWSITE.nm = String(NEWSITE.nm || '').trim();

  if (!office && !NEWSITE.photos[0]){ toast(t(NEWSITE.type === 'باب مسرح' ? 'صورة الباب مطلوبة للاعتماد' : 'صورة الشاخص إلزامية للاعتماد')); return; }
  if (!camp && !office && !NEWSITE.nm){ toast(t('اسم النقطة مطلوب')); return; }
  if (NEWSITE.type === 'LPR' && !NEWSITE.center){ toast(t('اختر المركز: السدرة أو طريق الساحل أو النخيل')); return; }
  if (!office && !NEWSITE.reason){ toast(t('اختر سبب عدم وجوده في السجل')); return; }
  if (!office && !(NEWSITE.chals || []).length){ toast(t('اختر التحديات — أو «لا توجد تحديات»')); return; }
  if (!office && !NEWSITE.photos[1]){ toast(t('أوّل صورتين إلزاميتان: الشاخص أو اللوحة، ولقطة عامة للموقع')); return; }
  if (!camp){ NEWSITE.co = ''; NEWSITE.coReq = ''; NEWSITE.tents = ''; }

  var pre = zoneCode(NEWSITE.zone);
  var tp  = typeCode(NEWSITE.type);

  var id = nsNextId(pre, tp);
  var nb = nsDupNear(lat, lng, NEWSITE.type);
  if (nb && !confirm(t('يوجد هنا موقع مسجَّل') + ': ' + (nb.x.name || nb.x.id) + ' (' + nm(Math.round(nb.d)) + ' ' + t('م') + ').\n' + t('هل هذه نقطة مختلفة فعلًا؟ «إلغاء» يفتح المسجَّلة بدل إضافة نسخة'))){
    POP_SITE = nb.x.id; POP_OPEN = true; CUR = 'map'; render(1); return; }

  var site = {
    id:id, name:(!camp && NEWSITE.nm) ? NEWSITE.nm : nsName(id),
    zone:NEWSITE.zone, type:NEWSITE.type, work:'موقع جديد',
    tg:NEWSITE.type === 'LPR' ? 'مراكز التوجيه' : '', tt:NEWSITE.type === 'LPR' ? NEWSITE.center : '',
    chals:(NEWSITE.chals || []).slice(),
    lat:lat, lng:lng, sq:NEWSITE.sq, sign:NEWSITE.sign,
    co:NEWSITE.co, coReq:NEWSITE.coReq, tents:cfgN(NEWSITE.tents),
    reason:NEWSITE.reason, why:NEWSITE.why,
    region:'منطقة ' + NEWSITE.zone, fstat:'لم يبدأ', inout:'',
    isNew:true, approved:false, by:STATE.meta.name || '', at:Date.now(),
    origin:minProp ? 'authority' : tafProp ? 'dispatch' : (office ? 'office' : 'field'),
    note:NEWSITE.note
  };
  if (hrmEn) site.hrm_n = hrmEn;
  if (NEWSITE.ex47 && !minProp) site.ex47 = NEWSITE.ex47;
  if (PV.NS_REPL){ site.replOf = PV.NS_REPL; site.note = (site.note ? site.note + ' — ' : '') + t('بديل عن') + ' ' + PV.NS_REPL; }
  if (nb){ site.nearOf = nb.x.id; if (!minProp) notifPush('نقطة جديدة بجوار مسجَّلة', id + ' \u2190 ' + Math.round(nb.d) + ' م ' + t('من') + ' ' + (nb.x.name || nb.x.id) + ' — ' + t('راجِع أنها ليست مكرّرة'), { site:id, lv:'مهم' }); }
  if (minProp) propKeep(site); else STATE.sites.push(site);
  SITE_IX = null; SITE_TOK = null;
  CORE.set('newsites', id, site);
  if (NEWSITE.orph && !minProp && typeof ex47OrphDrop === 'function') ex47OrphDrop(NEWSITE.orph);

  if (PV.NS_REPL && typeof tafSave === 'function'){ var o0 = tafOf(PV.NS_REPL) || {}; tafSave(PV.NS_REPL, 'no', o0.why || 'مكانها غير صحيح', o0.note || '', { repl:id }); }
  PV.NS_REPL = '';
  if (!minProp && !tafProp) Object.keys(NEWSITE.photos).forEach(function(i){
    var p = NEWSITE.photos[i];
    if (typeof photoQueue === 'function') photoQueue(id, 'new_' + i, p && (p.d || p.data));
  });

  if (!office) nsVisitRec(id);
  if (!minProp && !tafProp) stepDone('newsite', id, office ? 'أضافها المكتب — تُجدوَل زيارتُها' : 'أُضيفت في الموقع — تُحتسَب زيارة', 0);

  if (!minProp) notifPush('موقع جديد', nsAddedText(site), { site:id, lv:'عادي' });
  if (!minProp) logEvent('موقع جديد — ' + id + ' · ' + NEWSITE.zone
    + (NEWSITE.coReq ? ' · طلب شركة: ' + NEWSITE.coReq : ''), id);
  statBump();
  toast(id + ' \u00b7 ' + t(minProp ? 'أُرسلت مقترحةً من الهيئة — يعتمدها المهندس' : office ? 'سُجّلت — جدوِل زيارتَها الآن' : 'سُجّلت زيارةً — أكمل بيانات المسح')); if (minProp) CUR = 'map';

  NEWSITE = { lat:0, lng:0, zone:NEWSITE.zone, type:'مجمع', sq:'', sign:'',
              co:'', coReq:'', tents:'', reason:'', why:'', note:'', photos:{}, nm:'', center:'', chals:[] };
  NS_CO_OPEN = false; PV.NS_CO_Q = '';

  if (office){ (minProp ? false : visitAsnOpen(id)); return; }
  DETAIL_ID = id;
  formGo(id, 'new');
  CUR = 'svForm';
  render(1);
}
