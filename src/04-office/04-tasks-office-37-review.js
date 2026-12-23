/* One decision after another: the point, what decides it, and the answer. A decision waits a few seconds before it is written, so a wrong tap costs one tap back. */
PV.REV = null; PV.REV_WAIT = null;
var REV_KIND = {
  visit:{ t:'اعتماد الزيارات', ids:function(){ return hmPending(); }, ok:'اعتمد', no:'أعِدها', why:['الصور غير واضحة', 'القياسات ناقصة', 'موقع النقطة يحتاج مراجعة', 'وصف التحدي ناقص'] },
  kit:{ t:'أجهزة النقاط', ids:function(){ return hmKits(); }, ok:'احفظ الأجهزة' },
  qa:{ t:'تدقيق التركيبات', ids:function(){ return hmQa(); }, ok:'اعتمد', no:'أعِده', why:['الصور غير واضحة', 'سيريال ناقص', 'قطعة ناقصة', 'التثبيت غير سليم'] },
  buy:{ t:'اعتماد المشتريات', ids:function(){ return buyPend().filter(function(x){ return x.st !== 'مرفوض'; }).map(function(x){ return x.id; }); }, ok:'اعتمد', no:'ارفض', why:['أعلى من السعر المتوقع', 'خارج الميزانية', 'الفاتورة ناقصة'] },
  taf:{ t:'نقاط الممرات', ids:function(){ return hmTaf(); }, ok:'اعتمد', no:'ارفض', why:PV.TAF_WHY },
  cam:{ t:'اعتماد الكاميرات', ids:function(){ return hmCam(); }, ok:'الثلاثة سليمة، اعتمد', no:'فيها ملاحظة' }
};
/* The kit most often approved for points of the same kind. */
function kitUsual(s){ if (prjGen()) return prjKit(s, (STATE.recs || {})[s.id]);
  var C = PV.KIT_MEMO && Date.now() - PV.KIT_MEMO.at < 2e4 ? PV.KIT_MEMO : (PV.KIT_MEMO = { at:Date.now(), m:{} }); if (C.m[s.type]) return Object.assign({}, C.m[s.type]);
  var M = {}, best = null, key = s.type === 'مجمع' ? 'مجمع' : s.type;
  Object.keys(STATE.inss || {}).forEach(function(k){ var r = STATE.inss[k], x = siteFind(k), it; if (!x || !r) return; it = r.solution && r.solution.status === 'معتمد' ? r.solution.items : r.approved ? r.parts : null; if (!it || (x.type === 'مجمع') !== (s.type === 'مجمع')) return;
    var j = JSON.stringify(Object.keys(it).sort().map(function(c){ return [c, cfgN(it[c])]; })), o = M[j] || (M[j] = { it:it, n:0 }); o.n += x.type === key ? 3 : 1; if (!best || o.n > best.n) best = o; });
  var out = {}; if (best) Object.keys(best.it).forEach(function(c){ if (cfgN(best.it[c]) > 0) out[c] = cfgN(best.it[c]); }); C.m[s.type] = Object.assign({}, out); return out;
}
function kitFor(id){ var so = solutionOf(id); if (so && so.items && Object.keys(so.items).length) return Object.assign({}, so.items); return kitUsual(siteFind(id) || {}); }
function kitSave(id, items){
  var o = solutionOf(id); if (o && o.status === 'معتمد') return true; if (!Object.keys(items).some(function(c){ return cfgN(items[c]) > 0; })) return false;
  solutionSave(id, items); if ((solutionOf(id) || {}).status === 'مقترح' && may('users')) solutionAppr(id, true); return !!solutionOf(id);
}
function revOpen(kind, id){
  var K = REV_KIND[kind]; if (!K) return; var ids = K.ids(); if (id) ids = [id].concat(ids.filter(function(x){ return x !== id; }));
  if (!ids.length){ toast(t('لا شيء ينتظرك الآن')); return; }
  PV.REV = { k:kind, ids:ids, i:0, n:ids.length, done:0, no:false, kit:null }; revDraw();
}
function revClose(){ revCommit(); PV.REV = null; var b = document.getElementById('revBox'); if (b) b.remove(); document.documentElement.classList.remove('rev-on'); statBump(); render(1); }
/* Many decisions in a row draw the page behind once, not once each; what a refused decision says is still shown. */
function revQuiet(fn){ var r = render, tt = toast, msg = '', ok; render = function(){}; toast = function(m){ msg = m; }; try { ok = fn(); } finally { render = r; toast = tt; } if (ok === false && msg) toast(msg); return ok; }
function revCommit(){ var w = PV.REV_WAIT; if (!w) return; PV.REV_WAIT = null; clearTimeout(w.t); try { revQuiet(w.fn); } catch (e){ softErr('حفظ القرار', e, 'لم يُحفظ القرار، أعد المحاولة'); } }
function revLater(label, fn){
  revCommit(); PV.REV_WAIT = { fn:fn, label:label, i:PV.REV ? PV.REV.i : 0, t:setTimeout(function(){ revCommit(); var u = document.getElementById('revUndo'); if (u) u.remove(); statBump(); if (!PV.REV) render(1); }, 6000) };
}
function revUndo(){ var w = PV.REV_WAIT; if (!w) return; clearTimeout(w.t); PV.REV_WAIT = null; if (PV.REV){ PV.REV.i = w.i; PV.REV.done = Math.max(0, PV.REV.done - 1); PV.REV.no = false; PV.REV.kit = null; revDraw(); } toast(t('رجعنا عن القرار')); }
function revPhotos(id, ins){
  var L = photosOf(id).filter(function(x){ return x[1] && !x[1].del && /^ins/.test(String(x[1].kind || '')) === !!ins; });
  return '<div class="rv-ph">' + (L.length ? L.slice(0, 6).map(function(x){ var src = phSrc(x[0], x[1], 600); return src ? '<img src="' + esc(src) + '" alt="' + esc(t(x[1].kind || '')) + '" loading="lazy" data-phview="' + esc(x[0]) + '">' : ''; }).join('') : '<span>' + esc(t('لا صور وصلت')) + '</span>') + '</div>';
}
function revMap(s){
  var W = 640, H = 240, R = 220, k = Math.cos(s.lat * Math.PI / 180), P = function(x){ return [(x.lng - s.lng) * 111320 * k / R * (H / 2) + W / 2, H / 2 - (x.lat - s.lat) * 111320 / R * (H / 2)]; };
  var N = (STATE.sites || []).filter(function(x){ if (x === s || !+x.lat) return false; var p = P(x); return p[0] > 6 && p[0] < W - 6 && p[1] > 6 && p[1] < H - 6; }).slice(0, 160);
  return '<svg class="rv-map" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(t('النقاط المجاورة')) + '">' + N.map(function(x){ var p = P(x); return x.type === 'مجمع' ? '<rect x="' + (p[0] - 5).toFixed(1) + '" y="' + (p[1] - 5).toFixed(1) + '" width="10" height="10" rx="2" class="c"/>' : '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="4" class="p"/>'; }).join('')
    + '<circle cx="' + W / 2 + '" cy="' + H / 2 + '" r="17" class="h"/><circle cx="' + W / 2 + '" cy="' + H / 2 + '" r="7" class="s"/><path d="M' + (W - 16 - 50 / R * H / 2).toFixed(0) + ' ' + (H - 14) + 'H' + (W - 16) + '" class="l"/><text x="' + (W - 16) + '" y="' + (H - 21) + '" text-anchor="end">' + nm(50) + ' ' + esc(t('م')) + '</text></svg>';
}
function rvRows(L){ return '<dl class="rv-f">' + L.filter(function(f){ return f[1] !== '' && f[1] != null; }).map(function(f){ return '<div' + (f[2] ? ' class="' + f[2] + '"' : '') + '><dt>' + esc(t(f[0])) + '</dt><dd>' + bdi(String(f[1])) + '</dd></div>'; }).join('') + '</dl>'; }
function revKitHtml(id){
  var R = PV.REV; if (!R.kit) R.kit = kitFor(id); var s = siteFind(id) || {}, z = siteZone(s), all = itemsList().filter(function(i){ return i.z === z && i.name && !(i.code in R.kit); });
  return '<div class="rv-kit">' + Object.keys(R.kit).map(function(c){ return '<div><span>' + bdi(itemName(c)) + '</span><button type="button" data-rvq="' + esc(c) + '|-1" aria-label="' + esc(t('أقل')) + '">\u2212</button><b class="num">' + nm(R.kit[c]) + '</b><button type="button" data-rvq="' + esc(c) + '|1" aria-label="' + esc(t('أكثر')) + '">+</button></div>'; }).join('')
    + (all.length ? '<select id="rvAdd" aria-label="' + esc(t('أضف قطعة')) + '"><option value="">' + esc(t('أضف قطعة')) + '</option>' + all.map(function(i){ return '<option value="' + esc(i.code) + '">' + esc(i.name) + '</option>'; }).join('') + '</select>' : '') + '</div>';
}
function qaDiff(id){ var r = STATE.inss[id] || {}, so = ((r.solution || {}).items) || {}, P = r.parts || {}, d = [];
  if (!Object.keys(so).length) return null; Object.keys(Object.assign({}, so, P)).forEach(function(c){ var a = cfgN(so[c]) || 0, b = cfgN(P[c]) || 0; if (a !== b) d.push(itemName(c) + ' ' + nm(a) + '\u2192' + nm(b)); }); return d; }
