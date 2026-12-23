/* Field forms that write to the engine, the two approvals, missing survey fields, required-field marking and save blocking. */
PV.TK_ST = ['مطلوب','قيد التنفيذ','منفّذ','معتمد','مُعاد'];

var FORM = { site:'', mount:'', power:'', height:'', cable:'', chals:[], note:'',
             photos:{}, parts:{}, serials:{}, prefix:'', status:'', access:'تم الوصول',

             len_m:'', wid_m:'', hgt_m:'', fit:'', tents:'', gates:'', old_net:'',
             corr_w:'', kits:'', jam_pos:'', jm_floor:'', jm_gate:'', old_base:'', old_cable:'',
             cam_ok:'', router_sp:'', power_src:'', pdist:'', p24:'', power_note:'',
             n_ant:'', n_rdr:'', n_cam:'', n_sens:'', metal:'',
             chal_note:'', civil:'', equip:'', hours:'', crew_n:'', power_yn:'', kits_done:'' };
var SV_EXTRA_KEYS = ['loc','len_m','wid_m','hgt_m','fit','tents','gates','ctype','tbar','corr_w','kits','jam_pos','power_yn','kits_done',
                     'old_base','old_cable','old_net','cam_ok','router_sp','power_src','pdist','p24',
                     'power_note','n_ant','n_rdr','n_cam','n_sens','metal','chal_note',
                     'civil','equip','hours','crew_n','hrm_ent','hrm_n'];

(function(){ for (var i = 1; i <= PV.HRM_MAX; i++) SV_EXTRA_KEYS.push('hrm_l' + i, 'hrm_w' + i, 'hrm_h' + i); })();

var CH_CAMP = ['العارضة الحديدية ناقصة أو غير مكتملة',
               'يوجد ديكور أو لافتات على العارضة',
               'تصميم المدخل لا يسمح بالتركيب',
               'المدخل مشترك مع مجمع آخر',
               'المدخل غير واضح — لم يُستدل عليه',
               'مبنى متعدد الأدوار (أبراج)',
               'لا يوجد سطح تثبيت — يحتاج هيكلًا جديدًا',
               'ارتفاع صعب الوصول',
               'لا يوجد مسار كابل',
               'عائق إنشائي',
               'أخرى — اذكرها في وصف التحدي'];
var CH_PATH = ['المسار داخل نفق',
               'المسار تحت كوبري',
               'المسار أعرض من طقم واحد',
               'ازدحام دائم يمنع العمل نهارًا',
               'لا يوجد سطح تثبيت — يحتاج عمودًا أو هيكلًا جديدًا',
               'ارتفاع صعب الوصول',
               'لا يوجد مسار كابل',
               'عائق إنشائي',
               'أخرى — اذكرها في وصف التحدي'];

function cfgList(key, def){ var L = CFG.lists && Array.isArray(CFG.lists[key]) ? CFG.lists[key].map(function(x){ return String(x || '').trim(); }).filter(Boolean) : []; return L.length ? L : def; }
function chalsOf(x){
  return ['لا توجد تحديات'].concat((x && x.type === 'مجمع') ? cfgList('chalsCamp', CH_CAMP) : cfgList('chalsPath', CH_PATH));
}

PV.SV_ACCESS = ['تم الوصول','منع دخول','غير موجود','يحتاج تصريح'];

var SV_PHOTOS = [
  ['site','لقطة عامة تُظهر رقم الموقع',1],
  ['mount','نقطة التركيب عن قرب',1],
  ['power','مصدر الكهرباء',0],
  ['cable','مسار الكابل',0],
  ['north','الاتجاه شمال',0],
  ['south','الاتجاه جنوب',0],
  ['roof','الارتفاع / السقف',0],
  ['block','العائق إن وُجد',0],
  ['net','لقطة اختبار الشبكة',0]
];

function svReview(r){
  if (!r) return '';
  if (r.review === 'revisit') return 'revisit';
  if (r.review === 'approved') return 'approved';
  return svDone(r) ? 'pending' : '';
}

