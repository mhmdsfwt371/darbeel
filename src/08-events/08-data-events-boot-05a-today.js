/* Today: what waits for this person now, and the shortest way to finish it. Every number here opens its own work. */
PV.HM = { more:0, all:'' };
var HM_GROUP = { back:['أُعيدت إليك', 'bad'], started:['بدأت ولم تكتمل', 'wrn'], late:['متأخرة', 'bad'], today:['اليوم', 'acc'], next:['القادمة', ''], stuck:['تعذّرت', ''] };
var HM_ORDER = ['back', 'started', 'late', 'today', 'next', 'stuck'];
function hmTitle(s){ return s.type === 'مجمع' && s.sign ? t('شاخص') + ' ' + s.sign : (s.name || s.id); }
function hmSub(s){ return [s.sq ? t('مربع') + ' ' + s.sq : '', t(s.zone || ''), s.type === 'مجمع' && s.sign ? (s.co || '') : t(s.type || '')].filter(Boolean).join(' \u00b7 '); }
function hmDays(at){ return Math.max(0, Math.floor((Date.now() - (+at || Date.now())) / 864e5)); }
function nPts(n){ return n === 1 ? t('نقطة واحدة') : n === 2 ? t('نقطتين') : nm(n) + ' ' + t(n > 2 && n < 11 ? 'نقاط' : 'نقطة'); }
function hmDn(n){ n = Math.abs(n); return n === 1 ? t('يوم واحد') : n === 2 ? t('يومين') : nm(n) + ' ' + t(n < 11 ? 'أيام' : 'يومًا'); }
function hmAgo(n){ return n < 1 ? t('اليوم') : n === 1 ? t('أمس') : hmDn(n); }
function hmState(x, td){
  if (!x || x.deleted || x.status === 'معتمد') return null;
  var when = String(x.when || ''), due = when && when < td ? 'late' : !when || when === td ? 'today' : 'next';
  if (x.kind === 'visit'){
    var r = STATE.recs[x.site], rv = svReview(r);
    if (rv === 'revisit') return { g:'back', why:r.revisitNote || '' };
    if (rv === 'approved' || rv === 'pending') return { g:'wait' };
    if (svStuck(r)) return { g:'stuck', why:t((whyOf(r.why) || {}).n || r.access || '') };
    return x.status === 'منفّذ' ? { g:'wait' } : { g:due };
  }
  if (x.kind === 'install'){
    var i = STATE.inss[x.site] || {};
    if (i.status === 'مُعاد') return { g:'back', why:i.why || '' };
    if (insDone(x.site)) return i.approved ? null : { g:'wait' };
    if (insStatusIs(i.status, 'متعذّر')) return { g:'stuck' };
    if (i.status === 'قيد التركيب' || i.status === 'مسودّة') return { g:'started' };
    return x.status === 'منفّذ' ? { g:'wait' } : { g:due };
  }
  return x.status === 'منفّذ' ? { g:'wait' } : { g:due };
}
function homeTasks(who){
  who = who || STATE.meta.name || ''; var td = dayKey(Date.now()), by = {}, wait = 0;
  Object.keys(STATE.tasks || {}).forEach(function(k){ var x = STATE.tasks[k]; if (!x || x.to !== who) return; var h = hmState(x, td); if (!h) return; if (h.g === 'wait'){ wait++; return; }
    var s = siteFind(x.site); if (!s) return; (by[h.g] = by[h.g] || []).push({ x:x, s:s, task:x, site:s, g:h.g, why:h.why || '' }); });
  var pos = (typeof ROUTE_POS !== 'undefined' && ROUTE_POS) || PV.MYPOS || null, out = [], from = pos;
  HM_ORDER.forEach(function(g){ var L = by[g]; if (!L) return;
    L.sort(function(a, b){ return String(a.x.when || '') < String(b.x.when || '') ? -1 : 1; });
    if (from && L.length < 400){ L = routeOrder(L, from); var z = L[L.length - 1]; from = { lat:z.site.lat, lng:z.site.lng }; }
    out = out.concat(L); });
  out.wait = wait; out.by = by; return out;
}
/* The next point after this one, in the order the person works. */
function homeNext(skip, kind){ return homeTasks().filter(function(o){ return o.x.site !== skip && o.g !== 'stuck' && (!kind || o.x.kind === kind); })[0] || null; }
function hmOpen(kind, id){
  if (kind === 'visit'){ formGo(id); POP_OPEN = false; CUR = 'svForm'; }
  else if (kind === 'install'){ formGo(id); POP_OPEN = false; CUR = 'insForm'; }
  else if (kind === 'maint' && seesPage('forms')){ FORM.site = id; goPage('maintForm'); }
  else { POP_SITE = id; POP_OPEN = true; CUR = 'map'; }
  render(1); try { window.scrollTo(0, 0); } catch (e){ LS_ERR = e; }
}
var HM_VERB = { visit:'ابدأ المسح', install:'ابدأ التركيب', maint:'سجّل الصيانة', dis:'ابدأ الفك' };
function hmWhen(o){ var w = o.x.when; return o.g === 'late' ? t('كانت') + ' ' + w : o.g === 'next' ? w : ''; }
function hmHero(o){
  var s = o.s, k = o.x.kind, g = HM_GROUP[o.g];
  return '<section class="hm-hero hm-' + (g[1] || 'n') + '"><div class="hm-tags"><b>' + esc(t(o.g === 'today' ? 'التالية' : g[0])) + '</b>'
    + (o.d != null ? '<span class="num">' + esc(kmTxt(o.d)) + '</span>' : '') + (hmWhen(o) ? '<span class="num">' + esc(hmWhen(o)) + '</span>' : '') + '</div>'
    + '<h2>' + esc(hmTitle(s)) + '</h2><p class="hm-sub">' + esc(hmSub(s)) + ' \u00b7 ' + bdi(s.id) + '</p>'
    + (o.why ? '<p class="hm-why">' + esc(o.why) + '</p>' : '')
    + '<div class="hm-act"><button type="button" class="btn btn-primary" data-hmgo="' + k + '|' + esc(s.id) + '">' + esc(t(HM_VERB[k] || 'افتح')) + '</button>'
    + (+s.lat ? '<a class="btn btn-secondary" target="_blank" rel="noopener" href="' + esc(mapsUrl(s.lat, s.lng, s.id)) + '">' + esc(t('الطريق إليها')) + '</a>' : '') + '</div></section>';
}
function hmRow(o){
  var s = o.s;
  return '<button type="button" class="hm-row" data-hmgo="' + o.x.kind + '|' + esc(s.id) + '"><span class="hm-m"><b>' + esc(hmTitle(s)) + '</b><small>' + esc(hmSub(s)) + (o.why ? ' \u2014 ' + esc(o.why) : '') + '</small></span>'
    + '<span class="hm-e">' + (o.d != null ? '<span class="num">' + esc(kmTxt(o.d)) + '</span>' : (hmWhen(o) ? '<span class="num">' + esc(hmWhen(o)) + '</span>' : '')) + '</span></button>';
}
/* Works outdoors: crews and their supervisors. */
function hmOut(){ return isFieldRole(ROLE) && rankOf(ROLE) < rankOf('dispatch') && effRole(ROLE) !== 'engineer'; }
function hmBar(){
  var on = STATE.meta.online !== false && (typeof navigator === 'undefined' || navigator.onLine !== false), q = (STATE.queue || []).filter(function(it){ return it && it.kind !== 'presence' && it.kind !== 'stats'; }).length + (typeof PHOTO_Q !== 'undefined' && PHOTO_Q ? PHOTO_Q.length : 0), h = '';
  if (hmOut()){ var r = attToday();
    h += !r || !r.in ? btn('بدأت يومي', 'btn-secondary btn-sm', ' data-attin="1"') : r.out ? '<span class="pill">' + esc(t('أنهيت')) + ' <b class="num">' + esc(hm(r.out.at)) + '</b></span>' : btn(t('أنهيت يومي') + ' \u00b7 ' + hm(r.in.at), 'btn-quiet btn-sm', ' data-attout="1"'); }
  if (!on) h += '<span class="pill wrn">' + esc(t('بلا شبكة')) + (q ? ' \u00b7 ' + nm(q) + ' ' + esc(t('محفوظة على جهازك')) : '') + '</span>';
  else if (q > 1) h += btn(nm(q) + ' ' + t('بانتظار الرفع'), 'btn-quiet btn-sm', ' data-pushnow="1"');
  return h ? '<div class="hm-bar">' + h + '</div>' : '';
}
function hmField(){
  var L = homeTasks(), h = '', lead = L[0], rest = L.slice(1), lim = 8 + PV.HM.more, seen = '', pos = (typeof ROUTE_POS !== 'undefined' && ROUTE_POS) || PV.MYPOS;
  if (!L.length){
    if (!L.wait && rankOf(ROLE) >= rankOf('supervisor')) return '';
    return '<section class="hm-hero hm-ok"><h2>' + esc(t(L.wait ? 'أنهيت كل ما أُسند إليك' : 'لا مهام مسندة إليك الآن')) + '</h2>' + (L.wait ? '<p class="hm-sub">' + nm(L.wait) + ' ' + esc(t('عند المهندس للاعتماد')) + '</p>' : '')
      + '<div class="hm-act">' + (seesPage('chat') ? btn('راسل المشرف', 'btn-primary', ' data-p="chat"') : '') + (seesPage('map') ? btn('افتح الخريطة', 'btn-secondary', ' data-p="map"') : '') + '</div></section>';
  }
  h += hmHero(lead) + (!pos ? '<div class="hm-bar">' + btn('رتّبها من موقعي', 'btn-quiet btn-sm', ' data-routego="1"') + '</div>' : '');
  if (rest.length){
    h += '<section class="hm-list">';
    rest.slice(0, lim).forEach(function(o){ if (o.g !== seen){ seen = o.g; h += '<h3><span>' + esc(t(HM_GROUP[o.g][0])) + '</span><b class="num">' + nm(L.by[o.g].length) + '</b></h3>'; } h += hmRow(o); });
    if (rest.length > lim) h += '<button type="button" class="hm-more" data-hmmore="' + (rest.length - lim) + '">' + esc(t('اعرض الباقي')) + ' <b class="num">' + nm(rest.length - lim) + '</b></button>';
    h += '</section>';
  }
  if (L.wait) h += '<p class="hm-foot">' + nm(L.wait) + ' ' + esc(t('عند المهندس للاعتماد')) + '</p>';
  return h;
}

