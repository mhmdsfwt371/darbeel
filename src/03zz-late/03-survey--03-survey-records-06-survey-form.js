function ipFillMissing(zoneOnly, typeOnly){
  if (!may('edit')){ toast(t('التحرير ليس من صلاحيتك')); return; }
  var used = {};
  (STATE.sites || []).forEach(function(x){ if (x.net) used[x.net] = 1; });
  var seq = {}, made = 0, skipped = 0, held = 0;
  (STATE.sites || []).forEach(function(x){
    if (x.net) return;
    if (zoneOnly && x.zone !== zoneOnly) return;
    if (typeOnly && x.type !== typeOnly) return;
    if (ipPreset(x)){ held++; return; }
    var o2 = PV.IP_OCT2[x.zone], o3b = PV.IP_OCT3[x.type];
    if (o2 == null || o3b == null){ skipped++; return; }

    var key = x.zone + '|' + x.type;
    var i = seq[key] || 0, net = '';

    while (i < 40 * 250){
      var o3 = o3b + Math.floor(i / 250), o4 = 1 + (i % 250);
      var cand = '10.' + o2 + '.' + o3 + '.' + o4;
      i++;
      if (!used[cand]){ net = cand; break; }
    }
    if (!net){ skipped++; return; }
    seq[key] = i;
    used[net] = 1;
    x.net = net;
    CORE.set('sites', x.id, { net:net, ipRtr:'', ipRdr:'', ipCam:'' });
    made++;
  });
  statBump();
  logEvent('توليد بادئات الشبكة — ' + nm(made) + ' نقطة'
           + (zoneOnly ? ' \u00b7 ' + zoneOnly : '') + (typeOnly ? ' \u00b7 ' + typeOnly : ''));
  toast(made ? (nm(made) + ' ' + t('نقطةً نالت بادئتَها')
                 + (held ? ' \u00b7 ' + nm(held) + ' ' + t('مُركّبة سابقًا تُركت لتُقرأ من الميدان') : '')
                 + (skipped ? ' \u00b7 ' + nm(skipped) + ' ' + t('تُخُطِّيت') : ''))
             : (held ? nm(held) + ' ' + t('نقطةً عنوانُها قائم في الميدان — لا يُخترَع لها بديل')
                     : t('لا نقطة بلا بادئةٍ في هذا الترشيح')));
  render(1);
}