function qaNoSerial(id){ var r = STATE.inss[id] || {}; return Object.keys(r.parts || {}).filter(function(c){ return hasSerial(c) && !(r.serials || {})[c]; }); }
function qaClean(id){ var r = STATE.inss[id] || {}, d = qaDiff(id); return (!d || !d.length) && !qaNoSerial(id).length && (r.photos || []).length >= 2; }
function revBody(k, id){
  var s = siteFind(id) || {}, r, h = '';
  if (k === 'buy'){ r = (STATE.buys || {})[id] || {}; var sp = buysList().filter(function(b){ return b.st === 'معتمد'; }).reduce(function(a, b){ return a + cfgN(b.amt); }, 0), bud = cfgN(cfgGet('budCap')) || 0;
    return rvRows([['المبلغ', nm(r.amt) + ' ' + t('ريال')], ['الفئة', t(r.cat || '')], ['المورّد', r.sup], ['القطاع', t(r.zone || '')], ['طلبها', dispName(r.by)], ['منذ', hmAgo(hmDays(r.at))], ['المتبقي من الميزانية', bud ? nm(bud - sp) + ' ' + t('ريال') : '', bud && bud - sp < cfgN(r.amt) ? 'bad' : '']]); }
  if (k === 'visit'){ r = STATE.recs[id] || {}; var F = svFacts(r).filter(function(f){ return f[0] !== 'الصور'; }), ch = (r.chals || []).filter(function(c){ return c !== 'لا توجد تحديات'; });
    return (r.prevNote ? '<p class="hm-why">' + esc(t('أُعيدت سابقًا')) + ': ' + esc(r.prevNote) + '</p>' : '') + revPhotos(id) + rvRows([['زارها', dispName(r.by) + ' \u00b7 ' + hmAgo(hmDays(r.at))]].concat(F.map(function(f){ return [f[0], f[1], f[0] === 'التحديات' && ch.length || /غير مناسب/.test(f[1]) ? 'wrn' : '']; })))
      + (may('edit') && !insDone(id) && (solutionOf(id) || {}).status !== 'معتمد' ? '<h3>' + esc(t('الأجهزة')) + '</h3>' + revKitHtml(id) : ''); }
  if (k === 'kit') return revPhotos(id) + rvRows(qFacts(STATE.recs[id]).concat([['القطاع', t(s.zone || '')]])) + (prjGen() ? revKitHtml(id) : '') + (prjGen() ? '' : rvRows([ ['العرض المتاح', (STATE.recs[id] || {}).wid_m], ['الارتفاع المتاح', (STATE.recs[id] || {}).hgt_m]]) + revKitHtml(id));
  if (k === 'qa'){ r = STATE.inss[id] || {}; var d = qaDiff(id), ns = qaNoSerial(id);
    return revPhotos(id, 1) + (r.q ? rvRows(qFacts(r)) : '') + rvRows([['ركّبها', dispName(r.by) + ' \u00b7 ' + hmAgo(hmDays(r.at))], d ? ['مقارنة بالمعتمد', d.length ? d.join('، ') : t('مطابقة'), d.length ? 'wrn' : 'ok'] : ['', ''], ns.length ? ['بلا سيريال', ns.map(itemName).join('، '), 'bad'] : ['', '']].concat(Object.keys(r.parts || {}).map(function(c){ return [itemName(c), '\u00d7' + nm(r.parts[c]) + ((r.serials || {})[c] ? ' \u00b7 ' + r.serials[c] : '')]; }))); }
  if (k === 'taf'){ r = STATE.recs[id]; var C = (tafCrit(s) || {}).lines || [];
    return revMap(s) + rvRows([['القطاع', t(s.zone || '')], ['النوع', t(s.type || '')], ['زيارة الموقع', r ? dispName(r.by) + ' \u00b7 ' + hmAgo(hmDays(r.at)) : t('لم تُزر بعد'), r ? '' : 'wrn']].concat(C.filter(function(x){ return Array.isArray(x); }).slice(0, 5))) + (r ? revPhotos(id) : ''); }
  if (k === 'cam'){ r = STATE.recs[id]; return revMap(s) + rvRows([[PV.CAP_KEYS[0][1], t(s.zone || '')], [PV.CAP_KEYS[1][1], capRecTxt(s) || '\u2014'], [PV.CAP_KEYS[2][1], r && r.cam_ok ? t(r.cam_ok) : t('لم تُسجَّل')], ['زيارة الموقع', r ? dispName(r.by) + ' \u00b7 ' + hmAgo(hmDays(r.at)) : t('لم تُزر بعد')]]) + (r ? revPhotos(id) : ''); }
  return h;
}
function revBatchIds(){ var R = PV.REV; if (!R) return []; var L = R.ids.slice(R.i);
  if (R.k === 'visit') return svaClean(L.map(function(id){ return { id:id, rec:STATE.recs[id], site:siteFind(id) || {} }; })).filter(function(x){ return !(x.rec.chals || []).some(function(c){ return c !== 'لا توجد تحديات'; }); }).map(function(x){ return x.id; });
  if (R.k === 'qa') return L.filter(qaClean); if (R.k === 'kit') return L.filter(function(id){ return Object.keys(kitFor(id)).length; }); return []; }
