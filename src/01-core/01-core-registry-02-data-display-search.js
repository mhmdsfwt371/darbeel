/* Project constants, display helpers (HTML escaping, pills, cards, tables), isolation of Latin tokens inside Arabic text, and the per-page search box. */
var DATA = {
  items:[
    ['cor','cam_pe','كاميرا ممر 9166',16,1800, 4,0],
    ['cor','rtr','راوتر صناعي',10,900, 5,3],
    ['cor','rdr8','قارئ ٨ منافذ',33,5400, 8,5],
    ['cor','ant12','هوائي القارئ AN-12',8,400, 0,0],
    ['cor','sol','لوح سولار ٤٠٠و',26,700, 0,3],
    ['cor','bat','بطارية ٢٠٠أ',16,1200, 0,3],
    ['cor','mppt','منظومة طاقة شمسية',13,550, 4,2],
    ['cor','mcb','قاطع كهربائي',5,70, 0,1],
    ['cor','boxb','بوكس بطارية ٨٠×٦٠×٣٠',20,750, 0,4],
    ['cor','c20','كابل القارئ ٢٠م',13,200, 0,0],
    ['cor','c15c','كابل ١٥م 7D-FB',10,150, 0,0],
    ['cor','c10c','كابل ١٠م 5D-FB',8,110, 0,0],
    ['cor','c5c','كابل القارئ ٥م',5,60, 0,0],
    ['cor','boxm','بوكس رئيسي ٦٠×٤٠×٢٠',26,500, 0,5],
    ['cor','sock','فيش كهرباء',2,35, 0,1],
    ['camp','cam','كاميرا مجمع 9161',8,1800, 4,0],
    ['camp','rtr2','راوتر صناعي',5,900, 5,3],
    ['camp','rdr4c','قارئ ٤ منافذ',11,3900, 6,4],
    ['camp','ant9c','هوائي القارئ AN-9',3,320, 0,0],
    ['camp','ths','حساس حرارة ورطوبة',4,140, 3,0],
    ['camp','c15','كابل ١٥م 7D-FB',5,150, 0,0],
    ['camp','c10','كابل ١٠م 5D-FB',4,110, 0,0],
    ['camp','c5','كابل القارئ ٥م',2,60, 0,0],
    ['camp','box','بوكس رئيسي ٦٠×٤٠×٢٠',13,500, 0,5],
    ['camp','led','شاشة ليد ٣ نقاط',2,120, 0,2],
    ['camp','korg','ليد أخضر',2,90, 0,1],
    ['camp','korr','ليد أحمر',2,90, 0,1],
    ['camp','rly','ريلاي ١٢ف',2,45, 0,1],
    ['camp','gwc','جيت واي',6,1400, 5,3],
    ['camp','sockc','فيش كهرباء',2,35, 0,1]
  ],
  buyCats:['كابلات وتوصيلات','أدوات ومعدات','مواد تثبيت','كهرباء','نقل ومواصلات','مستهلكات','عمالة وخدمات','أخرى'],
  suppliers:['مورّد الأجهزة','مورّد الكابلات','مورّد الهياكل المعدنية','مورّد الطاقة']
};;

if (prjGen()) DATA.items = prjItems();

var PAGE = {};

PV.BDI_TOK = /[A-Za-z0-9][A-Za-z0-9._:\/-]*[A-Za-z0-9]|[A-Za-z0-9]/g;
function bdiNeed(m){ return /[A-Za-z]/.test(m) || /[\/:.-]/.test(m); }
function bdi(s){ return '<bdi>' + esc(s) + '</bdi>'; }
function bdiText(s){

  s = String(s == null ? '' : s); var out = '', last = 0;
  s.replace(PV.BDI_TOK, function(m, off){ out += esc(s.slice(last, off)) + (bdiNeed(m) ? '<bdi>' + esc(m) + '</bdi>' : esc(m)); last = off + m.length; return m; });
  return out + esc(s.slice(last));
}

PV.CREDIT = { by:'دربيل', who:'' };

