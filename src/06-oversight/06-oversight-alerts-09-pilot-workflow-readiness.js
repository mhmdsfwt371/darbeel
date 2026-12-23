/* Pilot installation timings, the workflow map, today's decisions box and season readiness. */
function pilotRows(){
  var idx = taskIndex();
  return (STATE.sites || []).filter(function(x){ return x.pilot; }).map(function(x){
    var id = x.id, r = STATE.recs[id], ins = STATE.inss[id], dis = STATE.diss && STATE.diss[id], hd = (typeof handOf === 'function') ? handOf(id) : null;
    var tk = idx[id + '|install'];
    var st = [
      ['تمت الزيارة', svVisited(r) ? +r.at : 0],
      ['أُسند التركيب', tk ? +(tk.at || tk._at || 0) : 0],
      ['رُكّبت',      ins && ins.status === 'مُركّب' ? +ins.at : 0],
      ['دُقّقت',      ins && ins.approved ? +(ins.qaAt || ins._at || ins.at) : 0],
      ['سُلّمت',      hd ? +(hd.at || 0) : 0],
      ['فُكّت',       dis && dis.status === 'تم الفك' ? +dis.at : 0]
    ];
    return { x:x, life:lifeOf(x), st:st };
  });
}
function pilotCard(){
  var R = pilotRows(); if (!R.length) return '';
  var span = function(a, b){ if (!a || !b || b < a) return '—'; var h = (b - a) / 36e5; return h < 48 ? nm(Math.round(h)) + ' ' + t('س') : nm(Math.round(h / 24)) + ' ' + t('يوم'); };
  return card('التركيب التجريبي — الزمن بين المراحل',
    '<p class="hint" style="margin-top:0">' + esc(t('نقاط جُعلت «نقاط تجربة» من نافذتها. الأرقام من وثائق المسح والتركيب والتسليم والفك نفسِها.')) + '</p>'
    + '<div style="overflow:auto"><table class="tbl"><thead><tr><th>' + esc(t('النقطة')) + '</th><th>' + esc(t('الحالة')) + '</th>'
    + R[0].st.map(function(p){ return '<th>' + esc(t(p[0])) + '</th>'; }).join('') + '<th>' + esc(t('إسناد←تركيب')) + '</th><th>' + esc(t('تركيب←تدقيق')) + '</th><th>' + esc(t('تدقيق←تسليم')) + '</th></tr></thead><tbody>'
    + R.map(function(o){ var s2 = o.st;
        return '<tr><td>' + siteIdHtml(o.x) + '</td><td>' + pill(t((LIFE[o.life] || LIFE.todo).n), '') + '</td>'
          + s2.map(function(p){ return '<td class="num">' + (p[1] ? esc(fmtDT(p[1])) : '—') + '</td>'; }).join('')
          + '<td class="num">' + span(s2[1][1], s2[2][1]) + '</td><td class="num">' + span(s2[2][1], s2[3][1]) + '</td><td class="num">' + span(s2[3][1], s2[4][1]) + '</td></tr>'; }).join('')
    + '</tbody></table></div>');
}
PAGE.dis = { m:'المتابعة', t:'الفك والمراحل',
  l:'ما بعد الموسم: فك ما رُكِّب، وسلسلة المراحل التي مرّت بها كل نقطة.',
  body:function(){
    var head = tabHead('dis'), cur = tabCur('dis');
    if (cur === 'chain') return head + pilotCard() + (function(){
    var R = chainRows();
    return '<p class="lede" style="margin:0 0 16px">'
      + esc(t('الأعداد ليست نهائيةً بطبعها: المواقع لم تُمسَح بعد فما يُفَك يزيد، وحاجة التهيئة لا تُعرَف إلا بعد المسح، وما يُركَّب يتبع المسح، وما يُفَك يتبع التركيب. فأساس كل مرحلةٍ هنا هو منجَز ما قبلها — يكبر بكبره ويقف بوقوفه.'))
      + '</p>'

      + cardFlush('السلسلة',
          table(['المرحلة','أساسُها','عدد الأساس','منجَز','المتبقّي','النسبة'],
            R.map(function(x){
              var left = Math.max(0, (x.baseN || 0) - x.done);
              return ['<strong>' + esc(t(x.n)) + '</strong>',
                      esc(t(x.base)),
                      x.baseN ? N(x.baseN) : '<span class="hint" style="margin:0">'
                        + esc(t('بانتظار ما قبله')) + '</span>',
                      N(x.done),
                      x.baseN ? N(left) : '—',
                      x.baseN ? pct(x.done, x.baseN) : '—'];
            })))

      + R.map(function(x){
          return card(x.n, '<p class="hint" style="margin:0">' + esc(t(x.d)) + '</p>');
        }).join('')

      + '<p class="hint">' + esc(t('لا يُقدَّر عدد مرحلةٍ قبل أن يقع أساسُها. ومن أراد تقديرًا مبكّرًا فليقرأه من المواقع المسجَّلة — ويعلم أنه سقف لا التزام.')) + '</p>';
  })();
    return head + (function(){
    var L = Object.keys(STATE.diss || {}).map(function(id){ return STATE.diss[id]; });
    var eligible = Object.keys(STATE.inss).filter(function(id){
      var r = STATE.inss[id];
      return r.status === 'مُركّب' && r.approved && !(STATE.diss && STATE.diss[id]);
    }).length;
    var sched = L.filter(function(x){ return x.status === 'مجدول'; }).length;
    var done  = L.filter(function(x){ return x.status === 'تم الفك'; }).length;
    var returned = STATE.moves.filter(function(m){
      return m.kind === 'إرجاع سليم' || m.kind === 'إرجاع تالف';
    }).length;

    return stats([['مُركّب قابل للفك', N(eligible)],
                  ['فك مجدول', N(sched), sched ? 'wrn' : ''],
                  ['تم الفك', N(done), 'ok'],
                  ['عُهدة مرتجعة', N(returned)]])
      + card('دورة الفك', flow(['مُركّب','فك مجدول','تم الفك','أُرجعت العُهدة'], done ? 3 : (sched ? 1 : 0))
        + '<p class="hint">' + esc(t('عند «تم الفك» تُفتح نافذة إرجاع العُهدة مبنيةً على قطع النقطة المعتمدة: السليم يعود متاحًا والتالف يُعزل.')) + '</p>')
      + (L.length
        ? cardFlush(t('سجل الفك') + ' — ' + nm(L.length),
            table(['النقطة','الحالة','الحالة الفنية','بواسطة','التاريخ'],
              L.sort(function(a,b){ return (b.at||0)-(a.at||0); }).slice(0,200).map(function(x){
                return [siteIdHtml(siteOf(x)),
                        pill(x.status, x.status === 'تم الفك' ? 'ok' : 'wrn'),
                        x.cond ? pill(x.cond, x.cond === 'تالف' ? 'bad' : 'ok') : '—',
                        esc(dispName(x.by) || '—'),
                        '<span class="num">' + esc(fmtDate(x.at||0)) + '</span>'];
              })))
        : '');
  })();
  }};

