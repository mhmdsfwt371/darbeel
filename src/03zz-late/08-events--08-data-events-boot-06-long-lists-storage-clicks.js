function actList(){
  if (ACTS_CACHE) return ACTS_CACHE;

  var src = '';
  try {
    src = String(onDocClick)
        + (typeof clickTables === 'function' ? String(clickTables) : '')
        + (typeof clickA === 'function' ? String(clickA) : '');

    for (var pi = 1; pi <= 30; pi++){
      if (typeof window['onDocClickPart' + pi] === 'function') src += String(window['onDocClickPart' + pi]);
      if (typeof window['onDocClickPart' + pi + 'b'] === 'function') src += String(window['onDocClickPart' + pi + 'b']);
      if (typeof window['clickAPart' + pi] === 'function') src += String(window['clickAPart' + pi]);
    }

    Object.keys(window).forEach(function(k){
      if (/^(click|onDocClick)[A-Z0-9]/.test(k) && !/^clickAPart[0-9]+$|^onDocClickPart[0-9]+b?$/.test(k)){
        try { if (typeof window[k] === 'function') src += String(window[k]); } catch (e2){ LS_ERR = e2; }
      }
    });
  } catch (e){ LS_ERR = e; }
  var found = src.match(/data-[\w-]+/g) || [];
  ACTS_CACHE = found.length >= 20 ? found.filter(function(v, i){ return found.indexOf(v) === i; })
                                  : null;
  return ACTS_CACHE;
}