var REV_BATCH = { visit:'اعتمد السليمة', qa:'اعتمد المطابقة', kit:'الأجهزة المعتادة للكل' };
function revDraw(){
  var R = PV.REV, K = R && REV_KIND[R.k], b = document.getElementById('revBox'); if (!R) return;
  if (!b){ b = document.createElement('div'); b.id = 'revBox'; b.setAttribute('role', 'dialog'); b.setAttribute('aria-modal', 'true'); b.setAttribute('aria-label', t(K.t)); document.body.appendChild(b); document.documentElement.classList.add('rev-on'); }
  var W = PV.REV_WAIT, undo = W ? '<div id="revUndo"><span>' + esc(W.label) + '</span><button type="button" data-rv="undo">' + esc(t('تراجع')) + '</button></div>' : '';
  var top = '<header><button type="button" class="rv-x" data-rv="x" aria-label="' + esc(t('إغلاق')) + '">\u2715</button><b>' + esc(t(K.t)) + '</b><span class="num">' + nm(Math.min(R.i + 1, R.ids.length)) + ' ' + esc(t('من')) + ' ' + nm(R.ids.length) + '</span></header>';
  if (R.i >= R.ids.length){ b.innerHTML = '<div class="rv">' + top + '<div class="rv-end"><h2>' + esc(t('انتهت القائمة')) + '</h2><p>' + esc(t('قراراتك')) + ': ' + nm(R.done) + '</p>' + btn('العودة إلى اليوم', 'btn-primary', ' data-rv="x"') + '</div>' + undo + '</div>'; if (typeof i18nDomPass === 'function') i18nDomPass(); return; }
  var id = R.ids[R.i], s = siteFind(id), buy = R.k === 'buy' ? (STATE.buys || {})[id] : null, bt = REV_BATCH[R.k] ? revBatchIds() : [];
  b.innerHTML = '<div class="rv">' + top + '<main><div class="rv-t"><div><h2>' + esc(buy ? buy.item : hmTitle(s || { id:id })) + '</h2><p>' + (buy ? '' : esc(hmSub(s || {})) + ' \u00b7 ' + bdi(id)) + '</p></div>' + (s ? btn('على الخريطة', 'btn-quiet btn-sm', ' data-rv="map"') : '') + '</div>'
    + revBody(R.k, id)
    + (R.no ? '<div class="rv-no"><div class="chips">' + (K.why || []).map(function(w){ return '<button type="button" class="chip" data-rvwhy="' + esc(w) + '">' + esc(t(w)) + '</button>'; }).join('') + '</div><input id="rvNote" dir="auto" placeholder="' + esc(t('السبب')) + '"></div>' : '')
    + '</main>' + undo + '<footer>'
    + (R.no ? btn(t(K.no), 'btn-danger', ' data-rv="nogo"') + btn('إلغاء', 'btn-quiet', ' data-rv="nox"')
            : btn(t(R.k === 'visit' && R.kit && Object.keys(R.kit).length ? 'اعتمد الزيارة وأجهزتها' : K.ok), 'btn-primary', ' data-rv="ok"') + (K.no ? btn(t(K.no), 'btn-secondary', ' data-rv="no"') : '') + btn('لاحقًا', 'btn-quiet', ' data-rv="skip"'))
    + (!R.no && bt.length > 1 ? '<button type="button" class="hm-more" data-rv="batch">' + esc(t(REV_BATCH[R.k])) + ' <b class="num">' + nm(bt.length) + '</b></button>' : '') + '</footer></div>';
  var m = b.querySelector('main'); if (m) m.scrollTop = 0; if (R.no){ var n = document.getElementById('rvNote'); if (n) n.focus(); } if (typeof i18nDomPass === 'function') i18nDomPass();
}
function revOk(){
  var R = PV.REV, id = R.ids[R.i], k = R.k, kit = R.kit, s = siteFind(id), lbl = (s ? hmTitle(s) : ((STATE.buys || {})[id] || {}).item || id) + ' \u00b7 ' + t('اعتُمدت');
  if (k === 'kit' && !(kit && Object.keys(kit).length)){ toast(t('أضف قطعة واحدة على الأقل')); return; }
  revLater(lbl, function(){
    if (k === 'visit'){ if (!svApprove(id)) return false; if (kit && Object.keys(kit).length) kitSave(id, kit); }
    else if (k === 'kit') kitSave(id, kit); else if (k === 'qa') apprIns(id, 1); else if (k === 'buy') apprDecide('buy', id, true, ''); else if (k === 'taf') tafSave(id, 'ok');
    else if (k === 'cam'){ capStart(id); PV.CAP_KEYS.forEach(function(q){ capSet(q[0], 'ok'); }); capSave(id); } });
  revNext();
}
function revNo(why){
  var R = PV.REV, id = R.ids[R.i], k = R.k, s = siteFind(id); why = String(why || '').trim(); if (!why){ toast(t('اختر السبب أو اكتبه')); return; }
  revLater((s ? hmTitle(s) : ((STATE.buys || {})[id] || {}).item || id) + ' \u00b7 ' + t(k === 'taf' || k === 'buy' ? 'رُفضت' : 'أُعيدت'), function(){
    if (k === 'visit') svRevisit(id, why); else if (k === 'buy') apprDecide('buy', id, false, why); else if (k === 'taf') tafSave(id, 'no', PV.TAF_WHY.indexOf(why) > -1 ? why : 'سبب آخر', why);
    else if (k === 'qa') insReturn(id, why); });
  revNext();
}
function insReturn(id, why){ var r = STATE.inss[id]; if (!r || !may('approve')) return; r.status = 'مُعاد'; r.approved = false; r.why = why; r.whyAt = Date.now();
  logEvent('رد تركيب — ' + id + ' · ' + why, id); notifPush('رد', 'رُد تركيبك للتصحيح — ' + why, { to:r.by || '', site:id, lv:'عاجل' }); if (typeof chSystem === 'function') chSystem(id, 'رُد التركيب للتصحيح — ' + why, r.by || ''); CORE.set('inss', id, r); statBump(); }