function svReopen(id, reason, note){
  if (!may('edit')){ toast(t('إعادة تصنيف الزيارة تحتاج صلاحية تعديل')); return; }
  var r = STATE.recs[id];
  if (!r){ toast(t('لا سجل مسحٍ لهذه النقطة')); return; }
  if (!reason){ toast(t('اختر سبب التعذّر')); return; }
  var ins = STATE.inss && STATE.inss[id];
  if (ins && ins.status === 'مُركّب' && ins.approved){
    toast(t('النقطة مُركّبة ومعتمدة بالفعل — لا تُعاد إلى المسح')); return;
  }
  r.access = reason;
  r.reopenNote = String(note || '').trim();
  r.reopenBy = STATE.meta.name || '';
  r.reopenAt = Date.now();
  CORE.set('recs', id, r);
  logEvent('إعادة تصنيف زيارة كمتعذّرة — ' + id + ' \u00b7 ' + reason
           + (r.reopenNote ? (' \u00b7 ' + r.reopenNote) : ''));
  toast(id + ' \u00b7 ' + t('أُعيدت للقائمة — تحتاج زيارةً ثانية'));
  PV.SURV_REOPEN = '';
  statBump();
  render(1);
}

function wfStep(n, who, what, page){
  var jump = '';
  if (page && seesPage(PARENT[page] || page)){
    var pm = pageMeta(page);
    jump = '<div style="margin-top:6px">' + btn('' + esc(t(pm ? pm.t : page)),
      'btn-secondary btn-sm', ' data-p="' + esc(page) + '"') + '</div>';
  }
  return '<div class="list-item" style="align-items:flex-start"><div class="li-main">'
    + '<div class="li-t"><span class="num">' + nm(n) + '.</span> ' + esc(t(what)) + '</div>'
    + '<div class="li-s">' + esc(t(who)) + '</div>' + jump
    + '</div></div>';
}