/* Queues: one line for each decision or job that waits on this role, the oldest first. */
function hmOld(L, f){ var m = 0; L.forEach(function(x){ var a = +f(x) || 0; if (a && (!m || a < m)) m = a; }); return m; }
function hmPending(){ return Object.keys(STATE.recs || {}).filter(function(k){ return svReview(STATE.recs[k]) === 'pending' && siteFind(k); }).sort(function(a, b){ return (+STATE.recs[a].at || 0) - (+STATE.recs[b].at || 0); }); }
/* Pages of the office part arrive a moment after the first screen; until then these answer from the records themselves. */
function hmAp(r){ return svDone(r) && r.review === 'approved'; }
function hmBuys(){ return typeof buyPend === 'function' ? buyPend() : []; }
function hmKits(){ return (STATE.sites || []).filter(function(s){ var so = solutionOf(s.id); return hmAp(STATE.recs[s.id]) && (!so || so.status === 'مقترح') && !insDone(s.id); }).map(function(s){ return s.id; }); }
function hmQa(){ return Object.keys(STATE.inss || {}).filter(function(k){ return insDone(k) && !STATE.inss[k].approved && siteFind(k); }).sort(function(a, b){ return (+STATE.inss[a].at || 0) - (+STATE.inss[b].at || 0); }); }
function hmTaf(){ return typeof tafSites !== 'function' ? [] : tafSites().filter(function(q){ return !q.d && tafScopeOk(q.x); }).sort(function(a, b){ return (STATE.recs[a.x.id] ? 0 : 1) - (STATE.recs[b.x.id] ? 0 : 1); }).map(function(q){ return q.x.id; }); }
function hmCam(){ return (STATE.sites || []).filter(function(x){ return capScope(x) && !capDecision(x.id); }).sort(function(a, b){ return (STATE.recs[a.id] ? 0 : 1) - (STATE.recs[b.id] ? 0 : 1); }).map(function(x){ return x.id; }); }
function hmWork(kinds){ return Object.keys(STATE.workReqs || {}).map(function(k){ return STATE.workReqs[k]; }).filter(function(r){ return r && r.status !== 'تم' && kinds.indexOf(r.kind) > -1; }).sort(function(a, b){ return (+a.at || 0) - (+b.at || 0); }); }
function hmFree(kind){ return (STATE.sites || []).filter(function(s){ var l = lifeOf(s); return (kind === 'install' ? l === 'ready' && (solutionOf(s.id) || {}).status === 'معتمد' : l === 'todo' || l === 'tomorrow' || l === 'none') && !taskKindOf(s.id, kind) && !asnOf(s.id); }); }
function hmHand(){ return (STATE.sites || []).filter(function(x){ return handReady(x) && !(typeof handBlock === 'function' && handBlock(x.id)); }); }
function hmQueues(){
  var r = effRole(ROLE), Q = [], put = function(n, label, verb, act, old, tone, sub){ if (n) Q.push({ n:n, l:label, v:verb, a:act, o:old, c:tone || '', s:sub || '' }); };
  if (may('approve')){
    var p = hmPending(); put(p.length, 'زيارات تنتظر اعتمادك', 'راجع', 'rev|visit', hmOld(p, function(k){ return STATE.recs[k].at; }), 'acc');
    var q = hmQa(); put(q.length, 'تركيبات تنتظر التدقيق', 'راجع', 'rev|qa', hmOld(q, function(k){ return STATE.inss[k].at; }), 'acc');
    var kt = hmKits(); put(kt.length, 'نقاط تحتاج تحديد أجهزتها', 'حدّدها', 'rev|kit', 0, '');
    var b = hmBuys().filter(function(x){ return x.st !== 'مرفوض'; }); put(b.length, 'مشتريات تنتظر اعتمادك', 'راجع', 'rev|buy', hmOld(b, function(x){ return x.at; }), 'acc');
    var hd = hmHand(); put(hd.length, 'نقاط جاهزة للتسليم', 'سلّمها', 'hand', hmOld(hd, function(x){ return STATE.inss[x.id].apprAt || STATE.inss[x.id].at; }), '');
    var fx = fixList().filter(function(x){ return x.status === 'مطلوب'; }).concat(coReqList()); put(fx.length, 'طلبات تصويب وشركات', 'راجع', 'p|appr', hmOld(fx, function(x){ return x.at; }), '');
  }
  if (r === 'dispatch'){ var tf = hmTaf(); put(tf.length, 'نقاط ممرات تنتظر قرارك', 'راجع', 'rev|taf', 0, 'acc'); }
  if (typeof capMay === 'function' && capMay()){ var cm = hmCam(); put(cm.length, 'كاميرات تنتظر القرار', 'راجع', 'rev|cam', 0, ROLE === 'c_mcam' ? 'acc' : ''); }
  if (rankOf(ROLE) >= rankOf('supervisor') && may('edit')){
    var fi = hmFree('install'), fv = hmFree('visit');
    put(fi.length, 'نقاط جاهزة للتركيب بلا فني', 'وزّعها', 'asn|install', 0, ''); put(fv.length, 'نقاط لم تُزر وبلا فني', 'وزّعها', 'asn|visit', 0, '');
  }
  if (may('edit') && typeof NCRS !== 'undefined'){ var nc = NCRS.filter(function(x){ return x.st !== 'مغلق' && x.st !== 'ملغى'; }); if (seesPage('survey') && tabsOf('survey').some(function(tb){ return tb[0] === 'ncr'; })) put(nc.length, 'بلاغات عدم مطابقة مفتوحة', 'افتح', 'p|ncr', hmOld(nc, function(x){ return x.at; }), 'bad'); }
  if (seesRaw('ships') && (may('inventory') || may('money'))){ var td = dayKey(Date.now()), sh = Object.keys(STATE.ships || {}).map(function(k){ return STATE.ships[k]; }).filter(function(x){ return x && !x.got && x.eta && x.eta < td; }); put(sh.length, 'شحنات تأخرت عن موعدها', 'افتح', 'p|ships', hmOld(sh, function(x){ return Date.parse(x.eta); }), 'bad', sh.slice(0, 2).map(function(x){ return t(x.item); }).join('، ')); }
  if ((r === 'buyer' || r === 'acct') && seesRaw('buys')){ var bp = hmBuys(), rj = bp.filter(function(x){ return x.st === 'مرفوض'; }), bw = bp.filter(function(x){ return x.st !== 'مرفوض'; }); put(rj.length, 'مشتريات رُدّت إليك', 'افتح', 'p|buys', 0, 'bad'); put(bw.length, 'مشتريات عند المهندس للاعتماد', 'افتح', 'p|buys', hmOld(bw, function(x){ return x.at; }), ''); }
  if (seesRaw('risks') && /^(admin|engineer|exec)$/.test(r) && typeof risksList === 'function'){ var rk = risksList().filter(function(x){ return riskSt(x) !== 'مغلق' && /^(حرج|وقع فعلًا)$/.test(riskLv(x).t); }); put(rk.length, 'مخاطر حرجة مفتوحة', 'افتح', 'p|risks', 0, 'bad', rk.slice(0, 1).map(function(x){ return x.t + (x.own ? ' \u2014 ' + x.own : ''); }).join('')); }
  if (/^(viewer|exec)$/.test(r) && ROLE !== 'c_mcam' && seesRaw('stuck')){ var st = Object.keys(STATE.recs || {}).filter(function(k){ return svStuck(STATE.recs[k]) && siteFind(k); }); put(st.length, 'نقاط تعذّر الوصول إليها', 'افتح', 'p|stuck', hmOld(st, function(k){ return STATE.recs[k].stuckSince || STATE.recs[k].at; }), 'bad'); }
  if (/^(admin|engineer|exec)$/.test(r) && seesRaw(r === 'exec' ? 'solution' : 'invb')){ var sh0 = hmShort(); put(sh0.length, 'أصناف أقل من المطلوب للتركيب', 'افتح', 'p|invb', 0, 'bad', sh0.slice(0, 2).map(function(x){ return t(itemName(x.c)) + ' (' + nm(x.need - x.have) + ')'; }).join('، ')); }
  return Q;
}
/* What the approved kits still need against what the store and the crews hold: the installs that will stop first. */
function hmShort(){
  var N = {}, B = {}; Object.keys(STATE.inss || {}).forEach(function(k){ var r = STATE.inss[k], so = r && r.solution; if (!so || so.status !== 'معتمد' || insDone(k)) return; Object.keys(so.items || {}).forEach(function(c){ N[itemKey(c)] = (N[itemKey(c)] || 0) + cfgN(so.items[c]); }); });
  if (!(STATE.moves || []).length) return []; stockBalance().forEach(function(b){ B[b.key] = b.store + b.custody; });
  return Object.keys(N).map(function(c){ return { c:c, need:Math.round(N[c]), have:Math.max(0, Math.round(B[c] || 0)) }; }).filter(function(x){ return x.need > x.have; }).sort(function(a, b){ return (b.need - b.have) - (a.need - a.have); });
}
function hmQueueHtml(Q){
  if (!Q.length) return '';
  var A = Q.filter(function(q){ return q.c; }), B = Q.filter(function(q){ return !q.c; });
  if (A.length && B.length) return hmQueueHtml(A) + hmQueueHtml(B);
  Q.sort(function(a, b){ return (a.c === 'bad' ? 0 : 1) - (b.c === 'bad' ? 0 : 1); });
  return '<section class="hm-q">' + (B.length && may('approve') ? '<h3>' + esc(t('شغل مفتوح')) + '</h3>' : '') + Q.map(function(q){ var d = q.o ? hmDays(q.o) : 0;
    return '<button type="button" class="hm-qi ' + q.c + '" data-hmq="' + q.a + '"><b class="num">' + nm(q.n) + '</b><span class="hm-m"><strong>' + esc(t(q.l)) + '</strong>'
      + (d > 0 || q.s ? '<small>' + [d > 0 ? esc(t('أقدمها منذ')) + ' ' + esc(hmAgo(d)) : '', esc(q.s)].filter(Boolean).join(' \u00b7 ') + '</small>' : '') + '</span><i>' + esc(t(q.v)) + '</i></button>'; }).join('') + '</section>';
}
/* Workshop and store: the request itself, done from its own line. */
function hmWorkHtml(){
  var r = effRole(ROLE), K = r === 'cprep' ? ['prep'] : r === 'casm' ? ['asm'] : r === 'store' ? ['issue'] : null; if (!K) return '';
  var L = hmWork(K); if (!L.length) return '<section class="hm-hero hm-ok"><h2>' + esc(t('لا طلبات مفتوحة')) + '</h2></section>';
  return '<section class="hm-list"><h3><span>' + esc(t(r === 'store' ? 'طلبات الصرف' : r === 'cprep' ? 'طلبات التهيئة' : 'طلبات التجميع')) + '</span><b class="num">' + nm(L.length) + '</b></h3>' + L.map(function(x){ var left = cfgN(x.qty) - cfgN(x.qtyDone);
    return '<div class="hm-wr"><span class="hm-m"><b>' + bdi(itemName(x.item)) + '</b><small>' + [x.to ? esc(t('إلى')) + ' ' + esc(dispName(x.to)) : '', esc(x.no || ''), cfgN(x.qtyDone) ? nm(x.qtyDone) + ' ' + esc(t('من')) + ' ' + nm(x.qty) : ''].filter(Boolean).join(' \u00b7 ') + '</small></span>'
      + '<input type="number" inputmode="numeric" min="1" max="' + left + '" value="' + left + '" data-hmqty="' + esc(x.id) + '" aria-label="' + esc(t('الكمية')) + '">' + btn(r === 'store' ? 'صُرفت' : 'تمّت', 'btn-primary btn-sm', ' data-hmwr="' + esc(x.id) + '"') + '</div>'; }).join('') + '</section>';
}
/* Who holds what up: owners of late work, with how long. */
function hmOwners(){
  if (rankOf(ROLE) < rankOf('supervisor') || !(may('edit') || effRole(ROLE) === 'exec')) return '';
  var td = dayKey(Date.now()), M = {}, me = STATE.meta.name || '', team = effRole(ROLE) === 'supervisor' ? techsList().filter(function(p){ return p.sup === me; }).map(function(p){ return p.n; }) : [];
  Object.keys(STATE.tasks || {}).forEach(function(k){ var x = STATE.tasks[k], h = hmState(x, td); if (!h || !/late|back|stuck|started/.test(h.g) || !x.to || (team.length && team.indexOf(x.to) < 0)) return;
    if (h.g === 'started' && !(x.when && x.when < td)) return;
    var o = M[x.to] || (M[x.to] = { n:x.to, late:0, back:0, stuck:0, old:'' }); if (h.g === 'started') o.late++; else o[h.g]++; if (x.when && (!o.old || x.when < o.old)) o.old = x.when; });
  var L = Object.keys(M).map(function(k){ return M[k]; }).sort(function(a, b){ return (b.late + b.back + b.stuck) - (a.late + a.back + a.stuck); }); if (!L.length) return '';
  return '<section class="hm-list"><h3><span>' + esc(t('متوقف عند')) + '</span></h3>' + L.slice(0, 6).map(function(o){
    var bits = [o.late ? nm(o.late) + ' ' + t('متأخرة') : '', o.back ? nm(o.back) + ' ' + t('مُعادة') : '', o.stuck ? nm(o.stuck) + ' ' + t('متعذّرة') : ''].filter(Boolean).join(' \u00b7 ');
    return '<div class="hm-row"><button type="button" class="hm-m" data-hmwho="' + esc(o.n) + '"><b>' + esc(dispName(o.n)) + '</b><small>' + esc(bits) + (o.old ? ' \u00b7 ' + esc(t('منذ')) + ' ' + esc(hmAgo(hmDays(Date.parse(o.old)))) : '') + '</small></button>'
      + (may('edit') && o.n !== STATE.meta.name ? btn((PV.HM.told || {})[o.n] ? 'ذُكّر' : 'ذكّره', 'btn-quiet btn-sm', ' data-hmtell="' + esc(o.n) + '"' + ((PV.HM.told || {})[o.n] ? ' disabled' : '')) : '') + '</div>'; }).join('') + '</section>';
}
/* Dates read as people say them; the year shows when it is not this one. */
function hmDate(d){ var x = typeof d === 'number' ? dayKey(d) : String(d || ''); return x ? fmtDate(x, x.slice(0, 4) === dayKey(Date.now()).slice(0, 4) ? { day:'numeric', month:'long' } : { day:'numeric', month:'long', year:'numeric' }) : ''; }
/* On a phone the top bar keeps the project, the page and sync; the helpers move to the foot of the menu. */
function barTools(){
  var pb = CUR === 'home' && document.querySelector('#content [data-pushnow]'); if (pb && !(STATE.queue || []).length) pb.remove();
  var T = document.querySelector('.topbar-tools'), F = document.querySelector('.sidebar-foot'), B = document.querySelector('.topbar'); if (!T || !F || !B || typeof window.matchMedia !== 'function') return;
  var m = !!window.matchMedia('(max-width:720px)').matches; if (m && T.parentNode !== F) F.insertBefore(T, F.firstChild); else if (!m && T.parentNode !== B) B.appendChild(T);
  if (!barTools.on){ barTools.on = 1; window.addEventListener('resize', barTools); }
}
/* Where the project stands against its dates, from the work itself. */
function hmStage(name, done, tot, due, week, page){
  var left = Math.max(0, tot - done), rate = week / 7, days = rate > 0 ? Math.ceil(left / rate) : 0, eta = days ? Date.now() + days * 864e5 : 0, lateBy = due && eta && eta > due ? Math.ceil((eta - due) / 864e5) : 0;
  var v = !left ? ['اكتمل', 'ok'] : !due ? ['', ''] : due < Date.now() ? [t('فات موعده') + ' ' + hmDate(due), 'bad'] : !rate ? [t('لا إنجاز منذ أسبوع'), 'bad'] : lateBy ? [t('يتأخر') + ' ' + hmDn(lateBy), 'bad'] : ['يلحق موعده', 'ok'];
  var need = due > Date.now() && left ? Math.ceil(left / Math.max(1, (due - Date.now()) / 864e5)) : 0, pace = need && lateBy ? nm(Math.round(rate * 10) / 10) + ' ' + t('في اليوم والمطلوب') + ' ' + nm(need) : '';
  var p = tot ? Math.floor(done / tot * 100) : 0, tag = page && seesPage(PARENT[page] || page) ? ['button type="button" data-p="' + page + '"', 'button'] : ['div', 'div'];
  return '<' + tag[0] + ' class="hm-st"><span class="hm-sth"><b>' + esc(t(name)) + '</b><span class="num">' + nm(p) + '٪</span></span><span class="hm-track"><i style="width:' + p + '%"></i></span><small>' + nm(done) + ' ' + esc(t('من')) + ' ' + nm(tot) + (v[0] ? ' \u00b7 <em class="' + v[1] + '">' + esc(t(v[0])) + '</em>' : '') + (due && left && due >= Date.now() ? ' \u00b7 <time>' + esc(hmDate(due)) + '</time>' : '') + (pace ? '<br>' + esc(pace) : '') + '</small></' + tag[1] + '>';
}
function hmProject(){
  var r = effRole(ROLE); if (!(rankOf(ROLE) >= rankOf('supervisor') || r === 'viewer') || (typeof roleOnly === 'function' && roleOnly()) || isCrewRole(ROLE)) return '';
  var S = siteStats(), tot = S.total || (STATE.sites || []).length, wk = Date.now() - 7 * 864e5, ap = 0, apW = 0, ins = 0, insW = 0, ho = 0, hoW = 0;
  Object.keys(STATE.recs || {}).forEach(function(k){ var x = STATE.recs[k]; if (hmAp(x)){ ap++; if ((+x.at || 0) > wk) apW++; } });
  Object.keys(STATE.inss || {}).forEach(function(k){ var x = STATE.inss[k]; if (insDone(k)){ ins++; if ((+x.at || 0) > wk) insW++; } if (x && x.hand){ ho++; if ((+x.hand.at || 0) > wk) hoW++; } });
  var M = mileList().filter(function(m){ return mileDone(m) < 1 && mileDateOf(m); }).slice(0, 3), td = dayKey(Date.now()), last = mileList().map(mileDateOf).filter(Boolean), dH = 0;
  mileList().forEach(function(m){ if (/تسليم/.test(m.n) && !dH) dH = Date.parse(mileDateOf(m)) || 0; });
  return (typeof prjPath === 'function' ? '<div class="hm-path">' + prjPath(prjStage(prjSum()), 0, prjSum()) + '</div>' : '') + '<section class="hm-proj">' + hmStage('المسح', ap, tot, +cfgGet('dueSurvey') || 0, apW, 'pace') + hmStage('التركيب', ins, tot, +cfgGet('dueInstall') || 0, insW, 'pace') + hmStage('التسليم', ho, tot, dH, hoW, may('approve') ? 'hand' : 'pace') + '</section>'
    + (M.length ? '<section class="hm-list"><h3><span>' + esc(t('المواعيد')) + '</span></h3>' + M.map(function(m){ var d = mileDateOf(m), n = Math.ceil((Date.parse(d) - Date.now()) / 864e5), w = typeof wbsRow === 'function' ? wbsRow(m.id) : null, dep = m.dep ? (mileList().filter(function(x){ return x.id === m.dep; })[0] || {}).n : '';
        return '<button type="button" class="hm-row" data-p="' + (seesPage('wbs') ? 'wbs' : 'miles') + '"><span class="hm-m"><b>' + esc(t(m.n)) + '</b><small>' + [w && w.resp ? esc(t(w.resp)) : '', dep ? esc(t('بعد')) + ' ' + esc(dep) : ''].filter(Boolean).join(' \u00b7 ') + '</small></span><span class="hm-e"><b class="' + (d < td ? 'bad' : '') + '">' + esc(hmDate(d)) + '</b><small>' + (d < td ? esc(t('متأخر')) + ' ' : esc(t('بعد')) + ' ') + esc(hmDn(n)) + '</small></span></button>'; }).join('') + '</section>' : '');
}
function hmMoney(){ var cap = cfgN(cfgGet('budCap')) || 0, sp = buysSpent(); if (!cap) return ''; var p = Math.min(100, Math.round(sp / cap * 100)); return '<section class="hm-proj"><button type="button" class="hm-st" data-hmq="p|buys"><span class="hm-sth"><b>' + esc(t('المنصرف من الميزانية')) + '</b><span class="num">' + nm(p) + '٪</span></span><span class="hm-track"><i style="width:' + p + '%"></i></span><small>' + nm(sp) + ' ' + esc(t('من')) + ' ' + nm(cap) + ' ' + esc(t('ريال')) + '</small></button></section>'; }
function hmVehicle(){
  if (!seesRaw('myveh') && effRole(ROLE) !== 'driver') return ''; var me = STATE.meta.name || '', a = Object.keys(STATE.vehAsn || {}).map(function(k){ return STATE.vehAsn[k]; }).filter(function(x){ return x && x.to === me && !x.end; })[0], v = a && vehOf(a.veh);
  if (!v) return ''; var td = Date.now(), ex = [['الاستمارة', v.licExp], ['التأمين', v.insExp]].filter(function(e){ return e[1]; });
  return '<section class="hm-hero hm-n"><div class="hm-tags"><b>' + esc(t('سيارتي')) + '</b></div><h2>' + bdi(v.plate) + '</h2><p class="hm-sub">' + esc(v.model || '') + '</p><p class="hm-exp">' + ex.map(function(e){ var n = Math.ceil((Date.parse(e[1]) - td) / 864e5); return '<span class="pill ' + (n < 0 ? 'bad' : n < 30 ? 'wrn' : 'ok') + '">' + esc(t(e[0])) + ' <b class="num">' + esc(e[1]) + '</b></span>'; }).join(' ') + '</p>'
    + (seesRaw('myveh') ? '<div class="hm-act">' + btn('سجّل العداد أو عطلًا', 'btn-primary', ' data-p="myveh"') + '</div>' : '') + '</section>';
}
function homeBody(){
  if (!drbChunkState().ready) drbChunkState().waiting = CUR;
  if (hmLoading()) return '<div class="hm" aria-busy="true"><div class="hm-sk"></div><div class="hm-sk"></div><div class="hm-sk"></div></div>';
  hmPull(); var fld = isFieldRole(ROLE) && !/^(cprep|casm|driver|helper)$/.test(effRole(ROLE)), Q = hmQueues(), mine = homeTasks().length, h = hmBar();
  var car = effRole(ROLE) === 'driver' ? hmVehicle() : ''; h += car;
  h += hmWorkHtml();
  if (fld && (mine || rankOf(ROLE) < rankOf('supervisor'))) h += hmField();
  else if (/^(driver|helper)$/.test(effRole(ROLE)) && (mine || !car)) h += hmField();
  h += hmQueueHtml(Q);
  if (!Q.length && !mine && (rankOf(ROLE) >= rankOf('supervisor') && may('edit') || /^(dispatch|buyer|acct)$/.test(effRole(ROLE)) || ROLE === 'c_mcam')) h += '<section class="hm-hero hm-ok"><h2>' + esc(t('لا شيء ينتظرك الآن')) + '</h2></section>';
  if (/^(buyer|acct|exec)$/.test(effRole(ROLE))) h += hmMoney();
  h += '<div class="hm-two">' + hmOwners() + '<div>' + hmProject() + '</div></div>';
  if (hmOut() && seesPage('map')) h += '<details class="xbar" data-fold="tools"' + (PV.HM.fold_tools ? ' open' : '') + '><summary>' + esc(t('أدوات الميدان')) + '</summary>' + fieldHelperCard() + '</details>';
  return '<div class="hm">' + h + '</div>';
}
/* Before the first records arrive there is nothing to say yet; "no tasks" would be wrong. */
function hmLoading(){
  if (STATE.meta.lastSync || !FB.ready || Object.keys(STATE.tasks || {}).length || Object.keys(STATE.recs || {}).length || (typeof navigator !== 'undefined' && navigator.onLine === false)) return false;
  if (!PV.HM.t0){ PV.HM.t0 = Date.now(); setTimeout(function(){ if (CUR === 'home') render(1); }, 9000); } return Date.now() - PV.HM.t0 < 8500;
}
PAGE.home = { t:'اليوم', l:'ما ينتظرك الآن أولًا، ثم موقف المشروع.', body:homeBody };
Object.defineProperty(PAGE.home, 'm', { get:function(){ return fmtDate(Date.now()); }, enumerable:true });