function revNext(){ var R = PV.REV; R.i++; R.done++; R.no = false; R.kit = null; revDraw(); }
function revBatch(){
  var R = PV.REV, L = revBatchIds().slice(0, 200), k = R.k; if (!L.length) return;
  if (!confirm(t(REV_BATCH[k]) + ' (' + nm(L.length) + ')؟')) return; revCommit(); 
  revQuiet(function(){ if (k === 'visit'){ var kits = {}; L.forEach(function(id){ kits[id] = kitFor(id); }); svApproveMany(L).ok.forEach(function(id){ kitSave(id, kits[id]); }); } else L.forEach(function(id){ if (k === 'qa') apprIns(id, 1); else kitSave(id, kitFor(id)); }); });
  toast(t('اعتُمدت') + ' ' + nPts(L.length)); R.ids = R.ids.filter(function(id, i){ return i < R.i || L.indexOf(id) < 0; }); R.done += L.length; R.kit = null; revDraw();
}
/* Assigning: the person, how many, when. The points are the nearest ones to what that person already has. */
function asnPeople(kind){ var role = kind === 'install' ? 'cins' : 'tech', me = STATE.meta.name || '', boss = rankOf(ROLE) >= rankOf('engineer'), td = dayKey(Date.now()), load = {}, home = {};
  Object.keys(STATE.tasks || {}).forEach(function(k){ var x = STATE.tasks[k], h = hmState(x, td); if (!h || h.g === 'wait') return; load[x.to] = (load[x.to] || 0) + 1; if (x.kind === kind){ var s = siteFind(x.site); if (s && +s.lat){ var c = home[x.to] || (home[x.to] = [0, 0, 0]); c[0] += +s.lat; c[1] += +s.lng; c[2]++; } } });
  return Object.keys(STATE.users || {}).map(function(u){ return STATE.users[u]; }).filter(function(u){ return u && u.name && u.active !== false && effRole(u.role) === role; }).map(function(u){ var c = home[u.name]; return { n:u.name, sup:u.sup || '', load:load[u.name] || 0, at:c ? { lat:c[0] / c[2], lng:c[1] / c[2] } : null, mine:boss || !u.sup || u.sup === me }; }).filter(function(p, i, L){ return p.mine || !L.some(function(q){ return q.mine; }); }).sort(function(a, b){ return a.load - b.load; }); }