(function(){
  if (typeof window === 'undefined' || !window.matchMedia || !window.matchMedia('(hover: hover)').matches) return;
  var SEL = '.btn,.chip,.nav a,.pill,.card,.tb-btn,.kk,.stat,[data-fly],.group-toggle,tbody tr';
  var de = document.documentElement, mxT = 0;
  document.addEventListener('pointermove', function(e){

    if (!mxT){ mxT = requestAnimationFrame(function(){ mxT = 0; de.style.setProperty('--mx', ((e.clientX / innerWidth) - .5).toFixed(3)); de.style.setProperty('--my', ((e.clientY / innerHeight) - .5).toFixed(3)); }); }
    var el = e.target && e.target.closest ? e.target.closest(SEL) : null; if (!el) return;
    var r = el.getBoundingClientRect(); el.style.setProperty('--hx', (e.clientX - r.left) + 'px'); el.style.setProperty('--hy', (e.clientY - r.top) + 'px');
  }, { passive:true });
})();

document.addEventListener('click', function(e){
  if (!PV.MTOP || PV.MTOP === '*' || !e.target || !e.target.closest) return;
  var inSheet = e.target.closest('.ds-msheet'), onGrp = e.target.closest('.ds-mgrp, [data-mtop]');
  if (onGrp) return;
  if (inSheet && PV.MTOP !== 'layers' && e.target.closest('button')) setTimeout(function(){ PV.MTOP = ''; render(1); }, 0);
}, true);

document.addEventListener('pointerdown', function(e){
  if (!PV.MTOP || PV.MTOP === '*' || !e.target || !e.target.closest) return;
  if (e.target.closest('.ds-msheet, .ds-mgrp, [data-mtop]')) return;
  PV.MTOP = ''; setTimeout(function(){ render(1); }, 0);
}, true);

