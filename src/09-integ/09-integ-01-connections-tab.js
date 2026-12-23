function integPubLoad(force){
  var P = integPubLoad.S || (integPubLoad.S = { at:0, v:null, busy:false });
  if (!force && (P.busy || Date.now() - P.at < 20000)) return P;
  if (!FB.ready || !FB.db || !STATE.meta.online) return P;
  P.busy = true;
  DB.col('settings').doc('integPub').get().then(function(doc){ P.v = doc && doc.exists ? doc.data() : {}; P.at = Date.now(); P.busy = false; if (CUR === 'sys' && tabCur('sys') === 'integ') render(1); })
    .catch(function(e){ P.busy = false; P.at = Date.now(); LS_ERR = e; });
  return P;
}
function integPubOf(name){ var P = integPubLoad(); return P.v && P.v[name] && P.v[name].user ? P.v[name] : null; }

function integAcctHtml(name, idU, idP, userLabel, extra){
  var pub = integPubOf(name), ed = integAcctHtml.edit && integAcctHtml.edit[name];
  if (pub && !ed){
    return '<div class="grid2">'
      + '<div class="field"><label>' + esc(t(userLabel)) + '</label><input class="in" value="' + esc(pub.user) + '" readonly disabled dir="ltr" style="opacity:.85"></div>'
      + '<div class="field"><label>' + esc(t('كلمة السر')) + '</label><input class="in" value="\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022" readonly disabled style="opacity:.85"></div>'
      + '</div><div class="actions" style="margin-top:8px">' + btn('\u270E ' + t('تغيير الحساب'), 'btn-secondary', ' data-integedit="' + name + '"') + extra + btn(t('افصل'), 'btn-quiet', ' data-integoff="' + name + '"') + '</div>';
  }
  return '<div class="grid2">'
    + '<div class="field"><label>' + esc(t(userLabel)) + '</label><input class="in" id="' + idU + '" autocomplete="off" dir="ltr" value="' + esc(pub ? pub.user : '') + '"></div>'
    + '<div class="field"><label>' + esc(t('كلمة السر')) + '</label><input class="in" id="' + idP + '" type="password" autocomplete="new-password" placeholder="' + esc(t('تُكتب في كل مرة')) + '"></div>'
    + '</div>';
}
function integStatusLoad(force){
  var S = integStatusLoad.S || (integStatusLoad.S = { at:0, v:null, busy:false });
  if (!force && (S.busy || Date.now() - S.at < 20000)) return;
  if (!FB.ready || !FB.db || !STATE.meta.online) return;
  S.busy = true;
  DB.col('settings').doc('integStatus').get().then(function(doc){ S.v = doc && doc.exists ? doc.data() : null; S.at = Date.now(); S.busy = false; integExpiryNotify(S.v && S.v.pro); if (CUR === 'sys' && tabCur('sys') === 'integ') render(1); })
    .catch(function(e){ S.busy = false; S.at = Date.now(); LS_ERR = e; });
}
function integStateLine(p){
  if (!p) return '<span class="pill" style="border-color:#94A3B8;color:#94A3B8">\u23F3 ' + esc(t('لم يعمل الجسر بعد — أول سحبٍ خلال ٥ دقائق من الحفظ')) + '</span>';
  var ago = p.at ? nm(Math.max(0, Math.round((Date.now() - p.at) / 60000))) + ' ' + t('د') : '—';

  if (p.state === 'err' && p.err === 'cf') return '<span class="pill" style="border-color:#EF4444;color:#EF4444">' + esc(t('جدار الحماية عند منصة التتبع (Cloudflare) بيقفل الطلبات اللي جاية من السحابة — مش مشكلة اسم مستخدم أو كلمة سر')) + ' \u00b7 ' + esc(t('منذ')) + ' ' + ago + '</span>';
  if (p.state === 'err' && p.err === 'token') return '<span class="pill" style="border-color:#EF4444;color:#EF4444">' + esc(t('التوكين انتهى أو مرفوض — حط توكين جديد، أو احفظ اسم المستخدم وكلمة السر عشان يتجدد لوحده')) + ' \u00b7 ' + ago + '</span>';
  if (p.state === 'err' && p.err === 'login' && /2fa|otp|captcha|verif/i.test(String(p.msg || ''))) return '<span class="pill" style="border-color:#EF4444;color:#EF4444">' + esc(t('مش قادر أكمّل الدخول بالكود من هنا — هات التوكين من موقع منصة التتبع وحطه في خانة «التوكين»')) + ' \u00b7 ' + ago + '</span>';
  if (p.state === 'err' && p.err === 'refused') return '<span class="pill" style="border-color:#EF4444;color:#EF4444">' + esc(t('المنصة رفضت الجلسة حتى بعد تسجيل دخول جديد')) + (p.msg ? ' \u2014 ' + esc(p.msg) : '') + ' \u00b7 ' + ago + '</span>';
  if (p.state === 'code') return '<span class="pill" style="border-color:#F59E0B;color:#F59E0B">' + esc(t('المنصة طلبت كود تحقق — أكمل الخطوة تحت')) + '</span>';
  if (p.state === 'off') return '<span class="pill" style="border-color:#94A3B8;color:#94A3B8">\u26AA ' + esc(t('غير متصل — لا حساب محفوظ')) + '</span>';
  if (p.state === 'err') return '<span class="pill" style="border-color:#EF4444;color:#EF4444">' + esc(t('فشل')) + ': ' + esc(p.err === 'otp' ? t('المنصة طلبت كود تحقق — هذا الحساب عليه تأكيد بخطوتين؛ استخدم حساب ربطٍ بلا تأكيد، أو اطلب بناء خطوة الكود') : p.err === 'login' ? t('الدخول رُفض — راجع اسم المستخدم وكلمة السر') + (p.msg && String(p.msg) !== String(p.httpStatus) ? ' (' + p.msg + ')' : '')    : String(p.err || '')) + (p.httpStatus ? ' (' + nm(p.httpStatus) + ')' : '') + ' \u00b7 ' + esc(t('منذ')) + ' ' + ago + '</span>';
  var withImei = +p.withImei || 0, matched = +p.matched || 0;
  return '<span class="pill" style="border-color:#22C55E;color:#22C55E">' + esc(t('متصل')) + ' \u00b7 ' + esc(t('آخر سحب منذ')) + ' ' + ago + '</span> '
    + '<span class="pill">' + nm(matched) + ' / ' + nm(withImei) + ' ' + esc(t('جهازًا مطابَقًا برقمه')) + '</span>'
    + (p.cf ? ' <span class="hint" style="margin:0">' + esc(t('عن طريق العنوان التاني للمقاول برو — الأول عليه جدار حماية')) + '</span>' : '')
    + (p.note ? ' <span class="hint" style="margin:0">' + esc(t('لم يُسجَّل رقم جهازٍ بعد — يُسجَّل في «تعديل حساسات» لكل حساس وجيت واي')) + '</span>' : '')
    + (withImei && !matched && p.visible != null ? '<div class="hint" style="margin:6px 0 0;color:#F59E0B">' + esc(t('الحساب ده شايف')) + ' ' + nm(p.visible) + ' ' + esc(t('وحدة بس على منصة التتبع، ومفيش ولا واحدة من أرقامنا — غالبًا محتاج الحساب اللي شايف وحدات المشروع (اللي بتفتح بيه الموقع)')) + '</div>'
      : (withImei && matched < withImei ? ' <span class="hint" style="margin:0">' + esc(t('غير المطابَق: رقم غير موجود في منصة التتبع أو مكتوب خطأ')) + '</span>' : ''));
}
function integProHtml(){
  var S = integStatusLoad.S, p = S && S.v && S.v.pro;
  integStatusLoad();
  var busy = integNow.busy ? ' disabled' : '';
  return card('' + t('منصة التتبع') + ' — ' + t('الحساسات والجيت واي'),
    '<p class="hint" style="margin:0 0 8px">' + esc(t('يُسحب كل ٥ دقائق بأرقام أجهزتنا وحدها، للقراءة فقط. الحساب يُحفظ في مكانٍ لا يقرؤه أحد من التطبيق — ولا يعود إلى أي جهاز.')) + '</p>'
    + '<div style="margin:0 0 10px">' + integStateLine(p) + '</div>'
    + integSessionHtml(p)
    + (p && p.state === 'code' && mayIntegEdit() ? integOtpHtml(p) : '')
    + (p && p.state === 'ok' && p.renew && mayIntegEdit() ? integOtpHtml({ state:'code', methods:p.methods || [], sent:!!p.renewSent, method:p.method || 'email', err:p.err || '' }) : '')
    + (function(){ var pub = integPubOf('contractorpro'), ed = integAcctHtml.edit && integAcctHtml.edit.contractorpro, now = btn('\u21BB ' + t('حدّث الآن'), 'btn-secondary', ' data-integnow="1"' + busy);
        if (pub && !ed) return '<div class="hint" style="margin:0 0 6px">' + esc(t('الحساب المتصل')) + ': <b dir="ltr">' + esc(pub.user || '—') + '</b>' + (pub.tok ? ' \u00b7 ' + esc(t('توكين محفوظ')) : '') + '</div>' + integAcctHtml('contractorpro', 'integUser', 'integPass', 'اسم المستخدم', now);
        return integAcctHtml('contractorpro', 'integUser', 'integPass', 'اسم المستخدم', '')
          + '<div class="field" style="margin-top:8px"><label>' + esc(t('التوكين (اختياري)')) + '</label><input class="in" id="integTok" type="password" autocomplete="off" dir="ltr" placeholder="' + esc(t('الصقه هنا')) + '">'
          + '<div class="hint" style="margin:4px 0 0">' + esc(t('يُستعمل أولًا. ومع اسم المستخدم وكلمة السر يتجدد لوحده لما ينتهي؛ ولوحده يشتغل لحد ما ينتهي بس.')) + '</div></div>'
          + '<div class="field" style="margin-top:8px"><label>' + esc(t('عنوان المنصة')) + '</label><input class="in" id="integUrl" value="https://tracking.invalid" dir="ltr"></div>'
          + '<div class="actions" style="margin-top:8px">' + btn('' + t('احفظ واتصل'), 'btn-primary', ' data-integsave="contractorpro"') + (pub ? btn(t('إلغاء'), 'btn-quiet', ' data-integedit="contractorpro"') : '') + '</div>'; })()
    + '<p class="hint" style="margin:8px 0 0">' + esc(t('«حدّث الآن» للمهندس والمدير — مرةً في الدقيقة للجميع، وتعود القراءات خلال ثوانٍ إلى الخريطة الثلاثية.')) + '</p>');
}
function integDarbeelHtml(){

  return card('' + t('نظام البطاقات') + ' — ' + t('القارئات والكاميرات'),
    '<p class="hint" style="margin:0 0 8px">' + esc(t('يُحفظ الحساب الآن في المكان المحمي نفسه. السحب منه يبدأ حين تصلنا خطوات الدخول من فريقهم (الرسالة جاهزة) — وإن طلبت المنصة كودًا يظهر لك هنا مكان تكتبه فيه.')) + '</p>'
    + (function(){
        var S = integStatusLoad.S, r = S && S.v && S.v.darbeelReach; if (!r || !r.at) return '';
        var ok = !r.cf && (r.st === 401 || r.st === 403 || r.st === 200);
        return '<div class="hint" style="margin:0 0 8px;color:' + (r.cf ? '#EF4444' : ok ? '#22C55E' : '#F59E0B') + '">' + (r.cf ? '\u26D4 ' + esc(t('منصة البطاقات بتقفل الطلبات اللي جاية من السحابة (حماية Cloudflare) قبل أي دخول — محتاجين فريقهم يفتحوا لنا الباب')) : ok ? '\u2705 ' + esc(t('منصة البطاقات بترد على السحابة — الباب مفتوح، ومستني خطوات الدخول')) : '\u26A0\uFE0F ' + esc(t('منصة البطاقات ما ردّتش على السحابة')) + ' (' + nm(r.st) + ')') + ' \u00b7 ' + esc(t('آخر فحص')) + ' ' + iotDashHtml.age(Date.now() - r.at) + '</div>';
      })()
    + (function(){
        var R = integDarbeelHtml.R, row = function(lab, x){ return '<div class="hint" style="margin:0 0 2px">' + esc(t(lab)) + ': ' + (!x ? '\u2026' : x.ok ? '\u2705 ' + esc(t('وصل')) : x.st === 401 ? '' + esc(t('وصل — محتاج توكين')) : x.st === 403 ? '\u26D4 ' + esc(t('ممنوع')) + ' (403)' : x.st ? '\u26A0\uFE0F ' + nm(x.st) : '\u26D4 ' + esc(t('المتصفح منعه')) + ' (' + esc(x.err || '') + ')') + '</div>'; };
        return (mayIntegEdit() ? '<div class="actions" style="margin:0 0 8px">' + btn('' + t('جرّب الوصول للبطاقات من الجهاز ده'), 'btn-secondary btn-sm', ' data-drbtest="1"' + (R && R.busy ? ' disabled' : '')) + '</div>' : '')
          + (R ? '<div style="margin:0 0 8px">' + row('قائمة القرّاء', R.a) + row('المجمعات', R.b) + '</div>' : '');
      })()
    + (function(){ var pub = integPubOf('darbeel'), ed = integAcctHtml.edit && integAcctHtml.edit.darbeel;
        if (pub && !ed) return '<div class="hint" style="margin:0 0 6px">' + esc(t('الحساب محفوظ')) + ': <b dir="ltr">' + esc(pub.user) + '</b> \u00b7 ' + esc(t('بانتظار خطوات الدخول من فريقهم')) + '</div>' + integAcctHtml('darbeel', 'drbUser', 'drbPass', 'الإيميل أو اسم المستخدم', '');
        return integAcctHtml('darbeel', 'drbUser', 'drbPass', 'الإيميل أو اسم المستخدم', '') + '<div class="actions" style="margin-top:8px">' + btn('' + t('احفظ الحساب'), 'btn-secondary', ' data-integsave="darbeel"') + (pub ? btn(t('إلغاء'), 'btn-quiet', ' data-integedit="darbeel"') : '') + '</div>'; })());
}

