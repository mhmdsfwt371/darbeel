/* The two field forms: what is needed first, in the order the person does it on site; the rest one tap away; a bar that says what is still missing. */
function fcChips(key, label, opts, req){
  return '<div class="field" data-need="' + key + '"><label>' + esc(t(label)) + (req ? ' <span class="req">*</span>' : '') + '</label><div class="chips">' + opts.filter(Boolean).map(function(o){ var on = FORM[key] === o;
    return '<button type="button" class="chip' + (on ? ' on' : '') + '" aria-pressed="' + on + '" data-fc="' + key + '|' + esc(o) + '">' + esc(t(o)) + '</button>'; }).join('') + '</div></div>';
}
function fmHead(s, extra){
  return '<section class="fm-head"><div><h2>' + esc(hmTitle(s)) + '</h2><p class="hm-sub">' + esc(hmSub(s)) + ' \u00b7 ' + bdi(s.id) + '</p></div>' + (+s.lat ? '<a class="btn btn-quiet btn-sm" target="_blank" rel="noopener" href="' + esc(mapsUrl(s.lat, s.lng, s.id)) + '">' + esc(t('الطريق إليها')) + '</a>' : '') + (extra || '') + '</section>';
}
function fmFold(id, label, body){ return '<details class="xbar" data-fold="' + id + '"' + (PV.HM['fold_' + id] ? ' open' : '') + '><summary>' + esc(t(label)) + '</summary>' + body + '</details>'; }
function svNeed(){
  var s = formSite(), L = [], ph = FORM.photos || {}; if (!s) return L;
  if (FORM.access !== 'تم الوصول'){ if (!FORM.why) L.push(['access', 'سبب عدم المسح']); if (whyOf(FORM.why) && whyOf(FORM.why).photo && !(ph.site && ph.site.data)) L.push(['photos', 'صورة إثبات']); return L; }
  var n = (ph.site ? 0 : 1) + (ph.mount ? 0 : 1); if (n) L.push(['photos', n === 2 ? 'صورتان' : 'صورة']);
  L = L.concat(qNeed(s, 'sv')); if (prjGen()){ if (!(FORM.chals || []).length) L.push(['chals', 'التحديات']); if ((FORM.chals || []).indexOf(chalOther()) > -1 && !String(FORM.chal_note || '').trim()) L.push(['chal_note', 'وصف التحدي']); if (!FORM.fit) L.push(['fit', 'الملاءمة']); return L; }
  if (!FORM.mount) L.push(['mount', 'نوع التركيب']); if (!FORM.power) L.push(['power', 'مصدر الكهرباء']);
  if (locOnly(s)){ if (!locList(FORM.loc).length) L.push(['loc', 'موقع النقطة']); }
  else { if (!(FORM.chals || []).length) L.push(['chals', 'التحديات']); if ((FORM.chals || []).indexOf(chalOther()) > -1 && !String(FORM.chal_note || '').trim()) L.push(['chal_note', 'وصف التحدي']); }
  if (tardHills(s) && FORM.ctype === 'ترددي' && !(Math.floor(+FORM.tbar || 0) > 0)) L.push(['tbar', 'عدد البوابات']);
  if (hrmIs(s)) hrmFormNeed().forEach(function(x){ L.push(['hrm', x]); }); else { if (!cfgN(FORM.wid_m)) L.push(['wid_m', 'العرض']); if (!cfgN(FORM.hgt_m)) L.push(['hgt_m', 'الارتفاع']); }
  if (!FORM.fit) L.push(['fit', 'الملاءمة']); return L;
}
function insNeed(){ var L = [], ph = FORM.photos || {}, bad = insStatusIs(FORM.status, 'متعذّر'); if (!formSite()) return L; if (!FORM.status) L.push(['status', 'الحالة']);
  if (!bad && !Object.keys(FORM.parts || {}).some(function(k){ return cfgN(FORM.parts[k]) > 0; })) L.push(['parts', 'القطع']); var n = (ph.before ? 0 : 1) + (ph.after ? 0 : 1); if (n) L.push(['photos', !ph.before && !ph.after ? 'صورتا قبل وبعد' : ph.before ? 'صورة بعد' : 'صورة قبل']); if (!bad) L = L.concat(qNeed(formSite(), 'ins')); return L; }
