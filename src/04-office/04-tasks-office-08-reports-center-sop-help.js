/* Reports centre, the operations guide (every cycle step by step) and 'what is this page' help. */
EXP.repSide = 'co';

function repChips(){
  var co = PV.REPORTS.filter(function(r){ return r.side==='co'; }).length;
  var cl = PV.REPORTS.filter(function(r){ return r.side==='cl'; }).length;
  return [['co','' + t('تقارير الشركة'), co],
          ['cl','' + t('تقارير الهيئة'), cl],
          ['sched','\u23F0 ' + t('الدوريات'), PV.PERIODS.length]].map(function(c){
    return '<button type="button" class="chip' + (EXP.repSide===c[0]?' on':'') + '" data-repside="' + c[0] + '">'
      + esc(c[1]) + ' <span class="num">' + nm(c[2]) + '</span></button>';
  }).join('');
}

function repGen(id){
  var r = PV.REPORTS.filter(function(x){ return x.id === id; })[0];
  if (!r){ toast(t('تقرير غير معرَّف')); return; }
  var keys = r.sheets.filter(function(s){ return SHEETS[s]; });
  if (!keys.length){ toast(t('لا أوراق لهذا التقرير')); return; }
  toast(t('يُجهَّز') + ' ' + t(r.n) + '…');
  logEvent('توليد تقرير — ' + r.n + ' → ' + r.to);
  xlsExport(keys, 'البطاقات-' + r.id + '-' + dayKey() + '.xlsx');
}

function repPack(side){
  var keys = {};
  PV.REPORTS.filter(function(r){ return r.side === side; })
         .forEach(function(r){ r.sheets.forEach(function(s){ if (SHEETS[s]) keys[s] = 1; }); });
  var list = Object.keys(keys);
  if (!list.length){ toast(t('لا أوراق')); return; }
  toast(nm(list.length) + ' ' + t('ورقةً تُجهَّز') + '…');
  logEvent('حزمة تقارير — ' + (side === 'co' ? 'الشركة' : 'الهيئة') + ' · ' + nm(list.length) + ' ورقة');
  xlsExport(list, 'البطاقات-حزمة-' + (side === 'co' ? 'الشركة' : 'الهيئة') + '-'
    + dayKey() + '.xlsx');
}

PAGE.guide = { m:'المساعدة', t:'الأدلة',
  l:'دليلُك أنت بما تملكه من شاشات، ودليل العمليات خطوةً خطوة.',
  body:function(){
    var head = tabHead('guide'), cur = tabCur('guide');
    if (cur === 'wf') return head + wfBody();
    if (cur === 'guide') return head + (function(){

    var pick = may('roles') || may('users');
    var cur = (pick && PV.GUIDE.role && ROLES[PV.GUIDE.role]) ? PV.GUIDE.role : ROLE;

    return (pick
      ? '<div class="chips">' + Object.keys(ROLES).map(function(k){
          return '<button type="button" class="chip' + (cur === k ? ' on' : '')
            + '" data-grole="' + k + '">' + esc(t(ROLES[k].n)) + '</button>';
        }).join('') + '</div>'
      : '')

      + roleGuide(cur)

    + card('دليلُك — ملف وورد',
          '<div class="actions">'
          + '<button type="button" class="btn btn-primary btn-sm" data-guidedoc="role:' + esc(cur) + '">⬇ ' + esc(t('دليل') + ' ' + t(ROLES[cur].n) + ' — ' + t('وورد')) + '</button>'
          + (may('settings')
              ? '<button type="button" class="btn btn-secondary btn-sm" data-guidedoc="full">⬇ ' + esc(t('الدليل الكامل — وورد')) + '</button>'
              : '')
          + '</div>'
          + '<p class="hint" style="margin:9px 0 0">'
          + esc(t('ما فوق يُشتق من صلاحيات الدور لحظة فتحه — فمن غيّر صلاحيةً غيّر الدليل معها.'))
          + '</p>')

      + (may('settings')
          ? card('مراجع النظام',

              '<div class="actions">'

              + '<button type="button" class="btn btn-secondary btn-sm" data-guidedoc="system">⬇ ' + esc(t('دليل النظام — وورد')) + '</button>'
              + '<button type="button" class="btn btn-secondary btn-sm" data-guidedoc="tech">⬇ ' + esc(t('المواصفة التقنية')) + '</button>'
              + '</div>')
          : '')
      + '<p class="hint">'+esc(t('كل دليل يُولَّد برقم النسخة نفسه — فلا يقرأ أحد دليلًا لنسخةٍ غير التي بين يديه.'))+'</p>';
  })();
    return head + (function(){
    var s = SOPS.filter(function(x){ return x.id === PV.SOP_CUR; })[0] || SOPS[0];
    return '<div class="chips">' + SOPS.map(function(x){
        return '<button type="button" class="chip' + (PV.SOP_CUR===x.id?' on':'') + '" data-sop="' + esc(x.id) + '">'
          + x.i + ' ' + esc(t(x.n)) + '</button>';
      }).join('') + '</div>'

      + card(s.i + ' ' + t(s.n),
          '<div class="pop-rows" style="margin:0">'
          + '<div><span class="k">' + esc(t('من يملكها')) + '</span><span>' + esc(t(s.own)) + '</span></div>'
          + '<div><span class="k">' + esc(t('ما يبدؤها')) + '</span><span>' + esc(t(s.trig)) + '</span></div>'
          + '<div><span class="k">' + esc(t('خطواتها')) + '</span><span>' + N(s.steps.length) + '</span></div>'
          + '</div>')

      + cardFlush('الخطوات',
          table(['#','من','ما يفعل','أين'],
            s.steps.map(function(st, i){
              return ['<span class="num">' + nm(i+1) + '</span>',
                      '<span class="pill acc">' + esc(t(st[0])) + '</span>',
                      esc(t(st[1])),
                      st[2] === '—' ? '<span class="hint" style="margin:0">' + esc(t('تلقائي')) + '</span>'
                                    : '<span class="hint" style="margin:0">' + esc(t(st[2])) + '</span>'];
            })))

      + card('القواعد التي لا تُخرَق',
          '<div class="list">' + s.rules.map(function(r){
            return '<div class="list-item"><div class="li-main">'
              + '<div class="li-t">\u26A0 ' + esc(t(r)) + '</div></div></div>';
          }).join('') + '</div>')

      + card('التدفّق',
          flow(s.steps.map(function(st){ return st[0]; }), 0)
          + '<p class="hint">' + esc(t('هذا الدليل مرجع التدريب والمراجعة — ويُصدَّر مع وثائق المشروع.')) + '</p>',
          btn('⬇ إكسل — دليل العمليات','btn-secondary btn-sm',' data-xls="sop"'));
  })();
  }};