function clickTables(e){

  var cop = e.target.closest('[data-copop]');
  if (cop){ PV.CO_POP = { co:cop.getAttribute('data-copop'), kind:cop.getAttribute('data-cok') || 'all' }; render(1); return true; }
  if (e.target.closest('[data-copopx]')){ PV.CO_POP = null; render(1); return true; }
  if (e.target.closest('[data-copopxls]')){ coPopXls(); return true; }
  var cogo = e.target.closest('[data-comap]');
  if (cogo){ var gid = cogo.getAttribute('data-comap'); PV.CO_POP = null;
             POP_SITE = gid; POP_OPEN = true; CUR = 'map'; render();
             mapFlySoon(gid); return true; }
  var cst = e.target.closest('[data-copopsite]');
  if (cst){ DETAIL_ID = cst.getAttribute('data-copopsite'); PV.CO_POP = null; goPage('site'); render(1); return true; }
  if (PV.CO_POP && e.target.id === 'coPopWrap'){ PV.CO_POP = null; render(1); return true; }
  if (e.target.closest('[data-bell]')){ bellToggle(); return true; }
  if (e.target.closest('[data-bellclose]')){ bellToggle(false);  }
  if (PV.BELL_OPEN && !e.target.closest('#bellPop') && !e.target.closest('[data-bell]')) bellToggle(false);
  if (e.target.closest('[data-nreadall]')){ notifStore().forEach(function(n){ n.read = true; }); CORE.saveSoon(); syncBadge(); bellToggle(false); if (CUR === 'notif') render(1); return true; }
  if (e.target.closest('[data-npopx]')){ e.preventDefault(); var px = e.target.closest('.notif-pop'); if (px) px.remove(); return true; }
  if (e.target.closest('[data-nmute]')){ e.preventDefault(); lsSet('drb14.nmute', String(Date.now() + 3600000)); var pw = document.getElementById('notifPop'); if (pw) pw.innerHTML = ''; toast(t('كُتمت الإشعارات ساعةً على هذا الجهاز')); return true; }
  if (e.target.closest('[data-nset]')){
    var ns = e.target.closest('[data-nset]').getAttribute('data-nset');
    if (ns === 'npop' || ns === 'nsys'){ var k0 = 'drb14.' + ns; lsSet(k0, lsGet(k0) === '0' ? '1' : '0'); }
    else if (ns === 'tomorrow'){ var tm = new Date(); tm.setDate(tm.getDate() + 1); tm.setHours(7, 0, 0, 0); lsSet('drb14.nmute', String(tm.getTime())); }
    else if (ns === 'unmute') lsSet('drb14.nmute', '0');
    if (ns !== 'npop' || lsGet('drb14.npop') === '0'){ var pw2 = document.getElementById('notifPop'); if (pw2) pw2.innerHTML = ''; }
    render(1); return true;
  }
  var npo = e.target.closest('[data-npop]');
  if (npo){ bellToggle(false); notifPopGo(npo.getAttribute('data-npop')); return true; }
  if (e.target.closest('[data-kmix]')){ PV.KMI = null; render(1); return true; }
  if (e.target.closest('[data-kmigo]')){ kmiApply(); return true; }
  var kma = e.target.closest('[data-kmiall]');
  if (kma && PV.KMI){
    var mode = kma.getAttribute('data-kmiall');
    PV.KMI.rows.forEach(function(r){ r.take = (mode === 'new') ? (r.st === 'new') : false; });
    render(1); return true;
  }
  var gg = e.target.closest('[data-guideg]');
  if (gg){ PV.GUIDE.g = gg.getAttribute('data-guideg') || ''; render(1); return true; }
  var lg = e.target.closest('[data-legend]');
  if (lg){ LEGEND_ON = lg.getAttribute('data-legend') === '1'; lsSet('drb14.legend', LEGEND_ON ? '1' : '0'); render(1); if (CUR === 'map' && MAP) mapPaint(); return true; }
  if (e.target.closest('[data-syncall]')){ syncAllNow(); return true; }
  if (e.target.closest('[data-phfull]')){ STATE.meta.phFull = 0; photosBackfill(true); toast(t('جارٍ فحص صور الدرايف…')); render(1); return true; }
  if (e.target.closest('[data-appreset]')){ appResetGo(); return true; }
  if (e.target.closest('[data-buyphx]')){ PV.BUY_PH = null; var pvx = document.getElementById('byPhPrev'); if (pvx) pvx.innerHTML = buyPhPrevHtml(); return true; }
  var skb = e.target.closest('#skinRow [data-skin]');
  if (skb){ skinSet(skb.getAttribute('data-skin')); toast(t('تغيّر المظهر — على هذا الجهاز فقط')); return true; }
  if (e.target.closest('[data-assistback]')){ assistGoHome(); return true; }

  var rbs = e.target.closest('[data-rbsave]'); if (rbs){ var nmF = prompt(t(rbs.getAttribute('data-rbsave') === 'team' ? 'اسم التقرير المشترك للفريق' : 'اسم التقرير المفضّل')); if (nmF && rbFavSave(nmF, rbs.getAttribute('data-rbsave') === 'team')){ toast('\u2605 ' + t('حُفظ')); var rsF = document.getElementById('assistRes'); if (rsF) rsF.innerHTML = assistResHtml(); else render(1); } return true; }
  var rbd = e.target.closest('[data-rbdel]'); if (rbd){ rbFavDel(rbd.getAttribute('data-rbdel')); var rsD = document.getElementById('assistRes'); if (rsD) rsD.innerHTML = assistResHtml(); else render(1); return true; }
  var rbr = e.target.closest('[data-rbrun]'); if (rbr){ rbRun(rbr.getAttribute('data-rbrun')); return true; }
  var rbx = e.target.closest('[data-rbxls]'); if (rbx){ rbXls(rbx.getAttribute('data-rbxls')); return true; }
  var rbf = e.target.closest('[data-rbfav]'); if (rbf){ var fv = rbFavs()[+rbf.getAttribute('data-rbfav')]; if (fv && fv.sel){ rbState().sel = Object.assign({}, fv.sel); rbState().open = true; var rsV = document.getElementById('assistRes'); if (rsV) rsV.innerHTML = assistResHtml(); else render(1); rbRun(fv.sel.pop); } return true; }
  var rbp = e.target.closest('[data-rbpin]'); if (rbp){ if (rbFavPin(rbp.getAttribute('data-rbpin'))){ var rsP = document.getElementById('assistRes'); if (rsP) rsP.innerHTML = assistResHtml(); else render(1); } return true; }

  var chd = e.target.closest('[data-chdel]'), chdt = e.target.closest('[data-chdelt]');
  if ((chd || chdt) && chMayDel()){
    var me0 = STATE.meta.name || '', ids = chd ? [chd.getAttribute('data-chdel')]
      : chMsgs().filter(function(v){ return chVisible(v) && chKey(v) === chdt.getAttribute('data-chdelt'); }).map(function(v){ return v.id; });
    if (!ids.length || !confirm(t(chd ? 'تُمسح الرسالة عند الجميع. متأكد؟' : 'تُمسح المحادثة كلُّها عند الجميع. متأكد؟'))) return true;
    ids.forEach(function(id){ var v0 = (STATE.msgs || {})[id]; if (!v0) return; CORE.set('msgs', id, Object.assign({}, v0, { deleted:true, delBy:me0, delAt:Date.now() })); });
    CORE.saveSoon(); if (chdt) chPageHtml.f = {}; toast('' + t(chd ? 'مُسحت الرسالة' : 'مُسحت المحادثة')); render(1); return true;
  }

  return clickTablesB(e);
}