PV.TAF_SCOPE = { zones:{ 'البساتين':1, 'التلال':1 }, types:{ 'ممر':1, 'جسر':1 } };
PV.TAF_WHY = ['لا حاجة إليها', 'مكانها غير صحيح', 'مكرَّرة', 'سبب آخر'];

function tafScopeOk(x){
  if (!x || !PV.TAF_SCOPE.zones[x.zone] || !PV.TAF_SCOPE.types[x.type]) return false;
  if (/^DRB-STD-/.test(String(x.id || ''))) return false;
  var g = typeof taxOf === 'function' ? (taxOf(x) || {}).g : '';
  return g !== 'المدرجات';
}
function tafInScope(id){ return tafScopeOk(typeof siteFind === 'function' ? siteFind(id) : null); }

PV.TAF47_C = '#FF2BD6';
function taf47(x){ return !!x && x.zone === 'البساتين' && x.type === 'ممر' && x.work === 'إعادة تركيب ٢٠٢٦'; }
function tafOf(id){ return ((STATE.taf || {})[id]) || null; }

PV.TAF_PH = [['p1', 'مرحلة أولى', '#22C55E'], ['p2', 'مرحلة ثانية', '#3B82F6'], ['out', 'خارج الحاجة الرصدية', '#94A3B8'], ['', 'غير مصنفة', '#F2B134']];
function tafPlanMeta(){ var M = (STATE.taf || {}).__plan; return M && M.v ? M : null; }
function tafPlan(id){ var M = tafPlanMeta(), o = tafOf(id); return M && o && o.pl && o.pl.v === M.v ? o.pl : null; }
function tafPhase(id){ var p = tafPlan(id); return p ? (p.p || '') : ''; }
function tafPhaseDef(k){ return PV.TAF_PH.filter(function(g){ return g[0] === (k || ''); })[0] || PV.TAF_PH[3]; }

function tafReplySt(){ var R = (STATE.taf || {}).__reply; return R && (R.st === 'taf' || R.st === 'all') ? R.st : 'draft'; }

function tafReplySees(){
  var r = effRole(ROLE), st = tafReplySt();
  if (r === 'viewer') return !!tafPlanMeta() && st === 'all';
  if (r === 'dispatch') return !!tafPlanMeta() && st !== 'draft';
  return true;
}
function tafWaitLbl(){ return tafPlanMeta() ? 'خارج المرحلة الأولى في خطة الرصد' : 'بانتظار اعتماد إدارة التوجيه'; }

function tafLifeSync(){
  var on = !!tafPlanMeta(), n = tafWaitLbl();
  if (typeof LIFE !== 'undefined' && LIFE.minwait){ LIFE.minwait.n = n;
    LIFE.minwait.d = on ? 'نقطة ممرٍّ في البساتين أو التلال خارج المرحلة الأولى في خطة رصد التوجيه — تنتظر مرحلتَها قبل أن تُجدوَل للتركيب.' : 'نقطة ممرٍّ في البساتين أو التلال تنتظر قرار إدارة التوجيه قبل أن تُجدوَل للتركيب.'; }
  if (typeof SV_LISTS !== 'undefined' && SV_LISTS.minwait) SV_LISTS.minwait[0] = n;
}
function tafDecision(id){
  if (tafPlanMeta()) return tafPhase(id) === 'p1' ? 'ok' : '';
  var o = tafOf(id); return o && (o.d === 'ok' || o.d === 'no') ? o.d : '';
}
function tafMay(){ var r = effRole(ROLE); return may('tafapprove') || r === 'dispatch' || rankOf(r) >= rankOf('engineer'); }
function minState(r){
  if (!r || svReview(r) !== 'approved') return '';
  var id = r.id || r.site || '';
  if (!id){
    if (r.minReview === 'approved') return 'approved';
    if (r.minReview === 'returned') return 'returned';
    return 'pending';
  }

  if (typeof capInScope === 'function' && capInScope(id)){ var cd = capDecision(id); return cd === 'no' ? 'returned' : cd === 'ok' ? 'approved' : 'pending'; }
  if (!tafInScope(id)) return 'approved';
  var d = tafDecision(id);
  if (d === 'no') return 'returned';
  if (d === 'ok' || r.minReview === 'approved') return 'approved';
  return 'pending';
}
function minOk(id){ return minState(STATE.recs[id]) === 'approved'; }