function asn2Pick(A){ var F = hmFree(A.kind), p = A.people.filter(function(x){ return x.n === A.to; })[0] || {}, from = p.at || A.near || null; if (!from && F.length) from = { lat:F[0].lat, lng:F[0].lng };
  var seed = from ? F.slice().sort(function(a, b){ return distKm(from, a) - distKm(from, b); })[0] : null; if (seed) F.sort(function(a, b){ return distKm(seed, a) - distKm(seed, b); }); A.free = F.length; A.ids = F.slice(0, A.n).map(function(x){ return x.id; }); }
function asnOpen(kind){ var P = asnPeople(kind); if (!P.length){ toast(t('لا فنيين متاحين')); return; } var A = PV.ASN2 = { kind:kind, people:P, to:P[0].n, n:10, when:dayKey(Date.now() + 864e5), ids:[] }; asn2Pick(A); asnDraw(); }
function shBox(title, body, foot){ var b = document.getElementById('revBox'); if (!b){ b = document.createElement('div'); b.id = 'revBox'; b.setAttribute('role', 'dialog'); b.setAttribute('aria-modal', 'true'); document.body.appendChild(b); document.documentElement.classList.add('rev-on'); }
  b.setAttribute('aria-label', t(title)); b.innerHTML = '<div class="rv"><header><button type="button" class="rv-x" data-rv="close" aria-label="' + esc(t('إغلاق')) + '">\u2715</button><b>' + esc(t(title)) + '</b></header><main>' + body + '</main><footer>' + foot + '</footer></div>'; if (typeof i18nDomPass === 'function') i18nDomPass(); }
