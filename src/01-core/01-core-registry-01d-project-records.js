/* The first records of a new project: its plan over five stages, its points, its budget and targets. Used by the new-project form and by the ready examples alike. */
PV.STAGES = [['plan', 'التخطيط'], ['survey', 'المسح الميداني'], ['exec', 'التنفيذ'], ['hand', 'التسليم'], ['eval', 'التقييم']];
function isoAdd(d, n){ return new Date(Date.parse(d + 'T00:00:00Z') + Math.round(n) * 864e5).toISOString().slice(0, 10); }
function isoGap(a, b){ return Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5); }
/* Plan rows by share of the whole period; an "auto" row is measured from the records, not typed. */
function prjPlan(P){
  var D = Math.max(10, isoGap(P.start, P.end)), R = [], L = P.lang || 'ar', off = (PV.GEO[P.geo] || PV.GEO.SA)[3]; off = Array.isArray(P.off) ? P.off : off;
  var wd = function(a, b){ var n = 0; for (var d = a; d <= b; d = isoAdd(d, 1)) if (off.indexOf(new Date(d + 'T00:00:00Z').getUTCDay()) < 0) n++; return n; };
  var add = function(id, n, a, b, x){ var s = isoAdd(P.start, D * a), e = isoAdd(P.start, D * b); x = x || {}; R.push({ id:id, n:n, s:x.ms ? e : s, e:e, dur:x.ms ? 0 : Math.max(1, wd(s, e)), pct:0, type:x.ms ? 'معلم' : 'مهمة', resp:x.r || 'مدير المشروع', party:x.p || 'المقاول', w:'', ms:x.ms ? 'محضر اعتماد' : 'نسبة إنجاز', auto:x.auto || '', zone:x.zone || '' }); };
  var T = function(s, z){ return z ? t(s) + ' ' + z : t(s); }, Z = P.zones || [], n = Math.max(1, Z.length);
  add('1', T('التخطيط'), 0, .14); add('1.1', T('اعتماد النطاق ومعايير النجاح'), 0, .04, { p:'العميل' }); add('1.2', T('خطة الموارد والميزانية'), .02, .08); add('1.3', T('التصاريح والتنسيق مع الجهات'), .03, .13, { p:'العميل' }); add('1.4', T('اعتماد الخطة'), 0, .14, { ms:1, p:'العميل' });
  add('2', T('المسح الميداني'), .12, .38); Z.forEach(function(z, i){ add('2.' + (i + 1), T('مسح', z), .12 + .2 * i / n, .12 + .2 * (i + 1) / n + .02, { r:'فريق المسح', auto:'sv', zone:z }); }); add('2.' + (n + 1), T('اعتماد المسح وأجهزة كل نقطة'), .16, .37, { r:'المهندس', auto:'kit' }); add('2.' + (n + 2), T('اكتمال المسح'), .12, .38, { ms:1, auto:'sv' });
  add('3', T('التنفيذ'), .2, .8); var k = 0; (P.supply || []).forEach(function(s, i){ add('3.' + (++k), T(s[0]), .2 + .08 * i, .38 + .08 * i, { r:s[1] === 'buy' ? 'المشتريات' : 'المهندس' }); }); Z.forEach(function(z, i){ add('3.' + (++k), T('تركيب', z), .4 + .36 * i / n, .4 + .36 * (i + 1) / n + .01, { r:'فريق التركيب', auto:'ins', zone:z }); }); add('3.' + (++k), T('الربط بالمنصة واختبار القراءات'), .46, .79, { r:'المهندس', auto:'qa' }); add('3.' + (++k), T('اكتمال التركيب'), .2, .8, { ms:1, auto:'qa' });
  add('4', T('التسليم'), .76, .9); add('4.1', T('التشغيل التجريبي'), .76, .85, { r:'المهندس' }); add('4.2', T('تدريب فريق العميل'), .82, .87, { p:'العميل' }); add('4.3', T('تسليم النقاط بمحاضر'), .78, .9, { r:'المهندس', p:'العميل', auto:'hand' }); add('4.4', T('التسليم الابتدائي'), .76, .9, { ms:1, p:'العميل', auto:'hand' });
  add('5', T('التقييم'), .88, 1); add('5.1', T('متابعة الأجهزة بعد التسليم'), .88, .98, { r:'المهندس' }); add('5.2', T('قياس النتائج على معايير النجاح'), .94, .98); add('5.3', T('الدروس المستفادة'), .95, .99); add('5.4', T('إغلاق المشروع'), .88, 1, { ms:1, p:'العميل' });
  return R;
}
function prjCode(P){ return String(P.code || 'PRJ').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5) || 'PRJ'; }
/* Points become the project's register: one compact row each. */
function prjReg(P, L, at, by){
  var z = [], ty = [], w = [t('تركيب جديد')], ix = function(a, v){ var i = a.indexOf(v); return i < 0 ? a.push(v) - 1 : i; };
  return { ver:'r' + at.toString(36), at:at, by:by || '', z:z, t:ty, w:w, co:[], dm:[], g:[], p:L.map(function(x){ return [x.id, x.name, ix(z, x.zone), ix(ty, x.type), 0, +(+x.lat || 0).toFixed(6), +(+x.lng || 0).toFixed(6), x.sq || '', x.sign || '', '', x.region || '', 'لم يبدأ', x.inout || '']; }) };
}
function prjDays(P){ var o = (Array.isArray(P.off) ? P.off : (PV.GEO[P.geo] || PV.GEO.SA)[3]).length; return 7 - o; }
function prjDocs(P, sites, by, at){
  var D = Math.max(10, isoGap(P.start, P.end)), it = { itPts:{}, itPrice:{}, itPrep:{}, itAsm:{} }, wk = prjDays(P), n = sites.length; (P.items || []).forEach(function(i){ it.itPts[i.code] = +i.pts || 1; it.itPrice[i.code] = +i.price || 0; it.itPrep[i.code] = +i.prep || 0; it.itAsm[i.code] = +i.asm || 0; });
  var ms = function(d){ return Date.parse(d + 'T00:00:00Z'); }, sd = Math.max(1, Math.round(D * .22 * wk / 7)), id = Math.max(1, Math.round(D * .37 * wk / 7)), w = {}, byKey = {}; Object.keys(P.types || {}).forEach(function(k){ w[(P.types[k] || {}).l || k] = 1; }); sites.forEach(function(x){ var k = x.zone + '|' + x.type; byKey[k] = (byKey[k] || 0) + 1; });
  var goal = { survey:Math.max(1, Math.ceil(n / sd)), ins:Math.max(1, Math.ceil(n / id)) }, S = {};
  S.settings = { registry:prjRegDoc(prjReg(P, sites, at, by)), wbs:{ rows:prjPlan(P), keys:[{ n:t('اكتمال المسح'), d:isoAdd(P.start, D * .38) }, { n:t('اكتمال التركيب'), d:isoAdd(P.start, D * .8) }, { n:t('التسليم الابتدائي'), d:isoAdd(P.start, D * .9) }, { n:t('إغلاق المشروع'), d:P.end }], rpt:P.start, at:at, by:by },
    points:Object.assign({ tgtSurvey:goal.survey, tgtInsCor:goal.ins, tgtInsCamp:0, insCor:3, insCamp:3, tgtPrepCor:goal.ins, tgtAsmCor:goal.ins, stgCfg:20, stgVal:20, stgIns:60, ph:1, otRate:25, warranty:+P.warranty || 12, days:Math.round(wk * 4.33), hours:8, daysWeek:wk, phase:D / 30, budCap:+P.budget || 0, budApp:Math.round((+P.budget || 0) * .02), reservePct:10, budgetAlert:80, dueSurvey:ms(isoAdd(P.start, D * .38)), dueInstall:ms(isoAdd(P.start, D * .8)), w:w, avgRooms:{}, crewRate:{ ins_cor:2, srv_cor:8 }, at:at, by:by }, it),
    perms:{ m:{ purchases:{ buyer:{ r:true, w:true }, acct:{ r:true }, exec:{ r:true } } }, v:1, at:at, by:by }, reqSeq:{ SR:0, IR:0, UR:0, CR:0, AR:0, MR:0, DR:0 }, handSeq:{ n:0 } };
  S.baseline = { v1:{ ver:1, at:ms(P.start), by:by, scope:n, months:Math.max(1, Math.round(D / 30)), budget:+P.budget || 0, bac:+P.budget || 0, ph:1, byKey:byKey, targets:{ survey:goal.survey, ins:goal.ins } } };
  return S;
}
function prjRegDoc(R){ return { json:JSON.stringify(R), ver:R.ver, at:R.at, by:R.by }; }
/* A planned row that is measured: visits, approved kits, installs, accepted installs, handovers. */
function prjAuto(r){
  if (!r.auto || r.manual) return null; var n = 0, d = 0; (STATE.sites || []).forEach(function(s){ if (r.zone && s.zone !== r.zone) return; n++; var v = STATE.recs[s.id], i = STATE.inss[s.id] || {};
    if (r.auto === 'sv' ? svDone(v) : r.auto === 'kit' ? svReview(v) === 'approved' && (i.solution || {}).status === 'معتمد' : r.auto === 'ins' ? insDone(s.id) : r.auto === 'qa' ? insDone(s.id) && i.approved : handDone(s.id)) d++; });
  return n ? Math.floor(d / n * 100) : 0;
}
/* The stage a project is really in, from its records. */
function prjStage(S, P){ P = P || PV.PRJ; if (P.closed) return 'done'; if (!S || !S.n) return 'plan'; if (S.hand >= S.n * .98) return 'eval'; if (S.ok >= S.n * .9) return 'hand'; if (S.ins) return 'exec'; return S.sv ? 'survey' : 'plan'; }
/* What a target asks for, in words: a mirrored sign reads the wrong way round in Arabic. */
function critOp(op){ return t(op === '>=' ? 'لا يقل عن' : 'لا يزيد على'); }
function prjSum(){ var s = { n:0, sv:0, sa:0, ins:0, ok:0, hand:0, at:Date.now() }; (STATE.sites || []).forEach(function(x){ var i = STATE.inss[x.id] || {}; s.n++; if (svDone(STATE.recs[x.id])){ s.sv++; if (STATE.recs[x.id].review === 'approved') s.sa++; } if (insDone(x.id)){ s.ins++; if (i.approved) s.ok++; if (i.hand) s.hand++; } }); return s; }