function integStepsHtml(){
  var S = integStatusLoad.S, p = S && S.v && S.v.pro, saved = !!(p && p.state && p.state !== 'off'), ok = !!(p && p.state === 'ok');
  var M = integMissing(), matched = p ? +p.matched || 0 : 0;
  var st = function(done, wait){ return done ? '\u2705' : wait ? '\u23F3' : '\u2B1C'; };
  var row = function(n, mark, title, body){ return '<div style="display:flex;gap:10px;margin:0 0 10px"><div style="font-size:20px">' + mark + '</div><div><b>' + nm(n) + ') ' + esc(t(title)) + '</b><div class="hint" style="margin:2px 0 0">' + body + '</div></div></div>'; };
  return card('' + t('كيف يعمل الربط'),
    row(1, st(saved), 'احفظ حساب منصة التتبع', esc(t('اسم المستخدم وكلمة السر — يُحفظان في مكانٍ لا يقرؤه التطبيق بعد الحفظ.')))
    + row(2, st(ok, saved && !ok), 'الاتصال', esc(t('خلال ٥ دقائق (أو فورًا بـ«حدّث الآن») يدخل الجسر المنصة: «متصل» = تم، «طلبت كود» = الحساب عليه تأكيد، «رُفض» = راجع البيانات.')))
    + row(3, st(ok && matched > 0, ok && !matched), 'قراءاتُك على الخريطة', esc(t('كل حساسٍ وجيت واي يُطابَق برقمه (السيريال/IMEI) المسجَّل في «تعديل حساسات» للمجمع: الحرارة والرطوبة على الحساس، ومتصل/غير متصل على الجيت واي، وتتحدّث كل ٥ دقائق.')) + ' <b class="num">' + nm(matched) + ' / ' + nm(M.withSerial) + '</b> ' + esc(t('جهازًا مطابَقًا')))
  );
}

function integMissing(){
  var o = { total:0, withSerial:0, camps:[] };
  (STATE.sites || []).forEach(function(x){
    if (x.type !== 'مجمع' || typeof iotOf !== 'function') return; var c = iotOf(x.id); if (!c) return;
    var sm = c.sm || [], gm = c.gm || [], n = (c.sensors || []).length + 1 + (c.gws || []).length, miss = 0;
    for (var i = 0; i < (c.sensors || []).length; i++) if (!(sm[i] && String(sm[i].serial || '').trim())) miss++;
    for (var k = 0; k < 1 + (c.gws || []).length; k++) if (!(gm[k] && String(gm[k].serial || '').trim())) miss++;
    o.total += n; o.withSerial += n - miss; if (miss) o.camps.push({ x:x, miss:miss, n:n });
  });
  o.camps.sort(function(a, b){ return b.miss - a.miss; });
  return o;
}
function integMissingHtml(){
  var M = integMissing(); if (!M.total) return '';
  return card('' + t('الناقص في المجمعات حتى تظهر قراءاتُها'),
    '<p class="hint" style="margin:0 0 8px">' + esc(t('جهاز بلا سيريال لا يُطابَق ولا تظهر قراءته. افتح المجمع ← «تعديل حساسات» ← اختر الجهاز ← اكتب السيريال ← «حفظ البيانات».')) + '</p>'
    + '<div style="display:flex;gap:6px;flex-wrap:wrap;margin:0 0 8px"><span class="pill" style="border-color:#22C55E;color:#22C55E">' + nm(M.withSerial) + ' ' + esc(t('بسيريال')) + '</span><span class="pill" style="border-color:#EF4444;color:#EF4444">' + nm(M.total - M.withSerial) + ' ' + esc(t('بلا سيريال')) + '</span></div>'
    + M.camps.slice(0, 25).map(function(o){ return '<button type="button" class="btn btn-quiet btn-sm" data-site="' + esc(o.x.id) + '" style="width:100%;justify-content:space-between;margin-bottom:4px"><span>' + esc(o.x.name || o.x.id) + '</span><span class="num">' + nm(o.miss) + ' / ' + nm(o.n) + '</span></button>'; }).join(''));
}
function integTabHtml(){
  if (!mayIntegEdit()) return card(t('الربط'), '<p class="hint" style="margin:0">' + esc(t('هذا التبويب للمهندس والمدير')) + '</p>');
  return integStepsHtml() + integProHtml() + integDarbeelHtml() + integMissingHtml() + jobsCardHtml();
}
function mayIntegEdit(){ return ROLE === 'admin' || ROLE === 'engineer'; }
function integSave(name){
  if (!mayIntegEdit()){ toast(t('هذا التبويب للمهندس والمدير')); return; }
  if (!STATE.meta.online || !FB.ready || !FB.db){ toast(t('الحفظ يحتاج اتصالًا بالشبكة')); return; }
  var g = function(id){ var el = document.getElementById(id); return el ? String(el.value || '').trim() : ''; };
  var drb = name === 'darbeel', user = g(drb ? 'drbUser' : 'integUser'), pass = g(drb ? 'drbPass' : 'integPass'), url = drb ? '' : (g('integUrl') || 'https://tracking.invalid');
  var tok = drb ? '' : g('integTok');
  if ((!user || !pass) && !tok){ toast(t(drb ? 'اكتب اسم المستخدم وكلمة السر' : 'اكتب اسم المستخدم وكلمة السر، أو الصق التوكين')); return; }
  var doc = { url:url, on:true, at:Date.now(), by:STATE.meta.name || '', _by:STATE.meta.uid || '', _at:Date.now() };
  if (user && pass){ doc.user = user; doc.pass = pass; }
  if (tok){ doc.token = tok; doc.tokenAt = Date.now(); }
  DB.col('integ').doc(name).set(doc, { merge:true })
    .then(function(){ var pubD = {}; pubD[name] = { user:user || ((integPubOf(name) || {}).user || ''), tok:!!tok || !!((integPubOf(name) || {}).tok), at:Date.now(), by:STATE.meta.name || '' }; DB.col('settings').doc('integPub').set(Object.assign({ _by:STATE.meta.uid || '', _at:Date.now() }, pubD), { merge:true }).then(function(){ integPubLoad(true); }).catch(function(e){ LS_ERR = e; });
      if (integAcctHtml.edit) integAcctHtml.edit[name] = false;
      if (name === 'contractorpro') setTimeout(function(){ integNow(); }, 600);
      ['integPass', 'drbPass', 'integTok'].forEach(function(id){ var el = document.getElementById(id); if (el) el.value = ''; }); logEvent('حُفظ حساب الربط — ' + name + ' \u00b7 ' + user, ''); toast(t('حُفظ — أول سحبٍ خلال ٥ دقائق، أو اضغط «حدّث الآن»')); integStatusLoad(true); })
    .catch(function(e){ toast(t('تعذّر الحفظ') + ': ' + String(e && e.message || e).slice(0, 80)); });
}
function integOff(name){
  if (!mayIntegEdit()) return;
  if (!STATE.meta.online || !FB.ready || !FB.db){ toast(t('يحتاج اتصالًا بالشبكة')); return; }
  if (!confirm(t('فصل الربط يحذف الحساب المحفوظ ويوقف السحب. متابعة؟'))) return;
  DB.col('integ').doc(name).set({ on:false, user:'', pass:'', token:'', at:Date.now(), by:STATE.meta.name || '', _by:STATE.meta.uid || '', _at:Date.now() })
    .then(function(){ var pubD = {}; pubD[name] = { user:'', tok:false, at:Date.now() }; DB.col('settings').doc('integPub').set(Object.assign({ _by:STATE.meta.uid || '', _at:Date.now() }, pubD), { merge:true }).then(function(){ integPubLoad(true); }).catch(function(e){ LS_ERR = e; });
      logEvent('فُصل الربط — ' + name, ''); toast(t('فُصل')); integStatusLoad(true); })
    .catch(function(e){ toast(t('تعذّر') + ': ' + String(e && e.message || e).slice(0, 80)); });
}
integNow.URL = 'https://bridge.invalid/';
function integNow(){
  if (!mayIntegEdit()) return;
  var u = FB.auth && FB.auth.currentUser; if (!u || !STATE.meta.online){ toast(t('يحتاج اتصالًا بالشبكة')); return; }
  if (integNow.busy) return; integNow.busy = true; render(1);
  u.getIdToken().then(function(tok){
    return fetch(integNow.URL + 'integNow', { method:'POST', headers:{ 'Content-Type':'application/json', Authorization:'Bearer ' + tok }, body:JSON.stringify({ data:{} }) });
  }).then(function(r){ return r.json().catch(function(){ return {}; }).then(function(j){ return { st:r.status, j:j }; }); })
    .then(function(x){
      var res = (x.j && x.j.result) || {}, err = x.j && x.j.error;
      if (err || x.st >= 400){ toast(t('لم يُحدَّث') + ': ' + String((err && err.message) || x.st).slice(0, 80)); }
      else if (res.state === 'off') toast(t('لا حساب محفوظ — احفظ واتصل أولًا'));
      else if (res.state === 'err') toast(t('فشل السحب') + ': ' + String(res.err || '').slice(0, 80));
      else if (res.state === 'code') toast(res.sent ? '\u2709 ' + t('اتبعت الكود على الإيميل — اكتبه في «خطوة كود التحقق»') : t('المنصة طلبت كود تحقق — أكمل الخطوة تحت'));
      else toast(t('حُدِّث') + ' \u00b7 ' + nm(res.matched || 0) + ' ' + t('جهازًا') + (res.cached ? ' (' + t('قبل أقل من دقيقة') + ')' : ''));
      integStatusLoad(true);
      if (typeof liveIotLoad === 'function'){ try { liveIotLoad(true); } catch (e){ LS_ERR = e; } }
    })
    .catch(function(e){ toast(t('لم يُحدَّث') + ': ' + String(e && e.message || e).slice(0, 80)); })
    .then(function(){ integNow.busy = false; render(1); });
}