function svSave(next){
  var s = formSite();
  if (!s){ toast(t('اختر النقطة أوّلًا — لا يُحفَظ مسح بلا نقطته')); return; }

  var ahead = svClashAhead(s.id);
  if (ahead && !FORM.overwrite){
    FORM.overwrite = true;
    toast(t('عدّلها') + ' ' + ahead.by + ' ' + t('بعد أن فتحت النموذج — اضغط الحفظ ثانيةً لتكتب فوق تعديله، أو أعد فتح النقطة لتقرأه'));
    return;
  }
  var reached = FORM.access === 'تم الوصول';

  var phN = Object.keys(FORM.photos || {}).filter(function(k){ return FORM.photos[k] && FORM.photos[k].data; }).length;
  if (!reached && !FORM.why){ toast(t('اختر سبب عدم المسح من القائمة')); return; }
  if (!reached && whyOf(FORM.why) && whyOf(FORM.why).photo && !(FORM.photos.site && FORM.photos.site.data)){ toast(t('صورة إثباتٍ مطلوبة للسبب — اللقطة العامة')); return; }
  if (reached && (!FORM.photos.site || !FORM.photos.mount)){
    toast(t('الصورتان مطلوبتان قبل الحفظ'));
    try { var ct2 = document.getElementById('content'), eb2 = document.getElementById('svErr');
      if (ct2){ if (!eb2){ eb2 = document.createElement('div'); eb2.id = 'svErr'; eb2.setAttribute('role', 'alert'); eb2.style.cssText = 'background:#C0392B;color:#fff;border-radius:12px;padding:12px 14px;margin:0 0 10px;font-weight:700;position:sticky;top:0;z-index:5'; ct2.insertBefore(eb2, ct2.firstChild); }
        eb2.textContent = '\u26A0 ' + t('لم تُحفَظ الزيارة — أكمِل') + ': ' + t('الصورتان مطلوبتان قبل الحفظ'); } } catch (e){ LS_ERR = e; }
    return;
  }

  if (reached && prjGen()){ if (fmStop('sv')) return; }
  else if (reached){
    if (qNeed(s, 'sv').length && fmStop('sv')) return;
    var need = [];
    if (!FORM.mount) need.push('نوع التركيب');
    if (!FORM.power) need.push('مصدر الكهرباء');

    if (locOnly(s)){ if (!locList(FORM.loc).length) need.push('موقع النقطة'); }
    else {
      if (!(FORM.chals || []).length) need.push('تحديات التركيب');
      if ((FORM.chals || []).indexOf(chalOther()) > -1 && !String(FORM.chal_note || '').trim()) need.push('وصف التحدي بالتفصيل');
    }

    if (tardHills(s) && FORM.ctype === 'ترددي' && !(Math.floor(+FORM.tbar || 0) > 0)) need.push('عدد بوابات التوجيه في المجمع الترددي');
    if (hrmIs(s)) need = need.concat(hrmFormNeed());
    else {
    if (!cfgN(FORM.wid_m)) need.push('العرض المتاح (متر)');
    if (!cfgN(FORM.hgt_m)) need.push('الارتفاع المتاح (متر)');
    }
    if (!FORM.fit) need.push('هل الموقع مناسب للتركيب؟');
    if (need.length){
      toast(t('أكمِل المطلوب') + ': ' + need.map(function(x){ return t(x); }).join(' \u00b7 '));

      try { var ct = document.getElementById('content'), eb = document.getElementById('svErr');
        if (ct){ if (!eb){ eb = document.createElement('div'); eb.id = 'svErr'; eb.setAttribute('role', 'alert'); eb.style.cssText = 'background:#C0392B;color:#fff;border-radius:12px;padding:12px 14px;margin:0 0 10px;font-weight:700;position:sticky;top:0;z-index:5'; ct.insertBefore(eb, ct.firstChild); }
          eb.textContent = '\u26A0 ' + t('لم تُحفَظ الزيارة — أكمِل') + ': ' + need.map(function(x){ return t(x); }).join(' \u00b7 '); } } catch (e){ LS_ERR = e; }
      var first = document.querySelector('[data-form="' + (FORM.mount ? (FORM.power ? (hrmIs(s) ? 'hrm_n' : FORM.wid_m ? (FORM.hgt_m ? 'fit' : 'hgt_m') : 'wid_m') : 'power') : 'mount') + '"]');
      if (first && first.scrollIntoView){ first.scrollIntoView({ block:'center', behavior:'smooth' }); try { first.focus(); } catch (e){ LS_ERR = e; } }
      return;
    }
  }
  if (!prjGen()) jmrFormApply(s);
  var rec = {
    id:s.id, by:STATE.meta.name || '', at:Date.now(),
    mount:FORM.mount, power:FORM.power, height:cfgN(FORM.height), cable:cfgN(FORM.cable),
    chals:locOnly(s) ? [] : FORM.chals.slice(), note:FORM.note, photos:Object.keys(FORM.photos),
    access:FORM.access
  };

  if (!reached){ var pv = STATE.recs[s.id]; rec.why = FORM.why; rec.tries = (pv && svStuck(pv) ? (+pv.tries || 1) : 0) + 1; rec.stuckSince = (pv && svStuck(pv) && (+pv.stuckSince || +pv.at)) || Date.now(); }
  else rec.chalCats = locOnly(s) ? [] : chalCats({ chals:FORM.chals }).filter(function(k){ return k !== 'review'; });
  SV_EXTRA_KEYS.forEach(function(k){ if (FORM[k] !== '' && FORM[k] != null) rec[k] = FORM[k]; });
  if (reached && qOf(s, 'sv').length) rec.q = qTake(s, 'sv'); if (prjGen()){ ['mount', 'power', 'height', 'cable'].forEach(function(k){ delete rec[k]; }); }
  var nowCt = Date.now(), whoCt = STATE.meta.name || '';
  if (FORM.ctypeT && rec.ctype){ rec.ctypeBy = whoCt; rec.ctypeAt = nowCt; } if (FORM.tbarT && rec.tbar !== '' && rec.tbar != null){ rec.tbarBy = whoCt; rec.tbarAt = nowCt; } delete FORM.ctypeT; delete FORM.tbarT;
  if (rec.ctype !== 'ترددي') delete rec.tbar;
  try { var sxT = siteFind(rec.id || FORM.id || ''); if (sxT) delete sxT._tax; } catch (eT){ LS_ERR = eT; }

  var netIn = String(FORM.old_net || '').trim().replace(/\.+$/, '');
  if (netIn && /^\d{1,3}(\.\d{1,3}){2,3}$/.test(netIn) && netIn !== s.net){
    s.net = netIn;
    CORE.set('sites', s.id, { net:netIn, ipRtr:s.ipRtr || '', ipRdr:s.ipRdr || '', ipCam:s.ipCam || '' });
    logEvent('عنوان شبكةٍ من الميدان — ' + s.id + ' \u00b7 ' + netIn, s.id);
  }

  rec.review = 'pending';
  var prevRec = STATE.recs[s.id];
  if (prevRec && prevRec.review === 'revisit'){
    rec.round = (prevRec.round || 1) + 1;
    rec.prevNote = prevRec.revisitNote || '';
  } else if (prevRec && prevRec.round) rec.round = prevRec.round;
  if (prevRec && prevRec.loc) rec.loc = prevRec.loc;
  if (prevRec && prevRec.src) rec.src = prevRec.src;
  rec.phN = phN;
      CORE.set('recs', s.id, rec);
  Object.keys(FORM.photos).forEach(function(k){

    if (typeof photoQueue === 'function') photoQueue(s.id, k, FORM.photos[k].data);
  });
  logEvent((reached ? 'مسح موقع — ' : 'تعذّر الوصول — ' + FORM.access + ' · ') + s.id, s.id);
  if (reached) stepDone('visit', s.id, '', formPts());

  if (!reached) notifPush('تعذّر وصول', FORM.access + ' — ' + (FORM.note || ''),
                          { site:s.id, lv:'مهم' });
  toast(reached
    ? (nm(1) + ' ' + t('مسح حُفظ') + ' · ' + t('في الطابور') + ' ' + nm(CORE.pending()))
    : t('سُجّل تعذُّر الوصول'));
  svDraftClear();
  formReset();
  if (next){
    var un = homeNext(s.id, 'visit');
    if (un) formGo(un.x.site); else CUR = 'home';
  } else CUR = PV.FM_BACK || 'home';
  render();
}
