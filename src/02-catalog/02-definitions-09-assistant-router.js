/* (V47.4) Decides which answer a question gets before any answer is drawn. Each answer section */
PV.AQ_INTENTS = [
  { id:'reader',   s:/قارئ|قراء|القراء|اشاره|بترسل|ترسل|بيبعت|بتبعت|اونلاين|اوفلاين|online|offline|مقطوع/, w:/(^|\s)شغال/,
    ask:'كام قارئ بيرسل دلوقتي', lbl:'إشارة القرّاء' },
  { id:'stock',    s:/رصيد|مخزن|مخزون/, w:/متاح|فاضل|عندنا/, item:true, ask:'ايه أكبر الأرصدة في المخزن', lbl:'المخزن' },
  { id:'techvis',  s:/تحتاج زياره|محتاجه زياره|زياره تقنيه|زياره اخري|زياره تانيه|اعاده زياره|اعاده الزياره|يتزار تاني/,
    ask:'نقاط تحتاج زيارة تقنية', lbl:'نقاط تحتاج زيارة أخرى' },
  { id:'latevis',  s:/(متاخر|تاخير)[\s\S]*(زياره|زيارات|مسح)|(زياره|زيارات|مسح)[\s\S]*(متاخر|تاخير)/,
    w:/متاخر|تاخير/, ask:'مين متأخر في الزيارات؟', lbl:'الزيارات المتأخرة' },
  { id:'pace',     s:/امتي|هنخلص|نخلص|هيخلص|هتخلص|هنخلّص|توقع|موعد الانتهاء|الوتيره|نلحق|هنلحق/, go:'page|pace',
    ask:'امتى هنخلص المسح', lbl:'الوتيرة والهدف' },
  { id:'progress', s:/تركيب|اتركب|مركب|ركبت|اتمسح|(^|\s)(ال)?مسح|زياره|زيارات|اتزار|معتمد|انجاز|نسبه|تقدم/, w:/(^|\s)(كام|كم|عدد)(\s|$)|قد ايه|اد ايه/,

    elig:function(n, sc){ return /(^|\s)(كام|كم|عدد)(\s|$)/.test(n) && !!(sc.zone || sc.type || (sc.loc && sc.loc.length) || /نقطه|نقاط|موقع|مواقع/.test(n)); },
    ask:'كام نقطة اتركبت', lbl:'التقدّم' },
  { id:'tasks',    s:/(^|\s)(ال)?(مهام|مهمه)/, w:/متاخر|تاخير/, ask:'المهام المتأخرة', lbl:'المهام الأسبوعية' },
  { id:'chal',     s:/تحدي|تحديات|معوق|معوقات|عائق|عوائق/, w:/مشاكل|مشكله/, ask:'ايه أكتر تحدي', lbl:'التحديات والمعوقات' },

  { id:'taf',      s:/اعتماد|اعتمد|رفض|رفضت|مرفوض|بانتظار|قرار|خطه (ال)?رصد|مرحله (ال)?رصد|خارج الحاجه|المرحله (الاولي|الثانيه|التانيه)/, need:/التوجيه|الهيئه|رصد|خارج الحاجه|المرحله (الاولي|الثانيه|التانيه)/, ask:'كام نقطة مستنية اعتماد التوجيه', lbl:'اعتماد إدارة التوجيه' },
  { id:'occ',      s:/اشغال|زحمه|ازدحام|مليان|ممتلي|ممتلئ/, ask:'ايه أعلى إشغال', lbl:'الإشغال' },
  { id:'gates',    s:/ترددي|بوابات التوجيه|بوابه التوجيه|بوابه توجيه|بوابات توجيه|حاجز/, ask:'كام بوابة توجيه في المجمعات الترددي', lbl:'حصر بوابات التوجيه' },
  { id:'ready',    s:/ناقص|جاهز|نجهز|معلق|المطلوب|اعمل ايه|نعمل ايه|الخطوه الجايه/, ask:'ايه اللي ناقص', lbl:'ما ينقص للجاهزية' },

  { id:'sensor',   s:/حساس|جيت ?واي|جيتواي|gateway|الرطوبه|درجه الحراره/, go:'page|iotdash', lbl:'الحساسات والجيت واي' },
  { id:'ship',     s:/شحنه|شحنات|الشحن|توريد|مورد/, w:/متاخر|تاخير/, go:'page|ships', lbl:'الشحنات والتوريد' },
  { id:'co',       s:/(^|\s)(ال)?(شركه|شركات)/, go:'page|mcos', lbl:'شركات الخدمة' },
  { id:'veh',      s:/عربيه|عربيات|سياره|سيارات/, go:'page|fleet', lbl:'السيارات' },
  { id:'perf',     s:/(اكتر|افضل|احسن|اقل|اضعف|ترتيب|اشطر)\s+(مشرف|فني|فريق|طاقم|واحد)|اداء|انتاجيه/, go:'page|perf', lbl:'الفرق والأداء' },
  { id:'expo',     s:/اكسبو|expo/, go:'page|expo', lbl:'الإكسبو' },
  { id:'yday',     s:/(اتعمل|حصل|اتنفذ|انجزنا|عملنا|اشتغلنا)[\s\S]*(امبارح|امس|النهارده|اليوم)|(امبارح|امس)/, go:'page|now', lbl:'أمس · الآن · غدًا' },
  { id:'version',  s:/اخر نسخه|النسخه الحاليه|رقم النسخه|اصدار|ايه الجديد|اخر تحديث/, go:'page|vers', lbl:'نسخ الأجهزة' },
  { id:'backup',   s:/نسخ(ه)? (ال)?احتياطي|باك ?اب|backup|الدرايف/, go:'page|retain', lbl:'النسخ الاحتياطي' }
];