function asnMap(ids, free){ var S = ids.map(siteFind).filter(Boolean); if (!S.length) return ''; var la = S.map(function(x){ return +x.lat; }), ln = S.map(function(x){ return +x.lng; }), a = Math.min.apply(0, la), b = Math.max.apply(0, la), c = Math.min.apply(0, ln), d = Math.max.apply(0, ln), m = Math.max(b - a, (d - c) / 2.6, .0012) * .65, cy = (a + b) / 2, cx = (c + d) / 2, W = 640, H = 240;
  var P = function(x){ return [W / 2 + (x.lng - cx) / m * H / 2 * .94, H / 2 - (x.lat - cy) / m * H / 2]; }; return '<svg class="rv-map" viewBox="0 0 640 240" role="img" aria-label="' + esc(t('النقاط المختارة')) + '">' + (STATE.sites || []).filter(function(x){ var p = P(x); return p[0] > 4 && p[0] < W - 4 && p[1] > 4 && p[1] < H - 4; }).slice(0, 400).map(function(x){ var p = P(x), on = ids.indexOf(x.id) > -1; return '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="' + (on ? 7 : 3) + '" class="' + (on ? 's' : 'c') + '"/>'; }).join('') + '</svg>'; }
function asnDraw(){ var A = PV.ASN2, T1 = dayKey(Date.now()), T2 = dayKey(Date.now() + 864e5), ch = function(on, at, tx, sub){ return '<button type="button" class="chip' + (on ? ' on' : '') + '" ' + at + '>' + esc(tx) + (sub ? ' <span class="num">' + sub + '</span>' : '') + '</button>'; };
  shBox(A.kind === 'install' ? 'توزيع التركيب' : 'توزيع الزيارات', '<h3>' + esc(t('الفني')) + '</h3><div class="chips">' + A.people.map(function(p){ return ch(p.n === A.to, 'data-as2="to|' + esc(p.n) + '"', dispName(p.n), nm(p.load)); }).join('') + '</div><h3>' + esc(t('عدد النقاط')) + '</h3><div class="chips">' + [5, 10, 20, 40].filter(function(n){ return n === 5 || n <= Math.max(10, A.free * 2); }).map(function(n){ return ch(n === A.n, 'data-as2="n|' + n + '"', nm(n)); }).join('') + '</div><h3>' + esc(t('الموعد')) + '</h3><div class="chips">' + ch(A.when === T1, 'data-as2="when|' + T1 + '"', t('اليوم')) + ch(A.when === T2, 'data-as2="when|' + T2 + '"', t('غدًا')) + '<input type="date" id="as2When" min="' + T1 + '" value="' + esc(A.when) + '" aria-label="' + esc(t('الموعد')) + '"></div>'
    + asnMap(A.ids) + '<div class="hm-list">' + A.ids.map(function(id){ var s = siteFind(id); return '<div class="hm-row"><span class="hm-m"><b>' + esc(hmTitle(s)) + '</b><small>' + esc(hmSub(s)) + '</small></span><button type="button" class="rv-x" data-as2="x|' + esc(id) + '" aria-label="' + esc(t('استبعد')) + '">\u2715</button></div>'; }).join('') + '</div>',
    btn(t('أسند') + ' ' + nPts(A.ids.length) + ' ' + t('إلى') + ' ' + dispName(A.to), 'btn-primary', ' data-as2="go|1"' + (A.ids.length ? '' : ' disabled'))); }