function dsWelcome(){ if (PV.DS_WELCOMED) return; PV.DS_WELCOMED = 1; try { var h = document.documentElement; h.classList.add('ds-welcome'); setTimeout(function(){ h.classList.remove('ds-welcome'); }, 1800); } catch (e){ PV.DS_ERR = e; } }
function creditFootHtml(){ return '<div class="ds-credit"><button type="button" id="dsAboutBtn" aria-haspopup="dialog">' + creditHtml().replace('<br>', ' \u00b7 ') + '</button></div>'; }
function dsAbout(){
  var old = document.getElementById('dsAbout'); if (old) old.remove();
  var v = (typeof APP_VER !== 'undefined' ? APP_VER : '') || (document.querySelector('.ver-tag') || {}).textContent || '';
  var d = document.createElement('div'); d.id = 'dsAbout'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-labelledby', 'dsAboutT');
  d.style.cssText = 'position:fixed;inset:0;z-index:var(--z-pop);display:grid;place-items:center;background:rgba(10,17,24,.55);padding:16px';
  d.innerHTML = '<div class="card" style="max-width:420px;width:100%;padding:20px;text-align:start">'
    + '<h3 id="dsAboutT" style="margin:0 0 10px">' + esc(t('دربيل')) + '</h3>'
    + '<p style="margin:0 0 6px">' + esc(t('منصة دربيل')) + '</p>'
    + '<p class="hint" style="margin:0 0 6px">' + esc(t('نسخة عرض ببيانات مخترعة')) + '</p>'
    + '<p class="hint" style="margin:0 0 14px">' + esc(t('الإصدار')) + ' <bdi dir="ltr">' + esc(String(v).trim()) + '</bdi></p>'
    + '<div class="actions" style="gap:8px;flex-wrap:wrap"><button type="button" class="btn btn-primary btn-sm" id="dsAboutX">' + esc(t('إغلاق')) + '</button></div></div>';
  document.body.appendChild(d);
  var close = function(){ d.remove(); document.removeEventListener('keydown', key, true); var b = document.getElementById('dsAboutBtn'); if (b) b.focus(); };
  var key = function(e){ if (e.key === 'Escape'){ e.preventDefault(); close(); } else if (e.key === 'Tab'){ var f = d.querySelectorAll('button'); if (!f.length) return; var a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a){ e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z){ e.preventDefault(); a.focus(); } } };
  document.addEventListener('keydown', key, true);
  d.addEventListener('click', function(e){ if (e.target === d || e.target.id === 'dsAboutX') close(); });
  setTimeout(function(){ var x = document.getElementById('dsAboutX'); if (x) x.focus(); }, 0);
}
document.addEventListener('click', function(e){ if (e.target && e.target.closest && e.target.closest('#dsAboutBtn, #creditNav')){ e.preventDefault(); dsAbout(); } }, true);
function creditHtml(){
  return esc(t('منصة دربيل'));
}
function esc(s){ var x = String(s==null?'':s); if (LANG === 'ar' && noTashkeel()) x = x.replace(PV.TASHKEEL_RE, '');
  return x
  .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
  .replace(/"/g,'&quot;').replace(/'/g,'&#39;').replace(/\//g,'&#47;'); }
function N(v){ return '<span class="num">'+nm(v)+'</span>'; }

PV.DSL = PV.DSL || {};
function dsList(key, title, items, head){ PV.DSL[key] = { title:title, items:items || [], head:head || null }; return key; }

function dsTaskRows(L){ return (L || []).map(function(x){ return [x.site || '', typeof kindLabel === 'function' ? kindLabel(x.kind) : (x.kind || ''), x.to || '', x.status || 'مُسند', x.at ? dayKey(+x.at) : '']; }); }
PV.DS_TASK_HEAD = ['النقطة', 'النوع', 'المُسنَد إليه', 'الحالة', 'التاريخ'];

PV.BRAIN = [
  { st:['visited'], ic:'\u2705', n:'زيارات تنتظر اعتماد المهندس', who:'المهندس', why:'لا تتقدّم النقطة إلى التصفية ولا الجدولة قبل اعتماد زيارتها', roles:['engineer','admin','exec'] },
  { st:['minwait'], ic:'\u{1F9ED}', n:'نقاط ممراتٍ تنتظر قرار إدارة التوجيه', who:'إدارة التوجيه', why:'نقاط ممرات البساتين والتلال لا تُجدوَل قبل قرارها', roles:['dispatch','engineer','admin','exec'] },
  { st:['minback'], ic:'\u21BA', n:'نقاط رفضتها إدارة التوجيه', who:'المهندس', why:'تحتاج بديلًا أو تراجعًا مسبَّبًا', roles:['engineer','admin'] },

  { st:['camwait'], ic:'\u{1F4F7}', n:'كاميرات تنتظر قرار قسم الكاميرات', who:'قسم كاميرات الهيئة', why:'الكاميرا لا تجدول قبل قراره', roles:['engineer','admin'] },
  { st:['camback'], ic:'\u21BA', n:'كاميرات رفضها قسم الكاميرات', who:'المهندس', why:'تحتاج معالجة السبب أو مراجعة القرار مع القسم', roles:['engineer','admin'] },
  { st:['ready'], ic:'\u{1F4C5}', n:'معتمدة تنتظر جدولة التركيب', who:'المهندس', why:'جاهزة ولم يُسنَد تركيبُها لفريق', roles:['engineer','admin','exec'] },
  { st:['insfail'], ic:'\u26A0\uFE0F', n:'تعذّر تركيبُها', who:'المهندس', why:'السبب في سجل النقطة — تحتاج قرارًا', roles:['engineer','admin','supervisor'] },
  { st:['stuck','tech','revisit'], ic:'\u{1F501}', n:'تحتاج زيارةً أخرى', who:'المشرف', why:'طريق مغلق أو تصريح أو تقنية — أو أعادها المهندس', roles:['supervisor','engineer','admin'] },
  { st:['todo'], ic:'\u{1F4CD}', n:'لم تُزر ولم تُسنَد بعد', who:'المشرف', why:'أسندها لفرق الميدان', roles:['supervisor','engineer','admin'] }
];
function brainBriefHtml(){
  var role = typeof effRole === 'function' ? effRole(ROLE) : ROLE, S = STATE.sites || [], by = {}, idle = {}, now = Date.now();
  S.forEach(function(x){ var k = lifeOf(x); (by[k] = by[k] || []).push(x.id); var r = STATE.recs[x.id], at = r ? +(r.revAt || r.at || 0) : 0; if (at && now - at > 7 * 864e5) idle[k] = (idle[k] || 0) + 1; });
  var cnt = function(st){ return st.reduce(function(a, k){ return a + (by[k] || []).length; }, 0); };
  var lines = PV.BRAIN.filter(function(b){ return b.roles.indexOf(role) > -1 && cnt(b.st) > 0; }).map(function(b, i){
    var ids = [].concat.apply([], b.st.map(function(k){ return by[k] || []; })), late = b.st.reduce(function(a, k){ return a + (idle[k] || 0); }, 0);

    var go = typeof MFU !== 'undefined' ? ' data-svlist="' + esc(dsList('brain|' + b.st[0], b.n, ids)) + '"' : ' data-p="map"';
    return '<button type="button" class="ds-brain-act' + (late ? ' late' : '') + '"' + go + ' style="animation-delay:' + (i * 60) + 'ms">'
      + '<span class="ic" aria-hidden="true">' + b.ic + '</span><span class="tx"><b>' + esc(t(b.n)) + '</b><small>' + esc(t('بيد')) + ' ' + esc(t(b.who)) + ' \u00b7 ' + esc(t(b.why)) + '</small></span>'
      + '<span class="nm"><b class="num">' + nm(ids.length) + '</b>' + (late ? '<em class="ds-late">' + nm(late) + ' ' + esc(t('متوقّفة')) + '</em>' : '') + '</span></button>';
  });

  if (['tech', 'crews'].indexOf(role) > -1){
    var mine = typeof mineFiltered === 'function' ? mineFiltered() : [], mk = {};
    mine.forEach(function(x){ var k = lifeOf(x); (mk[k] = mk[k] || []).push(x.id); });
    [[['revisit', 'stuck', 'tech'], '\u{1F501}', 'أعيدت إليك لزيارة أخرى', 'ابدأ بها — تنتظر زيارتك لتكتمل'],
     [['assigned', 'tomorrow'], '\u{1F4CD}', 'نقاط مسندة إليك تنتظر الزيارة', 'افتحها من الخريطة وسجل الزيارة من الموقع'],
     [['sched', 'inprog'], '\u{1F527}', 'تركيبات مسندة إليك', 'يحسب التركيب بعد حفظ نموذجه بالقطع والصور']].forEach(function(b, i){
      var ids = [].concat.apply([], b[0].map(function(k){ return mk[k] || []; })); if (!ids.length) return;
      lines.push('<button type="button" class="ds-brain-act"' + (typeof MFU !== 'undefined' ? ' data-svlist="' + esc(dsList('brain|me|' + b[0][0], b[2], ids)) + '"' : ' data-p="map"') + ' style="animation-delay:' + (i * 60) + 'ms">'
        + '<span class="ic" aria-hidden="true">' + b[1] + '</span><span class="tx"><b>' + esc(t(b[2])) + '</b><small>' + esc(t(b[3])) + '</small></span>'
        + '<span class="nm"><b class="num">' + nm(ids.length) + '</b></span></button>');
    });
  }

  if (['engineer', 'admin'].indexOf(role) > -1){
    var dq = [], ll = {};
    var noCo = S.filter(function(x){ return !String(x.co || '').trim(); }).map(function(x){ return x.id; });
    var unk = S.filter(function(x){ return /[?؟]/.test(String(x.name || '') + String(x.sq || '') + String(x.sign || '')); }).map(function(x){ return x.id; });
    S.forEach(function(x){ var k = (+x.lat).toFixed(5) + ',' + (+x.lng).toFixed(5); (ll[k] = ll[k] || []).push(x.id); });
    var same = [].concat.apply([], Object.keys(ll).filter(function(k){ return ll[k].length > 1; }).map(function(k){ return ll[k]; }));
    [[noCo, 'نقاط بلا شركة', 'تُنسَب كل نقطةٍ لشركتها — التقارير والتسليم بالشركة'], [unk, 'مربع أو شاخص مجهول (؟)', 'يُكتب المربع والشاخص من الميدان'], [same, 'نقطتان على الموضع نفسه', 'تُراجَع: تكرار أم نقطتان متلاصقتان فعلًا']].forEach(function(d){
      if (!d[0].length) return;
      dq.push('<button type="button" class="ds-brain-act data"' + (typeof MFU !== 'undefined' ? ' data-svlist="' + esc(dsList('brain|dq|' + d[1], d[1], d[0])) + '"' : ' data-p="map"') + '><span class="ic" aria-hidden="true">\u{1F5C2}\uFE0F</span><span class="tx"><b>' + esc(t(d[1])) + '</b><small>' + esc(t('تنظيم البيانات')) + ' \u00b7 ' + esc(t(d[2])) + '</small></span><span class="nm"><b class="num">' + nm(d[0].length) + '</b></span></button>');
    });
    if (dq.length) lines.push('<details class="ds-more-d"><summary>' + esc(t('تنظيم البيانات')) + ' (' + nm(dq.length) + ')</summary>' + dq.join('') + '</details>');
  }
  var q = (STATE.queue || []).length;
  if (q) lines.unshift('<div class="ds-brain-act warn"><span class="ic" aria-hidden="true">\u2601\uFE0F</span><span class="tx"><b>' + esc(t('على جهازك تعديلات لم تُرفع بعد')) + '</b><small>' + esc(t('تُرفع وحدها حين يعود الاتصال — لا تمسح بيانات التطبيق')) + '</small></span><span class="nm"><b class="num">' + nm(q) + '</b></span></div>');
  var ins = cnt(['installed', 'handed']), vis = S.length - cnt(['todo', 'assigned', 'tomorrow']);
  var chips = ['كم نقطة رُكّبت في البساتين؟', 'النقاط بانتظار إدارة التوجيه', 'مين متأخر في الزيارات؟', 'نقاط تحتاج زيارة تقنية'];
  return '<div class="ds-brain">'
    + '<div class="ds-brain-know"><span>' + esc(t('أقرأ الآن')) + '</span> <b class="num">' + nm(S.length) + '</b> ' + esc(t('نقطة')) + ' \u00b7 <b class="num">' + nm(vis) + '</b> ' + esc(t('تمّت زيارتها')) + ' \u00b7 <b class="num">' + nm(ins) + '</b> ' + esc(t('رُكّبت أو سُلّمت')) + ' \u00b7 <b class="num">' + nm(Object.keys(STATE.tasks || {}).length) + '</b> ' + esc(t('إسناد')) + '</div>'
    + '<div class="ds-brain-h">' + esc(t('التوجيه الآن')) + '</div>'
    + (lines.length ? lines.slice(0, 3).join('') + (lines.length > 3 ? '<details class="ds-more-d"><summary>' + esc(t('توجيهات أخرى')) + ' (' + nm(lines.length - 3) + ')</summary>' + lines.slice(3).join('') + '</details>' : '') : '<p class="hint">' + esc(t('لا شيء ينتظرك الآن — كل ما بيدك تم.')) + '</p>')
    + '<div class="ds-brain-h">' + esc(t('اسألني')) + '</div><div class="chips" style="margin:0 0 12px">' + chips.map(function(c){ return '<button type="button" class="chip" data-assistask="' + esc(t(c)) + '">' + esc(t(c)) + '</button>'; }).join('') + '</div>'
    + '</div>';
}
function stat(k,v,cls,key){

  if (key) return '<div class="stat ds-tile'+(cls?' '+cls:'')+'" data-svlist="'+esc(key)+'" role="button" tabindex="0" title="'+esc(t('التفاصيل'))+'"><div class="k">'+esc(t(k))+'</div>'
       + '<div class="v">'+cellT(v)+' <span class="ds-more" aria-hidden="true">\u203A</span></div></div>';
  return '<div class="stat'+(cls?' '+cls:'')+'"><div class="k">'+esc(t(k))+'</div>'
       + '<div class="v">'+cellT(v)+'</div></div>';
}
function stats(list){
  return '<div class="stats">'+list.map(function(s){ return stat(s[0],s[1],s[2],s[3]); }).join('')+'</div>';
}
function meter(label,v,max){
  var p = max ? Math.min(100, Math.round(v/max*100)) : 0;
  return '<div class="meter"><div class="meter-l"><span>'+esc(t(label))+'</span>'
       + '<span>'+nm(v)+' / '+nm(max)+' · '+nm(p)+'٪</span></div>'
       + '<div class="track"><i style="width:'+p+'%"></i></div></div>';
}
function card(title, body, right){
  return '<div class="card">'
    + (title ? '<div class="card-head"><h2>'+esc(t(title))+'</h2>'+(right||'')+'</div>' : '')
    + '<div class="card-body">'+body+'</div></div>';
}

function cardRaw(titleHtml, body, right){
  return '<div class="card">'
    + (titleHtml ? '<div class="card-head"><h2>' + titleHtml + '</h2>' + (right || '') + '</div>' : '')
    + '<div class="card-body">' + body + '</div></div>';
}
function cardFlush(title, body, right){
  return '<div class="card">'
    + (title ? '<div class="card-head"><h2>'+esc(t(title))+'</h2>'+(right||'')+'</div>' : '')
    + '<div class="card-body tight">'+body+'</div></div>';
}

function cellT(c){
  if (typeof c !== 'string') return c;
  if (c.indexOf('<') > -1 || c.indexOf('&') > -1) return c;
  return esc(t(c));
}
function table(head, rows, foot, opt){
  return '<div class="table-wrap' + ((opt && opt.sticky) ? ' sticky-1' : '') + '"><table class="data-table rows"><thead><tr>'
    + head.map(function(h){ return '<th>'+esc(t(h))+'</th>'; }).join('')
    + '</tr></thead><tbody>'
    + rows.map(function(r){
        if (r && r.raw) return r.raw;
        return '<tr>'+r.map(function(c, ci){ return '<td data-label="'+esc(head[ci] != null ? t(head[ci]) : '')+'">'+cellT(c)+'</td>'; }).join('')+'</tr>'; }).join('')
    + '</tbody>'
    + (foot ? '<tfoot><tr>'+foot.map(function(c){ return '<td>'+cellT(c)+'</td>'; }).join('')+'</tr></tfoot>' : '')
    + '</table></div>';
}
function pill(txt, kind){ return '<span class="pill'+(kind?' '+kind:'')+'">'+esc(t(txt))+'</span>'; }
function alertBox(kind, txt){ return '<div class="alert '+kind+'"><span>'+esc(t(txt))+'</span></div>'; }
function pct(v,max){
  var p = max ? Math.round(v/max*100) : 0;
  var k = p>=100 ? 'ok' : (p>=70 ? 'warn' : 'off');
  return '<span class="pill '+k+'">'+nm(p)+'٪</span>';
}
function flow(steps, activeIdx){
  return '<div class="flow">' + steps.map(function(s,i){
    var cls = i < activeIdx ? ' done' : (i === activeIdx ? ' on' : '');
    return '<span class="flow-step'+cls+'">'+esc(t(s))+'</span>'
         + (i < steps.length-1 ? '<span class="flow-arr">\u2190</span>' : '');
  }).join('') + '</div>';
}
function btn(label, kind, extra){
  return '<button type="button" class="btn '+(kind||'btn-secondary')+'"'+(extra||'')+'>'+esc(t(label))+'</button>';
}

function pageHead(eyebrow, title, lede, right){
  if (typeof navGroupOf === 'function') eyebrow = navGroupOf(CUR) || eyebrow;
  if (lede && typeof helpOf === 'function' && helpOf(TABS[CUR] ? tabCur(CUR) : CUR)) lede = '';
  if (TABS[CUR] && tabCur(CUR) !== CUR){ var tbN = TABS[CUR].filter(function(x){ return x[0] === tabCur(CUR); })[0]; if (tbN){ eyebrow = CUR === 'forms' && tbN[1] === 'المسح' ? t('المسح الميداني') : (navGroupOf(CUR) ? t(navGroupOf(CUR)) + ' · ' : '') + t(title); title = tbN[1]; } }
  var canExp = (typeof SHEETS === 'object') && !!SHEETS[CUR];
  return '<div class="page-head"><div>' + (t(eyebrow) === t(title) ? '' : '<span class="eyebrow">'+esc(t(eyebrow))+'</span>')
    + '<h1>'+esc(t(title))+'</h1>'
    + (lede ? '<p class="lede">'+esc(t(lede))+'</p>' : '') + '</div>'
    + '<div class="head-acts">'
    +   (CUR === 'home' || (CUR === 'forms' && FORM.site && /^(sv|ins)Form$/.test(tabCur('forms'))) ? '' : '<div class="pg-find"><input id="pgQ" type="search" dir="auto" value="' + esc(PG_Q) + '"'
    +     ' placeholder="' + esc(t('ابحث في هذه الصفحة')) + '" aria-label="' + esc(t('ابحث في هذه الصفحة')) + '">'
    +     '<span class="pg-find-n" id="pgQN"></span></div>')
    +   '<button type="button" class="btn btn-secondary btn-sm" data-help="1" '
    +     'aria-label="'+esc(t('ما هذه الصفحة؟'))+'" title="'+esc(t('ما هذه الصفحة؟'))+'">'+esc(t('؟'))+'</button>'
    +   (right !== undefined ? right
        : (canExp ? btn('تصدير','btn-secondary',' data-xls="'+CUR+'"') : ''))
    + '</div></div>';
}

var PG_Q = '';
var PG_BIND = {
  survey:  function(v){ PV.SURV_Q = v; }, svappr: function(v){ SVA_Q = v; },
  minappr: function(v){ PV.MIN_Q  = v; }, wbs:    function(v){ PV.WBS_Q = v; },
  wtask:   function(v){ PV.WT_Q   = v; }, users:  function(v){ USR.q = v; },
  co:      function(v){ PV.CO_Q   = v; }, sites:  function(v){ SITE_Q = v; },
  items:   function(v){ IT_Q   = v; }, jobs:   function(v){ JB_Q  = v; },
  reqreg:  function(v){ REG_Q  = v; }, ships:  function(v){ PV.SHIP_Q = v; },
  myveh:   function(v){ PV.VEH_Q  = v; }, fleetLog: function(v){ PV.VLOG_Q = v; },
  ips:     function(v){ PV.IP_Q   = v; }, solution: function(v){ SOL_Q = v; },
  ev:      function(v){ EVF.q  = v; },
  chal:    function(v){ CHAL_Q = v; }, notif: function(v){ NTF_Q = v; }
};
var PG_LAST_BIND = null, PG_KEEP = false;
function pgBindOf(){
  var tab = (typeof TABS === 'object' && TABS[CUR]) ? PTAB[CUR] : '';
  return PG_BIND[tab] || PG_BIND[CUR] || null;
}
PV.PG_T = 0;
function pgFind(q){
  PG_Q = String(q == null ? PG_Q : q);
  var c = document.getElementById('content'); if (!c) return;
  var key = PG_Q.trim().toLowerCase();
  var rows = c.querySelectorAll('table tbody tr, .wt-le, .lg-row');
  var cards = c.querySelectorAll('#content > .card, .grid > .card, .wt-card');
  var seen = 0, hit = 0;
  var test = function(el){
    seen++;
    var ok = !key || (el.textContent || '').toLowerCase().indexOf(key) > -1;
    el.style.display = ok ? '' : 'none';
    if (ok) hit++;
    return ok;
  };
  for (var i = 0; i < rows.length; i++) test(rows[i]);

  for (var j = 0; j < cards.length; j++){
    var cd = cards[j];
    if (!key){ cd.style.display = ''; continue; }
    var inner = cd.querySelectorAll('table tbody tr, .wt-le');
    var any = false;
    for (var k = 0; k < inner.length; k++) if (inner[k].style.display !== 'none'){ any = true; break; }
    cd.style.display = (any || (cd.textContent || '').toLowerCase().indexOf(key) > -1) ? '' : 'none';
  }
  var n = document.getElementById('pgQN');
  if (n) n.textContent = key ? (nm(hit) + ' ' + t('من') + ' ' + nm(seen)) : '';
}
