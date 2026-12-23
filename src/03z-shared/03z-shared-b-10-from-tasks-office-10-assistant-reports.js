function aqExamples(){
  if (ROLE === 'viewer') return ['كام نقطة اتركبت في البساتين؟', 'القرّاء اللي مش بترسل', 'المجمع 38/56'];
  return ['في نقط مكررة؟', 'مين ضاف نقط النهارده؟', 'النقطة N005 مش ظاهرة', 'مين حرك الحساسات؟', 'كام نقطة اتركبت في البساتين؟', 'إكسل للممرات في البساتين اللي تحت كوبري', 'تقرير المجمعات حسب القطاع', 'إكسل للمجمعات في البساتين اللي اتركبت ومش بترسل', 'ملف للطباعة للنقاط اللي ليها بيانات ٢٠٢٦ ومش مربوطة', 'القرّاء اللي مش بترسل', 'المجمع 38/56', 'رصيد الراوتر', 'مين متأخر في المهام؟', 'التحديات في البساتين', 'أعلى إشغال', 'إيه الناقص علشان نجهز؟'];
}

function assistHomeHtml(){
  var fy = assistForYou(), tp = assistTopPages(), pq = PV.ASSIST_PAGE_Q[CUR] || [];
  var base = (ROLE === 'viewer' ? PV.ASSIST_QUICK.filter(function(q){ return !/ممنوع|لاقيه|القارئ/.test(q); }) : PV.ASSIST_QUICK).filter(function(q){ return pq.indexOf(q) < 0; });
  var chips = function(L){ return '<div class="chips" style="margin:0 0 10px">' + L.map(function(q){ return '<button type="button" class="chip" data-assistq="' + esc(q) + '">' + esc(t(q)) + '</button>'; }).join('') + '</div>'; };
  return (fy.length ? '<div class="card" style="margin:0 0 10px"><div class="pid">' + esc(t('لك الآن')) + '</div>' + fy.map(function(x){ return '<button type="button" class="btn btn-quiet btn-block" style="justify-content:flex-start;text-align:start;margin:4px 0"' + x[2] + '>' + x[0] + ' ' + esc(x[1]) + '</button>'; }).join('') + '</div>' : '')
    + (typeof rbPinnedHtml === 'function' ? rbPinnedHtml() : '')
    + (typeof rbHtml === 'function' ? rbHtml() : '')
    + '<div class="pid" style="margin:4px 0">' + esc(t('اسأل عن البيانات')) + '</div>' + chips(aqExamples())
    + (pq.length ? '<div class="pid" style="margin:4px 0">' + esc(t('في الصفحة دي')) + '</div>' + chips(pq) : '')
    + '<div class="pid" style="margin:4px 0">' + esc(t('الأكثر تكرارًا')) + '</div>' + chips(base)
    + (tp.length ? '<div class="pid" style="margin:4px 0">' + esc(t('صفحاتك')) + '</div><div class="chips" style="margin:0 0 10px">' + tp.map(function(k){ return '<button type="button" class="chip" data-p="' + esc(k) + '" data-assist="0">' + esc(t(PAGE[k].t || k)) + ' \u2190</button>'; }).join('') + '</div>' : '');
}