function fmBarIn(kind){ var N = kind === 'ins' ? insNeed() : svNeed();
  return '<div class="fm-st">' + (N.length ? '<b>' + esc(t('باقي')) + ' ' + nm(N.length) + '</b><small>' + N.slice(0, 3).map(function(x){ return esc(t(x[1])); }).join(' \u00b7 ') + (N.length > 3 ? ' \u2026' : '') + '</small>' : '<b class="ok">' + esc(t('جاهزة للحفظ')) + '</b>') + '</div>'; }
function formBar(){ var b = document.getElementById('fmBar'); if (!b) return; var k = b.getAttribute('data-k'), st = b.querySelector('.fm-st'), h = fmBarIn(k); if (st && st.outerHTML !== h){ st.outerHTML = h; if (typeof i18nDomPass === 'function') i18nDomPass(); } var p = b.querySelector('.btn-primary'); if (p) p.classList.toggle('wait', (k === 'ins' ? insNeed() : svNeed()).length > 0); }
/* Goes to the first thing still missing. True when something is. */
function fmStop(kind){ var N = kind === 'ins' ? insNeed() : svNeed(); if (!N.length) return false; var el = document.querySelector('#content [data-need~="' + N[0][0] + '"]'); toast(t('أكمِل') + ': ' + N.map(function(x){ return t(x[1]); }).join(' \u00b7 '));
  Array.prototype.forEach.call(document.querySelectorAll('.fm-miss'), function(x){ x.classList.remove('fm-miss'); }); if (el){ var d = el.closest('details'); if (d) d.open = true; el.classList.add('fm-miss'); if (el.scrollIntoView) el.scrollIntoView({ block:'center', behavior:'smooth' }); var i = el.querySelector('input:not([type=file]),textarea'); if (i) try { i.focus({ preventScroll:true }); } catch (e){ LS_ERR = e; } } return true; }
