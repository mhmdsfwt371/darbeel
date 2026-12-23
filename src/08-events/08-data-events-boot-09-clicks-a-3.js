/* Delegated click handlers, group A part 3. */
function clickAPart6(e){
  var pk = e.target.closest('[data-pop]');
  var bst = e.target.closest('[data-bst]');
  var bgf = e.target.closest('[data-bugf]');
  var wid;
    if (bgf){ PV.BUG_F = bgf.getAttribute('data-bugf'); render(1); return true; }
  var bdn = e.target.closest('[data-bugdone]');
  if (bdn){ bugClose(bdn.getAttribute('data-bugdone')); return true; }
  var bok = e.target.closest('[data-bugok]');
  if (bok){ bugDecide(bok.getAttribute('data-bugok'), true, ''); return true; }
  var bdc = e.target.closest('[data-bugdec]');
  if (bdc){ PV.BUG_DEC = bdc.getAttribute('data-bugdec'); render(1); return true; }
  var bno = e.target.closest('[data-bugno]');
  if (bno){
    var w = document.getElementById('bgWhy');
    bugDecide(bno.getAttribute('data-bugno'), false, w ? w.value : '');
    return true;
  }
  if (e.target.closest('[data-wtxl]')){ toast(t('يُجهَّز الملف…')); wtWorkbook(); return true; }
  if (e.target.closest('[data-wtmeetstart]')){ wtMeetStart(); return true; }
  if (e.target.closest('[data-wtmeetprev]')){ WT_MI = Math.max(0, WT_MI - 1); WT_MEND = 0; render(1); return true; }
  if (e.target.closest('[data-wtmeetnext]')){ WT_MI = Math.min(wtMeetList().length - 1, WT_MI + 1); WT_MEND = 0; render(1); return true; }
  var wmg = e.target.closest('[data-wtmeetgo]');
  if (wmg){ WT_MI = +wmg.getAttribute('data-wtmeetgo') || 0; WT_MEND = 0; render(1); return true; }
  if (e.target.closest('[data-wtmeetend]')){ if (WT_MEND) wtMeetEnd(); else { WT_MEND = 1; render(1); } return true; }
  if (e.target.closest('[data-wtmeetexit]')){ WT_MEET = false; WT_MEND = 0; WT_MI = 0; toast(t('خرجت من الاجتماع — ما حُدِّث محفوظ')); render(1); return true; }
  var wgo = e.target.closest('[data-wtgo]');
  if (wgo){ WT_WBS = wgo.getAttribute('data-wtgo') || ''; WT_F = ''; PV.WT_Q = ''; WT_TAB = 'list'; WT_OPEN = ''; goPage('wtask'); render(1); return true; }
  var wwb = e.target.closest('[data-wtwbs]');
  if (wwb){ WT_WBS = wwb.getAttribute('data-wtwbs') || ''; render(1); return true; }
  if (e.target.closest('[data-wtdone]')){ PV.WT_DONE_OPEN = !PV.WT_DONE_OPEN; render(1); return true; }
  var wtd = e.target.closest('[data-wtdel]');
  if (wtd){ wtRemove(wtd.getAttribute('data-wtdel')); return true; }
  if (e.target.closest('[data-wtnew]')){ PV.WT_NEW = true; WT_OPEN = ''; toast(t('املأ المهمة الجديدة ثم احفظ')); render(1); return true; }
  if (e.target.closest('[data-wtncancel]')){ PV.WT_NEW = false; render(1); return true; }
  if (e.target.closest('[data-wtnsave]')){
    var v = function(id){ var el = document.getElementById(id); return el ? el.value.trim() : ''; };
    wtAdd({ n:v('wtN'), track:v('wtTr'), who:v('wtWho'), due:v('wtDue'), d:v('wtD'), wbs:v('wtWbs') });
    return true;
  }
  if (e.target.closest('[data-wtreset]')){ if (PV.WT_RESET) wtClear(); else { PV.WT_RESET = 1; render(1); } return true; }
  var wtg = e.target.closest('[data-wbstog]');
  if (wtg){ wid = wtg.getAttribute('data-wbstog'); WBS_OPEN[wid] = !WBS_OPEN[wid]; render(1); return true; }
  var wed = e.target.closest('[data-wbsedit]');
  if (wed){ WBS_EDIT = wed.getAttribute('data-wbsedit'); render(1); return true; }
  if (e.target.closest('[data-wbscancel]')){ WBS_EDIT = ''; render(1); return true; }
  var wsv = e.target.closest('[data-wbssave]');
  if (wsv){
    var wid2 = wsv.getAttribute('data-wbssave'), tr2 = wsv.closest('tr');
    var g2 = function(k){ var el = tr2 && tr2.querySelector('[data-wbse="' + k + '"]'); return el ? el.value.trim() : ''; };
    wbsEditSave(wid2, { n:g2('n'), s:g2('s'), e:g2('e'), type:g2('type') || 'مهمة', resp:g2('resp'), party:g2('party') });
    return true;
  }

  if (e.target.closest('[data-wbsnew]')){ PV.WBS_NEW = PV.WBS_NEW ? 0 : 1; render(1); return true; }
  if (e.target.closest('[data-wbsnewx]')){ PV.WBS_NEW = 0; render(1); return true; }
  if (e.target.closest('[data-wbsnewsave]')){
    var gv = function(k){ var el = document.getElementById(k); return el ? String(el.value || '').trim() : ''; };
    var nid = gv('wbnId'), werr = typeof wbsAddRow === 'function' ? wbsAddRow({ id:nid, n:gv('wbnN'), type:gv('wbnT'), s:gv('wbnS'), e:gv('wbnE'), resp:gv('wbnR') }) : t('تعذّر الحفظ');
    if (werr){ toast(werr); return true; }
    toast(t('أُضيف البند') + ' ' + nid); PV.WBS_NEW = 0; render(1); return true;
  }
  var wdl = e.target.closest('[data-wbsdel]');
  if (wdl){ wbsRemove(wdl.getAttribute('data-wbsdel')); return true; }
  if (e.target.closest('[data-wbsreset]')){ if (PV.WBS_RESET) wbsClear(); else { PV.WBS_RESET = 1; render(1); } return true; }
  var wf = e.target.closest('[data-wbsf]');
  if (wf){ PV.WBS_F = wf.getAttribute('data-wbsf') || ''; render(1); return true; }
  var flf = e.target.closest('[data-fl]');
  if (flf){ FILT.life = flf.getAttribute('data-fl') || ''; PV.LIST_SHOWN = PV.LIST_PAGE; render(1); if (typeof mapPaint === 'function' && CUR === 'map') mapPaint(); return true; }
  var fsh = e.target.closest('[data-fsech]');
  if (fsh){ var sec = fsh.closest('.fsec'), body = sec && sec.querySelector('.fsec-b'); if (sec && body){ var openNow = sec.classList.toggle('open'); body.hidden = !openNow; fsh.setAttribute('aria-expanded', openNow ? 'true' : 'false'); fsecSet(fsh.getAttribute('data-fsech'), openNow); } return true; }
  var fcl = e.target.closest('[data-fclr]');
  if (fcl){ var fk = fcl.getAttribute('data-fclr'); if (fk === 'all'){ FILT.zone = ''; FILT.type = ''; FILT.route = ''; FILT.floor = ''; FILT.work = ''; FILT.life = ''; FILT.exec = ''; FILT.ccg = ''; FILT.taf = ''; FILT.scope = ''; FILT.demo = ''; FILT.mck = ''; FILT.mcr = ''; } else FILT[fk] = ''; PV.LIST_SHOWN = PV.LIST_PAGE; render(1); if (typeof mapPaint === 'function' && CUR === 'map') mapPaint(); return true; }
  var fxf = e.target.closest('[data-fx]'); if (fxf){ var fxv = fxf.getAttribute('data-fx') || ''; FILT.exec = (fxv === FILT.exec) ? '' : fxv;    PV.LIST_SHOWN = PV.LIST_PAGE; render(1); if (typeof mapPaint === 'function' && CUR === 'map') mapPaint(); return true; }

  var fmc = e.target.closest('[data-fmck],[data-fmcr]');
  if (fmc){ var mk = fmc.hasAttribute('data-fmck') ? 'mck' : 'mcr', mv = fmc.getAttribute(mk === 'mck' ? 'data-fmck' : 'data-fmcr') || '';
    FILT[mk] = FILT[mk] === mv ? '' : mv; PV.LIST_SHOWN = PV.LIST_PAGE; render(1); if (typeof mapPaint === 'function' && CUR === 'map') mapPaint(true); return true; }
  if (e.target.closest('[data-fdemo]')){ FILT.demo = FILT.demo ? '' : '1'; PV.LIST_SHOWN = PV.LIST_PAGE; render(1); if (typeof mapPaint === 'function' && CUR === 'map') mapPaint(true); return true; }

  var fsc = e.target.closest('[data-fsc]'); if (fsc){ var fsv = fsc.getAttribute('data-fsc') || ''; FILT.scope = (fsv === FILT.scope) ? '' : fsv; PV.LIST_SHOWN = PV.LIST_PAGE; render(1); if (typeof mapPaint === 'function' && CUR === 'map') mapPaint(); return true; }
  if (e.target.closest('[data-sccol]')){ PV.SCOPE_COL = PV.SCOPE_COL ? 0 : 1; render(1); if (typeof mapPaint === 'function' && CUR === 'map') mapPaint(true); return true; }
  var ftf = e.target.closest('[data-ftaf]'); if (ftf){ var ftv = ftf.getAttribute('data-ftaf') || ''; FILT.taf = (ftv === FILT.taf) ? '' : ftv; PV.LIST_SHOWN = PV.LIST_PAGE; render(1); if (typeof mapPaint === 'function' && CUR === 'map') mapPaint(); return true; }
  var fgf = e.target.closest('[data-fg]'); if (fgf){ var fgv = fgf.getAttribute('data-fg') || ''; FILT.ccg = (fgv === FILT.ccg) ? '' : fgv; PV.LIST_SHOWN = PV.LIST_PAGE; render(1); if (typeof mapPaint === 'function' && CUR === 'map') mapPaint(); return true; }
  var tdn = e.target.closest('[data-techdone]'); if (tdn){ if (techDoneSet(tdn.getAttribute('data-techdone'), true)){ logEvent('تمت الزيارة التقنية — ' + tdn.getAttribute('data-techdone')); toast(t('صارت زيارةً تمّت — تنتظر الاعتماد')); render(1); if (typeof mapPaint === 'function' && MAP) mapPaint(); } return true; }
  var tdu = e.target.closest('[data-techundo]'); if (tdu){ if (techDoneSet(tdu.getAttribute('data-techundo'), false)){ logEvent('أُعيدت «تحتاج زيارة تقنية» — ' + tdu.getAttribute('data-techundo')); render(1); if (typeof mapPaint === 'function' && MAP) mapPaint(); } return true; }
  if (e.target.closest('[data-seltech]')){ var nT = selTechDone(); toast(nm(nT) + ' ' + t('نقطة صارت «زيارة تمّت — تنتظر الاعتماد»')); render(1); if (typeof mapPaint === 'function' && MAP) mapPaint(); return true; }
  if (e.target.closest('[data-selexec]')){ var sx = (document.getElementById('selExec') || {}).value || ''; var nX = selExecSet(sx); toast(nm(nX) + ' ' + t('نقطة صُنّفت في التقرير التنفيذي')); render(1); if (typeof mapPaint === 'function' && MAP) mapPaint(); return true; }
  var fr = e.target.closest('[data-fr]');
  if (fr){ var rv = fr.getAttribute('data-fr');
           FILT.route = (FILT.route === rv) ? '' : rv; PV.LIST_SHOWN = PV.LIST_PAGE; render(1);
           if (CUR === 'map' && MAP) mapPaint(); return true; }
  var fz = e.target.closest('[data-fz]');
  if (fz){ FILT.zone = fz.getAttribute('data-fz'); PV.LIST_SHOWN = PV.LIST_PAGE; render(1);
           if (CUR === 'map' && MAP){ mapPaint(); mapFitFiltered(); } return true; }
  var tfb = e.target.closest('[data-tfw]');
  if (tfb){ TFW.camp = null; var tv = tfb.getAttribute('data-tfw'); TFW.f = tv === 'show' ? ((FILT.floor !== '' && FILT.floor != null) ? +FILT.floor : TFW_ALL) : +tv; if (TFW.f >= 0) tfwLoad(); tfwPaint(); render(1); return true; }
  var tfc = e.target.closest('[data-tfwcamp]');
  if (tfc){ tfwCampRoute(tfc.getAttribute('data-tfwcamp')); return true; }
  if (e.target.closest('[data-tfwcampx]')){ TFW.camp = null; tfwLines(); render(1); return true; }
  var tfd = e.target.closest('[data-tfwd]');
  if (tfd){ TFW.d = tfd.getAttribute('data-tfwd'); tfwLines(); render(1); return true; }
  var pol = e.target.closest('[data-poil]');
  if (pol){ pk = pol.getAttribute('data-poil'); POIL.on[pk] = !POIL.on[pk]; poiLoad(); poiPaint(); render(1); return true; }
  bst = e.target.closest('[data-bedstart]');
  if (bst){ if (MAP) MAP.closePopup(); bedStart(bst.getAttribute('data-bedstart')); return true; }
  if (e.target.closest('[data-bedsave]')){ bedSave(); return true; }
  if (e.target.closest('[data-bedcancel]')){ BED = null; bedPaint(); render(1); return true; }
  if (e.target.closest('[data-beddel]')){ bedDel(); return true; }
  if (e.target.closest('[data-bedundo]')){ if (BED && BED.hist && BED.hist.length){ BED.pts = BED.hist.pop(); BED.sel = -1; bedPaint(); render(1); } return true; }
  if (e.target.closest('[data-beddone]')){ if (BED && BED.pts.length >= 3){ BED.draw = false; BED.sel = -1; bedPaint(); render(1); toast(t('عدّل الزوايا إن لزم ثم احفظ')); } return true; }
  if (e.target.closest('[data-bedredraw]')){ if (BED){ bedSnap(); BED.pts = []; BED.sel = -1; BED.draw = true; bedPaint(); render(1); toast(t('اضغط على الخريطة عند كل زاويةٍ بالترتيب، ثم «تم الرسم»')); } return true; }
  if (e.target.closest('[data-bedreset]')){ bedReset(); return true; }
  var ied = e.target.closest('[data-iotedit]');
  if (ied){ if (MAP) MAP.closePopup(); iotEditStart(ied.getAttribute('data-iotedit')); return true; }
  if (e.target.closest('[data-iotadd]')){ if (IOT.edit){ IOT.edit.add = !IOT.edit.add; IOT.edit.addGw = false; IOT.edit.sel = null; iotPaint(); render(1); } return true; }
  if (e.target.closest('[data-iotaddgw]')){ if (IOT.edit){ IOT.edit.addGw = !IOT.edit.addGw; IOT.edit.add = false; IOT.edit.sel = null; iotPaint(); render(1); } return true; }
  if (e.target.closest('[data-iotmeta]')){ iotMetaSet(); return true; }
  var idv = e.target.closest('[data-iotdev]'); if (idv){ var pv = (idv.getAttribute('data-iotdev') || '').split('|'); if (MAP) MAP.closePopup(); iotEditStart(pv[0], { k:pv[1] === 's' ? 's' : 'g', i:+pv[2] || 0 }); return true; }
  var igen = e.target.closest('[data-iotgen]'); if (igen){ iotGen(igen.getAttribute('data-iotgen')); return true; }
  var ird = e.target.closest('[data-iotredist]'); if (ird){ iotRedistribute(ird.getAttribute('data-iotredist')); return true; }
  if (e.target.closest('[data-iotx]')){ iotXlsx(); return true; }
  if (e.target.closest('[data-iotdel]')){ iotDel(); return true; }
  if (e.target.closest('[data-iotsave]')){ iotSave(); return true; }
  if (e.target.closest('[data-iotfield]')){ iotFieldApply(); return true; }
  if (e.target.closest('[data-iotcancel]')){ IOT.edit = null; iotPaint(); render(1); return true; }
  if (e.target.closest('[data-iot]')){
    IOT.on = !IOT.on; IOT.touched = true; iotLoad(); iotPaint(); render(1);
    if (IOT.on && MAP && MAP.getZoom() < IOT.Z) toast(t('قرّب أكثر لتظهر الحساسات'));
    return true; }
  var ffl = e.target.closest('[data-ffl]');
  if (ffl){ var fv = ffl.getAttribute('data-ffl'); FILT.floor = (fv === '' || String(FILT.floor) === fv) ? '' : fv; PV.LIST_SHOWN = PV.LIST_PAGE;
    if (typeof TFW === 'object' && TFW.f >= 0){ TFW.camp = null; TFW.f = (FILT.floor === '' || FILT.floor === '*' ? TFW_ALL : +FILT.floor); tfwPaint(); }
    render(1);
           if (CUR === 'map' && MAP) mapPaint(); return true; }
  var ft = e.target.closest('[data-ft]');
  if (ft){ v = ft.getAttribute('data-ft');
           FILT.type = (FILT.type === v) ? '' : v; PV.LIST_SHOWN = PV.LIST_PAGE; render(1);
           if (CUR === 'map' && MAP){ mapPaint(); mapFitFiltered(); } return true; }
  return CLICK_NEXT;
}