function assistResHtml(){
  if (ASSIST_Q && String(ASSIST_Q).trim().length < 3){ var q0 = ASSIST_Q; ASSIST_Q = ''; var h0 = assistResHtml(); ASSIST_Q = q0; return h0; }
  var dq = ASSIST_Q ? ((typeof aqAct === 'function' && aqAct(ASSIST_Q)) || aqAnswer(ASSIST_Q)) : '';
  var answered = !!(ASSIST_Q && (dq || assistIntent(ASSIST_Q) || knownHits(ASSIST_Q).length));
  var results = ASSIST_Q && !answered ? helpSearch(ASSIST_Q, 12) : [], gl = ASSIST_Q && !answered ? glossaryHits(ASSIST_Q) : [];
  if (ASSIST_Q){ assistLog(ASSIST_Q, !!(answered || results.length || gl.length)); }

  if (ASSIST_Q && answered && !dq && typeof aqTitleLinks === 'function') dq = aqTitleLinks(' ' + aqNorm(ASSIST_Q) + ' ', '');

  if (ASSIST_Q && typeof aqTeachBox === 'function' && (!dq || (PV.AQ_R && PV.AQ_R.win === 'ask'))) dq += aqTeachBox(ASSIST_Q);
  return dq + assistDiagCard(ASSIST_Q)
    + (!ASSIST_Q
        ? brainBriefHtml() + '<details class="ds-more-d"><summary>' + esc(t('المزيد — الأدلّة والتقارير والأسئلة')) + '</summary>' + assistHomeHtml() + '</details>'
        : (gl.map(function(g){ return '<div class="card" style="margin:0 0 10px;border-inline-start:4px solid var(--acc, #1A5FA8)"><div class="pid">' + esc(t('المصطلح')) + '</div><h4 style="margin:2px 0 6px">' + esc(t(g.t)) + '</h4><p style="margin:0">' + esc(t(g.d)) + '</p></div>'; }).join('')
          + (results.length
            ? results.map(function(e){
                var steps = HELP_STEPS[e.id];
                return '<div class="card" style="margin:0 0 10px">'
                  + '<div class="pid">' + esc(t(e.m)) + (e.sub ? ' \u00b7 ' + esc(t(e.sub)) : '') + '</div>'
                  + '<h4 style="margin:2px 0 6px">' + esc(t(e.t)) + '</h4>'
                  + (e.l ? '<p class="hint" style="margin:0 0 8px">' + esc(t(e.l)) + '</p>' : '')
                  + (steps
                      ? '<ol style="margin:0 0 10px;padding-inline-start:20px">'
                        + steps.map(function(s){ return '<li>' + esc(t(s)) + '</li>'; }).join('')
                        + '</ol>'
                      : '')
                  + btn(t(e.t) + ' \u2190','btn-primary btn-sm',' data-p="' + e.id + '" data-assist="0"')
                  + '</div>';
              }).join('')
            : (gl.length || answered ? '' : '<p class="hint" style="text-align:center;padding:20px">'
              + esc(t('معنديش نتيجة قريبة — جرّب كلمة تانية، أو تصفّح القائمة الجانبية.')) + '</p>'

              + '<div class="pid" style="margin:4px 0">' + esc(t('جرّب سؤالًا عن البيانات')) + '</div><div class="chips" style="margin:0 0 10px">'
              + aqExamples().map(function(q){ return '<button type="button" class="chip" data-assistq="' + esc(q) + '">' + esc(t(q)) + '</button>'; }).join('') + '</div>'))));
}

