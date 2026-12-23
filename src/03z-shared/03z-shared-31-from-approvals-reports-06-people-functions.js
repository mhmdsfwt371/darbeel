PV.FIELD_ROLES = { tech:1, supervisor:1, engineer:1, cins:1, casm:1, cprep:1 };

function isFieldRole(r){ return !!PV.FIELD_ROLES[effRole(r)]; }

function isCrewRole(r){ return ['tech','cins','casm','cprep','helper','driver'].indexOf(effRole(r)) > -1; }

var SITES_ALL = false;

function techsList(all){
  var out = [];
  Object.keys(STATE.users || {}).forEach(function(uid){
    var u = STATE.users[uid];
    if (!u || !u.name || u.active === false) return;

    if (!all && !isFieldRole(u.role)) return;
    out.push({ n:u.name, u:uid, ph:u.ph || '', job:u.job || '', sup:u.sup || '', dept:u.dept || '',
               crew:u.crew || '', jobLog:u.jobLog || [], has:u.has || 0 });
  });
  return out.sort(function(a, b){ return arCmp(a.n, b.n); });
}

function techUid(name){
  var U = STATE.users || {};
  for (var k in U) if (U[k] && U[k].name === name) return k;
  return '';
}

function techSet(name, patch){
  if (!may('users')){ toast(t('إدارة الفنيين للمهندس وحده')); return; }
  var uid = techUid(name);
  if (!uid){ toast(t('لا حساب بهذا الاسم — الأسماء تُضاف من الحسابات وحدَها')); return; }
  var u = Object.assign({}, STATE.users[uid], patch);
  STATE.users[uid] = u;
  CORE.set('users', uid, u);
}

function crewsList(){
  if (!Array.isArray(STATE.crews) || !STATE.crews.length) STATE.crews = PV.CREWS.slice();
  return STATE.crews;
}

function crewTechs(crew){
  return techsList().filter(function(x){ return x.crew === crew.n; });
}

function crewTeams(crew){
  return TEAMS.filter(function(tm){
    if (tm.crew) return tm.crew === crew.n;
    var m0 = tm.members[0];
    var tx = m0 && techsList().filter(function(x){ return x.n === m0.name; })[0];
    return !!tx && tx.crew === crew.n;
  });
}

function unassignedTechs(){
  var names = crewsList().map(function(c){ return c.n; });
  return techsList().filter(function(x){ return !x.crew || names.indexOf(x.crew) < 0; });
}

PV.JOBS_SEED = [

  { id:'j_exec',  n:'الإدارة العليا', role:'exec',       d:'فوق مدير المشروع: تطّلع على كل شيءٍ وتعتمد — ولا تدير الأدوار.' },
  { id:'j_admin', n:'مدير المشروع',  role:'admin',      d:'صلاحية كاملة — ويُدير الأدوار والحسابات.' },
  { id:'j_eng',   n:'مهندس المشروع', role:'engineer',   d:'يدير التنفيذ ويعتمد ما يرفعه الميدان — يرث من المدير دون إدارة الأدوار.' },
  { id:'j_taf',   n:'إدارة التوجيه', role:'dispatch',    d:'يعتمد نقاط الممرات في البساتين والتلال أو يرفضها من الخريطة، ويضيف النقاط — لا يمسح ولا يحرّك' },
  { id:'j_buy',   n:'مشتريات',       role:'supervisor', d:'يسجّل المشتريات ويتابع المورّدين والفئات.' },
  { id:'j_store', n:'مستودع',        role:'supervisor', d:'يستلم التوريد ويصرف العهدة ويستقبل المرتجَع.' },
  { id:'j_acc',   n:'محاسب',         role:'supervisor', d:'يتابع المستخلصات والميزانية وتكلفة التشغيل.' },
  { id:'j_prep',  n:'مسؤول تهيئة',   role:'cprep',      d:'يضبط الجهاز وعنوانَه ونظامَه ويفحصه قبل النزول.' },
  { id:'j_asm',   n:'مسؤول تجميع',   role:'casm',       d:'يجمّع مكوّنات البوكس ويوصّلها قبل النزول.' },
  { id:'j_sup',   n:'مشرف',          role:'supervisor', d:'يوزّع العمل على فرقه ويتابع تنفيذَه في القطاعات.' },
  { id:'j_ins',   n:'فني تركيب',     role:'cins',       d:'يركّب في الموقع ويوثّق بالصور.' },
  { id:'j_tech',  n:'مساعد فني',     role:'tech',       d:'يمسح النقاط ويحدّث حالتَها ويصوّر.' },

  { id:'j_view',  n:'مراقب الهيئة', role:'viewer',     d:'يتابع ويصدّر — ولا يكتب حرفًا، والهواتف محجوبة عنه.' },
  { id:'j_drv',   n:'سائق',          role:'tech',       d:'ينقل الفريق والعدّة — وتُسنَد إليه سيارة.' },
  { id:'j_view',  n:'مراقب تنظيمي',   role:'viewer',     d:'يقرأ التقدّم ولا يكتب شيئًا.' },

  { id:'j_mcam',  n:'قسم كاميرات الهيئة', role:'c_mcam', d:'يرى كاميرات متابعة الهيئة وحدها على الخريطة وفي صفحتها، ويعتمد كل كاميرا أو يرفضها.' }
];

function jobsList(){
  if (!Array.isArray(STATE.jobs) || !STATE.jobs.length) STATE.jobs = PV.JOBS_SEED.slice();

  PV.JOBS_SEED.forEach(function(j, i){
    if (!STATE.jobs.some(function(x){ return x.id === j.id; })) STATE.jobs.splice(Math.min(i, STATE.jobs.length), 0, Object.assign({}, j));
  });
  return STATE.jobs;
}

function jobSave(){ CORE.set('cfg', 'jobs', jobsList().slice()); }

function jobOf(id){ return jobsList().filter(function(j){ return j.id === id; })[0] || null; }

function jobUsed(id){
  var n = 0;
  techsList().forEach(function(x){ if (x.job === id) n++; });
  Object.keys(STATE.users || {}).forEach(function(k){ if ((STATE.users[k] || {}).job === id) n++; });
  return n;
}

var LESS_SHOW = false;

function lessList(){
  if (!Array.isArray(STATE.lessons) || !STATE.lessons.length) STATE.lessons = PV.LESSONS.slice();
  return STATE.lessons;
}

function lessSave(){ CORE.set('cfg', 'lessons', lessList().slice()); }