function clickAPart7(e){
  var pr, sk;

  var fw = e.target.closest('[data-fw]');
  if (fw){ FILT.work = fw.getAttribute('data-fw'); PV.LIST_SHOWN = PV.LIST_PAGE; render(1);
           if (CUR === 'map' && MAP) mapPaint(); return true; }
  var ovz = e.target.closest('[data-ovz]');
  if (ovz){ var zk = ovz.getAttribute('data-ovz'); OVER_ZONE = (OVER_ZONE === zk ? '' : zk); render(1); return true; }
  if (e.target.closest('[data-wnx]')){ wnClose(); return true; }
  if (e.target.closest('[data-kiosk]')){ kioskToggle(); return true; }
  var dk = e.target.closest('[data-dupkeep]');
  if (dk){ pr = dk.getAttribute('data-dupkeep').split('|'); if (dupMerge(pr[0], pr[1])) render(1); return true; }
  var igS = e.target.closest('[data-integsave]'); if (igS){ integSave(igS.getAttribute('data-integsave')); return true; }
  var igO = e.target.closest('[data-integoff]'); if (igO){ integOff(igO.getAttribute('data-integoff')); return true; }
  if (e.target.closest('[data-integnow]')){ integNow(); return true; }

  var ios = e.target.closest('[data-integotpsend]'); if (ios){ integOtp('send', { method:ios.getAttribute('data-integotpsend') }); return true; }
  if (e.target.closest('[data-integotpverify]')){ var oc = document.getElementById('integOtpCode'); integOtp('verify', { code:oc ? oc.value : '' }); return true; }
  if (e.target.closest('[data-integotprestart]')){ integOtp('restart'); return true; }

  if (e.target.closest('[data-vaopen]')){ e.preventDefault(); var vs0 = document.getElementById('vaSheet'); if (vs0) vs0.remove(); document.body.insertAdjacentHTML('beforeend', viewAsSheet('')); return true; }
  if (e.target.closest('[data-vaclose]') || e.target.id === 'vaSheet'){ var vs1 = document.getElementById('vaSheet'); if (vs1) vs1.remove(); return true; }
  var vau = e.target.closest('[data-viewas]'); if (vau){ viewAsStart(vau.getAttribute('data-viewas')); return true; }
  if (e.target.closest('[data-vastop]')){ viewAsStop(); return true; }
  var sqj = e.target.closest('[data-svqjump]'); if (sqj){ var sqe = document.getElementById('svqSec' + sqj.getAttribute('data-svqjump')); if (sqe) sqe.scrollIntoView({ behavior:'smooth', block:'start' }); return true; }
  var mtp = e.target.closest('[data-mtop]'); if (mtp){ PV.MTOP = mtp.getAttribute('data-mtop') || ''; render(1); return; }

  var adf = e.target.closest('[data-adf]'); if (adf){ PV.ADF = adf.getAttribute('data-adf'); render(1); return; }
  if (e.target.closest('[data-adx]')){ if (typeof addedXlsx === 'function') addedXlsx(); return; }
  var ihl = e.target.closest('[data-iothealth]'); if (ihl){ PV.IOT_HEALTH = !PV.IOT_HEALTH; if (PV.IOT_HEALTH) liveIotLoad(true); iotPaint(); render(1); return; }
  var nst = e.target.closest('[data-drbtest]'); if (nst){ integDarbeelHtml.test(); return; }
  var fab = e.target.closest('[data-fab]'); if (fab){ PV.FAB_ON = fab.getAttribute('data-fab') === '1'; lsSet('drb14.fab', PV.FAB_ON ? '1' : '0'); render(1); return; }
  var iqd = e.target.closest('[data-iotd]'); if (iqd){ iotDashHtml.act(iqd.getAttribute('data-iotd')); return; }
  var ige = e.target.closest('[data-integedit]'); if (ige){ var ign = ige.getAttribute('data-integedit'); integAcctHtml.edit = integAcctHtml.edit || {}; integAcctHtml.edit[ign] = !integAcctHtml.edit[ign]; render(1); return true; }
  if (e.target.closest('[data-brd]')){ var Bs = brdSt(); Bs.on = !Bs.on; if (Bs.on) brdLoad(); brdPaint(); render(1); return true; }
  if (e.target.closest('[data-cnmall]')){ campNameMismatch.all = !campNameMismatch.all; render(1); return true; }
  var ccm = e.target.closest('[data-ccmerge]');
  if (ccm){ var ccp = ccm.getAttribute('data-ccmerge').split('|'); if (campMergeInto(ccp[0], ccp[1])){ toast(ccp[1] + ' \u00b7 ' + t('دُمجت في') + ' ' + ccp[0]); render(1); } return true; }
  if (e.target.closest('[data-ccmergeall]')){ var CC = campCircles(), nOk = 0; if (!confirm(t('دمج كل المجمعات الدائرية الواقعة داخل حدود مجمعاتٍ مسجَّلة') + ' (' + nm(CC.inside.length) + ')؟')) return true;
    CC.inside.forEach(function(o){ if (campMergeInto(o.keep.id, o.dup.id)) nOk++; }); toast(t('دُمج') + ' ' + nm(nOk)); render(1); return true; }
  var du = e.target.closest('[data-dupundo]');
  if (du){ if (dupUndo(du.getAttribute('data-dupundo'))) render(1); return true; }
  var kkz = e.target.closest('[data-kkz]');
  if (kkz){ KK_ZONE = kkz.getAttribute('data-kkz'); render(1); return true; }

  var svd = e.target.closest('[data-svd]');
  if (svd){ sk = svd.getAttribute('data-svd'); SVD_PICK = (SVD_PICK === sk ? '' : sk); render(1); return true; }
  if (e.target.closest('[data-svdxls]')){ svdXls(); return true; }
  if (e.target.closest('[data-live]')){ var LV = liveState(); LV.on = !LV.on; if (LV.on) liveKick(); render(); if (typeof mapPaint === 'function') mapPaint(); if (MAP_3D && typeof m3Paint === 'function') m3Paint(); return true; }
  if (e.target.closest('[data-time]')){ var TS = timeState(); TS.on = !TS.on; if (!TS.on && TS.timer){ clearInterval(TS.timer); TS.timer = null; } render(); if (typeof mapPaint === 'function') mapPaint(); if (MAP_3D && typeof m3Paint === 'function') m3Paint(); return true; }
  var tst = e.target.closest('[data-timestep]'); if (tst){ timeStep(+tst.getAttribute('data-timestep')); return true; }
  if (e.target.closest('[data-timeplay]')){ timePlayToggle(); return true; }
  if (clickAMapViews(e)) return true;
  if (e.target.closest('[data-heat]')){ heatPaint.on = !heatPaint.on; heatPaint(); heatPaint3d(); render(); return true; }
  if (e.target.closest('[data-cov]')){ covPaint.on = !covPaint.on; covPaint(); covPaint3d(); render(); return true; }
  if (e.target.closest('[data-phpin]') && typeof phPinPaint === 'function'){ phPinPaint.on = phPinPaint.on !== true; if (phPinPaint.on) phPinPaint(); else phPinClear(); render(); return true; }
  if (e.target.closest('[data-tent]') && typeof tentPaint === 'function'){ tentPaint.on = tentPaint.on !== true; if (typeof m3Paint === 'function') m3Paint(); if (typeof teMaybe === 'function') teMaybe(); render(); return true; }
  if (e.target.closest('[data-twin]') && typeof dtwPaint === 'function'){ dtwPaint.on = dtwPaint.on === false; dtwPaint(); render(); return true; }
  var mqb = e.target.closest('[data-mapq]');
  if (mqb){ var mqs = mapUIHtml.s || (mapUIHtml.s = { open:false, q:'' }); mqs.open = mqb.getAttribute('data-mapq') === '1'; render();
    if (mqs.open) setTimeout(function(){ var mi = document.getElementById('mapQ'); if (mi) mi.focus(); }, 0); return true; }
  var m3e = e.target.closest('[data-m3enter]'); if (m3e){ POP_OPEN = false; render(); if (m3Enter(m3e.getAttribute('data-m3enter')) && typeof teWalkOn === 'function') teWalkOn(); return true; }
  var twk = e.target.closest('[data-tewalk]'); if (twk && typeof teWalkDo === 'function'){ teWalkDo(twk.getAttribute('data-tewalk')); return true; }
  var fl = e.target.closest('[data-fly]');
  if (fl){ if (mapUIHtml.s) mapUIHtml.s.open = false; POP_SITE = fl.getAttribute('data-fly'); POP_OPEN = true; if (typeof SV_POP !== 'undefined'){ SV_POP = ''; PV.SV_PHO = ''; } CUR = 'map'; render();
           if (typeof MAP === 'undefined' || !MAP) toast('\u23F3 ' + t('تُفتَح الخريطة على النقطة…'));
           mapFlySoon(POP_SITE); return true; }
  return clickAPart7B(e);
}