/* A field phone holds only its owner's records, so the approved kit and the returned visit of a point assigned to them are fetched by the point. */
PV.HM_PULL = {};
function hmPull(){
  if (!isCrewRole(ROLE) || !FB.ready || !FB.db) return;
  var td = Date.now(), ask = []; Object.keys(STATE.tasks || {}).forEach(function(k){ var x = STATE.tasks[k]; if (!x || x.to !== STATE.meta.name || x.status === 'معتمد') return; var col = x.kind === 'install' ? 'inss' : x.kind === 'visit' ? 'recs' : ''; if (!col) return; var key = col + '|' + x.site; if (td - (PV.HM_PULL[key] || 0) < 3e5) return; PV.HM_PULL[key] = td; ask.push([col, x.site]); });
  if (!ask.length) return; ask = ask.slice(0, 120); var got = 0;
  Promise.all(ask.map(function(a){ return DB.col(a[0]).doc(a[1]).get().then(function(d){ FB.readCount = (FB.readCount || 0) + 1; if (d && d.exists && CORE.applyDoc(a[0], d.id, d.data())) got++; }).catch(function(e){ LS_ERR = e; delete PV.HM_PULL[a[0] + '|' + a[1]]; }); }))
    .then(function(){ if (got){ statBump(); if (CUR === 'home' || CUR === 'mywork') render(1); } });
}
/* Cameras, routers and readers carry a serial; boxes, antennas and breakers do not. */
function hasSerial(c){ if (prjGen()) return !!(prjItem(c) || {}).sr; return /^(cam|rtr|rdr)/.test(c) || /كاميرا|راوتر|قارئ/.test(itemName(c)) && !/هوائي|بوكس|صندوق/.test(itemName(c)); }
function homeClick(e){
  var c = function(a){ return e.target.closest ? e.target.closest('[' + a + ']') : null; }, x, v;
  if ((x = c('data-hmgo'))){ v = x.getAttribute('data-hmgo').split('|'); hmOpen(v[0], v[1]); return true; }
  if ((x = c('data-hmmore'))){ PV.HM.more += Math.min(30, +x.getAttribute('data-hmmore')); render(1); return true; }
  if ((x = c('data-hmq'))){ v = x.getAttribute('data-hmq').split('|'); if (v[0] === 'rev') revOpen(v[1]); else if (v[0] === 'asn') asnOpen(v[1]); else if (v[0] === 'hand') handOpen(); else { goPage(v[1]); render(1); } return true; }
  if ((x = c('data-hmwr'))){ var id = x.getAttribute('data-hmwr'), q = document.querySelector('[data-hmqty="' + id + '"]'), r0 = JSON.parse(JSON.stringify(STATE.workReqs[id])), n0 = (STATE.moves || []).length; workReqComplete(id, q ? q.value : 0);
    if (cfgN(STATE.workReqs[id].qtyDone) !== cfgN(r0.qtyDone)) hmSnack(itemName(r0.item) + ' \u00d7' + nm(q.value) + ' ' + t('سُجّلت'), function(){ var m = STATE.moves[n0]; if (m){ STATE.moves.splice(n0, 1); CORE.set('moves', m.id, null); } STATE.workReqs[id] = r0; CORE.set('workReqs', id, r0); }); return true; }
  if ((x = c('data-hmtell'))){ v = x.getAttribute('data-hmtell'); notifPush('تذكير', t('لديك مهام متأخرة، ابدأ بها اليوم'), { to:v, lv:'مهم' }); (PV.HM.told = PV.HM.told || {})[v] = 1; toast(t('وصله التذكير')); render(1); return true; }
  if ((x = c('data-hmwho'))){ REG_Q = x.getAttribute('data-hmwho'); PV.REG_ST = ''; goPage(seesPage('req') ? 'reqreg' : 'mywork'); render(1); return true; }
  if ((x = c('data-fc'))){ v = x.getAttribute('data-fc').split('|'); FORM[v[0]] = FORM[v[0]] === v[1] ? '' : v[1]; Array.prototype.forEach.call(x.parentNode.children, function(b){ b.classList.toggle('on', b === x && !!FORM[v[0]]); b.setAttribute('aria-pressed', String(b === x && !!FORM[v[0]])); }); if (typeof SVD === 'object'){ SVD.dirty = true; svDraftSoon(); } formBar(); return true; }
  if ((x = c('data-as2'))){ var A = PV.ASN2; if (!A) return true; v = x.getAttribute('data-as2').split('|'); if (v[0] === 'to'){ A.to = v[1]; if (typeof asn2Pick === 'function') asn2Pick(A); } else if (v[0] === 'n'){ A.n = +v[1]; if (typeof asn2Pick === 'function') asn2Pick(A); } else if (v[0] === 'when') A.when = v[1]; else if (v[0] === 'x') A.ids = A.ids.filter(function(i){ return i !== v[1]; });
    else if (v[0] === 'go'){ var res = asnAdd(A.ids, A.to, A.kind, A.when), who = A.to; if (!res.ok.length){ if (res.why) gateSay(res.why); else toast(t('لم تُسند أي نقطة')); return true; } shClose(); hmSnack(t('أُسندت') + ' ' + nPts(res.ok.length) + ' ' + t('إلى') + ' ' + dispName(who) + (res.no ? ' \u00b7 ' + nm(res.no) + ' ' + t('لم تُسند') : ''), function(){ res.ok.forEach(function(k){ var tk = STATE.tasks[k]; if (tk && tk.status === 'مطلوب') CORE.rm('tasks', k); }); }); return true; } asnDraw(); return true; }
  if ((x = c('data-rvq'))){ v = x.getAttribute('data-rvq').split('|'); var K = PV.REV.kit; K[v[0]] = (K[v[0]] || 0) + (+v[1]); if (K[v[0]] <= 0) delete K[v[0]]; revDraw(); return true; }
  if ((x = c('data-rvwhy'))){ revNo(x.getAttribute('data-rvwhy')); return true; }
  if ((x = c('data-rv'))){ v = x.getAttribute('data-rv'); if (v === 'x') revClose(); else if (v === 'close') shClose(); else if (v === 'ok') revOk(); else if (v === 'skip'){ PV.REV.i++; PV.REV.kit = null; revDraw(); } else if (v === 'undo') revUndo(); else if (v === 'batch') revBatch(); else if (v === 'handgo') handGo();
    else if (v === 'no'){ if (PV.REV.k === 'cam'){ var cid = PV.REV.ids[PV.REV.i]; revClose(); capStart(cid); POP_SITE = cid; POP_OPEN = true; CUR = 'map'; render(); } else { PV.REV.no = true; revDraw(); } } else if (v === 'nox'){ PV.REV.no = false; revDraw(); } else if (v === 'nogo') revNo((document.getElementById('rvNote') || {}).value);
    else if (v === 'map'){ var mid = PV.REV.ids[PV.REV.i]; revClose(); POP_SITE = mid; POP_OPEN = true; CUR = 'map'; render(); if (typeof mapFlySoon === 'function') mapFlySoon(mid); } return true; }
  if (c('data-svsave') || c('data-svnext')){ if (fmStop('sv')) return true; }
  if (c('data-inssave')){ if (fmStop('ins')) return true; }
  return false;
}
if (typeof document === 'object' && document.addEventListener) document.addEventListener('toggle', function(e){ var d = e.target; if (d && d.getAttribute && d.getAttribute('data-fold')) PV.HM['fold_' + d.getAttribute('data-fold')] = d.open; }, true);