/* Adds only; what the person already holds is never touched. */
function asnAdd(ids, to, kind, when){ var ok = [], no = 0, first = null; ids.forEach(function(id){ if (asnOf(id) || taskKindOf(id, kind)){ no++; return; } var g = gateFirst(kind, siteFind(id)); if (g){ no++; first = first || g; return; } var tid = 'TK-' + kind + '-' + id;
    CORE.set('tasks', tid, { id:tid, no:reqNext(kind, 'tasks', tid), site:id, kind:kind, to:to, assignedTo:to, status:'مطلوب', when:when, by:STATE.meta.name || '', at:Date.now() }); ok.push(tid); });
  if (ok.length){ logEvent('إسناد ' + to + ' · +' + nm(ok.length) + ' · ' + t(PV.WO_KINDS[kind].n)); notifPush('إسناد', t('أُسندت إليك') + ' ' + nPts(ok.length) + ' \u00b7 ' + when, { to:to, lv:'مهم' }); WA_LAST = { to:to, kind:kind, ids:ids.slice(), when:when || '' }; if (typeof tasksTouched === 'function') tasksTouched(); statBump(); }
  return { ok:ok, no:no, why:first }; }
function hmSnack(tx, undo){ var o = document.getElementById('hmSnack'); if (o) o.remove(); var b = document.createElement('div'); b.id = 'hmSnack'; b.setAttribute('role', 'status'); b.innerHTML = '<span>' + esc(tx) + '</span><button type="button">' + esc(t('تراجع')) + '</button>'; document.body.appendChild(b);
  var tm = setTimeout(function(){ b.remove(); }, 8000); b.querySelector('button').onclick = function(e){ e.stopPropagation(); clearTimeout(tm); b.remove(); undo(); statBump(); render(1); toast(t('تم التراجع')); }; }
