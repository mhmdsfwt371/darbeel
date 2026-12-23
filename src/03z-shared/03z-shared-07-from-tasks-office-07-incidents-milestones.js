function hseRecount(){
  HSE.lost = HSE.incidents.reduce(function(a, x){ return a + cfgN(x.lost); }, 0);
}

var NCRS = [];

var IPCS = [];

var MILES = [
  { id:'M1', n:'اعتماد النطاق وخط الأساس', d:'', w:5,  dep:'' },
  { id:'M2', n:'إتمام مسح التلال',          d:'', w:20, dep:'M1' },
  { id:'M3', n:'إتمام مسح البساتين',            d:'', w:25, dep:'M1' },
  { id:'M4', n:'إتمام التهيئة والتجميع',    d:'', w:10, dep:'M2' },
  { id:'M5', n:'إتمام تركيب التلال',        d:'', w:15, dep:'M4' },
  { id:'M6', n:'إتمام تركيب البساتين',          d:'', w:20, dep:'M4' },
  { id:'M7', n:'التشغيل التجريبي',         d:'', w:3,  dep:'M6' },
  { id:'M8', n:'التسليم الابتدائي',        d:'', w:2,  dep:'M7' }
];

function mileDates(){
  if (!Array.isArray(STATE.mileDates)) STATE.mileDates = [];
  return STATE.mileDates;
}

function mileOv(id){ return mileDates().filter(function(x){ return x.id === id; })[0] || {}; }

function mileList(){
  var P = (typeof wbsRows === 'function' ? wbsRows() : []).filter(function(r){ return r && r.type === 'معلم'; });
  if (P.length) return P.map(function(r, k){ return { id:String(r.id), n:String(r.n || r.id), w:100 / P.length, dep:'', d:r.e || r.s || '', plan:true, k:k }; })
    .sort(function(a, b){ return (a.d || '9999') < (b.d || '9999') ? -1 : (a.d || '9999') > (b.d || '9999') ? 1 : a.k - b.k; });
  var out = [];
  MILES.forEach(function(m){
    var o = mileOv(m.id); if (o.hidden) return;
    out.push({ id:m.id, n:o.n || m.n, w:(o.w != null ? +o.w : m.w), dep:(o.dep != null ? o.dep : m.dep), builtin:true });
  });
  mileDates().forEach(function(o){ if (o.custom && !o.hidden) out.push({ id:o.id, n:o.n || o.id, w:+o.w || 0, dep:o.dep || '', custom:true }); });
  return out;
}

function mileDateOf(m){
  if (m && m.plan) return m.d || '';
  var manual = mileDates().filter(function(x){ return x.id === m.id; })[0];
  if (manual && manual.d) return manual.d;
  var dS = cfgGet('dueSurvey'), dI = cfgGet('dueInstall');
  if (!dS && !dI) return '';

  var isSv = /مسح|النطاق/.test(m.n);
  var end = isSv ? (dS || dI) : (dI || dS);
  var start = BASE ? BASE.at : (end - (cfgGet('phase') || 4) * 30 * 86400000);
  var chain = MILES.filter(function(x){ return isSv ? /مسح|النطاق/.test(x.n) : !/مسح|النطاق/.test(x.n); });
  var tot = chain.reduce(function(a, x){ return a + x.w; }, 0) || 1, cum = 0;
  for (var i = 0; i < chain.length; i++){ cum += chain[i].w; if (chain[i].id === m.id) break; }
  var s0 = isSv ? start : ((dS && dS < end) ? dS : start);
  return dayKey(s0 + (end - s0) * (cum / tot));
}

function mileDone(m){

  if (m && m.plan){ var pr = typeof wbsRow === 'function' ? wbsRow(m.id) : null; return pr ? Math.max(0, Math.min(1, wbsPct(pr) / 100)) : 0; }
  var o = mileOv(m.id);
  if (o.prog != null && o.prog !== '') return Math.max(0, Math.min(1, (+o.prog || 0) / 100));
  if (m.custom || o.custom) return 0;
  var byZone = function(z, type){
    var tot = 0, done = 0;
    STATE.sites.forEach(function(x){
      if (x.zone !== z) return;
      tot++;
      if (type === 'survey' ? STATE.recs[x.id] : insDone(x.id)) done++;
    });
    return tot ? done / tot : 0;
  };
  switch (m.id){
    case 'M1': return BASE ? 1 : 0;
    case 'M2': return byZone('التلال','survey');
    case 'M3': return byZone('البساتين','survey');
    case 'M4': return 0;
    case 'M5': return byZone('التلال','install');
    case 'M6': return byZone('البساتين','install');
    case 'M7': case 'M8': return 0;
  }
  return 0;
}

var RACI_ACTS = [
  ['اعتماد النطاق',            'مدير المشروع','الهيئة','المهندس','الجميع'],
  ['المسح الميداني',           'الفني','المشرف','—','المهندس'],
  ['اعتماد المسح',             'المهندس','مدير المشروع','—','المشرف'],
  ['شراء القطع',               'المشتريات','مدير المشروع','المالية','المخازن'],
  ['التهيئة والتجميع',         'فني الورشة','المهندس','—','العمليات'],
  ['التركيب',                  'فني التركيب','المشرف','المهندس','العمليات'],
  ['التدقيق والاعتماد',        'المهندس','مدير المشروع','الجودة','الفني'],
  ['بلاغ عدم المطابقة',        'الجودة','المهندس','—','المنفِّذ'],
  ['المستخلص',                 'المالية','مدير المشروع','الهيئة','الإدارة العليا'],
  ['التسليم الابتدائي',        'مدير المشروع','الهيئة','الهندسة والجودة','الجميع'],
  ['الفك وإرجاع العُهدة',      'فني الفك','المشرف','المخازن','المهندس']
];

PV.LESSONS = [
  { p:'التخطيط', w:'قسمة التارجت على الأيام تُظهر الحاجة للفرق مبكرًا',
    a:'حُسبت الطواقم قبل بدء الموسم لا بعده' },
  { p:'التنفيذ', w:'الصور الخام تخنق الشبكة في القطاعات',
    a:'ضُغطت على الجهاز قبل الرفع' },
  { p:'التنفيذ', w:'الشبكة تنقطع فيضيع عمل الفني',
    a:'حفظ محلي أولًا وطابور رفعٍ يُستأنف' },
  { p:'الجودة', w:'احتساب النقاط قبل التدقيق يُغري بالتسرّع',
    a:'لا نقاط إلا بعد اعتماد المهندس' },
  { p:'التواصل', w:'الوصول للمجمعات يتعطّل بلا إشعارٍ مسبق',
    a:'رسالة جاهزة للشركة قبل الموعد' }
];