/* The phone's back button closes what is open, then goes to the page before, instead of leaving the system. */
PV.BACK = [];
function backMark(id){ if (!STATE.meta || !STATE.meta.name || CUR === id || PV.BACKING) return; if (seesRaw(CUR) || CUR === 'home') PV.BACK.push([CUR, PTAB[CUR] || '']); if (PV.BACK.length > 30) PV.BACK.shift(); backPush(); }
function backPush(){ try { if (!history.state) history.replaceState({ drb:'b' }, ''); history.pushState({ drb:1 }, ''); } catch (e){ LS_ERR = e; } }
function backShut(){
  var q = function(s){ return document.querySelector(s); }, x;
  if ((x = q('#phView'))){ x.remove(); return true; }
  if ((x = q('#askBox'))){ x.dispatchEvent(new KeyboardEvent('keydown', { key:'Escape', bubbles:true, cancelable:true })); return true; }
  if (!q('#revBox, .svpop, body.nav-open') && !(typeof ROUTE === 'object' && ROUTE.on) && !QUEUE_OPEN && !HELP_OPEN && !POP_OPEN && !ASN_OPEN && !MAP_FILT_OPEN && !CO_OPEN && !EXP_OPEN) return false;
  document.body.dispatchEvent(new KeyboardEvent('keydown', { key:'Escape', bubbles:true, cancelable:true })); return true;
}
function backGo(){
  if (!history.state) return;   /* a link inside the page, not the back button */
  if (!STATE.meta || !STATE.meta.name) return; if (ASSIST_OPEN || (typeof SVQ !== 'undefined' && SVQ.id)) return;
  if (backShut()){ backPush(); return; }
  var b = null; while (PV.BACK.length && (!b || b[0] === CUR)) b = PV.BACK.pop();
  if (!b || b[0] === CUR){ if (CUR === 'home') return; b = ['home', '']; backPush(); }
  PV.BACKING = 1; try { goPage(b[1] || b[0]); render(1); } finally { PV.BACKING = 0; }
}
if (typeof window !== 'undefined' && window.addEventListener) window.addEventListener('popstate', backGo, true);
if (typeof document === 'object' && document.addEventListener) document.addEventListener('click', function(){ if (STATE.meta && STATE.meta.name && typeof history === 'object' && !(history.state && (history.state.drb === 1 || history.state.assist || history.state.svq))) backPush(); }, true);