function wfDiagram(){
  var arrow = '<svg class="wf-ar" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M20 12H5M11 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var step = function(key, extra){
    var L = LIFE[key] || LIFE.todo;
    return '<div class="wf-st wfk-' + key + '" style="border-color:' + L.c + ';background:color-mix(in srgb,' + L.c + ' 14%, transparent)">'
      + '<div class="wf-h"><i style="background:' + L.c + '"></i><b>' + esc(t(L.n)) + '</b></div>'
      + '<div class="wf-d">' + esc(t(L.d)) + '</div>' + (extra || '') + '</div>';
  };
  var row = function(title, keys, why, branch){
    return '<div class="wf-row"><div class="wf-t">' + esc(t(title)) + '</div>'
      + '<div class="wf-flow">' + keys.map(function(k, i){ return (i ? arrow : '') + step(k); }).join('') + '</div>'
      + (branch || '') + '<div class="hint wf-why">' + esc(t(why)) + '</div></div>';
  };
  var css = '<style>.wf-row{margin:0 0 18px}.wf-t{font-weight:800;font-size:15px;margin:0 0 8px}'
    + '.wf-flow{display:flex;flex-wrap:wrap;align-items:stretch;gap:8px}'
    + '.wf-st{flex:1 1 170px;max-width:240px;min-width:150px;border:2px solid;border-radius:12px;padding:10px 12px;box-sizing:border-box}'
    + '.wf-h{display:flex;align-items:flex-start;gap:7px;font-size:13.5px;line-height:1.5}.wf-h i{flex:0 0 10px;width:10px;height:10px;border-radius:50%;margin-top:6px}'
    + '.wf-d{font-size:12px;line-height:1.6;color:var(--ink-soft);margin-top:4px}'
    + '.wf-ar{flex:0 0 22px;align-self:center;color:var(--ink-soft)}'
    + '.wf-br{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:10px 0 0;padding:10px;border:1px dashed var(--line, #44506a);border-radius:12px}'
    + '.wf-br .wf-st{flex:0 1 240px}.wf-why{margin:8px 0 0}'
    + '@media (max-width:640px){.wf-st{max-width:none;flex-basis:100%}.wf-ar{transform:rotate(-90deg);margin:0 auto}}</style>';
  var branch = prjGen() ? '' : '<div class="wf-br"><span class="hint" style="margin:0">' + esc(t('إن رفضتها إدارة التوجيه:')) + '</span>' + step('minback')
    + '<span class="hint" style="margin:0;flex:1 1 220px">' + esc(t('تتوقّف ولا تُركَّب حتى تتراجع إدارة التوجيه عن قرارها، أو تُضاف بديلتُها إن كان مكانُها غير صحيح.')) + '</span></div>';
  return card('' + t('رسم الدورة — بألوان الخريطة نفسِها'), css
    + row('دورة الزيارة', ['todo', 'assigned', 'visited', 'minwait', 'ready'].filter(function(k){ return k !== 'minwait' || !prjGen(); }), 'خطوة «اعتماد إدارة التوجيه» لنقاط الممرات في البساتين والتلال وحدها؛ والمجمعات والمدرجات والقطار تنتقل من الاعتماد التقني إلى «معتمدة» مباشرة. والرَّد من المهندس يعيدها إلى «تحتاج زيارةً أخرى» ثم تعود مسارَها.', branch)
    + row('دورة التركيب', ['ready', 'sched', 'installed'], 'لا جدولة قبل اعتماد الحل، ولا نقاط قبل اعتماد التدقيق.')
    + row('بعد التركيب', ['installed', 'maint', 'dis'], 'الصيانة في أثناء الموسم، والفك بعده — كلاهما يُسنَد كما يُسنَد التركيب.')
    + '<div class="chips" style="margin:6px 0 0">' + LIFE_ORDER.map(function(k){
        return '<span class="chip"><i style="display:inline-block;width:10px;height:10px;border-radius:50%;background:' + LIFE[k].c + ';margin-inline-end:6px"></i>' + esc(t(LIFE[k].n)) + '</span>';
      }).join('') + '</div>'
    + '<p class="hint" style="margin:10px 0 0">' + esc(t('اللون نفسُه على الخريطة: تفتح الخريطة فتعرف موضع كل نقطةٍ من الدورة بنظرة.')) + '</p>');
}
function wfBody(){
  var visit = [
    ['المهندس','يُنشئ طلب زيارةٍ (SR) أو يُسنِد نقاطًا من الخريطة لمشرفٍ بموعد','req'],
    ['المشرف','يفتح «شغلي ← مهامي» فيجد نقاطَه — وعلى الخريطة نقاطُه بلونٍ لا يشبه نقاط غيره','mywork'],
    ['المشرف','يزور النقطة ويملأ نموذج المسح بصورتَيه وقياساته — أو يسجّل تعذُّر الوصول بسببه','svForm'],
    ['النظام','تُحفَظ الزيارة «بانتظار الاعتماد» — وتظهر فورًا في اعتماد الزيارات ببياناتها الجديدة','svappr'],
    ['المهندس','يعتمد الزيارة فتُغلَق مهمتُها وتُحتسب نقاطُها — أو يردُّها «تحتاج زيارةً أخرى» بسببٍ مكتوب','svappr'],
    ['المشرف','إن رُدَّت وجدها في مهامّه بسبب الرد — يزورها ثانيةً وتُحفَظ جولةً ثانيةً تنتظر الاعتماد','mywork'],
    prjGen() ? null : ['إدارة التوجيه','نقطة الممر في البساتين والتلال تنتظر بعد الاعتماد التقني قرارَها من بطاقة النقطة على الخريطة: تعتمدها فتنتقل إلى الجدولة، أو ترفضها بسببٍ وتعليقٍ فتتوقّف','mfu']
  ];
  var install = [
    ['المهندس','بعد اعتماد الزيارة يقترح حلَّها: الأصناف وكمّياتُها من الكتالوج — يدويًّا أو بنمطٍ جاهز','solution'],
    ['المهندس','يعتمد الحل — فتدخل النقطة طبقة التركيب ولا يُقبَل طلب تركيبٍ (DR) قبل ذلك','solution'],
    ['المهندس','يُسنِد التركيب لفريقٍ من الخريطة أو «توزيع الفرق» — التركيب عمل أيدٍ لا يدٍ واحدة','req'],
    ['الفريق','يركّب ويملأ نموذج التركيب: صورتا قبل وبعد، والسيريالات، والقطع المستهلكة','insForm'],
    ['النظام','تُخصَم القطع من المخزون في دفتر الحركة — فلا يُخصَم شيء مرتين ولا يضيع','invmv'],
    ['المهندس','يدقّق التركيب في «التدقيق الهندسي» فيعتمده — أو يفتح عدم مطابقةٍ إن وجد خللًا','qa'],
    ['النظام','بالاعتماد تصير النقطة «مُركّب» وتُحتسب نقاط الفريق — وتظهر خضراء على الخريطة','map']
  ];
  var after = [
    ['المهندس','ما رُكِّب يُخدَم في أثناء الموسم: يُسنَد نوع «صيانة» (MR) لفريقٍ بموعد — فتصير النقطة صفراء','req'],
    ['الفريق','ينفّذ الصيانة ويوثّقها، وتُغلَق مهمتُها باعتماد المهندس فتعود النقطة خضراء','mywork'],
    ['المهندس','بعد الموسم يُسنَد نوع «فك» (PR) — فتصير النقطة حمراء حتى تُرجَع عُهدتُها','req'],
    ['الفريق','يفك ويُرجع القطع بحالتها في «الفك والعُهدة» — فتُغلَق دورة النقطة','disp2']
  ];
  var follow = [
    ['الجميع','«أمس · الآن · غدًا»: ما انتهى، وما يجري الآن ومن يفعله وأين، وما جُدول لغد','now'],
    ['الجميع','الخريطة تلوّن الدورة كلَّها — لم يُزر · مُسند · مجدول غدًا · مردود · ينتظر · معتمد','map'],
    ['المكتب','«الوتيرة والهدف» تجيب «هنلحق؟» بالأرقام: المطلوب يوميًّا والانتهاء المتوقَّع','pace'],
    ['المكتب','التقارير التنفيذية: اللوحة ومركز التقارير والملخّص المالي — للتصدير والاجتماعات','exec']
  ];
  function cyc(title, icon, steps, note){
    var i = 0;
    return card(icon + ' ' + t(title),
        '<div class="list">' + steps.filter(Boolean).map(function(st){ i++; return wfStep(i, st[0], st[1], st[2]); }).join('') + '</div>'
        + (note ? '<p class="hint" style="margin:10px 0 0">' + esc(t(note)) + '</p>' : ''));
  }
  return wfDiagram()
    + cyc('دورة الزيارة — حتى تُعتمَد', '\u{1F50D}', visit,
        'لا تُحتسب زيارة في المنجَز وهي مردودة — والاعتماد وحدَه يفتح باب الحل.')
    + cyc('دورة التركيب — حتى يكتمل', '\u{1F527}', install,
        'البوابات بالترتيب: لا حل قبل اعتماد الزيارة، ولا طلب تركيبٍ قبل اعتماد الحل، ولا نقاط قبل اعتماد التدقيق.')
    + cyc('بعد التركيب — الصيانة ثم الفك', '\u{1F6E1}', after,
        'الصيانة والفك يُسنَدان بالمحرّك نفسِه: تُحدَّد النقاط من الخريطة، ويُختار النوع، ويُوضَع الموعد.')
    + cyc('المتابعة — من أين تُراقب', '\u{1F4CA}', follow, '');
}
