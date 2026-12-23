function risksList(){
  if (!Array.isArray(STATE.risks) || !STATE.risks.length)
    STATE.risks = PV.RISKS.map(function(r){ return Object.assign({}, r); });
  return STATE.risks;
}

function riskSave(){ var L = risksList().slice(); CORE.set('cfg', 'risks', Object.assign({}, L, { _len:L.length })); }

PV.RISKS = [
  { id:'R1', t:'تأخّر توريد القطع عن الموعد', cat:'مشتريات', p:3, i:4,
    resp:'تخفيف', plan:'طلب مبكّر ومورّد بديل معتمد', own:'المهندس', st:'مفتوح' },
  { id:'R2', t:'تعذّر الوصول لمواقع داخل المجمعات', cat:'ميداني', p:4, i:3,
    resp:'تخفيف', plan:'إشعار الشركات قبل الموعد بأسبوع', own:'المشرف', st:'مفتوح' },
  { id:'R3', t:'انقطاع الكهرباء في نقاط الممرات', cat:'فني', p:3, i:4,
    resp:'تخفيف', plan:'منظومة طاقةٍ شمسيةٍ للنقاط المعزولة', own:'مهندس الكهرباء', st:'مفتوح' },
  { id:'R4', t:'نقص الفنيين عن التارجت الشهري', cat:'موارد', p:3, i:5,
    resp:'تخفيف', plan:'حساب الطواقم مسبقًا وتعاقد احتياطي', own:'مدير المشروع', st:'مفتوح' },
  { id:'R5', t:'تجاوز الميزانية بارتفاع الأسعار', cat:'مالي', p:2, i:4,
    resp:'قبول', plan:'احتياطي عشرة بالمئة من السقف', own:'مدير المشروع', st:'مفتوح' },
  { id:'R6', t:'رفض الهيئة لمواقع بعد التركيب', cat:'أطراف', p:2, i:5,
    resp:'تجنّب', plan:'اعتماد المواقع قبل التركيب لا بعده', own:'المهندس', st:'مفتوح' },
  { id:'R7', t:'ضياع بياناتٍ ميدانيةٍ قبل الرفع', cat:'تقني', p:2, i:5,
    resp:'تخفيف', plan:'حفظ محلي وطابور رفعٍ ونسخ يومي', own:'المطوّر', st:'مغلق' },
  { id:'R8', t:'ازدحام الموسم يمنع الحركة', cat:'ميداني', p:4, i:4,
    resp:'تجنّب', plan:'إنهاء التركيب قبل بدء الموسم بشهر', own:'مدير المشروع', st:'مفتوح' }
];

function riskScore(r){ return (+r.p || 0) * (+r.i || 0); }

function riskLevel(n, st){
  var s = st == null ? '' : riskSt({ st:st });
  if (s === 'مغلق') return { t:'مغلق', c:'ok' };
  if (s === 'وقع فعلًا') return { t:'وقع فعلًا', c:'bad' };
  if (n >= 20) return { t:'حرج', c:'bad' };
  if (n >= 12) return { t:'مرتفع', c:'wrn' };
  if (n >= 6)  return { t:'متوسط', c:'' };
  return { t:'منخفض', c:'ok' };
}

var CHANGES = [];

var ORG = {
  co: { n:'المقاول — المنفِّذ', i:'\u{1F3E2}', units:[
    { id:'exec',  n:'الإدارة العليا',     i:'\u{1F3AF}', needs:'الربحية والمخاطر الكبرى والقرار', pages:['exec','evm','risks','perf'] },
    { id:'pmo',   n:'إدارة المشاريع',      i:'\u{1F4CA}', needs:'الجدول والكلفة والموارد',        pages:['evm','risks','chg','miles','pace'] },
    { id:'eng',   n:'الهندسة',            i:'\u{1F393}', needs:'التدقيق والاعتماد والمواصفات',    pages:['qa','ncr','sites','items'] },
    { id:'ops',   n:'العمليات الميدانية',  i:'\u{1F527}', needs:'الإسناد والتنفيذ والمتابعة',      pages:['map','req','assign','crewman'] },
    { id:'qaqc',  n:'الجودة',             i:'\u2713',    needs:'عدم المطابقة والإجراء التصحيحي',  pages:['ncr','qa','ev'] },
    { id:'hse',   n:'السلامة',            i:'\u26D1',    needs:'الحوادث والتصاريح والتوعية',      pages:['hse'] },
    { id:'hr',    n:'الموارد البشرية',     i:'\u{1F465}', needs:'الفرق والحضور والمستحقات',        pages:['crewman','perf','users'] },
    { id:'fin',   n:'المالية',            i:'\u{1F4B0}', needs:'المستخلصات والدفعات والتدفق',     pages:['ipc','budget','buys','budm'] },
    { id:'proc',  n:'المشتريات',          i:'\u{1F4E6}', needs:'الطلبات والمورّدون والالتزامات',   pages:['buys','sup','invb','wos'] },
    { id:'it',    n:'تقنية المعلومات',     i:'\u{1F5A5}', needs:'الشبكة وصحة الأجهزة والنسخ',      pages:['hb','probe','sys','retain'] }
  ]},
  cl: { n:'الهيئة — العميل', i:'\u{1F3DB}', units:[
    { id:'cexec', n:'الإدارة العليا',      i:'\u{1F3AF}', needs:'التقدّم الكلي والمعالم',          pages:['over','miles','chain'] },
    { id:'cprj',  n:'إدارة المشاريع',       i:'\u{1F4C8}', needs:'الجدول والإنجاز بالقطاع',        pages:['repcenter','reg','pace','inst'] },
    { id:'cfin',  n:'الإدارة المالية',      i:'\u{1F4B3}', needs:'المستخلصات المعتمدة والصرف',      pages:['ipc','budm'] },
    { id:'ctec',  n:'الإدارة الفنية',       i:'\u2699',    needs:'المطابقة للمواصفة والفحص',        pages:['ncr','hb','sites'] },
    { id:'cops',  n:'إدارة التشغيل',        i:'\u{1F504}', needs:'التسليم والضمان والتشغيل',        pages:['hand','dis'] },
    { id:'caud',  n:'المراجعة الداخلية',    i:'\u{1F50E}', needs:'الأثر والسجلّات والتوثيق',        pages:['ev','perf'] }
  ]}
};

var HSE = { hours:0, incidents:[], permits:[], lost:0 };