function jobsStatusLoad(force){
  var P = jobsStatusLoad.S || (jobsStatusLoad.S = { at:0, v:null, busy:false });
  if (!force && (P.busy || Date.now() - P.at < 30000)) return P;
  if (!FB.ready || !FB.db || !STATE.meta.online) return P;
  P.busy = true;
  DB.col('settings').doc('jobsStatus').get().then(function(doc){ P.v = doc && doc.exists ? doc.data() : null; P.at = Date.now(); P.busy = false; if (CUR === 'sys' && tabCur('sys') === 'integ') render(1); })
    .catch(function(e){ P.busy = false; P.at = Date.now(); LS_ERR = e; });
  return P;
}
function jobsCardHtml(){
  var v = jobsStatusLoad().v;
  if (!v || !v.at) return card('' + t('الحسابات والصور على السحابة'), '<p class="hint" style="margin:0">' + esc(t('لم تُسجَّل دورة بعد — تعمل كل ٥ دقائق بعد النشر.')) + '</p>');
  var age = Math.round((Date.now() - v.at) / 60000), late = age > 15;
  var head = '<span class="pill" style="border-color:' + (v.ok && !late ? '#22C55E;color:#22C55E' : '#EF4444;color:#EF4444') + '">' + (v.ok && !late ? '' + esc(t('تعمل')) : late ? '' + esc(t('متأخرة')) : '' + esc(t('آخر دورةٍ تعثّرت'))) + '</span> '
    + '<span class="hint" style="margin:0">' + esc(t('آخر دورة')) + ': ' + esc(fmtDT(v.at)) + ' \u00b7 ' + nm(age) + ' ' + esc(t('دقيقة')) + '</span>';
  var steps = (v.steps || []).map(function(x){
    var nmL = x.name === 'provision' ? t('الحسابات') : x.name === 'photos-sync' ? t('الصور إلى الدرايف') : x.name;
    return '<div style="display:flex;justify-content:space-between;margin:4px 0"><span>' + (x.code === 0 ? '\u2705' : '\u274C') + ' ' + esc(nmL) + '</span><span class="hint num" style="margin:0">' + nm(Math.round((x.ms || 0) / 1000)) + ' ' + esc(t('ث')) + '</span></div>'
      + (x.code !== 0 && x.tail ? '<pre class="hint" style="white-space:pre-wrap;margin:0 0 6px;font-size:12px" dir="auto">' + esc(x.tail) + '</pre>' : '');
  }).join('');
  return card('' + t('الحسابات والصور على السحابة'), '<div style="margin:0 0 6px">' + head + '</div>' + steps);
}

function integOtpHtml(p){
  var M = (p.methods || []).filter(function(m){ return m && (m.type === 'phone' || m.type === 'email'); });
  var lbl = function(m){ return (m.type === 'email' ? '\u2709 ' + t('بالإيميل') : '' + t('برسالة على الجوال')) + (m.value ? ' \u2014 ' + m.value : ''); };
  var busy = integOtp.busy ? ' disabled' : '';
  var errL = { Invalid_OTP:t('الكود غلط — راجعه واكتبه تاني'), otp_expired:t('الكود انتهى — ابعت كود جديد'), otp_blocked:t('المنصة وقفت المحاولات مؤقتًا — استنى شوية وابعت تاني'),
    validation_error:t('اكتب الكود كامل'), no_session:t('الجلسة انتهت — ابدأ من جديد') }[p.err] || (p.err ? t('رد المنصة') + ': ' + p.err : '');
  var h = '<div class="card" style="margin:0 0 10px;padding:10px;border-color:#F59E0B">'
    + '<b>' + esc(t('خطوة كود التحقق')) + '</b>'
    + '<p class="hint" style="margin:4px 0 8px">' + esc(t('الحساب ده عليه تأكيد بخطوتين. اختار تستلم الكود فين، وبعدين اكتبه هنا. التطبيق بيحتفظ بالجلسة، فمش هيطلب الكود تاني غير لما المنصة تنهيها.')) + '</p>'
    + (errL ? '<div class="hint" style="margin:0 0 8px;color:#EF4444">' + esc(errL) + '</div>' : '')

    + (p.err && !/^(Invalid_OTP|otp_expired|validation_error)$/.test(p.err) ? '<div class="hint" style="margin:0 0 8px;color:#F59E0B">' + esc(t('مش قادر أكمّل الدخول بالكود من هنا — هات التوكين من موقع منصة التتبع وحطه في خانة «التوكين»')) + ' ' + btn('\u270E ' + t('حط التوكين'), 'btn-secondary btn-sm', ' data-integedit="contractorpro"') + '</div>' : '');
  if (!p.sent){
    h += M.length ? '<div class="actions">' + M.map(function(m){ return btn(esc(lbl(m)), 'btn-primary btn-sm', ' data-integotpsend="' + esc(m.type) + '"' + busy); }).join('') + '</div>'
      : '<div class="actions">' + btn('' + t('برسالة على الجوال'), 'btn-primary btn-sm', ' data-integotpsend="phone"' + busy) + btn('\u2709 ' + t('بالإيميل'), 'btn-secondary btn-sm', ' data-integotpsend="email"' + busy) + '</div>';
  } else {
    h += '<div class="hint" style="margin:0 0 6px">' + esc(t('اتبعت الكود')) + ' ' + esc(p.method === 'email' ? t('على الإيميل') : t('على الجوال')) + (p.expiresIn ? ' \u00b7 ' + esc(t('صالح')) + ' ' + nm(Math.round(p.expiresIn / 60) || 1) + ' ' + esc(t('د')) : '') + '</div>'
      + '<div class="actions" style="align-items:center"><input class="in" id="integOtpCode" inputmode="numeric" autocomplete="one-time-code" maxlength="8" dir="ltr" placeholder="123456" style="max-width:140px">'
      + btn('\u2713 ' + t('تحقق'), 'btn-primary btn-sm', ' data-integotpverify="1"' + busy)
      + btn('\u21BB ' + t('ابعت كود جديد'), 'btn-quiet btn-sm', ' data-integotpsend="' + esc(p.method || 'phone') + '"' + busy) + '</div>';
  }
  return h + '<div class="actions" style="margin-top:6px">' + btn(t('ابدأ من جديد'), 'btn-quiet btn-sm', ' data-integotprestart="1"' + busy) + '</div></div>';
}
function integOtp(op, extra){
  if (!mayIntegEdit()) return;
  var u = FB.auth && FB.auth.currentUser; if (!u || !STATE.meta.online){ toast(t('يحتاج اتصالًا بالشبكة')); return; }
  if (integOtp.busy) return; integOtp.busy = true; render(1);
  u.getIdToken().then(function(tok){
    return fetch(integNow.URL + 'integOtp', { method:'POST', headers:{ 'Content-Type':'application/json', Authorization:'Bearer ' + tok }, body:JSON.stringify({ data:Object.assign({ op:op }, extra || {}) }) });
  }).then(function(r){ return r.json().catch(function(){ return {}; }); })
    .then(function(j){
      var res = (j && j.result) || {}, err = j && j.error;
      if (err) toast(t('لم يتم') + ': ' + String(err.message || '').slice(0, 80));
      else if (res.done) toast('' + t('اتصل — اتسحبت القراءات') + (res.matched != null ? ' \u00b7 ' + nm(res.matched) + ' ' + t('جهازًا') : ''));
      else if (res.ok && op === 'send') toast(t('اتبعت الكود'));
      else if (!res.ok && res.err) toast(t('رد المنصة') + ': ' + res.err);
      integStatusLoad(true);
    })
    .catch(function(e){ toast(t('لم يتم') + ': ' + String(e && e.message || e).slice(0, 80)); })
    .then(function(){ integOtp.busy = false; render(1); });
}

function integSessionHtml(p){
  if (!p || !p.tokExp) return '';
  var left = p.tokExp - Date.now(), d = Math.floor(left / 86400000), h = Math.max(0, Math.floor((left % 86400000) / 3600000));
  var col = left <= 0 ? '#EF4444' : d < 2 ? '#EF4444' : d < 7 ? '#F59E0B' : '#22C55E';
  var when = fmtDate(p.tokExp, { day:'numeric', month:'long' }) + ' ' + fmtTime(p.tokExp);
  var line = left <= 0 ? '' + t('الجلسة انتهت') + ' \u2014 ' + t('اضغط «حدّث الآن»: الكود هيوصل إيميلك، تكتبه وتضغط «تحقق»، وتبدأ جلسة جديدة لمدة ٣٠ يوم')
    : '' + t('الجلسة صالحة لحد') + ' ' + when + ' \u00b7 ' + t('فاضل') + ' ' + nm(d) + ' ' + t('يوم') + (d < 2 ? ' ' + nm(h) + ' ' + t('ساعة') : '');

  if (p.state === 'off' && left > 0) return '<div class="hint" style="margin:0 0 10px;color:#94A3B8">' + esc(t('فيه جلسة محفوظة من قبل صالحة لحد') + ' ' + when + ' \u2014 ' + t('مش مستخدمة دلوقتي؛ أول ما تحفظ الحساب هتتستخدم من غير كود')) + '</div>';
  var pct = Math.max(0, Math.min(100, Math.round(left / (30 * 86400000) * 100)));
  return '<div style="margin:0 0 10px"><div class="hint" style="margin:0 0 4px;color:' + col + '">' + esc(line) + '</div>'
    + (left > 0 ? '<div style="height:6px;border-radius:4px;background:rgba(148,163,184,.25);overflow:hidden"><div style="height:100%;width:' + pct + '%;background:' + col + '"></div></div>' : '')
    + (left > 0 && d < 2 ? '<div class="hint" style="margin:4px 0 0">' + esc(p.renew ? t('التجديد بدأ: الكود اتبعت على إيميلك — اكتبه تحت وجلستك الحالية شغّالة لحد ما تخلص') : t('التجديد بيبدأ لوحده خلال ساعات: الكود هيوصل إيميلك')) + '</div>' : '')
    + '</div>';
}
function integExpiryNotify(p){
  if (!p || !p.tokExp || !mayIntegEdit() || typeof notifPush !== 'function') return;
  var left = p.tokExp - Date.now(), d = left / 86400000, step = left <= 0 ? 0 : d <= 1 ? 1 : d <= 3 ? 3 : d <= 7 ? 7 : -1;
  if (step < 0) return;
  var key = 'drb14.integExp', mark = p.tokExp + ':' + step, seen = '';
  try { seen = localStorage.getItem(key) || ''; } catch (e){ LS_ERR = e; }
  if (seen === mark) return;
  try { localStorage.setItem(key, mark); } catch (e2){ LS_ERR = e2; }
  notifPush(t('ربط منصة التتبع'), step === 0 ? t('جلسة منصة التتبع انتهت — افتح «الربط» واضغط «حدّث الآن»، والكود هيوصل إيميلك') : t('جلسة منصة التتبع تنتهي خلال') + ' ' + nm(step) + ' ' + t('يوم') + ' \u2014 ' + t('التجديد بيبدأ لوحده قبل يومين والكود هيوصل إيميلك'), { lv:'مهم' });
}