function svFormHtml(s){
  var r = STATE.recs[s.id], done = !!r, fresh = done && r.src === 'newsite' && !r.mount && !r.q, on = FORM.access === 'تم الوصول', last = on && !prjGen() && !FORM.mount && !FORM.wid_m ? svLastMine(s) : null; if (r && r.q && !Object.keys(qAns()).length) FORM.q = Object.assign({}, r.q);
  if (!on && !FORM.why) FORM.why = visitWhy({ access:FORM.access, note:FORM.note }) || '';
  FORM.chals = chalsToCats(FORM.chals, FORM.chal_note || FORM.note);
  var kv = function(k, v){ return v ? '<div><span class="k">' + esc(t(k)) + '</span><span>' + bdi(v) + '</span></div>' : ''; };
  var chal = FORM.chals.some(function(c){ return c && c !== 'لا توجد تحديات'; }), nx = homeNext(s.id, 'visit');
  return '<div class="fm">' + fmHead(s)
    + (fresh ? alertBox('info', 'سُجِّلت الزيارة بإضافة النقطة — أكمل بيانات المسح؛ فلا تُعتمَد قبل استكمالها.') : done && r.review === 'revisit' && r.revisitNote ? '<p class="hm-why">' + esc(r.revisitNote) + '</p>' : done ? alertBox('success', 'هذه النقطة مُسحت، وما تكتبه الآن تصويب باسمك.') : '')
    + (last ? '<div class="hm-bar">' + btn(t('نفس بيانات آخر نقطة') + ' \u00b7 ' + hmTitle(siteOf(last)), 'btn-secondary', ' data-svcopy="' + esc(last.id) + '"') + '</div>' : '')
    + '<section class="card"><div class="card-body"><div class="field" data-need="access"><label>' + esc(t('هل مُسحت؟')) + '</label><div class="chips"><button type="button" class="chip' + (on ? ' on' : '') + '" data-acc="تم الوصول">' + esc(t('نعم')) + '</button>'
    + whyList().filter(function(o){ return !o.off || FORM.why === o.k; }).map(function(o){ return '<button type="button" class="chip' + (!on && FORM.why === o.k ? ' on' : '') + '" data-why="' + o.k + '">' + esc(t(o.n)) + '</button>'; }).join('') + '</div></div>'
    + (on ? '' : '<div class="field"><label>' + esc(t('ملاحظة')) + '</label><textarea rows="2" data-form="note">' + esc(FORM.note) + '</textarea></div>') + '</div></section>'
    + '<div data-need="photos">' + (on ? photoCard(SV_PHOTOS[0], SV_PHOTOS[1]) : photoCard([SV_PHOTOS[0][0], SV_PHOTOS[0][1], whyOf(FORM.why) && whyOf(FORM.why).photo ? 1 : 0])) + '</div>'
    + (on && prjGen() ? qSurvey(s, on, chal) : on ? (qOf(s, 'sv').length ? '<section class="card"><div class="card-body">' + qHtml(s, 'sv') + '</div></section>' : '') + '<section class="card"><div class="card-body">' + fcChips('mount', 'نوع التركيب', ['عمود', 'جدار', 'سور', 'هيكل قائم'].concat(FORM.mount === 'لوحة استرشادية' ? ['لوحة استرشادية'] : []), 1) + fcChips('power', 'مصدر الكهرباء', ['شبكة', 'مولد', 'طاقة شمسية', 'لا يوجد'], 1)
      + (locApplies(s) ? '<div class="field" data-need="loc"><label>' + esc(t('موقع النقطة')) + (locOnly(s) ? ' <span class="req">*</span>' : '') + '</label><div class="chips">' + locOpts().map(function(o){ return '<button type="button" class="chip' + (locList(FORM.loc).indexOf(o) > -1 ? ' on' : '') + '" data-svloc="' + esc(o) + '">' + esc(t(o)) + '</button>'; }).join('') + '</div></div>' : '')
      + (hrmIs(s) ? '' : '<div class="grid cols-2"><div data-need="wid_m">' + svNum('wid_m', 'العرض المتاح (متر)') + '</div><div data-need="hgt_m">' + svNum('hgt_m', 'الارتفاع المتاح (متر)') + '</div></div>')
      + fcChips('fit', 'هل الموقع مناسب للتركيب؟', PV.SV_FIT, 1)
      + (locOnly(s) ? '' : '<div class="field" data-need="chals"><label>' + esc(t('تحديات التركيب')) + ' <span class="req">*</span></label><div class="chips">' + chalNames().map(function(c){ return '<button type="button" class="chip' + (FORM.chals.indexOf(c) > -1 ? ' on' : '') + '" data-chal="' + esc(c) + '">' + esc(t(c)) + '</button>'; }).join('') + '</div></div>'
        + (chal ? '<div class="field" data-need="chal_note"><label>' + esc(t('وصف التحدي بالتفصيل')) + (FORM.chals.indexOf(chalOther()) > -1 ? ' <span class="req">*</span>' : '') + '</label><textarea data-form="chal_note" rows="2">' + esc(FORM.chal_note || '') + '</textarea></div>' : ''))
      + '</div></section>' + (hrmIs(s) ? '<div data-need="hrm">' + hrmFormCard() + '</div>' : '') + svFloorCard(s)
      + fmFold('sv', 'تفاصيل أكثر', '<div class="grid cols-2"><div class="field"><label>' + esc(t('ارتفاع التركيب')) + ' (' + t('م') + ')</label><input type="number" step="0.5" min="0" data-form="height" value="' + esc(FORM.height) + '"></div><div class="field"><label>' + esc(t('طول الكابل المطلوب')) + ' (' + t('م') + ')</label><input type="number" min="0" data-form="cable" value="' + esc(FORM.cable) + '"></div>' + (hrmIs(s) ? '' : svNum('len_m', 'الطول المتاح (متر)')) + '</div><div class="field"><label>' + esc(t('ملاحظات (اختيارية)')) + '</label><textarea rows="3" data-form="note">' + esc(FORM.note) + '</textarea></div><div data-need="tbar">' + svExtra(s) + '</div>' + photoCard.apply(null, SV_PHOTOS.slice(2)))
      : '')
    + fmFold('pt', 'بيانات النقطة', '<div class="pop-rows">' + kv('المعرّف', s.id) + kv('الاسم', s.name) + kv('القطاع', t(s.zone) + ' \u00b7 ' + t(s.type)) + (prjGen() ? '' : kv('وجه العمل', t(s.work || '')) + kv('الشركة', s.co)) + '</div><div class="actions">' + btn('طلب تصويب', 'btn-secondary btn-sm', ' data-fix="' + esc(s.id) + '"') + '</div>' + fixCard(s.id) + '<div class="inline-form"><input type="search" id="fSiteQ" placeholder="' + esc(t('افتح نقطة أخرى')) + '" dir="auto">' + btn('بحث', 'btn-secondary btn-sm', ' data-fsq="1"') + '</div>')
    + '<div class="fm-bar" id="fmBar" data-k="sv">' + fmBarIn('sv') + (nx ? btn('حفظ والتالية', 'btn-secondary', ' data-svnext="1"') : '') + btn('حفظ', 'btn-primary' + (svNeed().length ? ' wait' : ''), ' data-svsave="1"') + '</div></div>';
}
function svFloorCard(s){ return jmrFloorAsk(s) ? card('موقع النقطة في المدرجات', '<div class="grid cols-2">' + svSel('jm_gate', 'مدخل أو مخرج', ['', 'مدخل', 'مخرج']) + svSel('jm_floor', 'الدور', [''].concat(PV.FLOOR_NAMES)) + '</div>') : ''; }
function insFormHtml(s){
  var zone = siteZone(s), parts = itemsList().filter(function(i){ return i.z === zone && i.name; }), rec = STATE.recs[s.id], pre47 = insPrefill47(s, parts), so = solutionOf(s.id), old = STATE.inss[s.id] || {}, kit = so && so.items || {};
  if (!FORM._kit && !Object.keys(FORM.parts || {}).length){ var src = old.parts && Object.keys(old.parts).length ? old.parts : so && so.status === 'معتمد' ? so.items : {}; Object.keys(src).forEach(function(c){ if (cfgN(src[c]) > 0) FORM.parts[c] = cfgN(src[c]); }); if (old.serials && !Object.keys(FORM.serials || {}).length) FORM.serials = Object.assign({}, old.serials); if (Object.keys(FORM.parts).length) FORM._kit = 1; }
  if (!FORM.status) FORM.status = 'مُركّب'; if (!FORM.prefix && s.net) FORM.prefix = s.net;
  var show = parts.filter(function(i){ return cfgN(FORM.parts[i.code]) > 0 || i.code in kit || i.code in (FORM.parts || {}); }), more = parts.filter(function(i){ return show.indexOf(i) < 0; }), bad = insStatusIs(FORM.status, 'متعذّر');
  return '<div class="fm">' + fmHead(s) + (old.status === 'مُعاد' && old.why ? '<p class="hm-why">' + esc(old.why) + '</p>' : '')
    + (!rec && !so && !isCrewRole(ROLE) ? alertBox('warn', 'هذه النقطة لم تُزر بعد.') : '') + (pre47 ? alertBox('info', t('عُبّئت من بيانات موسم ٢٠٢٦') + ': ' + pre47) : '')
    + '<section class="card"><div class="card-body"><div class="field" data-need="status"><label>' + esc(t('حالة التركيب')) + '</label><div class="chips">' + ['مُركّب', 'قيد التركيب', 'متعذّر'].map(function(c){ return '<button type="button" class="chip' + (FORM.status === c ? ' on' : '') + '" data-fst="' + esc(c) + '">' + esc(t(c)) + '</button>'; }).join('') + '</div></div></div></section>'
    + (bad ? '' : '<section class="card" data-need="parts"><div class="card-head"><h2>' + esc(t('القطع')) + '</h2><span class="hint">' + esc(t('النقاط')) + ' <b>' + nm(formPts()) + '</b></span></div><div class="card-body fm-parts">' + show.map(function(i){ return '<div class="fm-part"><label>' + bdi(i.name) + '</label><input type="number" min="0" inputmode="numeric" data-part="' + esc(i.code) + '" value="' + (FORM.parts[i.code] || 0) + '" aria-label="' + esc(t('الكمية')) + '">' + (hasSerial(i.code) || (FORM.serials || {})[i.code] ? '<span class="fm-sn"><input dir="ltr" placeholder="' + esc(t('السيريال')) + '" data-serial="' + esc(i.code) + '" value="' + esc((FORM.serials || {})[i.code] || '') + '">' + scanBtn(i.code) + '</span>' : '') + '</div>'; }).join('')
      + (more.length ? '<select id="fmAdd" aria-label="' + esc(t('أضف قطعة')) + '"><option value="">' + esc(t('أضف قطعة')) + '</option>' + more.map(function(i){ return '<option value="' + esc(i.code) + '">' + esc(i.name) + '</option>'; }).join('') + '</select>' : '') + '</div></section>')
    + '<div data-need="photos">' + photoCard(['before', 'قبل التركيب', 1], ['after', 'بعد التركيب', 1]) + '</div>'
    + (!bad && qOf(s, 'ins').length ? '<section class="card"><div class="card-head"><h2>' + esc(t('اختبار التشغيل')) + '</h2></div><div class="card-body">' + qHtml(s, 'ins') + '</div></section>' : '')
    + fmFold('ins', prjGen() ? 'صور أخرى' : 'الشبكة وصور أخرى', (prjGen() ? '' : '<div class="grid cols-3"><div class="field"><label>' + esc(t('بادئة الشبكة')) + '</label><input dir="ltr" data-form="prefix" placeholder="10.20.30" value="' + esc(FORM.prefix) + '"></div><div class="field"><label>' + esc(t('العناوين المشتقّة')) + '</label><input dir="ltr" readonly value="' + esc(ipsOf(FORM.prefix)) + '"></div><div class="field"><label>' + esc(t('عدد الأطقم المركّبة')) + '</label><input type="number" min="0" data-form="kits_done" value="' + esc(FORM.kits_done || '') + '"></div></div>') + photoCard(['plate', 'لوحة رقم الموقع', 0], ['panel', 'لوحة الأجهزة', 0], ['serial', 'السيريال', 0]))
    + '<div class="fm-bar" id="fmBar" data-k="ins">' + fmBarIn('ins') + btn('مسودّة', 'btn-secondary', ' data-insdraft="1"') + btn(bad ? 'حفظ' : 'إتمام التركيب', 'btn-primary' + (insNeed().length ? ' wait' : ''), ' data-inssave="1"') + '</div></div>';
}
/* A form opened without its point: the person's own points, ready to open. */
function formPickHtml(kind){
  var L = homeTasks().filter(function(o){ return kind === 'install' ? o.x.kind === 'install' : o.x.kind === 'visit'; });
  return '<div class="hm"><div class="inline-form"><input type="search" id="fSiteQ" placeholder="' + esc(t('ابحث بالمعرّف أو الشاخص')) + '" dir="auto">' + btn('بحث', 'btn-secondary btn-sm', ' data-fsq="1"') + '</div>'
    + (L.length ? '<section class="hm-list"><h3><span>' + esc(t('اختر النقطة')) + '</span><b class="num">' + nm(L.length) + '</b></h3>' + capList(L, 20).map(hmRow).join('') + '</section>' : '<section class="hm-hero hm-ok"><h2>' + esc(t('لا مهام مسندة إليك الآن')) + '</h2><div class="hm-act">' + (seesPage('map') ? btn('اختر من الخريطة', 'btn-primary', ' data-p="map"') : '') + '</div></section>') + '</div>';
}
if (typeof document === 'object' && document.addEventListener){
  ['input', 'change'].forEach(function(ty){ document.addEventListener(ty, function(e){ var el = e.target; if (!el || !document.getElementById('fmBar')) return;
    if (ty === 'change' && el.id === 'fmAdd' && el.value){ FORM.parts[el.value] = 1; FORM._kit = 1; render(1); return; } setTimeout(formBar, 0); }); });
  document.addEventListener('click', function(){ if (document.getElementById('fmBar')) setTimeout(formBar, 30); });
}
