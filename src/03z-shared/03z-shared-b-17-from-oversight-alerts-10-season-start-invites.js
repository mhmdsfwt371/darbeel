var GH_REPO = '';

function ghToken(){ return String((CFG.gh || {}).tok || ''); }

PV.GH_RAN = 0;

function ghCard(){
  if (!may('roles')) return '';
  var has = !!ghToken();
  return card('' + t('مفتاح تشغيل الخادم'),
      '<p class="hint" style="margin:0 0 8px">'
      + esc(t('جدولة GitHub تتأخّر إلى ساعةٍ على المستودعات الهادئة. بمفتاحٍ صلاحيتُه تشغيل السيور وحدَها يُشغَّل الخادم فورًا من زر «شغّل الآن» في طلبات الإنشاء.'))
      + '</p>'
      + '<div class="field"><label>' + esc(t('المفتاح')) + (has ? ' ' + pill('محفوظ','ok') : '') + '</label>'
      +   '<input id="ghTok" type="password" dir="ltr" autocomplete="off" placeholder="github_pat_…"></div>'
      + '<p class="hint" style="margin:8px 0 0">'
      + esc(t('GitHub ← Settings ← Developer settings ← Fine-grained tokens ← Generate: هذا المستودع فقط · Actions: Read and write · لا شيء آخر. يحفظه مدير المشروع ويعمل الزر به لكل من يُنشئ الحسابات.'))
      + '</p>',
      btn('' + t('احفظ'),'btn-primary btn-sm',' data-ghsave="1"')
      + (has ? btn('' + t('امسح'),'btn-quiet btn-sm',' data-ghclear="1"') : ''));
}

var SESS_PW = '';