function clickTablesB(e){
  var chf2 = e.target.closest('[data-chfwd]');
  if (chf2){ var fk = chf2.getAttribute('data-chfwd'); chOpenHtml.fwd = chOpenHtml.fwd === fk ? '' : fk; render(1); return true; }
  var chft = e.target.closest('[data-chfwdto]');
  if (chft && chOpenHtml.fwd){
    var who2 = chft.getAttribute('data-chfwdto'), other = chOpenHtml.fwd.slice(3);
    var last = chMsgs().filter(function(v){ return chVisible(v) && chKey(v) === 'dm:' + other && v.from === other; }).slice(-3).map(function(v){ return v.text; }).join('\n');
    chSend('', who2, '\u21AA ' + t('محوّلة من') + ' ' + (dispName(other) || other) + (last ? ':\n' + last : ''), 'fwd', { ref:other });
    chSend('', other, '\u21AA ' + t('حوّلت سؤالك إلى') + ' ' + (dispName(who2) || who2) + ' — ' + t('هيرد عليك هنا'), 'msg');
    chOpenHtml.fwd = ''; toast('\u21AA ' + t('حُوِّلت المحادثة إلى') + ' ' + (dispName(who2) || who2)); render(1); return true;
  }

  if (e.target.closest('[data-chmute]')){ lsSet('drb14.chMute', lsGet('drb14.chMute') === '1' ? '0' : '1'); render(1); return true; }
  if (e.target.closest('[data-chnotif]')){
    try { Notification.requestPermission().then(function(p){ toast(p === 'granted' ? '' + t('تنبيهات الرسائل مفعّلة') : t('تنبيهات الرسائل مقفولة من إعدادات الجهاز')); render(1); }); } catch (eN){ LS_ERR = eN; }
    return true;
  }
  var chs = e.target.closest('[data-chsend]');
  if (chs){
    var key = chs.getAttribute('data-chsend'), ta = null;
    document.querySelectorAll('[data-chtext]').forEach(function(el){ if (!ta && el.getAttribute('data-chtext') === key) ta = el; });
    var txt = ta ? ta.value : '', site = key === '*' ? ((document.querySelector('[data-chsite-in]') || {}).value || '').trim() : key;
    var to = key === '*' ? ((document.querySelector('[data-chto-sel]') || {}).value || '') : (chs.getAttribute('data-chto') || '');
    if (key.indexOf('dm:') === 0){ to = key.slice(3); site = ''; } else if (key === 'team'){ to = ''; site = ''; }
    if (!String(txt || '').trim()){ toast(t('اكتب الرسالة أوّلًا')); return true; }
    if (site && !siteFind(site)){ toast(t('النقطة غير موجودة') + ': ' + site); return true; }
    if (site && !chScheduled(site)){ toast(t('هذه النقطة غير مجدولةٍ للتركيب — لا محادثة عليها')); return true; }
    var sent = chSend(site, to, txt); if (ta) ta.value = ''; toast('' + t('أُرسلت'));
    if (sent && chOpenHtml.draft) delete chOpenHtml.draft[key];
    if (key === '*' && sent && CUR === 'chat') chPageHtml.f = { open:chKey(sent) };
    render(1); return true;
  }
  var chf = e.target.closest('[data-chf]');
  if (chf){ var chfv = chf.getAttribute('data-chf'); chPageHtml.f = chfv === 'all' ? {} : chfv === 'sys' ? { sys:1 } : (chfv.indexOf('site:') === 0 ? { site:chfv.slice(5) } : { who:chfv.slice(4) }); toast(chfv === 'all' ? t('كل الرسائل') : chfv === 'sys' ? t('سجل التركيب') : chfv.slice(chfv.indexOf(':') + 1)); render(1); return true; }
  var cho = e.target.closest('[data-chopen]');
  if (cho){ chPageHtml.f = { open:'site:' + cho.getAttribute('data-chopen') }; POP_OPEN = false; PTAB.chat = 'chat'; goPage('chat'); render(1); return true; }
  if (e.target.closest('[data-chhclear]')){ chHistState.s = null; render(1); return true; }
  var chot = e.target.closest('[data-chopen-t]');
  if (chot){ chPageHtml.f = { open:chot.getAttribute('data-chopen-t') }; render(1); return true; }
  var rbpr = e.target.closest('[data-rbpresets]'); if (rbpr){ var nP = rbPresetsAdd(); toast(nP ? '\u26A1 ' + t('أُضيفت') + ' ' + nm(nP) : t('كلُّها موجودة أصلًا')); var rsR = document.getElementById('assistRes'); if (rsR) rsR.innerHTML = assistResHtml(); else render(1); return true; }
  var rbc = e.target.closest('[data-rbclear]'); if (rbc){ rbState().sel = {}; rbState().open = true; var rsC = document.getElementById('assistRes'); if (rsC) rsC.innerHTML = assistResHtml(); else render(1); return true; }
  var aq = e.target.closest('[data-assistq]');
  if (aq){ ASSIST_Q = aq.getAttribute('data-assistq'); var bkA = document.getElementById('assistBack'); if (bkA) bkA.hidden = false; try { assistLog(ASSIST_Q, true, true); } catch (eAL){ LS_ERR = eAL; } var inA = document.getElementById('assistQ'); if (inA) inA.value = ASSIST_Q; var rsA = document.getElementById('assistRes'); if (rsA) rsA.innerHTML = assistResHtml(); else render(1); return true; }
  if (e.target.closest('[data-qstalex]')){ qStaleSync.snooze = Date.now() + 1800000; var qb = document.getElementById('qStaleBar'); if (qb) qb.remove(); return true; }
  if (e.target.closest('[data-liteoff]')){ try { lsSet('drb14.liteoff', String(Date.now())); } catch (e0){ LS_ERR = e0; } liteOff(); return true; }
  if (e.target.closest('[data-liteon]')){ liteOn(); return true; }
  if (e.target.closest('[data-phstalex]')){ phStaleSync.snooze = Date.now() + 30 * 60000; var ps0 = document.getElementById('phStale'); if (ps0) ps0.remove(); return true; }
  if (e.target.closest('[data-phflushnow]')){ if (!STATE.meta.online){ toast(t('افتح الشبكة أولًا')); return true; } photoFlush(); toast(t('جارٍ رفع الصور — اترك التطبيق مفتوحًا')); return true; }
  var phrf = e.target.closest('[data-phrefetch]');
  if (phrf){ var pid0 = phrf.getAttribute('data-phrefetch'); delete PV.PH_FETCH[pid0]; photosFetchSite(pid0); render(1); return true; }
  var svph = e.target.closest('[data-svphotos]');
  if (svph){ PV.SV_PHO = svph.getAttribute('data-svphotos'); var hostP = (svph.closest('.svpop') || {}).parentNode || document.getElementById('content');
    if (hostP){ var tmpP = document.createElement('div'); tmpP.innerHTML = svPhoPanel(PV.SV_PHO); while (tmpP.firstChild) hostP.appendChild(tmpP.firstChild); } else render(1); return true; }
  if (e.target.closest('[data-svphoclose]')){ PV.SV_PHO = ''; ['svPhoVeil', 'svPhoBox'].forEach(function(i0){ var el0 = document.getElementById(i0); if (el0) el0.remove(); }); return true; }
  var phv = e.target.closest('[data-phview]');
  if (phv && phv.getAttribute('data-phview')){ photoView(phv.getAttribute('data-phview')); return true; }
  var phd = e.target.closest('[data-phdl]');
  if (phd){ photoDownload(phd.getAttribute('data-phdl')); return true; }
  if (e.target.closest('[data-phclose]')){ var pv = document.getElementById('phView'); if (pv) pv.remove(); return true; }
  var mle = e.target.closest('[data-mledit]');
  if (mle){ PV.MILE_EDIT = mle.getAttribute('data-mledit'); PV.MILE_NEW = false; render(1); return true; }
  if (e.target.closest('[data-mlcancel]')){ PV.MILE_EDIT = ''; render(1); return true; }
  var mls = e.target.closest('[data-mlsave]');
  if (mls){
    var mid = mls.getAttribute('data-mlsave'), tr = mls.closest('tr'), g = function(k){ var el = tr && tr.querySelector('[data-mle="' + k + '"]'); return el ? el.value : ''; };
    var w = +g('w'), pr = g('prog');
    if (mileUpsert(mid, { n:g('n').trim(), w:isNaN(w) ? undefined : w, dep:g('dep').trim(), prog:(pr === '' ? undefined : +pr) })){ toast(t('حُفظ المعلَم')); PV.MILE_EDIT = ''; render(1); }
    return true;
  }
  var mld = e.target.closest('[data-mldel]');
  if (mld){ mileRemove(mld.getAttribute('data-mldel')); return true; }
  if (e.target.closest('[data-mlnew]')){ PV.MILE_NEW = true; PV.MILE_EDIT = ''; render(1); return true; }
  if (e.target.closest('[data-mlncancel]')){ PV.MILE_NEW = false; render(1); return true; }
  if (e.target.closest('[data-mlnsave]')){
    var v = function(id){ var el = document.getElementById(id); return el ? el.value : ''; };
    if (mileAdd(v('mlnN'), v('mlnW'), v('mlnD'), v('mlnDep').trim())) PV.MILE_NEW = false;
    return true;
  }
  return false;
}