function iotDashHtml(){

  var F = iotDashHtml.F || (iotDashHtml.F = { tab:'camps', st:'all', zone:'all', q:'', n:100, sort:'old', pop:null });
  if (!F.tab) F.tab = 'camps';
  if (typeof iotLoad === 'function') iotLoad();
  var L = IOT.live; if (!F.pop && (!L || Date.now() - (L.at || 0) > 60000)) liveIotLoad(true);
  var all = iotDashHtml.rows(), lv = L && L.v, pull = lv && lv.at ? Date.now() - lv.at : -1;
  var zones = {}; all.forEach(function(r){ zones[r.zone] = 1; });
  var inZone = function(r){ return F.zone === 'all' || r.zone === F.zone; };
  var q = String(F.q || '').trim().toLowerCase();
  var cS = all.filter(function(r){ return r.kind === 's'; }).length, cG = all.length - cS;
  var camps = iotDashHtml.camps(all);
  var tb = function(k, ic, lab, n){ return '<button class="btn ' + (F.tab === k ? 'btn-primary' : 'btn-secondary') + '" data-iotd="tab:' + k + '">' + ic + ' ' + esc(t(lab)) + ' <b class="num">' + nm(n) + '</b></button>'; };
  var zb = function(k, lab){ return '<button class="btn btn-sm ' + (F.zone === k ? 'btn-primary' : 'btn-quiet') + '" data-iotd="zone:' + esc(k) + '">' + esc(t(lab)) + '</button>'; };
  var head = '<div class="hint" style="margin:0 0 8px">' + esc(pull < 0 ? t('لسه مفيش سحب من منصة التتبع — راجع تبويب «الربط»') : t('آخر سحب من منصة التتبع') + ': ' + iotDashHtml.age(pull) + ' \u00b7 ' + t('بيتجدد كل ٥ دقايق')) + (IOT.data ? '' : ' \u00b7 ' + t('بيحمّل خطة المجمعات…')) + '</div>'
    + '<div style="display:flex;flex-wrap:wrap;gap:6px;margin:0 0 10px">' + tb('camps', '\u{1F3D8}', 'المجمعات', camps.length) + tb('s', '\u{1F321}', 'الحساسات', cS) + tb('g', '\u{1F4F6}', 'الجيت واي', cG) + '</div>'
    + '<div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:0 0 8px">' + zb('all', 'كل المناطق') + Object.keys(zones).sort().map(function(z){ return zb(z, z || 'بلا منطقة'); }).join('')
    + '<input class="in" id="iotdQ" style="max-width:280px" placeholder="' + esc(t(F.tab === 'camps' ? 'رقم المجمع أو اسمه (مثلًا 2/212)' : 'دوّر باسم النقطة أو رقم الجهاز أو السيريال')) + '" value="' + esc(F.q || '') + '">'
    + (F.q ? btn('\u2715 ' + t('امسح البحث'), 'btn-quiet btn-sm', ' data-iotd="q:"') : '') + btn('\u2B07 ' + t('إكسل'), 'btn-quiet btn-sm', ' data-iotd="xlsx"') + btn('\u21BB ' + t('حدّث الآن'), 'btn-quiet btn-sm', ' data-iotd="refresh"') + '</div>';

  var vb = '<div style="display:flex;gap:6px;margin:0 0 10px">' + btn('' + t('اللوحة'), (F.view === 'dash' ? 'btn-primary' : 'btn-secondary') + ' btn-sm', ' data-iotd="view:dash"') + btn('\u2630 ' + t('القائمة'), (F.view !== 'dash' ? 'btn-primary' : 'btn-secondary') + ' btn-sm', ' data-iotd="view:list"') + '</div>';
  if (F.view === 'dash') return card('' + t('تحديث الأجهزة والحساسات') + ' \u00b7 ' + nm(all.length) + ' ' + t('جهاز'), iotDashHtml.alertsHtml(all) + vb + head.replace(/<div style="display:flex;flex-wrap:wrap;gap:6px;margin:0 0 10px">[\s\S]*?<\/div>/, '') + iotDashHtml.board(all.filter(inZone), camps.filter(function(c){ return F.zone === 'all' || c.zone === F.zone; }), F)) + iotDashHtml.popHtml(F, all);
  head = vb + head;
  var body = F.tab === 'camps' ? iotDashHtml.campsHtml(camps.filter(function(c){ return (F.zone === 'all' || c.zone === F.zone) && (!q || c.key.indexOf(q) > -1); }), F)
    : iotDashHtml.devHtml(all.filter(function(r){ return r.kind === F.tab && inZone(r) && (!q || (r.pn + ' ' + r.camp + ' ' + r.did + ' ' + r.ser + ' ' + r.pnm + ' ' + r.room).toLowerCase().indexOf(q) > -1); }), F);
  return card('' + t('تحديث الأجهزة والحساسات') + ' \u00b7 ' + nm(all.length) + ' ' + t('جهاز'), iotDashHtml.alertsHtml(all) + head + body) + iotDashHtml.popHtml(F, all);
}
iotDashHtml.LAB = { ok:['\u{1F7E2}', 'محدّث'], late:['\u{1F7E1}', 'متأخر'], off:['\u{1F534}', 'منقطع'], nor:['\u26AA', 'على المنصة بلا قراءة'], nof:['\u26AB', 'السيريال مش على المنصة'], nos:['\u25FB', 'بلا سيريال'] };

iotDashHtml.sigWhy = function(r){ var G = iotDashHtml.sig(r); if (r.kind !== 's' || !G.rs) return ''; var g = { k:G.rs === 'g' ? 'good' : G.rs === 'y' ? 'weak' : 'crit' }; g.noisy = G.sn === 'r' || G.sn === 'y';
  var say = { good:'الإشارة قوية — مفيش مشكلة تغطية', weak:'الإشارة على الحافة — شغّال بس الهامش بيقل: قرّبه من الجيت واي، أو ارفع الجيت واي، أو شيل العائق اللي بينهم', crit:'الإشارة قريبة من حد الاستقبال — غالبًا هيقطع: انقل الجيت واي أو ضيف واحد للمجمع' }[g.k];
  var off = r.st === 'off' || r.st === 'late';
  var why = off ? (g.k === 'weak' || g.k === 'crit' ? 'انقطع وآخر إشارة كانت ضعيفة — غالبًا مشكلة تغطية مش عطل' : 'انقطع وإشارته كانت كويسة — غالبًا بطارية أو عطل في الحساس، أو الجيت واي نفسه واقف لو كل حساسات المجمع وقفت') : '';
  return '<div class="hint" style="margin:0 0 8px">' + iotDashHtml.dot(G.rs) + esc(t(say)) + (g.noisy ? '<br>\u26A1 ' + esc(t('وفيه تشويش على الإشارة: بعّد الجيت واي عن الكهربا والمعدات')) : '') + (why ? '<br><b>' + esc(t(why)) + '</b>' : '') + '</div>'; };
iotDashHtml.bad = function(st){ return st === 'late' || st === 'off' || st === 'nor' || st === 'nof'; };
iotDashHtml.val = function(r){ var v = r.v || {}, o = [];
  if (r.kind === 's'){ if (v.temp != null) o.push(nm(v.temp) + '\u00B0'); if (v.hum != null) o.push(nm(v.hum) + '\u066A'); if (v.bat != null) o.push('\u{1F50B}' + nm(v.bat)); }
  else { if (v.ext_bat != null) o.push('\u{1F50C}' + nm(v.ext_bat)); if (v.int_bat != null) o.push('\u{1F50B}' + nm(v.int_bat)); if (v.ext_bat == null && v.int_bat == null && v.bat != null) o.push('\u{1F50B}' + nm(v.bat)); }
  return o.join(' \u00b7 '); };