function clickAPart7B(e){
  var fm = e.target.closest('[data-form]');
  if (fm && !/^(INPUT|SELECT|TEXTAREA|OPTION|LABEL)$/.test(fm.tagName)){
    formGo(fm.getAttribute('data-form')); CUR = 'svForm'; render(1); return true; }
  if (e.target.closest('[data-edit]')){
    if (maySiteEditBasic()){ PV.SITE_ED = 1; render(1);    var fk = e.target.closest('[data-edit]').getAttribute('data-edit') || 'name', fid = { name:'seName', sq:'seSq', sign:'seSign', zone:'seZone', type:'seType', camt:'seCamT', work:'seWork', region:'seRegion', lat:'seLat', floor:'seFloor', co:'seCo', inout:'seInout', net:'seNet', ipRtr:'seIpRtr', ipRdr:'seIpRdr', ipCam:'seIpCam' }[fk] || (/^s47/.test(fk) ? 'seS47' + fk.slice(3) : 'seName');    var ne = document.getElementById(fid) || document.getElementById('seName'); if (ne && ne.closest && ne.closest('details')) ne.closest('details').open = true; if (ne){ ne.focus(); if (ne.scrollIntoView) ne.scrollIntoView({ block:'center' }); } }
    else toast(t('التعديل يمر باعتماد المهندس'));
    return true; }
  var sts = e.target.closest('[data-sitesave]');
  if (sts){ if (siteEditSave(sts.getAttribute('data-sitesave'))) render(1); return true; }
  if (e.target.closest('[data-sitecancel]')){ PV.SITE_ED = 0; PV.SITE_HIDE = ''; SITE_DEL = ''; render(1); return true; }
  var std = e.target.closest('[data-sitedel]');
  if (std){ SITE_DEL = std.getAttribute('data-sitedel'); render(1); return true; }
  var stdg = e.target.closest('[data-sitedelgo]');
  if (stdg){ if (siteDeleteFinal(stdg.getAttribute('data-sitedelgo'))){ DETAIL_ID = ''; CUR = 'sites'; } render(1); return true; }
  var mvd = e.target.closest('[data-mvdel]');
  if (mvd){ if (window.confirm(t('حذف') + ' ' + t('حركة مخزون') + '؟')) gdelRun('mv', mvd.getAttribute('data-mvdel')); render(1); return true; }
  var gdl = e.target.closest('[data-gdel]');
  if (gdl){ var dp = gdl.getAttribute('data-gdel').split('|'), dR = PV.GDEL_REG[dp[0]];
    if (dR && window.confirm(t('حذف') + ' ' + t(dR.t) + '؟')) gdelRun(dp[0], dp.slice(1).join('|'));
    render(1); return true; }
  var ged = e.target.closest('[data-ged]');
  if (ged){ var gp = ged.getAttribute('data-ged').split('|'); GED = { k:gp[0], id:gp.slice(1).join('|') }; render(1); return true; }
  if (e.target.closest('[data-gedsave]')){ if (gedSave()) render(1); return true; }
  if (e.target.closest('[data-gedx]')){ GED = null; render(1); return true; }
  if (e.target.closest('[data-siterestoretoday]')){
    var today0 = dayKey(Date.now()), todo = (STATE.hiddenSites || []).filter(function(x){ return dayKey(x.hidAt || 0) === today0; }).map(function(x){ return x.id; });
    if (todo.length && window.confirm(t('استعادة') + ' ' + nm(todo.length) + ' ' + t('نقطة حُذفت اليوم؟'))){ var nr = 0; todo.forEach(function(id){ if (siteRestore(id)) nr++; }); logEvent('استعادة دفعة — ' + nr + ' نقطة حُذفت اليوم'); toast(nm(nr) + ' ' + t('استُعيدت')); }
    render(1); return true; }
  var pdl = e.target.closest('[data-popdel]');
  if (pdl){ var did = pdl.getAttribute('data-popdel'), dx = siteFind(did);
    if (window.confirm(t('حذف نهائي') + ' — ' + (dx ? siteKey(dx) : did) + '\n' + t('تُرفَع من كل مكانٍ وعند الجميع، ولا تُستعاد. متأكد؟'))){ siteDeleteFinal(did); render(1); }
    return true; }
  var phd = e.target.closest('[data-pophide]');
  if (phd){ var pid = phd.getAttribute('data-pophide'), px = siteFind(pid), had = !!(STATE.recs[pid] || STATE.inss[pid]);
    var msg = t('حذف النقطة') + ' ' + (px ? siteKey(px) : pid) + '؟\n' + (had ? t('لها زيارة أو تركيب — تختفي من كل الأرقام وتبقى سجلّاتُها.') + '\n' : '') + t('تُستعاد من «نقاط مخفية» أسفل قائمة المواقع.');
    if (window.confirm(msg) && siteHide(pid)){ POP_OPEN = false; POP_SITE = ''; }
    render(1); return true; }
  var sth = e.target.closest('[data-sitehide]');
  if (sth){ PV.SITE_HIDE = sth.getAttribute('data-sitehide'); render(1); return true; }
  var sthg = e.target.closest('[data-sitehidego]');
  if (sthg){ if (siteHide(sthg.getAttribute('data-sitehidego'))){ DETAIL_ID = ''; CUR = 'sites'; } render(1); return true; }
  var str = e.target.closest('[data-siterestore]');
  if (str){ siteRestore(str.getAttribute('data-siterestore')); render(1); return true; }

  if (e.target.closest('[data-more]')){ PV.LIST_SHOWN += PV.LIST_PAGE; render(); return true; }
  if (e.target.closest('[data-morek]')){ MORE_SHOWN[moreKey()] = (MORE_SHOWN[moreKey()] || 0) + PV.MORE_STEP; render(1); return true; }
  if (e.target.closest('[data-sq]')){
    var q = document.getElementById('siteQ');
    if (q && !q.value.trim() && !SITE_Q){ toast(t('اكتب ما تبحث عنه: المعرّف أو الشاخص أو المربع')); try { q.focus(); } catch (e2){ LS_ERR = e2; } return true; }
    SITE_Q = q ? q.value : '';
    PV.LIST_SHOWN = PV.LIST_PAGE;
    render();
    var nq = document.getElementById('siteQ');
    if (nq){ nq.focus(); nq.setSelectionRange(nq.value.length, nq.value.length); }
    return true;
  }

  if (e.target.closest('[data-fsq]')){
    q = document.getElementById('fSiteQ');
    var hit = q ? siteSearch(q.value, 1)[0] : null;
    if (hit){ formGo(hit.id); render(); toast(hit.id); }
    else toast(t('لا نتائج'));
    return true;
  }
  if (typeof clickDispatch === 'function' && clickDispatch(e)) return true;
  if (typeof clickTafReply === 'function' && clickTafReply(e)) return true;
  if (typeof clickExpo === 'function' && clickExpo(e)) return true;
  var acs = e.target.closest('[data-actspan]'); if (acs){ PV.ACT.span = acs.getAttribute('data-actspan'); render(1); return true; }
  if (e.target.closest('[data-actfetch]')){ actFetch(); return true; }
  var acd = e.target.closest('[data-actday]'); if (acd){ PV.ACT.span = 'custom'; PV.ACT.from = PV.ACT.to = acd.getAttribute('data-actday'); render(1); return true; }
  var act2 = e.target.closest('[data-actt],[data-actz],[data-actp],[data-actwho]'); if (act2){
    var kk = act2.hasAttribute('data-actt') ? ['wtype', 'data-actt'] : act2.hasAttribute('data-actz') ? ['zone', 'data-actz'] : act2.hasAttribute('data-actp') ? ['ptype', 'data-actp'] : ['who', 'data-actwho'];
    var vv = act2.getAttribute(kk[1]); PV.ACT[kk[0]] = (PV.ACT[kk[0]] === vv || vv === '\u2014') ? '' : vv; render(1); return true; }
  if (e.target.closest('[data-actclear]')){ PV.ACT.zone = PV.ACT.ptype = PV.ACT.wtype = PV.ACT.who = ''; render(1); return true; }
  var acx = e.target.closest('[data-actxl]'); if (acx){ if (acx.getAttribute('data-actxl') === 'det') actXlsxDetail(); else actXlsx(); return true; }
  if (e.target.closest('[data-evfetch]')){ toast(t('يُجلَب السجل…')); evFetch(true); return true; }
  if (e.target.closest('[data-evrange]')){ toast(t('يُجلَب السجل…')); evFetch(true, 'range'); return true; }
  if (e.target.closest('[data-evolder]')){ toast(t('يُجلَب السجل…')); evFetch(true, 'older'); return true; }
  if (e.target.closest('[data-evclr]')){

    if (!EVF.kind && !EVF.by && !EVF.from && !EVF.to && !EVF.q && !EVF.cat){
      toast(t('لا تصفية لتُمسَح')); return true;
    }
    EVF = { kind:'', by:'', from:'', to:'', q:'', cat:'' }; render(1); return true; }
  if (e.target.closest('[data-wradd]')){
    workReqAdd((document.getElementById('wrKind') || {}).value || 'prep',
      (document.getElementById('wrItem') || {}).value || '',
      (document.getElementById('wrQty') || {}).value || 0,
      (document.getElementById('wrTo') || {}).value || '');
    return true;
  }
  var wrd = e.target.closest('[data-wrdone]');
  if (wrd){ WR_DONE = wrd.getAttribute('data-wrdone'); render(1); return true; }
  if (e.target.closest('[data-wrdonecancel]')){ WR_DONE = ''; render(1); return true; }
  var wrg = e.target.closest('[data-wrdonego]');
  if (wrg){
    workReqComplete(wrg.getAttribute('data-wrdonego'), (document.getElementById('wrDoneQty') || {}).value);
    return true;
  }
  var wrc = e.target.closest('[data-wrcancel]');
  if (wrc){ workReqCancel(wrc.getAttribute('data-wrcancel')); return true; }
  var sst = e.target.closest('[data-survst]');
  if (sst){ PV.SURV_ST = sst.getAttribute('data-survst'); render(1); return true; }
  var grl = e.target.closest('[data-grole]');
  if (grl){ PV.GUIDE.role = grl.getAttribute('data-grole'); render(1); return true; }
  return false;
}