function aqIntentCount(I, n){
  var c = (n.match(new RegExp(I.s.source, 'g')) || []).length;
  if (I.item && /(^|\s)(كام|كم|عدد)(\s|$)|عندنا|متاح|فاضل|رصيد|باقي/.test(n)){

    (typeof itemsList === 'function' ? itemsList() : []).forEach(function(it){ var k = aqNorm(it.name || ''); if (k.split(/\s+/).some(function(w){ if (w.length < 4 || n.indexOf(' ' + w) < 0 || PV.AQ_INTENTS.some(function(J){ return J.id !== 'stock' && J.s.test(' ' + w + ' '); })) return false;    var sw = aqScope(' ' + w + ' '); return !sw.zone && !sw.type && !/^(ال)?(كاميرا|قارئ|منظومه)$/.test(w); })) c++; });
  }
  return c;
}

function aqRoute(q){
  var n = ' ' + aqNorm(q) + ' ', S = [], weakOnly = [], sc = aqScope(n);

  var TT = aqTaught().filter(function(o){ return n.replace(/[؟?!.,،]/g, ' ').replace(/\s+/g, ' ').indexOf(' ' + o.p + ' ') > -1; }).sort(function(a, b){ return b.p.length - a.p.length; })[0];
  if (TT){
    var to = String(TT.to).split(':'), I0 = to[0] === 'intent' ? PV.AQ_INTENTS.filter(function(I){ return I.id === to[1]; })[0] : null;
    if (I0 && (!I0.go || typeof seesPage !== 'function' || seesPage(I0.go.split('|')[1]))){ PV.AQ_R = { win:I0.id, list:[I0.id], ask:[], score:999, taught:TT.p }; PV.AQ_LAST = I0.id; return PV.AQ_R; }
    if (to[0] === 'page' && typeof seesPage === 'function' && seesPage(to[1])){
      var mT = typeof pageMeta === 'function' ? pageMeta(to[1]) : null;
      PV.AQ_R = { win:'taught', list:['taught'], ask:[], score:999, taught:TT.p, ti:{ id:'taught', go:'page|' + to[1], lbl:mT ? mT.t : to[1] } }; PV.AQ_LAST = 'taught'; return PV.AQ_R;
    }
  }
  if (!sc.zone && !sc.type && typeof aqPlace === 'function') sc.type = aqPlace(n);
  PV.AQ_INTENTS.forEach(function(I){
    if (I.go && typeof seesPage === 'function' && !seesPage(I.go.split('|')[1])) return;
    var s = aqIntentCount(I, n), w = I.w ? (n.match(new RegExp(I.w.source, 'g')) || []).length : 0;
    if (I.need && !I.need.test(n)) s = 0;
    if (!s && I.elig && I.elig(n, sc)){ s = 0.5; w = 0; }
    if (s) S.push({ I:I, score:s * 12 + w * 3 });
    else if (w) weakOnly.push(I);
  });
  S.sort(function(a, b){ return b.score - a.score; });
  var best = S.length ? S[0].score : 0;

  var top = S.filter(function(x){ return x.score === best; });
  top.sort(function(a, b){ return (a.I.go ? 1 : 0) - (b.I.go ? 1 : 0); });
  PV.AQ_R = { win:top.length ? top[0].I.id : (weakOnly.length ? 'ask' : ''), list:top.map(function(x){ return x.I.id; }), ask:weakOnly, score:best };
  PV.AQ_LAST = PV.AQ_R.win;
  return PV.AQ_R;
}

function aqOn(id){ return !!(PV.AQ_R && PV.AQ_R.list.indexOf(id) > -1); }

function aqTaught(){
  var L = (typeof CFG === 'object' && CFG.lists && CFG.lists.aqTeach) || [];
  return L.map(function(s){ try { return JSON.parse(s); } catch (e){ return null; } }).filter(function(o){ return o && o.p && o.to; });
}

function aqGoCard(I, c){
  var A = c && typeof aqAns === 'function' ? aqAns(I, c) : ''; if (A) return A;
  var id = I.go.split('|')[1], m = typeof pageMeta === 'function' ? pageMeta(id) : null;
  return aqCard(t('مكانها') + ': ' + t(m ? m.t : I.lbl) + (m && m.sub ? ' \u2039 ' + t(m.sub) : ''),
    m && m.l ? '<p class="hint" style="margin:0">' + esc(t(m.l)) + '</p>' : '', aqGo('افتح', I.go));
}

function aqAskCard(L){
  return '<div class="card" style="margin:0 0 10px;border-inline-start:4px solid var(--warn, #d08a1e)"><div class="pid">' + esc(t('مساعد البيانات')) + '</div>'
    + '<h4 style="margin:2px 0 6px">' + esc(t('تقصد ايه؟')) + '</h4><div class="chips" style="margin:0">'
    + L.slice(0, 4).map(function(I){ return '<button type="button" class="chip" data-assistq="' + esc(I.ask || I.lbl) + '">' + esc(t(I.lbl)) + '</button>'; }).join('')
    + '</div></div>';
}