iotDashHtml.camps = function(all){
  var M = {}, out = [];
  all.forEach(function(r){ var c = M[r.camp] || (M[r.camp] = { id:r.camp, pn:r.pn, zone:r.zone, key:'', s:0, g:0, sOk:0, gOk:0, bad:0, ser:0, at:0 });
    if (r.kind === 's'){ c.s++; if (r.st === 'ok') c.sOk++; } else { c.g++; if (r.st === 'ok') c.gOk++; }
    if (iotDashHtml.bad(r.st)) c.bad++; if (r.ser) c.ser++; if (r.at > c.at) c.at = r.at;
    var g = iotDashHtml.sig(r); if (g && (c.wr == null || g.x < c.wr.x)) c.wr = r; });
  Object.keys(M).forEach(function(k){ var c = M[k], x = siteFind(k) || {};
    c.key = (c.pn + ' ' + k + ' ' + [x.code, x.co, x.company, x.op, x.operator, x.sp].filter(Boolean).join(' ')).toLowerCase();
    c.st = c.bad ? 'bad' : !c.ser ? 'nos' : (c.sOk + c.gOk) === c.ser ? 'ok' : 'part'; out.push(c); });
  return out;
};
iotDashHtml.campsHtml = function(list, F){
  var cnt = { all:list.length, bad:0, ok:0, part:0, nos:0 }; list.forEach(function(c){ cnt[c.st]++; });
  var chip = function(k, ic, lab){ return '<button class="btn btn-sm ' + (F.st === k ? 'btn-primary' : 'btn-secondary') + '" data-iotd="st:' + k + '">' + ic + ' ' + esc(t(lab)) + ' <b class="num">' + nm(cnt[k] || 0) + '</b></button>'; };
  var rows = list.filter(function(c){ return F.st === 'all' || F.st === c.st; });
  var rank = { bad:0, part:1, ok:2, nos:3 };
  rows.sort(F.sort === 'name' ? function(a, b){ return a.pn < b.pn ? -1 : 1; } : function(a, b){ return (rank[a.st] - rank[b.st]) || (b.bad - a.bad) || (a.pn < b.pn ? -1 : 1); });
  var sl = { bad:'\u26A0\uFE0F ' + t('محتاج تدخّل'), part:'' + t('جزء محدّث'), ok:'' + t('كله محدّث'), nos:'\u25FB ' + t('لسه بلا سيريالات') };
  var tr = rows.slice(0, F.n).map(function(c){
    return '<tr data-iotd="pop:camp:' + esc(c.id) + '" style="cursor:pointer"><td>' + esc(c.pn) + '</td><td>' + esc(c.zone || '\u2014') + '</td>'
      + '<td class="num">' + nm(c.sOk) + ' ' + esc(t('من')) + ' ' + nm(c.s) + '</td><td class="num">' + nm(c.gOk) + ' ' + esc(t('من')) + ' ' + nm(c.g) + '</td><td class="num">' + (c.bad ? nm(c.bad) : '\u2014') + '</td>'
      + '<td>' + (c.at ? iotDashHtml.age(Date.now() - c.at) : '\u2014') + '</td><td>' + (c.wr ? iotDashHtml.sigCell(c.wr) : '\u2014') + '</td><td>' + esc(sl[c.st]) + '</td></tr>'; }).join('');
  return '<div style="display:flex;flex-wrap:wrap;gap:6px;margin:0 0 8px">' + chip('all', '\u{1F4CB}', 'الكل') + chip('bad', '\u26A0\uFE0F', 'محتاج تدخّل') + chip('part', '\u{1F7E1}', 'جزء محدّث') + chip('ok', '\u{1F7E2}', 'كله محدّث') + chip('nos', '\u25FB', 'لسه بلا سيريالات') + '</div>'
    + (rows.length ? '<div style="overflow-x:auto"><table class="tbl"><thead><tr><th>' + [t('المجمع'), t('المنطقة'), t('الحساسات المحدّثة'), t('الجيت واي المحدّث'), t('محتاج تدخّل'), t('آخر تحديث'), t('أضعف إشارة'), t('الحالة')].map(esc).join('</th><th>') + '</th></tr></thead><tbody>' + tr + '</tbody></table></div>'
      + iotDashHtml.more(rows.length, F) : '<div class="hint">' + esc(t('مفيش مجمعات بالفلتر ده')) + '</div>');
};
iotDashHtml.devHtml = function(list, F){
  var cnt = { all:list.length, bad:0, ok:0, late:0, off:0, nor:0, nof:0, nos:0 }; list.forEach(function(r){ cnt[r.st]++; if (iotDashHtml.bad(r.st)) cnt.bad++; });
  var LB = iotDashHtml.LAB, chip = function(k, ic, lab){ return '<button class="btn btn-sm ' + (F.st === k ? 'btn-primary' : 'btn-secondary') + '" data-iotd="st:' + k + '">' + ic + ' ' + esc(t(lab)) + ' <b class="num">' + nm(cnt[k] || 0) + '</b></button>'; };
  var weakSig = function(r){ var G = iotDashHtml.sig(r); return r.kind === 's' && (G.rs === 'y' || G.rs === 'r' || G.sn === 'r'); };
  var CV = iotDashHtml.fit();
  cnt.sig = list.filter(weakSig).length; cnt.cw = list.filter(function(r){ return iotDashHtml.sig(r).flag === 'cw'; }).length;
  cnt.wx = list.filter(function(r){ return iotDashHtml.sig(r).wx; }).length;
  var rows = list.filter(function(r){ if (F.st === 'sig') return weakSig(r); if (F.st === 'cw') return iotDashHtml.sig(r).flag === 'cw'; if (F.st === 'wx') return iotDashHtml.sig(r).wx;

    if (/^sig:/.test(F.st)) return r.kind === 's' && iotDashHtml.sig(r).rs === F.st.slice(4);
    if (/^bat:/.test(F.st)){ var b = r.v && r.v.bat; if (r.kind !== 's' || b == null) return false; return F.st === 'bat:hi' ? b >= 50 : F.st === 'bat:mid' ? (b > 20 && b < 50) : b <= 20; }
    if (F.st === 'lowext') return r.kind === 'g' && r.v && r.v.ext_bat != null && +r.v.ext_bat < 11.5;
    if (F.st === 'offlate') return r.st === 'off' || r.st === 'late';
    return F.st === 'all' || (F.st === 'bad' ? iotDashHtml.bad(r.st) : r.st === F.st); });
  var rank = { off:0, late:1, nof:2, nor:3, ok:4, nos:5 };
  rows.sort(F.sort === 'name' ? function(a, b){ return a.pn < b.pn ? -1 : a.pn > b.pn ? 1 : (a.did < b.did ? -1 : 1); } : function(a, b){ return (rank[a.st] - rank[b.st]) || ((a.at || 0) - (b.at || 0)); });
  var tr = rows.slice(0, F.n).map(function(r){
    return '<tr data-iotd="pop:dev:' + esc(r.camp) + ':' + r.kind + ':' + r.i + '" style="cursor:pointer"><td>' + esc(r.pn) + '</td><td dir="ltr">' + esc(r.did) + (r.room ? ' <span class="hint" style="margin:0">' + esc(r.room) + '</span>' : '') + '</td>'
      + '<td dir="ltr">' + (r.ser ? esc(r.ser) : '\u2014') + '</td><td>' + (r.at ? iotDashHtml.age(Date.now() - r.at) : '\u2014') + '</td><td>' + (esc(iotDashHtml.val(r)) || '\u2014') + '</td><td>' + iotDashHtml.sigCell(r) + '</td><td class="num">' + (r.dist != null ? nm(r.dist) + ' ' + esc(t('م')) : '\u2014') + '</td><td class="num">' + iotDashHtml.gapCell(r) + '</td><td>' + LB[r.st][0] + ' ' + esc(t(LB[r.st][1])) + '</td></tr>'; }).join('');
  return '<div style="display:flex;flex-wrap:wrap;gap:6px;margin:0 0 8px">' + chip('all', '\u{1F4CB}', 'الكل') + chip('bad', '\u26A0\uFE0F', 'محتاج تدخّل') + (cnt.sig ? chip('sig', '\u{1F4F6}', 'إشارة ضعيفة') : '') + chip('ok', '\u{1F7E2}', 'محدّث') + chip('late', '\u{1F7E1}', 'متأخر') + chip('off', '\u{1F534}', 'منقطع')
    + chip('nof', '\u26AB', 'السيريال مش على المنصة') + chip('nor', '\u26AA', 'على المنصة بلا قراءة') + chip('nos', '\u25FB', 'بلا سيريال') + (cnt.cw ? chip('cw', '\u26A0\uFE0F', 'قريب وضعيف') : '') + (cnt.wx ? chip('wx', '\u{1F4C9}', 'أضعف من المتوقع') : '') + '</div>'
    + (list.some(function(r){ return r.kind === 's'; }) ? iotDashHtml.curveCard(CV) : '') + iotDashHtml.legend()
    + (rows.length ? '<div style="overflow-x:auto"><table class="tbl"><thead><tr><th>' + [t('المجمع'), t('الجهاز'), t('السيريال'), t('آخر تحديث'), t('القراءة الحالية'), t('الإشارة'), t('المسافة على الخريطة'), t('الفرق عن المتوقع'), t('الحالة')].map(esc).join('</th><th>') + '</th></tr></thead><tbody>' + tr + '</tbody></table></div>'
      + iotDashHtml.more(rows.length, F) : '<div class="hint">' + esc(t('مفيش أجهزة بالفلتر ده')) + '</div>');
};
iotDashHtml.more = function(n, F){ return '<div class="hint" style="margin:6px 0 0">' + esc(t('معروض')) + ' ' + nm(Math.min(F.n, n)) + ' ' + esc(t('من')) + ' ' + nm(n) + (n > F.n ? ' ' + btn(t('اعرض ١٠٠ كمان'), 'btn-secondary btn-sm', ' data-iotd="more"') : '') + '</div>'; };
iotDashHtml.popHtml = function(F, all){
  var P = F.pop; if (!P) return '';
  var LB = iotDashHtml.LAB, x = siteFind(P.camp), pn = x ? (x.name || P.camp) : P.camp, close = btn('\u2715', 'btn-quiet btn-sm', ' data-iotd="close" aria-label="' + esc(t('إغلاق')) + '"');
  var box = function(title, inner){ return '<div class="svq-back" role="dialog" aria-modal="true" data-iotd="close"><div class="svq-box" data-iotd="keep" style="max-width:720px;max-height:86vh;overflow:auto">'
    + '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin:0 0 8px"><b>' + title + '</b>' + close + '</div>' + inner + '</div></div>'; };
  if (P.t === 'camp'){
    var mine = all.filter(function(r){ return r.camp === P.camp; });
    var list = function(kind){ var L2 = mine.filter(function(r){ return r.kind === kind; });
      return L2.length ? '<table class="tbl"><tbody>' + L2.map(function(r){ return '<tr data-iotd="pop:dev:' + esc(r.camp) + ':' + r.kind + ':' + r.i + '" style="cursor:pointer"><td dir="ltr">' + esc(r.did) + (r.room ? ' <span class="hint" style="margin:0">' + esc(r.room) + '</span>' : '') + '</td><td dir="ltr">' + (r.ser ? esc(r.ser) : '\u2014') + '</td><td>' + (esc(iotDashHtml.val(r)) || '\u2014') + '</td><td>' + iotDashHtml.sigCell(r) + '</td><td>' + (r.at ? iotDashHtml.age(Date.now() - r.at) : '\u2014') + '</td><td>' + LB[r.st][0] + ' ' + esc(t(LB[r.st][1])) + '</td></tr>'; }).join('') + '</tbody></table>' : '<div class="hint">\u2014</div>'; };
    var nS = mine.filter(function(r){ return r.kind === 's'; }).length;
    return box('\u{1F3D8} ' + esc(pn), '<div class="hint" style="margin:0 0 6px">' + esc(t('اضغط أي جهاز لقراءته وتعديله')) + '</div>'
      + '<div style="margin:6px 0 4px"><b>' + esc(t('الجيت واي')) + ' (' + nm(mine.length - nS) + ')</b></div>' + list('g')
      + '<div style="margin:12px 0 4px"><b>' + esc(t('الحساسات')) + ' (' + nm(nS) + ')</b></div>' + list('s'));
  }
  var r = all.filter(function(q2){ return q2.camp === P.camp && q2.kind === P.k && q2.i === +P.i; })[0]; if (!r) return '';
  var c = iotOf(P.camp) || {}, m = (P.k === 's' ? (c.sm || [])[r.i] : (c.gm || [])[r.i]) || {}, v = r.v || {}, ed = mayIot();
  var big = function(ic, lab, val, unit){ return '<div style="flex:1;min-width:110px;border:1px solid rgba(148,163,184,.3);border-radius:10px;padding:8px;text-align:center"><div class="hint" style="margin:0">' + ic + ' ' + esc(t(lab)) + '</div><div style="font-size:1.4em;font-weight:700">' + (val != null ? nm(val) + (unit || '') : '\u2014') + '</div></div>'; };
  var cards = P.k === 's' ? big('\u{1F321}', 'درجة الحرارة', v.temp, '\u00B0') + big('\u{1F4A7}', 'الرطوبة', v.hum, '\u066A') + big('\u{1F50B}', 'البطارية', v.bat, '') + big('\u{1F4F6}', 'الإشارة', v.rssi, ' dBm')
    : big('\u{1F50C}', 'بطارية خارجية', v.ext_bat, '') + big('\u{1F50B}', 'بطارية داخلية', v.int_bat, '') + (v.ext_bat == null && v.int_bat == null ? big('\u{1F50B}', 'البطارية', v.bat, '') : '');
  var fld = function(id, lab, val){ return '<div class="field" style="margin:6px 0"><label>' + esc(t(lab)) + '</label><input class="in" id="' + id + '" dir="auto" value="' + esc(val || '') + '"' + (ed ? '' : ' disabled') + '></div>'; };
  return box((P.k === 's' ? '\u{1F321} ' : '\u{1F4F6} ') + '<span dir="ltr">' + esc(r.did) + '</span> \u00b7 ' + esc(pn),
    '<div style="display:flex;flex-wrap:wrap;gap:8px;margin:0 0 8px">' + cards + '</div>' + iotDashHtml.sigWhy(r)
    + '<div class="hint" style="margin:0 0 8px">' + LB[r.st][0] + ' ' + esc(t(LB[r.st][1])) + ' \u00b7 ' + esc(t('آخر تحديث')) + ': ' + (r.at ? iotDashHtml.age(Date.now() - r.at) + ' (' + fmtDT(r.at) + ')' : '\u2014') + (r.pnm ? ' \u00b7 ' + esc(t('الاسم على المنصة')) + ': <span dir="ltr">' + esc(r.pnm) + '</span>' : '') + '</div>'
    + (P.k === 's' ? '<div class="hint" style="margin:0 0 8px">' + esc(t('الإشارة')) + ': ' + iotDashHtml.sigCell(r) + (r.dist != null ? ' \u00b7 ' + esc(t('المسافة على الخريطة')) + ': ' + nm(r.dist) + ' ' + esc(t('م')) : '') + (v.snr == null ? ' \u00b7 ' + esc(t('الـSNR مش بيوصل من المنصة حاليًا')) : '') + '</div>' + iotDashHtml.legend() : '')
    + fld('iotdSer', 'السيريال', m.serial) + fld('iotdMod', 'الطراز', m.model) + (P.k === 's' ? fld('iotdRoom', 'الغرفة', m.room) : '') + fld('iotdTag', 'العلامة على الجهاز', m.tag) + fld('iotdNote', 'ملاحظة', m.note)
    + '<div class="actions" style="margin-top:8px">' + (ed ? btn('' + t('احفظ'), 'btn-primary', ' data-iotd="save:' + esc(P.camp) + ':' + P.k + ':' + r.i + '"') : '<span class="hint">' + esc(t('تعديل الحساسات للمهندس فما فوق والمشرف')) + '</span>')
    + ' ' + btn('\u2190 ' + t('المجمع'), 'btn-quiet', ' data-iotd="pop:camp:' + esc(P.camp) + '"') + '</div>');
};
iotDashHtml.rows = function(){
  var U = (IOT.live && IOT.live.v && IOT.live.v.units) || {}, now = Date.now(), out = [];
  iotCampIds().forEach(function(id){ var c = iotOf(id); if (!c) return; var x = siteFind(id), pn = x ? (x.name || id) : id, zn = x && typeof taxOf === 'function' ? (taxOf(x).g || x.zone || '') : ((x && x.zone) || '');
    var add = function(kind, did, m, ix){ var ser = String((m && m.serial) || '').trim(), L = ser ? U[ser.toLowerCase()] : null, at = L && L.t ? +L.t : 0;
      out.push({ camp:id, pn:String(pn), zone:zn, i:ix, did:did, kind:kind, ser:ser, room:(m && m.room) || '', pnm:L ? String(L.nm || '') : '', at:at, v:L ? (L.v || {}) : null,
        st:!ser ? 'nos' : !L ? 'nof' : !at ? 'nor' : now - at < 1200000 ? 'ok' : now - at < 7200000 ? 'late' : 'off' }); };
    iotAllGw(c).forEach(function(g, j){ add('g', iotGid(id, c, j), (c.gm || [])[j] || {}, j); });
    (c.sensors || []).forEach(function(q2, i){ add('s', iotSid(id, c, i), (c.sm || [])[i] || {}, i);
      var r0 = out[out.length - 1], gws = iotAllGw(c); r0.dist = gws.length ? Math.round(Math.min.apply(null, gws.map(function(g){ return iotM(g, q2); }))) : null; });
  });
  return out;
};
iotDashHtml.age = function(ms){ var m = Math.max(1, Math.round(ms / 60000)); return m < 60 ? t('منذ') + ' ' + nm(m) + ' ' + t('د') : m < 2880 ? t('منذ') + ' ' + nm(Math.round(m / 60)) + ' ' + t('ساعة') : t('منذ') + ' ' + nm(Math.round(m / 1440)) + ' ' + t('يوم'); };
iotDashHtml.act = function(a){
  var F = iotDashHtml.F || (iotDashHtml.F = { tab:'camps', st:'all', zone:'all', q:'', n:100, sort:'old', pop:null }), k = a.split(':')[0], v = a.slice(k.length + 1);
  if (k === 'keep') return;
  if (k === 'view'){ F.view = v; }
  else if (k === 'sig'){ F.view = 'list'; F.tab = 's'; F.st = 'sig:' + v; F.n = 100; }
  else if (k === 'bat'){ F.view = 'list'; F.tab = 's'; F.st = 'bat:' + v; F.n = 100; }
  else if (k === 'g'){ F.view = 'list'; F.tab = 'g'; F.st = v === 'off' ? 'offlate' : v; F.n = 100; }
  else if (k === 'tab'){ F.tab = v; F.st = 'all'; F.n = 100; F.q = ''; } else if (k === 'st'){ F.st = v; F.n = 100; if (F.view === 'dash') F.view = 'list'; } else if (k === 'zone'){ F.zone = v; F.n = 100; } else if (k === 'sort') F.sort = v;
  else if (k === 'q'){ F.q = v; F.n = 100; } else if (k === 'more') F.n += 100;
  if (k === 'st' && F.tab === 'camps' && v !== 'all' && !/^(bad|part|ok|nos)$/.test(v)) F.tab = 's';
  else if (k === 'close') F.pop = null;
  else if (k === 'pop'){ var p = v.split(':'); F.pop = p[0] === 'camp' ? { t:'camp', camp:p.slice(1).join(':') } : { t:'dev', camp:p.slice(1, p.length - 2).join(':'), k:p[p.length - 2], i:+p[p.length - 1] }; }
  else if (k === 'save'){ iotDashHtml.save(v); return; }
  else if (k === 'refresh'){ liveIotLoad(true); toast(t('بيتحدّث…')); }
  else if (k === 'xlsx'){
    var X = iotDashHtml.xls();
    if (typeof mtXlsx === 'function') mtXlsx('تحديث الحساسات', X.head, X.rows);
    return;
  }
  render(1);
};

