/* Approvals from proposal to decision, authority financial summary, governance gaps, escalation, responsibility matrix and stage chain. */
function fixList(){
  var F = STATE.fixreqs || {};
  return Object.keys(F).map(function(k){ return F[k]; }).filter(Boolean);
}
function coReqList(){
  var C = STATE.coreqs || {};
  return Object.keys(C).map(function(k){ return C[k]; })
    .filter(function(x){ return x && x.status === 'مطلوب'; });
}

PV.FIX_OPEN = '';

function fixCard(siteId){
  if (PV.FIX_OPEN !== siteId) return '';
  var FIELDS = [['sq','رقم المربع'], ['sign','رقم الشاخص'], ['co','شركة تقديم الخدمة'],
                ['inout','تصنيف الزوار'], ['work','وجه العمل'], ['zone','القطاع'],
                ['type','نوع الموقع'], ['name','اسم الموقع']];
  return card('طلب تصويب بيان',
    '<div class="grid cols-2">'
    + '<div class="field"><label>' + esc(t('الحقل')) + '</label><select id="fxField">'
    +   FIELDS.map(function(f){ return '<option value="' + f[0] + '">' + esc(t(f[1])) + '</option>'; }).join('')
    + '</select></div>'
    + '<div class="field"><label>' + esc(t('القيمة الصحيحة')) + '</label>'
    +   '<input id="fxVal" dir="auto"></div>'
    + '</div>'
    + '<div class="field"><label>' + esc(t('لماذا؟')) + '</label>'
    + '<textarea id="fxWhy" rows="2" placeholder="'
    +   esc(t('ما رأيتَه في الموقع — والمهندس يقرّر على ما تكتب')) + '"></textarea></div>'
    + '<div class="actions">'
    + btn('أرسل الطلب','btn-primary',' data-fixsend="' + esc(siteId) + '"')
    + btn('إلغاء','btn-quiet',' data-fix="0"')
    + '</div>');
}

PAGE.acct = { m:'المساعدة', t:'حسابي', l:'دورك وصلاحياتك ونسختك — وإعدادات هذا الجهاز.',
  body:function(){
    var r = R();
    var keys = [['edit','تحرير البيانات'],['approve','الاعتمادات'],['settings','الإعدادات'],
                ['money','المال والمشتريات'],['inventory','المخزون والعُهدة'],['workshop','الورشة'],
                ['exportAll','التصدير الكامل'],['importAll','الاستيراد'],
                ['users','إدارة المستخدمين'],['phones','أرقام الهواتف']];
    return card('دوري',
        '<div class="pop-rows" style="margin:0">'
        + '<div><span class="k">'+esc(t('الاسم'))+'</span><span>'+esc(dispName(STATE.meta.name || ''))+'</span></div>'
        + '<div><span class="k">'+esc(t('الدور'))+'</span>'+pill(r.n,'acc')+'</div>'
        + '<div><span class="k">'+esc(t('الوصف'))+'</span><span>'+esc(t(r.d))+'</span></div>'
        + '<div><span class="k">'+esc(t('النسخة'))+'</span><span class="num">' + esc(typeof verShow === 'function' ? verShow(appVer()) : appVer()) + '</span></div>'
        + '</div>')
      + card('ما أملكه',
          table(['الصلاحية','لي'],
            keys.map(function(k){
              return [esc(t(k[1])), may(k[0]) ? pill('نعم','ok') : pill('لا','off')];
            })))

      + (may('users')
        ? card('تجربة الأدوار',
          '<p class="hint" style="margin:0 0 11px">'
          + esc(t('بدّل الدور لترى النظام بعين صاحبه — القائمة والشاشات تتغيّر فورًا.'))+'</p>'
          + '<div class="chips" style="margin:0">'
          + Object.keys(ROLES).map(function(k){
              return '<button type="button" class="chip'+(ROLE===k?' on':'')+'" data-role="'+k+'">'
                + esc(t(ROLES[k].n))+'</button>';
            }).join('') + '</div>')
        : '')
      + iosHelpCard()
      + card('التطبيق على الجهاز',
          '<p class="hint" style="margin:0 0 11px">'
          + esc(t(pwaStandalone()
              ? 'مثبَّت ويعمل ملء الشاشة — يفتح بلا شبكةٍ وتصله الإشعارات.'
              : 'ثبّته على الشاشة الرئيسية: يفتح ملء الشاشة، ويعمل بلا شبكة، وتصله الإشعارات.'))
          + '</p>'
          + '<div class="actions">'

          + '<button type="button" class="btn btn-primary" data-pwa="1">'
          +   '⬇ ' + esc(t('ثبّت التطبيق')) + '</button>'
          + btn('أفرغ الكاش','btn-danger',' data-swclear="1"')

          + '</div>'
          + '<p class="hint">' + esc(t('التثبيت يُبقي التطبيق عاملًا بلا شبكة، والإفراغ يُجبره على تحميلٍ نظيفٍ عند أول اتصال.')) + '</p>'
          + '<p class="hint" id="libsLine" style="margin:6px 0 0"></p>')
      + (setTimeout(libsLinePaint, 0), '')
      + '<p class="hint">' + esc(t('إشارات الأجهزة أسرع ما ينمو:')) + ' <b class="num">' + nm((STATE.sites || []).length) + '</b> ' + esc(t('جهازًا × إشارة كل خمس دقائق = نصف مليون سجل يوميًّا لو تُركت بلا سقف.')) + '</p>'
      + deviceCards();
  }};

