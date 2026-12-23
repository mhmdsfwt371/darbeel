/* Questions in the app's own dialog instead of the browser's: same call, same answer. The first call shows the dialog and reads as "no"; the answer replays the press that asked, and this time the call returns it. */
(function(){
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  var last = null, ans = {}, open = null;
  var sig = function(el){
    if (!el || el === document.body || el.nodeType !== 1) return '';
    if (el.id) return '#' + CSS.escape(el.id);
    var a = Array.prototype.filter.call(el.attributes, function(x){ return /^data-/.test(x.name); });
    return a.length ? el.tagName.toLowerCase() + a.map(function(x){ return '[' + x.name + '="' + String(x.value).replace(/["\\]/g, '\\$&') + '"]'; }).join('') : '';
  };
  ['click', 'change'].forEach(function(ty){
    window.addEventListener(ty, function(e){
      if (open && e.target.closest && e.target.closest('#askBox')) return;
      if (!e.isTrusted && !(PV.ASK_ANY)) return;
      var el = e.target; while (el && !sig(el)) el = el.parentElement;
      last = { ty:ty, el:e.target, sig:sig(el), files:e.target && e.target.type === 'file' }; ans = {};
    }, true);
  });
  var replay = function(L){
    var el = document.contains(L.el) ? L.el : (L.sig ? document.querySelector(L.sig) : null); if (!el) return;
    el.dispatchEvent(new (L.ty === 'click' ? MouseEvent : Event)(L.ty, { bubbles:true, cancelable:true }));
  };
  var show = function(kind, msg, def){
    if (open) open.remove();
    var L = last, d = document.createElement('div'); open = d; d.id = 'askBox'; d.setAttribute('role', 'alertdialog'); d.setAttribute('aria-modal', 'true');
    var pass = kind === 'prompt' && /كلمة? مرور|password/i.test(msg), danger = kind === 'confirm' && /حذف|يُمح|مسح|لا رجوع|delete|erase/i.test(msg);
    var p = String(msg).split('\n');
    d.innerHTML = '<div class="ask-card"><h3>' + esc(p[0]) + '</h3>' + (p.length > 1 ? '<p>' + p.slice(1).map(esc).join('<br>') + '</p>' : '')
      + (kind === 'prompt' ? '<input class="ask-in" type="' + (pass ? 'password' : 'text') + '" dir="auto" autocomplete="off">' : '')
      + '<div class="ask-act"><button type="button" class="btn ' + (danger ? 'btn-danger' : 'btn-primary') + '" data-ask="1">' + esc(t(danger ? 'نعم، احذف' : kind === 'prompt' ? 'حفظ' : 'نعم')) + '</button><button type="button" class="btn btn-secondary" data-ask="0">' + esc(t('إلغاء')) + '</button></div></div>';
    document.body.appendChild(d);
    var inp = d.querySelector('input'); if (inp) inp.value = def || '';
    var done = function(ok){
      var v = kind === 'prompt' ? (ok ? inp.value : null) : ok; d.remove(); if (open === d) open = null;
      if (!ok || !L) return; ans[kind + msg] = v; replay(L); };
    d.addEventListener('click', function(e){ e.stopPropagation(); var b = e.target.closest('[data-ask]'); if (b) done(b.getAttribute('data-ask') === '1'); else if (e.target === d) done(false); });
    d.addEventListener('keydown', function(e){ e.stopPropagation(); if (e.key === 'Escape') done(false); else if (e.key === 'Enter' && inp){ e.preventDefault(); done(true); } });
    setTimeout(function(){ (inp || d.querySelector('[data-ask="' + (danger ? 0 : 1) + '"]')).focus(); }, 30);
  };
  var ask = function(kind, msg, def){ msg = String(msg == null ? '' : msg); var k = kind + msg; if (k in ans){ var v = ans[k]; return v; } show(kind, msg, def); return kind === 'confirm' ? false : null; };
  window.confirm = function(m){ return ask('confirm', m); };
  window.prompt = function(m, d){ return ask('prompt', m, d); };
  window.alert = function(m){ toast(String(m)); };
})();

/* A print or preview window that opens inside the page when the browser gives no new one. */
PV.WIN0 = typeof window !== 'undefined' ? window.open : null;
function docView(){
  var old = document.getElementById('docView'); if (old) old.remove();
  var d = document.createElement('div'); d.id = 'docView'; d.setAttribute('role', 'dialog');
  d.innerHTML = '<div class="dv-bar"><button type="button" class="btn btn-primary btn-sm" data-dv="print">' + esc(t('اطبع أو احفظ')) + '</button><button type="button" class="btn btn-secondary btn-sm" data-dv="save">' + esc(t('تنزيل الملف')) + '</button><button type="button" class="btn btn-quiet btn-sm" data-dv="x">' + esc(t('إغلاق')) + '</button></div><iframe title="' + esc(t('معاينة')) + '"></iframe>';
  document.body.appendChild(d);
  var fr = d.querySelector('iframe'), html = '';
  var w = { closed:false, focus:function(){}, close:function(){ d.remove(); }, print:function(){},
    document:{ open:function(){ html = ''; }, write:function(s){ html += s; }, close:function(){ fr.srcdoc = html; } } };
  d.addEventListener('click', function(e){
    var b = e.target.closest('[data-dv]'); if (!b) return; var k = b.getAttribute('data-dv');
    if (k === 'x'){ w.closed = true; d.remove(); }
    else if (k === 'print'){ try { fr.contentWindow.focus(); fr.contentWindow.print(); } catch (x){ softErr('طباعة', x, 'نزّل الملف واطبعه من المتصفح'); } }
    else dl(new Blob([html], { type:'text/html;charset=utf-8' }), 'darbeel-' + dayKey(Date.now()) + '.html');
  });
  return w;
}
if (typeof window !== 'undefined') window.open = function(u, n, o){
  if (u){ try { var a = document.createElement('a'); a.href = u; a.target = '_blank'; a.rel = 'noopener noreferrer'; document.body.appendChild(a); a.click(); a.remove(); } catch (e){ LS_ERR = e; } return null; }
  return docView();
};

/* Inside a host page that saves files itself, hand it the file; everywhere else the browser's own download stays as it is. */
(function(){
  if (typeof window === 'undefined' || typeof URL === 'undefined' || !URL.createObjectURL) return;
  var host = null, blobs = {}, make = URL.createObjectURL.bind(URL);
  try { if (window.claude && typeof window.claude.use === 'function') window.claude.use('downloads').then(function(d){ host = d; }, function(){}); } catch (e){ PV.HOST_ERR = e; }
  if (!window.claude) return;
  URL.createObjectURL = function(b){ var u = make(b); blobs[u] = b; return u; };
  document.addEventListener('click', function(e){
    var a = e.target && e.target.closest ? e.target.closest('a[download]') : null, b = a && blobs[a.href]; if (!b || !host) return;
    e.preventDefault(); host.save({ filename:a.download || 'file', data:b }).catch(function(x){ if (x && x.code !== 'declined') toast(t('تعذّر التصدير')); });
  }, true);
})();