function shClose(){ var b = document.getElementById('revBox'); if (b) b.remove(); document.documentElement.classList.remove('rev-on'); PV.ASN2 = PV.HAND2 = null; render(1); }
/* Handover: every ready point of one receiver in one minute. */
function handOpen(){ var G = {}; hmHand().forEach(function(x){ var k = x.type === 'مجمع' && x.co ? x.co : t(hoParty('owner')); (G[k] = G[k] || []).push(x.id); }); var L = Object.keys(G).sort(function(a, b){ return G[b].length - G[a].length; }); if (!L.length){ toast(t('لا نقاط جاهزة للتسليم')); return; } PV.HAND2 = { G:G, L:L, co:L[0], off:{}, to:null }; handDraw(); }
function handTo(co){ var m = PV.HM.handTo || (PV.HM.handTo = {}); return m[co] || coLiaison()[co] || ''; }
function handDraw(){ var H = PV.HAND2, ids = H.G[H.co], on = ids.filter(function(id){ return !H.off[id]; }), v = H.to == null ? handTo(H.co) : H.to;
  shBox('تسليم النقاط', '<div class="field"><label>' + esc(t('الجهة المستلمة')) + '</label><select id="ho2Co">' + H.L.map(function(c){ return '<option value="' + esc(c) + '"' + (c === H.co ? ' selected' : '') + '>' + esc(c) + ' (' + nm(H.G[c].length) + ')</option>'; }).join('') + '</select></div><div class="field"><label>' + esc(t('اسم المستلم')) + '</label><input id="ho2To" dir="auto" autocomplete="name" value="' + esc(v) + '"></div>'
    + '<div class="hm-list">' + ids.map(function(id){ var s = siteFind(id); return '<label class="hm-row"><input type="checkbox" data-ho2="' + esc(id) + '"' + (H.off[id] ? '' : ' checked') + '><span class="hm-m"><b>' + esc(hmTitle(s)) + '</b><small>' + esc(hmSub(s)) + '</small></span></label>'; }).join('') + '</div>', btn(t('تسليم') + ' ' + nPts(on.length), 'btn-primary', ' data-rv="handgo"' + (on.length ? '' : ' disabled'))); }
function handGo(){ var H = PV.HAND2, to = String((document.getElementById('ho2To') || {}).value || '').trim(); H.to = to; if (!to){ toast(t('اكتب اسم المستلم')); var e = document.getElementById('ho2To'); if (e) e.focus(); return; }
  var ids = H.G[H.co].filter(function(id){ return !H.off[id]; }); PV.HM.handTo[H.co] = to; var ok = ids.filter(function(id){ return revQuiet(function(){ return handSave(id, to, ''); }); }); shClose();
  if (ok.length) hmSnack(t('سُلّمت') + ' ' + nPts(ok.length) + ' ' + t('إلى') + ' ' + to, function(){ ok.forEach(function(id){ var r = STATE.inss[id]; if (!r || !r.hand) return; logEvent('تراجع عن تسليم — ' + id + ' · ' + r.hand.no, id); r.hand = null; CORE.set('inss', id, r); }); }); }

if (typeof document === 'object' && document.addEventListener){
  document.addEventListener('change', function(e){ var el = e.target; if (!el) return; if (el.id === 'rvAdd' && el.value && PV.REV){ PV.REV.kit[el.value] = 1; revDraw(); } else if (el.id === 'as2When' && PV.ASN2){ PV.ASN2.when = el.value; asnDraw(); } else if (el.id === 'ho2Co' && PV.HAND2){ PV.HAND2.co = el.value; PV.HAND2.to = null; handDraw(); } else if (el.getAttribute && el.getAttribute('data-ho2') && PV.HAND2){ PV.HAND2.to = (document.getElementById('ho2To') || {}).value; PV.HAND2.off[el.getAttribute('data-ho2')] = !el.checked; handDraw(); } });
  document.addEventListener('keydown', function(e){ if (e.key === 'Escape' && !document.getElementById('askBox') && document.getElementById('revBox')){ e.stopPropagation(); var pv = document.getElementById('phView'); if (pv) pv.remove(); else if (PV.REV) revClose(); else shClose(); } }, true);
  document.addEventListener('visibilitychange', function(){ if (document.hidden) revCommit(); }); if (typeof window === 'object') window.addEventListener('pagehide', revCommit);
}