function formSite(){

  return (FORM.site && siteFind(FORM.site)) || null;
}

function formPickHtml(kind){
  var me = STATE.meta.name || '', T = STATE.tasks || {}, mine = [];
  Object.keys(T).forEach(function(k){ var x = T[k]; if (!x || x.status === 'معتمد' || x.to !== me) return; if (kind === 'install' ? x.kind === 'install' : x.kind !== 'install') mine.push(x); });
  var rows = mine.slice(0, 40).map(function(x){ var s = siteFind(x.site); if (!s) return ''; return btn((kind === 'install' ? '\u{1F527} ' : '\u{1F50D} ') + siteKey(s) + ' \u00b7 ' + s.name, 'chip', kind === 'install' ? ' data-insform="' + esc(s.id) + '"' : ' data-form="' + esc(s.id) + '"'); }).join('');
  return alertBox('warn', t('لم تُختر نقطة — اختر النقطة أوّلًا: من الخريطة (اضغطها ثم «نموذج') + ' ' + t(kind === 'install' ? 'التركيب' : 'المسح') + '»)، ' + t('أو من «مهامي»، أو من القائمة تحت. لا يُحفَظ نموذج بلا نقطته.'))
    + (rows ? card(t('نقاطي المسندة'), '<div class="chips">' + rows + '</div>') : '');
}

PV.SV_FIT = ['','مناسب','مناسب بتعديل','غير مناسب'];
PV.SV_CIVIL = ['','لا','نعم — حفر وقواعد','نعم — تثبيت حديدي فقط'];
PV.SV_EQUIP = ['','لا يحتاج','سلّم','سقالة','رافعة'];
PV.SV_PWR = ['','لوحة قائمة','مقبس قائم','مولّد','طاقة شمسية','لا يوجد'];
PV.SV_P24 = ['','نعم','لا','غير معروف'];
PV.SV_METAL = ['','لا يوجد','يوجد قريب','يوجد ملاصق'];
PV.SV_BASE = ['','موجود وصالح','موجود ويحتاج إصلاح','غير موجود'];
PV.SV_CABLE = ['','سليم','جزئي','مفقود'];
PV.SV_CAM = ['','تعمل','لا تعمل','غير موجودة'];
PV.SV_ROUT = ['','يوجد','ضيق','لا يوجد'];
PV.SV_KITS = ['','١','٢','٣'];

PV.SV_REQ = ['mount','power','wid_m','hgt_m','fit'];
function reqStar(key){ return PV.SV_REQ.indexOf(key) > -1 ? ' <span class="req">*</span>' : ''; }
function svNum(key, label, hint){
  return '<div class="field"><label>' + esc(t(label)) + reqStar(key) + '</label>'
    + '<input type="number" min="0" step="0.5" data-form="' + key + '" value="'
    + esc(FORM[key] == null ? '' : FORM[key]) + '">'
    + (hint ? '<p class="hint">' + esc(t(hint)) + '</p>' : '') + '</div>';
}
function svSel(key, label, opts, hint){
  return '<div class="field"><label>' + esc(t(label)) + reqStar(key) + '</label>'
    + '<select data-form="' + key + '">' + opts.map(function(o){
        return '<option value="' + esc(o) + '"' + (FORM[key] === o ? ' selected' : '') + '>'
          + (o ? esc(t(o)) : '— ' + esc(t('اختر')) + ' —') + '</option>'; }).join('')
    + '</select>' + (hint ? '<p class="hint">' + esc(t(hint)) + '</p>' : '') + '</div>';
}
function svTxt(key, label, hint){
  return '<div class="field"><label>' + esc(t(label)) + '</label>'
    + '<input data-form="' + key + '" dir="auto" value="' + esc(FORM[key] || '') + '">'
    + (hint ? '<p class="hint">' + esc(t(hint)) + '</p>' : '') + '</div>';
}