iotDashHtml.xls = function(){
  var lab = { ok:'محدّث', late:'متأخر', off:'منقطع', nor:'على المنصة بلا قراءة', nof:'السيريال مش على المنصة', nos:'بلا سيريال' };
  var gr = { g:'كويسة', y:'على الحافة', r:'ضعيفة' }, fl = { cw:'قريب وضعيف', fs:'بعيد وقوي' }, val = function(x){ return x != null ? x : ''; };
  return { head:['النقطة', 'رقم المجمع', 'المنطقة', 'رقم الجهاز', 'النوع', 'الغرفة', 'السيريال', 'الاسم على المنصة', 'آخر تحديث', 'درجة الحرارة', 'الرطوبة', 'البطارية', 'بطارية خارجية', 'بطارية داخلية',
      'قوة الإشارة RSSI (dBm)', 'جودة الإشارة', 'نسبة الإشارة للتشويش SNR (dB)', 'المسافة على الخريطة (م)', 'الإشارة المتوقعة (dBm)', 'الفرق عن المتوقع (dB)', 'ملاحظة الإشارة', 'الحالة'],
    rows:(function(){ var R0 = iotDashHtml.rows(); iotDashHtml.fit(R0); return R0; })().map(function(r){ var w = r.v || {}, G = iotDashHtml.sig(r);
      return [r.pn, r.camp, r.zone, r.did, t(r.kind === 's' ? 'حساس' : 'جيت واي'), r.room, r.ser, r.pnm, r.at ? fmtDT(r.at) : '', val(w.temp), val(w.hum), val(w.bat), val(w.ext_bat), val(w.int_bat),
        val(w.rssi), G.rs ? t(gr[G.rs]) : '', val(w.snr), r.kind === 's' ? val(r.dist) : '', G.gap != null ? w.rssi - G.gap : '', val(G.gap), [G.flag ? t(fl[G.flag]) : '', G.wx ? t('أضعف من المتوقع') : ''].filter(Boolean).join(' \u00b7 '), t(lab[r.st])]; }) };
};

iotDashHtml.save = function(v){
  if (!mayIot()){ toast(t('تعديل الحساسات للمهندس فما فوق والمشرف')); return; }
  var p = v.split(':'), i = +p[p.length - 1], kd = p[p.length - 2], id = p.slice(0, p.length - 2).join(':'), c = iotOf(id);
  if (!c){ toast(t('لا خطّة حساساتٍ لهذا المجمع')); return; }
  var cp = function(q){ return [+q[0], +q[1]]; };
  var E = { id:id, gw:cp(c.gw), gws:(c.gws || []).map(cp), sensors:c.sensors.map(cp), sm:c.sensors.map(function(_, n){ return Object.assign({ id:iotSid(id, c, n), status:'مخطط' }, (c.sm || [])[n] || {}); }),
    gm:[c.gw].concat(c.gws || []).map(function(_, n){ return Object.assign({ id:iotGid(id, c, n), status:'مخطط' }, (c.gm || [])[n] || {}); }) };
  var m = kd === 's' ? E.sm[i] : E.gm[i]; if (!m){ toast(t('الجهاز مش موجود')); return; }
  var g = function(x){ var el = document.getElementById(x); return el ? String(el.value || '').trim() : null; };
  [['iotdSer', 'serial'], ['iotdMod', 'model'], ['iotdRoom', 'room'], ['iotdTag', 'tag'], ['iotdNote', 'note']].forEach(function(f){ var val = g(f[0]); if (val !== null) m[f[1]] = val; });
  if (typeof iotPersist !== 'function'){ toast(t('لحظة — باقي التطبيق لسه بيتحمّل، جرّب تاني')); return; }
  iotPersist(E);
  logEvent('تعديل جهازٍ من «الحساسات والجيت واي» — ' + (m.id || id) + (m.serial ? ' \u00b7 ' + m.serial : ''), id);
  toast(t('اتحفظ')); render(1);
};

PAGE.iotdash = { m:'الميدان', t:'الحساسات والجيت واي', l:'كل جهاز: محدَّث أم لا، باسم النقطة والسيريال.', body:function(){ return iotDashHtml(); } };

integDarbeelHtml.test = function(){
  var R = integDarbeelHtml.R = { busy:true }; render(1);
  var one = function(url, bearer){
    var h = {}; if (bearer && EXT.tok) h.Authorization = 'Bearer ' + EXT.tok;
    return fetch(url, { headers:h, credentials:'omit' }).then(function(r){ return { ok:r.ok, st:r.status }; }, function(e){ return { ok:false, st:0, err:String((e && e.name) || 'TypeError').slice(0, 20) }; });
  };
  var tk = typeof extTokLoad === 'function' ? extTokLoad() : Promise.resolve();
  Promise.resolve(tk).then(function(){ return Promise.all([one(PV.EXT_STREAM, false), one(PV.EXT_API + '/tents?page=1&perPage=1', true)]); })
    .then(function(x){ R.a = x[0]; R.b = x[1]; R.busy = false; R.at = Date.now(); render(1); }, function(){ R.busy = false; render(1); });
};

iotDashHtml.fit = function(R){
  var P = [], far = 0, o = { n:0, ok:false, far:0, P:P };
  (R || iotDashHtml.rows()).forEach(function(r){ if (r.kind !== 's') return; if (r.dist != null && r.dist > far) far = r.dist;
    var v = r.v || {}; if (v.rssi != null && isFinite(+v.rssi) && r.dist != null && r.dist >= 1) P.push({ x:Math.log10(r.dist), y:+v.rssi, d:r.dist, r:r }); });
  var n = o.n = P.length; o.far = far; iotDashHtml.fit.c = o; if (!n) return o;
  var mx = 0, my = 0, lo = Infinity, hi = 0, wk = 0; P.forEach(function(p){ mx += p.x; my += p.y; lo = Math.min(lo, p.d); hi = Math.max(hi, p.d); if (p.y < P[wk].y) wk = P.indexOf(p); });
  mx /= n; my /= n; o.mean = my; o.weak = P[wk].y; o.lo = lo; o.hi = hi;
  var sxx = 0, sxy = 0; P.forEach(function(p){ sxx += (p.x - mx) * (p.x - mx); sxy += (p.x - mx) * (p.y - my); });
  if (n < 8 || hi < lo * 2 || !(sxx > 0)) return o;
  var b = sxy / sxx, a = my - b * mx, ss = 0; if (!(b < 0)) return o;
  P.forEach(function(p){ var e = p.y - (a + b * p.x); ss += e * e; });
  o.a = a; o.b = b; o.s = Math.sqrt(ss / (n - 2)); o.ok = true;
  return o;
};