PV.ESC_RULES = [
  ['متعذّر بلا معالجة',      7,  'المشرف',  'المهندس',   'يُعاد فتحه ويُسند لفريق آخر'],
  ['مقترح شركة بانتظار',      3,  'المهندس', 'المهندس',   'يُذكَّر يوميًّا حتى يُبت'],
  ['طلب زيارة بلا تنفيذ',    5,  'الفني',   'المشرف',    'يُعاد إسناده'],
  ['نقطة مجدولة لم تُركّب',   10, 'الفريق',  'المهندس',   'تخرج من الجدولة وتعود للطابور'],
  ['تركيب بانتظار التدقيق',  3,  'المهندس', 'المهندس',   'يُعتمد أو يُرد بسبب'],
  ['مشترى فوق الحد',          2,  'المهندس', 'المهندس',   'يُعتمد أو يُلغى'],
  ['جهاز صامت',              1,  'المهندس', 'المهندس',   'يدخل قائمة الزيارة الميدانية'],
  ['عُهدة لم تُرجَع بعد الفك', 14, 'الفريق',  'المهندس',   'تُحتسب عجزًا على المنفِّذ']
];

function escList(){
  if (!Array.isArray(STATE.escRules) || !STATE.escRules.length){
    STATE.escRules = PV.ESC_RULES.map(function(r){
      return { w:r[0], days:r[1], who:r[2], to:r[3], act:r[4] };
    });
  }
  return STATE.escRules;
}
function escSave(){ CORE.set('cfg', 'escRules', escList().slice()); }
function escSet(i, patch){
  if (!may('settings')) return;
  var r = escList()[i]; if (!r) return;
  Object.keys(patch).forEach(function(k){ r[k] = patch[k]; });
  escSave();
}

function raciList(){
  if (!Array.isArray(STATE.raci) || !STATE.raci.length){
    STATE.raci = RACI_ACTS.map(function(r){ return { a:r[0], R:r[1], A:r[2], C:r[3], I:r[4] }; });
  }
  return STATE.raci;
}
function raciSave(){ CORE.set('cfg', 'raci', raciList().slice()); }
function raciSet(i, patch){
  if (!may('settings')) return;
  var r = raciList()[i]; if (!r) return;
  Object.keys(patch).forEach(function(k){ r[k] = patch[k]; });
  raciSave();
}