function clickAMapViews(e){

  var mvb = e.target.closest('[data-mvd]'); if (mvb){ mvdStart(mvb.getAttribute('data-mvd'), mvb.getAttribute('data-mvdk') || ''); return true; }
  if (e.target.closest('[data-mvdx]')){ mvdStop(); return true; }
  if (e.target.closest('[data-mvdundo]')){ mvdUndo(); return true; }

  var m3u = e.target.closest('[data-m3ui]'); if (m3u){ var a3 = m3u.getAttribute('data-m3ui'); m3uiState().sheet = a3 === 'sheet'; m3uiState().views = a3 === 'views'; if (a3 !== 'close') MAP_FILT_OPEN = false; render(); return true; }
  var m3v = e.target.closest('[data-m3view]'); if (m3v){ m3uiViewGo(m3v.getAttribute('data-m3view')); m3uiState().views = false; render(); return true; }
  var m3vd = e.target.closest('[data-m3viewdel]'); if (m3vd){ var VL = m3uiViewList(); VL.splice(+m3vd.getAttribute('data-m3viewdel'), 1); try { localStorage.setItem('drb.m3views', JSON.stringify(VL)); } catch (e5){ LS_ERR = e5; } render(); return true; }
  if (e.target.closest('[data-m3viewsave]')){ var nmv = prompt(t('اسم المنظر')); if (nmv && m3uiViewSave(nmv)) toast(t('حُفظ المنظر')); render(); return true; }
  if (e.target.closest('[data-m3agg]') && typeof m3ovState === 'function'){ m3ovState().agg = !m3ovState().agg; m3ovPaint(); render(); return true; }
  if (e.target.closest('[data-m3lab]') && typeof m3ovState === 'function'){ m3ovState().lab = !m3ovState().lab; m3ovPaint(); render(); return true; }

  var lgk = e.target.closest('[data-lgk]'); if (lgk){ var kk = lgk.getAttribute('data-lgk');
    if (FIELD_MODE === 'survey') FILT.life = FILT.life === kk ? '' : kk; else { var vv = FIELD_MODE + ':' + kk; FILT.stg = FILT.stg === vv ? '' : vv; }
    FILT_CACHE = null; render(1); if (MAP) mapPaint(); if (MAP_3D && typeof m3Paint === 'function') m3Paint(); return true; }
  var m3l = e.target.closest('[data-m3lg]'); if (m3l){ m3uiState().lg = m3l.getAttribute('data-m3lg') === '1'; render(); return true; }
  if (e.target.closest('[data-m3terrain]')){ var TS3 = m3uiState(); TS3.terrain = !TS3.terrain; try { if (M3) M3.setTerrain(TS3.terrain && M3.getSource('dem') ? { source:'dem', exaggeration:1 } : null); } catch (e3){ LS_ERR = e3; } render(); return true; }
  if (e.target.closest('[data-m3reset]')){ try { if (M3) M3.easeTo({ bearing:0, pitch:50, duration:600 }); } catch (e4){ LS_ERR = e4; } return true; }
  return false;
}