iotDashHtml.gap = function(r){
  var C = iotDashHtml.fit.c, v = r.v || {};
  if (!C || !C.ok || r.kind !== 's' || v.rssi == null || r.dist == null || r.dist < 1) return null;
  return Math.round(+v.rssi - (C.a + C.b * Math.log10(r.dist)));
};
iotDashHtml.gapCell = function(r){
  var g = iotDashHtml.gap(r); if (g == null) return '—';
  return (g <= -8 ? '\u{1F4C9} ' : '') + '<span dir="ltr"' + (g <= -8 ? ' style="color:#EF4444;font-weight:700"' : '') + '>' + (g > 0 ? '+' : '') + g + ' dB</span>';
};
iotDashHtml.curveCard = function(C){
  if (!C || !C.n) return '';
  var tile = function(l, v, more){ return '<div class="kk-zl" style="margin:3px 0"><span>' + esc(t(l)) + (more || '') + '</span><b class="num"><span dir="ltr">' + v + '</span></b></div>'; };
  var h = '<div class="card" id="iotCurve" style="margin:0 0 10px"><h4 style="margin:2px 0 6px">' + esc(t('الإشارة والمسافة')) + '</h4>'
    + tile('متوسط الإشارة', Math.round(C.mean * 10) / 10 + ' dBm') + tile('أضعف حساس', C.weak + ' dBm') + tile('الهامش لحد الاستقبال', Math.round(C.weak + 137) + ' dB')
    + (C.ok && C.far >= 1 ? tile('المتوقع عند أبعد حساس في الخطة', Math.round(C.a + C.b * Math.log10(C.far)) + ' dBm', ' (' + nm(C.far) + ' ' + esc(t('م')) + ')') : '');
  if (!C.ok) return h + '<p class="hint" style="margin:6px 0 0">' + esc(t('المنحنى يظهر لما ٨ حساسات على الأقل يبعتوا إشارتهم من مسافات مختلفة')) + '</p></div>';
  var W = 320, H = 150, L = 34, B = 20, x1 = Math.max(C.hi * 1.1, 10), y0 = Math.floor((Math.min(C.weak, C.a + C.b * Math.log10(x1)) - 4) / 5) * 5, y1 = Math.ceil((Math.max.apply(null, C.P.map(function(p){ return p.y; })) + 4) / 5) * 5;
  var X = function(d){ return L + (W - L - 6) * d / x1; }, Y = function(v){ return 6 + (H - B - 6) * (y1 - v) / (y1 - y0); }, line = [], k;
  for (k = 0; k <= 24; k++){ var d = Math.max(1, C.lo * 0.8) + (x1 - Math.max(1, C.lo * 0.8)) * k / 24; line.push(X(d).toFixed(1) + ',' + Y(C.a + C.b * Math.log10(d)).toFixed(1)); }
  var tx = function(x, y, s, an){ return '<text x="' + x + '" y="' + y + '" font-size="9" fill="currentColor" opacity=".7" text-anchor="' + an + '">' + s + '</text>'; };
  return h + '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(t('الإشارة والمسافة')) + '" style="width:100%;max-width:520px;height:auto;margin:6px 0 0;direction:ltr">'
    + '<line x1="' + L + '" y1="' + (H - B) + '" x2="' + (W - 6) + '" y2="' + (H - B) + '" stroke="currentColor" opacity=".3"/><line x1="' + L + '" y1="6" x2="' + L + '" y2="' + (H - B) + '" stroke="currentColor" opacity=".3"/>'
    + tx(L - 4, Y(y1) + 6, y1, 'end') + tx(L - 4, Y(y0), y0, 'end') + tx(L, H - 6, '0', 'middle') + tx(W - 6, H - 6, Math.round(x1) + ' m', 'end') + tx(L + 4, 14, 'dBm', 'start')
    + '<polyline points="' + line.join(' ') + '" fill="none" stroke="#38BDF8" stroke-width="1.5"/>'
    + C.P.map(function(p){ var w = Math.round(p.y - (C.a + C.b * p.x)) <= -8;    return '<circle cx="' + X(p.d).toFixed(1) + '" cy="' + Y(p.y).toFixed(1) + '" r="3" fill="' + (w ? '#EF4444' : '#22C55E') + '"/>'; }).join('') + '</svg>'
    + '<p class="hint" style="margin:4px 0 0">' + (C.n < 50 ? '<b>' + esc(t('مبدئي')) + '</b> · ' : '') + esc(t('من')) + ' ' + nm(C.n) + ' ' + esc(t('حساس')) + ' · ' + esc(t('التبعثر حوالين المنحنى')) + ' ±' + nm(Math.round(C.s * 10) / 10) + ' dB — '
    + esc(t('عشان كده الإشارة ما تتحوّلش لمتر، بس بتبيّن الحساس الأضعف من اللي على نفس مسافته')) + '</p></div>';
};
iotDashHtml.sig = function(r){
  var v = r.v || {}, g = function(x, a, b){ return x == null ? '' : x >= a ? 'g' : x >= b ? 'y' : 'r'; };
  var rs = g(v.rssi, -115, -125), sn = g(v.snr, 0, -15);
  var flag = r.kind === 's' && r.dist != null && v.rssi != null ? (r.dist <= 50 && rs !== 'g' ? 'cw' : r.dist > 150 && rs === 'g' ? 'fs' : '') : '';
  var gap = iotDashHtml.gap(r);
  return { rs:rs, sn:sn, flag:flag, gap:gap, wx:gap != null && gap <= -8 };
};
iotDashHtml.dot = function(c){ return c ? '<span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:' + ({ g:'#22C55E', y:'#EAB308', r:'#EF4444' })[c] + ';vertical-align:middle"></span> ' : ''; };
iotDashHtml.sigCell = function(r){
  var v = r.v || {}, S = iotDashHtml.sig(r); if (v.rssi == null && v.snr == null) return '\u2014';
  return (v.rssi != null ? iotDashHtml.bars(v, r.dist) : '')    + (v.snr != null ? ' \u00b7 ' + iotDashHtml.dot(S.sn) + '<span dir="ltr">SNR ' + nm(v.snr) + ' dB</span>' : '')
    + (S.flag === 'cw' ? ' <b style="color:#EF4444">\u26A0\uFE0F ' + esc(t('قريب وضعيف')) + '</b>' : S.flag === 'fs' ? ' <span class="hint" style="margin:0">\u2139\uFE0F ' + esc(t('بعيد وقوي')) + '</span>' : '');
};
iotDashHtml.legend = function(){
  return '<p class="hint" style="margin:0 0 6px">\u{1F4CF} <b>' + esc(t('المسافة على الخريطة')) + '</b>: ' + esc(t('من مكان الحساس لأقرب جيت واي في خطة المجمع — محسوبة من الأماكن على الخريطة، مش من قوة الإشارة')) + '</p>'
    + '<details style="margin:0 0 8px"><summary class="hint" style="cursor:pointer">\u2139\uFE0F ' + esc(t('معنى ألوان الإشارة (لورا SF12)')) + '</summary><div class="hint" style="margin:6px 0 0;line-height:1.8">'
    + '<b>RSSI</b> ' + esc(t('قوة الإشارة اللي الجيت واي استقبل بيها الحساس (dBm) — كل ما الرقم أقرب للصفر كل ما الإشارة أقوى')) + ':<br>'
    + iotDashHtml.dot('g') + esc(t('أخضر: من ‎-115 وأعلى — إشارة كويسة')) + '<br>' + iotDashHtml.dot('y') + esc(t('أصفر: من ‎-115 لـ‎-125 — شغّال بس الهامش بيقل')) + '<br>' + iotDashHtml.dot('r') + esc(t('أحمر: أقل من ‎-125 — قريب من حد الاستقبال في SF12 (‎-137)، ممكن رسائل تضيع')) + '<br>'
    + '<b>SNR</b> ' + esc(t('الإشارة أعلى من التشويش بكام (dB) — لو موجب الإشارة أعلى من التشويش، ولورا في SF12 بتفك لحد ‎-20')) + ':<br>'
    + iotDashHtml.dot('g') + esc(t('أخضر: صفر وأعلى')) + ' \u00b7 ' + iotDashHtml.dot('y') + esc(t('أصفر: من ‎-15 لصفر')) + ' \u00b7 ' + iotDashHtml.dot('r') + esc(t('أحمر: أقل من ‎-15')) + '<br>'
    + esc(t('RSSI كويس مع SNR وحش = تشويش في المكان (أبراج اتصالات مثلًا) مش بُعد. والـSNR مش بيوصل من منصة التتبع حاليًا — هيظهر أول ما يوصل.')) + '<br>'
    + '\u26A0\uFE0F <b>' + esc(t('قريب وضعيف')) + '</b>: ' + esc(t('على بعد ٥٠ متر أو أقل من الجيت واي وإشارته صفرا أو حمرا — غالبًا جوه معدن أو ورا جهاز أو مش في مكانه المخطط')) + '<br>'
    + '\u{1F4C9} <b>' + esc(t('أضعف من المتوقع')) + '</b>: ' + esc(t('إشارته أضعف من متوسط الحساسات اللي على نفس مسافته بـ٨ ديسيبل أو أكتر — غالبًا عائق أو تثبيت أو مكانه على الخريطة مش مكانه الفعلي')) + '<br>'
    + '\u2139\uFE0F <b>' + esc(t('بعيد وقوي')) + '</b>: ' + esc(t('أبعد من ١٥٠ متر وإشارته خضرا — يعني حد الـ١٥٠ متر ممكن يتوسّع هناك')) + '<br>'
    + '<span style="opacity:.8">' + esc(t('المراجع: أسئلة لورا الشائعة عند Semtech، ومنتدى The Things Network')) + '</span></div></details>';
};

iotDashHtml.bars = function(v, dist){
  v = v || {}; var G = iotDashHtml.sig({ kind:'s', v:v, dist:dist }), n = G.rs === 'g' ? 3 : G.rs === 'y' ? 2 : G.rs === 'r' ? 1 : 0;
  var col = ({ g:'#22C55E', y:'#EAB308', r:'#EF4444' })[G.rs] || '';
  var tip = t('جودة إشارة الحساس') + ': ' + (n ? t(n === 3 ? 'كويسة' : n === 2 ? 'على الحافة' : 'ضعيفة') + ' \u00b7 ' + nm(v.rssi) + ' dBm' : t('لا قراءة'))
    + (dist != null ? ' \u00b7 ' + t('المسافة على الخريطة') + ': ' + nm(dist) + ' ' + t('م') : '') + (G.flag === 'cw' ? ' \u00b7 ' + t('قريب وضعيف') : '');
  var bar = function(k, h){ return '<span style="display:inline-block;width:4px;height:' + h + 'px;margin-inline-end:2px;border-radius:1px;background:' + (k <= n ? col : 'rgba(148,163,184,.35)') + '"></span>'; };
  return '<span dir="ltr" title="' + esc(tip) + '" aria-label="' + esc(tip) + '" style="display:inline-flex;align-items:flex-end;height:14px;vertical-align:middle;cursor:help">'
    + (n ? bar(1, 6) + bar(2, 10) + bar(3, 14) : '<span class="hint" style="margin:0">\u2014</span>') + '</span>';
};

iotDashHtml.hcol = { g:'#22C55E', y:'#EAB308', r:'#EF4444', n:'#64748B', w:'' };
iotDashHtml.health = function(r){
  if (r.st === 'off') return 'r';
  if (r.st === 'late') return 'y';
  if (r.st === 'ok'){ var S = iotDashHtml.sig(r); return r.kind === 's' && (S.rs === 'y' || S.rs === 'r') ? 'y' : 'g'; }
  return r.st === 'nos' ? 'w' : 'n';
};
iotDashHtml.healthMap = function(){
  var rows = iotDashHtml.rows(), M = {}, rank = { r:4, y:3, g:2, n:1, w:0 };
  rows.forEach(function(r){ var h = iotDashHtml.health(r), C = M[r.camp] || (M[r.camp] = { h:'w', d:{}, n:{ g:0, y:0, r:0, n:0, w:0 } });
    C.d[r.kind + ':' + r.i] = h; C.n[h]++; if (rank[h] > rank[C.h]) C.h = h; });
  return M;
};
iotDashHtml.alertsOf = function(rows){
  var now = Date.now(), byC = {}, out = [];
  rows.forEach(function(r){ if (r.kind === 's' && r.at) (byC[r.camp] = byC[r.camp] || []).push(r); });
  var gwDown = {};
  Object.keys(byC).forEach(function(k){ var L2 = byC[k]; if (L2.length < 2) return;
    var ats = L2.map(function(r){ return r.at; }), mx = Math.max.apply(null, ats), mn = Math.min.apply(null, ats);
    if (now - mx > 3600000 && mx - mn <= 1800000){ gwDown[k] = 1; out.push({ k:'gw', camp:k, pn:L2[0].pn, at:mx, key:'gw:' + k + ':' + Math.round(mx / 60000) }); } });
  rows.forEach(function(r){
    if (r.kind === 's' && r.st === 'off' && !gwDown[r.camp]) out.push({ k:'off', camp:r.camp, pn:r.pn, did:r.did, i:r.i, at:r.at, key:'off:' + r.camp + ':' + r.i + ':' + Math.round(r.at / 3600000) });
    var b = r.v && r.v.bat; if (r.kind === 's' && b != null && b <= 20) out.push({ k:'bat', camp:r.camp, pn:r.pn, did:r.did, i:r.i, b:b, key:'bat:' + r.camp + ':' + r.i + ':' + new Date().toISOString().slice(0, 10) });
  });
  return out;
};
iotDashHtml.alertLine = function(a){
  return a.k === 'gw' ? '' + t('الجيت واي واقف غالبًا') + ' \u2014 ' + a.pn + ' \u00b7 ' + t('كل الحساسات وقفت') + ' ' + iotDashHtml.age(Date.now() - a.at)
    : a.k === 'off' ? '' + t('حساس منقطع') + ' \u2014 ' + a.pn + ' \u00b7 ' + a.did + ' \u00b7 ' + iotDashHtml.age(Date.now() - a.at)
    : '' + t('بطارية ضعيفة') + ' \u2014 ' + a.pn + ' \u00b7 ' + a.did + ' \u00b7 ' + nm(a.b);
};
iotDashHtml.alertsCheck = function(){
  if (typeof mayIot !== 'function' || !mayIot() || typeof notifPush !== 'function') return;
  var eff = typeof effRole === 'function' ? effRole(ROLE) : ROLE; if (eff !== 'admin' && eff !== 'engineer') return;
  var A = iotDashHtml.alertsOf(iotDashHtml.rows()), seen = {}, now = Date.now();
  try { seen = JSON.parse(localStorage.getItem('drb14.iotAl') || '{}') || {}; } catch (e){ seen = {}; }
  Object.keys(seen).forEach(function(k){ if (now - seen[k] > 3 * 86400000) delete seen[k]; });
  var fresh = A.filter(function(a){ return !seen[a.key]; });
  fresh.forEach(function(a){ seen[a.key] = now; });
  try { localStorage.setItem('drb14.iotAl', JSON.stringify(seen)); } catch (e2){ LS_ERR = e2; }
  if (!fresh.length) return;
  if (fresh.length <= 3) fresh.forEach(function(a){ notifPush(t('الحساسات'), iotDashHtml.alertLine(a), { lv:'مهم' }); });
  else notifPush(t('الحساسات'), nm(fresh.length) + ' ' + t('تنبيه جديد في الحساسات — افتح «الحساسات والجيت واي»'), { lv:'مهم' });
};
iotDashHtml.alertsHtml = function(all){
  var A = iotDashHtml.alertsOf(all); if (!A.length) return '';
  var n = { gw:0, off:0, bat:0 }; A.forEach(function(a){ n[a.k]++; });
  return '<details style="margin:0 0 10px;border:1px solid rgba(239,68,68,.45);border-radius:10px;padding:6px 10px"><summary style="cursor:pointer"><b>' + esc(t('التنبيهات')) + '</b> \u00b7 '
    + (n.gw ? '\u{1F534} ' + nm(n.gw) + ' ' + esc(t('جيت واي')) + ' ' : '') + (n.off ? '\u{1F534} ' + nm(n.off) + ' ' + esc(t('منقطع')) + ' ' : '') + (n.bat ? '\u{1FAAB} ' + nm(n.bat) + ' ' + esc(t('بطارية')) : '') + '</summary>'
    + A.slice(0, 60).map(function(a){ return '<div style="margin:4px 0;cursor:pointer" data-iotd="pop:camp:' + esc(a.camp) + '">' + esc(iotDashHtml.alertLine(a)) + '</div>'; }).join('') + (A.length > 60 ? '<div class="hint">\u2026 ' + nm(A.length - 60) + '</div>' : '') + '</details>';
};
iotDashHtml.accept = function(m){
  var ser = String((m && m.serial) || '').trim(); if (!ser) return { ok:false, why:t('اكتب سيريال الحساس الأول — من غيره ما نقدرش نشوف قراءته') };
  var x = typeof liveIotOf === 'function' ? liveIotOf(ser) : null;
  if (!x || !x.t) return { ok:false, why:t('لسه ما وصلتش ولا قراءة من الحساس ده — استنى أول قراءة (حوالي ٥ دقايق) وبعدين علّمه مُركّب') };
  if (Date.now() - x.t > 1800000) return { ok:false, why:t('آخر قراءة من الحساس ده أقدم من نص ساعة — اتأكد إنه شغّال') };
  var G = iotDashHtml.sig({ kind:'s', v:x.v || {} }); if (G.rs === 'r') return { ok:false, why:t('إشارة الحساس حمرا — قرّبه من الجيت واي أو شيل العائق قبل ما تعلّمه مُركّب') };
  return { ok:true };
};