function queueHtml(){
  var Q = (STATE.queue || []).slice().sort(function(a,b){ return (b.at||0) - (a.at||0); });
  var by = {};
  Q.forEach(function(x){ by[x.kind] = (by[x.kind] || 0) + 1; });

  return '<div class="pop" id="queuePop" style="width:min(620px,94vw);max-height:88vh;overflow:auto">'
    + '<div class="pop-head">'
    +   '<div><h3 style="color:var(--ink)">' + esc(t('بانتظار الرفع')) + ' — ' + nm(Q.length) + '</h3>'
    +   '<p class="hint" style="margin:2px 0 0">'
    +     esc(t(STATE.meta.online ? 'الشبكة متاحة — تُرفَع تلقائيًّا الآن.'
                                 : 'لا شبكة — تُرفَع كاملةً حين تعود، ولا يسقط منها شيء.')) + '</p></div>'
    +   '<div class="actions" style="margin:0">'

    +     (Q.length && STATE.meta.online ? btn('\u2191 ' + t('ادفع الآن'),'btn-primary btn-sm',' data-pushnow="1"') : '')

    +     ((Q.length || (STATE.stale || []).length) ? btn('' + t('صدّر ملف انتظار'),'btn-secondary btn-sm',' data-qexport="1"') : '')
    +     (may('settings') ? '<label class="btn btn-quiet btn-sm" style="cursor:pointer">' + esc(t('استورد ملف انتظار')) + '<input type="file" accept=".json" data-qimport="1" style="display:none"></label>' : '')
    +     '<button type="button" class="btn btn-quiet btn-sm" data-pq="0" aria-label="'
    +       esc(t('إغلاق')) + '">\u2715</button>'
    +   '</div>'
    + '</div>'
    + '<div class="pop-body">'
    + stats([['بانتظار الرفع', N(Q.length), Q.length ? 'wrn' : 'ok']]
            .concat(Object.keys(by).map(function(k){ return [t(PV.Q_LBL[k] || k), N(by[k])]; })))
    + (Q.length ? '' : alertBox('success','لا شيء بانتظار الرفع على هذا الجهاز — كل ما سُجِّل هنا وصل.'))

    + ((STATE.stale || []).length ? alertBox('warn', t('تُجوهل') + ' ' + nm((STATE.stale || []).length) + ' ' + t('مما كان ينتظر الرفع لأنه أقدم من المهلة') + ' (' + nm(CORE.queueTtlDays()) + ' ' + t('يوم') + ') — ' + t('محفوظ على الجهاز: صدّره ليستورده المكتب، أو امحُه')) + '<div class="actions" style="margin:4px 0 8px">' + btn('' + t('امح المتجاهَل'), 'btn-quiet btn-sm', ' data-qstaleclear="1"') + '</div>' : '')

    + (function(){
        if (!Q.length) return '';
        var R = {}, held = typeof EPOCH_PENDING !== 'undefined' && EPOCH_PENDING;
        Q.forEach(function(x){ if (x.err){ var k = String(x.err).replace(/\s+/g, ' ').slice(0, 90); R[k] = (R[k] || 0) + 1; } });
        var keys = Object.keys(R).sort(function(a, b){ return R[b] - R[a]; });
        var notTried = Q.filter(function(x){ return !x.tries; }).length;
        return (held ? alertBox('warn', t('الرفع موقوف لحظيًّا حتى يُقرأ عهد القاعدة — يعود وحده خلال ثوانٍ')) : '')
          + (keys.length ? alertBox('warn', t('سبب ما لم يُرفَع') + ': ' + keys.slice(0, 3).map(function(k){ return '«' + k + '» \u00d7' + nm(R[k]); }).join(' \u00b7 ')) : '')
          + (notTried && !keys.length ? '<p class="hint" style="margin:6px 0">' + esc(t('لم تُحاوَل بعد')) + ': ' + nm(notTried) + '</p>' : '');
      })()
    + (Q.length ? table(['النوع','السجل','بواسطة','سُجّل','الحالة'],
        capList(Q, 200).map(function(x){
          var v = x.v || {};

          var who = v.by || v.user || v.doneBy || v.reopenBy || STATE.meta.name || '\u2014';
          return [pill(t(PV.Q_LBL[x.kind] || x.kind), 'acc'),
                  '<strong>' + esc(String(x.id || '\u2014')) + '</strong>',
                  esc(dispName(who)),
                  '<span class="num">' + esc(fmtDT(x.at || 0)) + '</span>',

                  !x.tries ? '<span class="hint" style="margin:0">' + esc(t('لم يُحاوَل بعد')) + '</span>'
                    : '<span style="font-size:12px">' + esc(t('محاولات')) + ' ' + nm(x.tries) + (x.next && x.next > Date.now() ? ' \u00b7 ' + esc(t('التالية بعد')) + ' ' + nm(Math.max(1, Math.round((x.next - Date.now()) / 60000))) + ' ' + esc(t('د')) : '')
                      + (x.err ? '<br><span class="hint" style="margin:0" dir="auto">' + esc(String(x.err).slice(0, 120)) + '</span>' : '') + '</span>'];
        })) : '')
    + (Q.length > 200
        ? ''
        : '')

    + (function(){
        var E = (STATE.events || []).slice(0, 40);
        if (!E.length) return '';
        return '<h4 style="margin:18px 0 8px">' + esc(t('وصل حديثًا')) + '</h4>'
          + table(['الحدث','بواسطة','الوقت'],
              E.map(function(x){
                return [esc(x.what || ''), esc(x.by || '\u2014'),
                        '<span class="num">' + esc((x.day||'') + ' ' + (x.at||'')) + '</span>'];
              }))
          + '<p class="hint">' + esc(t('من سجل الأحداث المُزامَن — للتفصيل الكامل والتصفية: «سجل الأحداث».')) + '</p>';
      })()

    + '<p class="hint">' + esc(t('لا شيء يُحذَف من الطابور إلا بعد أن يصل فعلًا — والأقدم يُرفَع أولًا. وما لم يُرسَل من جهازٍ آخر لا يُرى من هنا: لم يغادره بعد.')) + '</p>'
    + '</div></div>';
}

function helpHtml(){

  var hid = TABS[CUR] ? tabCur(CUR) : CUR;
  var p = pageMeta(hid);
  var h = helpOf(hid);
  if (!h || !p) return '';
  return '<div class="pop" id="helpPop" style="width:min(520px,92vw)">'
    + '<div class="pop-head">'
    +   '<div><h3 style="color:var(--ink)">' + esc(t(p.t)) + '</h3>'
    +   '<div class="pid" style="margin-top:3px">' + esc(t(p.m)) + (p.sub ? ' \u00b7 ' + esc(t(p.sub)) : '') + '</div></div>'
    +   '<button type="button" class="btn btn-quiet btn-sm" data-help="0" aria-label="'
    +     esc(t('إغلاق')) + '">✕</button>'
    + '</div>'
    + '<div class="pop-body">'
    + '<div class="help-rows">'
    +   '<div><span class="hk">' + esc(t('ماذا تفعل')) + '</span><p>' + esc(t(h.w)) + '</p></div>'
    +   '<div><span class="hk">' + esc(t('من أين تقرأ')) + '</span><p>' + esc(t(h.f)) + '</p></div>'
    +   '<div><span class="hk">' + esc(t('علام تُبنى')) + '</span><p>' + esc(t(h.o)) + '</p></div>'
    +   '<div><span class="hk">' + esc(t('متى تكتمل')) + '</span><p>' + esc(t(h.d)) + '</p></div>' + provHtml(hid)
    + '</div></div>'
    + '<div class="actions" style="margin-top:13px">'
    +   btn('' + t('دليل العمليات'),'btn-secondary btn-sm',' data-p="sop"')
    +   btn('' + t('خريطة التغطية'),'btn-secondary btn-sm',' data-p="cover"')
    + '</div></div>';
}