iotDashHtml.board = function(rows, camps, F){
  var T0 = Date.now(), S = rows.filter(function(r){ return r.kind === 's'; }), G = rows.filter(function(r){ return r.kind === 'g'; });
  var cnt = function(L, f){ return L.filter(f).length; };
  var st = { ok:0, late:0, off:0, nor:0, nof:0, nos:0 }; rows.forEach(function(r){ st[r.st] = (st[r.st] || 0) + 1; });
  var COL = { ok:'#22C55E', late:'#EAB308', off:'#EF4444', nor:'#94A3B8', nof:'#64748B', nos:'rgba(148,163,184,.35)' };
  var tile = function(n, lab, sub, col, go, big){ return '<div role="button" tabindex="0" data-iotd="' + esc(go) + '" style="flex:1 1 ' + (big ? '200px' : '150px') + ';min-width:' + (big ? 200 : 150) + 'px;background:var(--surface-2);border-radius:14px;padding:12px;cursor:pointer;border-inline-start:4px solid ' + col + '">'
    + '<div class="num" style="font-size:' + (big ? 30 : 24) + 'px;font-weight:800;line-height:1.1">' + nm(n) + '</div><div style="font-size:13px">' + esc(t(lab)) + '</div>' + (sub ? '<div class="hint" style="margin:2px 0 0;font-size:12px">' + sub + '</div>' : '') + '</div>'; };
  var bar = function(parts, h){ var tot = parts.reduce(function(a, p){ return a + p.n; }, 0) || 1;
    return '<div style="display:flex;height:' + (h || 14) + 'px;border-radius:8px;overflow:hidden;background:rgba(148,163,184,.15)">' + parts.filter(function(p){ return p.n; }).map(function(p){ return '<i title="' + esc(t(p.l)) + ' ' + nm(p.n) + '" style="display:block;width:' + (p.n / tot * 100).toFixed(2) + '%;background:' + p.c + '"></i>'; }).join('') + '</div>'; };
  var sec = function(title, inner){ return '<div class="hint" style="margin:14px 0 6px;font-size:14px;font-weight:700">' + esc(t(title)) + '</div>' + inner; };
  var L = iotDashHtml.LAB;

  var health = '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:stretch">'
    + tile(rows.length, 'كل الأجهزة', nm(S.length) + ' ' + esc(t('حساس')) + ' \u00b7 ' + nm(G.length) + ' ' + esc(t('جيت واي')), 'var(--acc,#2E86DE)', 'st:all', true)
    + ['ok', 'late', 'off', 'nor', 'nof', 'nos'].map(function(k){ return tile(st[k] || 0, L[k][1], L[k][0], COL[k], 'st:' + k); }).join('') + '</div>'
    + '<div style="margin:8px 0 0">' + bar(['ok', 'late', 'off', 'nor', 'nof', 'nos'].map(function(k){ return { n:st[k] || 0, l:L[k][1], c:COL[k] }; }), 16) + '</div>';

  var Z = {}; rows.forEach(function(r){ var z = r.zone || '\u2014', o = Z[z] = Z[z] || { n:0, ok:0, late:0, off:0, nor:0, nof:0, nos:0, camps:{} }; o.n++; o[r.st] = (o[r.st] || 0) + 1; o.camps[r.camp] = 1; });
  var zones = Object.keys(Z).sort(function(a, b){ return Z[b].n - Z[a].n; });
  var byZone = zones.length ? '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:8px">' + zones.map(function(z){ var o = Z[z];
      return '<div role="button" tabindex="0" data-iotd="zone:' + esc(z === '\u2014' ? '' : z) + '" style="background:var(--surface-2);border-radius:14px;padding:12px;cursor:pointer"><div style="display:flex;justify-content:space-between;align-items:baseline"><b>' + esc(t(z)) + '</b><span class="hint num" style="margin:0">' + nm(Object.keys(o.camps).length) + ' ' + esc(t('مجمع')) + ' \u00b7 ' + nm(o.n) + ' ' + esc(t('جهاز')) + '</span></div>'
        + '<div style="margin:6px 0 4px">' + bar(['ok', 'late', 'off', 'nor', 'nof', 'nos'].map(function(k){ return { n:o[k] || 0, l:L[k][1], c:COL[k] }; }), 10) + '</div>'
        + '<div class="hint" style="margin:0;font-size:12px">\u{1F7E2} ' + nm(o.ok || 0) + ' \u00b7 \u{1F7E1} ' + nm(o.late || 0) + ' \u00b7 \u{1F534} ' + nm(o.off || 0) + ' \u00b7 \u25FB ' + nm(o.nos || 0) + '</div></div>'; }).join('') + '</div>' : '';

  var sg = { g:0, y:0, r:0 }, withSig = 0; S.forEach(function(r){ if (r.v && r.v.rssi != null){ withSig++; var q = iotDashHtml.sig(r); if (q.rs) sg[q.rs]++; } });
  var bt = { hi:0, mid:0, low:0 }, withBat = 0; S.forEach(function(r){ var b = r.v && r.v.bat; if (b != null){ withBat++; if (b >= 50) bt.hi++; else if (b > 20) bt.mid++; else bt.low++; } });
  var signal = withSig ? '<div style="display:flex;flex-wrap:wrap;gap:8px">' + tile(sg.g, 'إشارة كويسة', '' + esc(t('أخضر')), '#22C55E', 'sig:g') + tile(sg.y, 'على الحافة', '' + esc(t('أصفر')), '#EAB308', 'sig:y') + tile(sg.r, 'إشارة ضعيفة', '' + esc(t('أحمر')), '#EF4444', 'sig:r') + '</div>'
      + '<div style="margin:8px 0 0">' + bar([{ n:sg.g, l:'كويسة', c:'#22C55E' }, { n:sg.y, l:'على الحافة', c:'#EAB308' }, { n:sg.r, l:'ضعيفة', c:'#EF4444' }]) + '</div><p class="hint" style="margin:6px 0 0">' + esc(t('من')) + ' ' + nm(withSig) + ' ' + esc(t('حساس ليه قراءة إشارة — ألوان لورا SF12')) + '</p>'
    : '<p class="hint">' + esc(t('لسه مفيش قراءات إشارة — بتظهر أول ما الحساسات تبعت')) + '</p>';
  var battery = withBat ? '<div style="display:flex;flex-wrap:wrap;gap:8px">' + tile(bt.hi, 'بطارية ٥٠٪ فأكثر', '', '#22C55E', 'bat:hi') + tile(bt.mid, 'بطارية ٢٠–٥٠٪', '', '#EAB308', 'bat:mid') + tile(bt.low, 'بطارية ٢٠٪ أو أقل', '' + esc(t('تنبيه')), '#EF4444', 'bat:low') + '</div>'
      + '<div style="margin:8px 0 0">' + bar([{ n:bt.hi, l:'٥٠٪+', c:'#22C55E' }, { n:bt.mid, l:'٢٠–٥٠٪', c:'#EAB308' }, { n:bt.low, l:'≤٢٠٪', c:'#EF4444' }]) + '</div>'
    : '<p class="hint">' + esc(t('لسه مفيش قراءات بطارية')) + '</p>';

  var gOff = cnt(G, function(r){ return r.st === 'off' || r.st === 'late'; }), gOk = cnt(G, function(r){ return r.st === 'ok'; }), gNos = cnt(G, function(r){ return r.st === 'nos'; });
  var gExt = G.filter(function(r){ return r.v && r.v.ext_bat != null; }), gLowExt = cnt(gExt, function(r){ return +r.v.ext_bat < 11.5; });
  var gw = '<div style="display:flex;flex-wrap:wrap;gap:8px">' + tile(gOk, 'جيت واي محدّث', '', '#22C55E', 'g:ok') + tile(gOff, 'جيت واي متأخر أو منقطع', esc(t('كل حساسات مجمعه هتقف معاه')), '#EF4444', 'g:off') + tile(gNos, 'جيت واي بلا سيريال', '', 'rgba(148,163,184,.6)', 'g:nos')
    + (gExt.length ? tile(gLowExt, 'بطارية خارجية ضعيفة', esc(t('أقل من ١١٫٥ فولت')) + ' \u00b7 ' + esc(t('من')) + ' ' + nm(gExt.length), '#F59E0B', 'g:lowext') : '') + '</div>';

  var worst = camps.filter(function(c){ return c.bad; }).sort(function(a, b){ return b.bad - a.bad; }).slice(0, 8);
  var worstHtml = worst.length ? '<div style="display:flex;flex-wrap:wrap;gap:6px">' + worst.map(function(c){ return btn('\u26A0\uFE0F ' + c.pn + ' \u00b7 ' + nm(c.bad), 'btn-quiet btn-sm', ' data-iotd="pop:camp:' + esc(c.id) + '"'); }).join('') + '</div>'
    : '<p class="hint" style="margin:0">' + esc(t('مفيش مجمع محتاج تدخّل دلوقتي')) + '</p>';
  var ms = Date.now() - T0;
  return health + sec('حسب المنطقة', byZone) + sec('إشارة الحساسات', signal) + sec('بطارية الحساسات', battery) + sec('الجيت واي', gw) + sec('أكتر المجمعات المحتاجة تدخّل', worstHtml)
    + '<p class="hint" style="margin:10px 0 0;font-size:12px">' + esc(t('اضغط أي مربع يفتح قايمته')) + ' \u00b7 ' + nm(ms) + ' ' + esc(t('مللي ثانية')) + '</p>';
};
