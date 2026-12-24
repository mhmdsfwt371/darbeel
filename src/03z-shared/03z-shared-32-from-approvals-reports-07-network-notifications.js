PV.IP_Q = '';

function ipRows(){
  return (STATE.sites || []).filter(function(x){
    if (!x.net && !x.ipRtr && !x.ipRdr && !x.ipCam) return false;
    if (!PV.IP_Q) return true;
    return (x.id + ' ' + (x.name || '') + ' ' + (x.net || '')).indexOf(PV.IP_Q) > -1;
  });
}

function vehKindSave(){ CORE.set('cfg', 'vehKinds', vehKinds().slice()); }

function breakCell(count, pts, byType){
  var lines = Object.keys(byType || {}).map(function(ty){
    var v = byType[ty];
    return esc(ty || '\u2014') + ': ' + nm(v.n) + ' (' + nm(Math.round(v.pts * 10) / 10) + ')';
  }).join('<br>');
  return '<div>' + N(count) + ' \u00b7 <span class="num">' + nm(Math.round(pts * 10) / 10)
    + '</span> ' + esc(t('نقطة'))
    + (lines ? '<div class="hint" style="margin:2px 0 0">' + lines + '</div>' : '') + '</div>';
}

function rollupBy(keyFn, labelFn){
  var groups = Object.create(null), order = [];
  scores().list.forEach(function(e){
    var tx = techsList().filter(function(x){ return x.n === e.name; })[0];
    var k = keyFn(e, tx);
    if (k === null || k === undefined || k === '') k = 'بلا تصنيف';
    if (!groups[k]){
      groups[k] = { key:k, name:labelFn ? labelFn(k) : k, n:0,
        survey:0, pSurvey:0, install:0, pInstall:0, dis:0, pDis:0, pBonus:0, total:0 };
      order.push(k);
    }
    var g = groups[k];
    g.n++;
    g.survey += e.survey;   g.pSurvey += e.pSurvey;
    g.install += e.install; g.pInstall += e.pInstall;
    g.dis += e.dis;         g.pDis += e.pDis;
    g.pBonus += e.pBonus;   g.total += e.total;
  });
  return order.map(function(k){ return groups[k]; }).sort(function(a,b){ return b.total - a.total; });
}

function rollupTable(groups, labelHeader){
  var Tg = T(), perPerson = cfgN(Tg.survey) + cfgN(Tg.ins) + cfgN(Tg.dis);
  return table([labelHeader,'أفراد','زيارة','تركيب','فك','زيادة','الإجمالي','من التارجت'],
    groups.map(function(g){
      var target = perPerson * g.n;
      return [esc(t(g.name)), N(g.n),
              breakCell(g.survey, g.pSurvey), breakCell(g.install, g.pInstall), breakCell(g.dis, g.pDis),
              g.pBonus ? ('<span class="' + (g.pBonus > 0 ? 'num' : 'req') + '">'
                           + (g.pBonus > 0 ? '+' : '') + nm(Math.round(g.pBonus * 10) / 10) + '</span>') : '—',
              '<b>' + nm(Math.round(g.total * 10) / 10) + '</b>',
              target ? pct(g.total, target) : '—'];
    }));
}

function techPerfTable(list, showRank){
  var Tg = T(), target = cfgN(Tg.survey) + cfgN(Tg.ins) + cfgN(Tg.dis);
  return table((showRank ? ['#'] : []).concat(
      ['الفني','زيارة','تركيب','فك','زيادة','الإجمالي','من التارجت']),
    list.map(function(e, i){
      var row = [
        '<strong>' + esc(dispName(e.name)) + '</strong>',
        breakCell(e.survey, e.pSurvey),
        breakCell(e.install, e.pInstall, e.installT),
        breakCell(e.dis, e.pDis, e.disT),
        e.pBonus ? ('<span class="' + (e.pBonus > 0 ? 'num' : 'req') + '">'
                     + (e.pBonus > 0 ? '+' : '') + nm(Math.round(e.pBonus * 10) / 10) + '</span>') : '—',
        '<b>' + nm(Math.round(e.total * 10) / 10) + '</b>',
        target ? pct(e.total, target) : '—'
      ];
      return showRank ? [nm(i + 1)].concat(row) : row;
    }));
}

function bonusFormHtml(techs, idPrefix){
  return card('إضافة نقاط زيادة',
      '<div class="grid cols-3">'
      + '<div class="field" style="margin:0"><label>' + esc(t('الفني')) + '</label>'
      + '<select id="' + idPrefix + 'BnTech">' + techs.map(function(n){
          return '<option>' + esc(n) + '</option>'; }).join('') + '</select></div>'
      + '<div class="field" style="margin:0"><label>' + esc(t('النقاط')) + '</label>'
      + '<input type="number" id="' + idPrefix + 'BnPts" placeholder="' + esc(t('مثلاً 20 أو -10')) + '"></div>'
      + '<div class="field" style="margin:0"><label>' + esc(t('السبب')) + '</label>'
      + '<input id="' + idPrefix + 'BnNote" dir="auto"></div>'
      + '</div>',
      btn('➕ إضافة','btn-primary btn-sm',' data-bnadd="' + idPrefix + '"'));
}

function bonusLogHtml(techs){
  var rows = bonusList().filter(function(b){ return techs.indexOf(b.tech) > -1; })
    .sort(function(a,b){ return b.at - a.at; });
  if (!rows.length) return '';
  return cardFlush(t('سجل نقاط الزيادة') + ' — ' + nm(rows.length),
    table(['الفني','النقاط','السبب','بواسطة','الوقت',''],
      rows.slice(0, 40).map(function(b){
        return [esc(b.tech),
                '<span class="' + (b.pts > 0 ? 'num' : 'req') + '">' + (b.pts > 0 ? '+' : '') + nm(b.pts) + '</span>',
                esc(b.note || '—'), esc(b.by),
                '<span class="num">' + fmtDate(b.at) + '</span>',
                btn('حذف','btn-quiet btn-sm',' data-bndel="' + esc(b.id) + '"')];
      })));
}

PV.NOTIF_MAX = 200;

function notifStore(){ if (!STATE.notifs) STATE.notifs = []; return STATE.notifs; }

PV.NOTIF_SEEN = {};

function notifConcerns(v){
  var me = STATE.meta.name || '';
  if (!me) return false;
  if (v.to === me || v.assignedTo === me || v.by === me) return true;
  return typeof underNames === 'function' && underNames(me).indexOf(v.by || v.to || '') > -1;
}

function notifOnArrival(kind, id, prev, v){
  if (!v || v.deleted || !STATE.meta.uid || v._by === STATE.meta.uid) return;
  var at = v._at || v.at || 0, mark = STATE.meta.notifAt || 0;
  if (!mark){ STATE.meta.notifAt = Date.now(); return; }
  if (at < mark - 120000) return;
  var key = kind + ':' + id + ':' + at; if (PV.NOTIF_SEEN[key]) return; PV.NOTIF_SEEN[key] = 1;
  if (at > STATE.meta.notifAt) STATE.meta.notifAt = at;
  var p = prev || {}, who = dispName(v.by || v._byName || '') || '';
  var me = STATE.meta.name || '';
  if (kind === 'tasks'){
    if ((v.to === me || v.assignedTo === me) && p.to !== me && p.assignedTo !== me)
      notifPush('إسناد', (v.no || '') + ' \u00b7 ' + (v.site || '') + ' \u2014 ' + t(v.kind === 'install' ? 'تركيب' : (v.kind === 'visit' ? 'زيارة' : String(v.kind || ''))), { to:me, site:v.site || '', lv:'مهم', actor:(v.by || v._byName || who), at:at });
    else if (v.status === 'مُنجز' && p.status !== 'مُنجز' && (may('approve') || notifConcerns(v)))
      notifPush('تم', (v.no || '') + ' \u00b7 ' + (v.site || '') + ' \u2014 ' + (v.to || ''), { site:v.site || '', lv:'عادي', actor:(v.by || v._byName || who), at:at });
    return;
  }
  if (kind === 'recs'){
    var rv = svReview(v), pv = svReview(p);
    if (rv === 'pending' && (pv !== 'pending' || (v.at || 0) !== (p.at || 0)) && may('approve'))
      notifPush('زيارة تمّت', id + ' \u00b7 ' + who + ' \u2014 ' + t('بانتظار اعتمادك'), { site:id, lv:'مهم', actor:(v.by || v._byName || who), at:at });
    else if (rv === 'approved' && pv !== 'approved' && notifConcerns(v))
      notifPush('اعتماد تقني', t('اعتُمدت زيارة') + ' ' + id, { to:v.by || '', site:id, lv:'عادي', actor:(v.by || v._byName || who), at:at });

    else if (minState(v) === 'pending' && minState(p) !== 'pending' && (capInScope(id) ? ROLE === 'c_mcam' : effRole(ROLE) === 'dispatch'))
      notifPush('بانتظار اعتمادكم', id + ' \u2014 ' + (capInScope(id) ? t('كاميرا اعتُمد مسحها تقنيًّا — بانتظار اعتماد قسم كاميرات الهيئة') : t('نقطة ممرٍّ اعتُمدت تقنيًّا — بانتظار اعتماد إدارة التوجيه')), { site:id, lv:'مهم', actor:(v.by || v._byName || who), at:at });
    else if (minState(v) === 'approved' && minState(p) !== 'approved' && (may('approve') || notifConcerns(v)))
      notifPush(capInScope(id) ? 'اعتمدها قسم الكاميرات' : 'اعتمدت إدارة التوجيه', id + ' \u2014 ' + t('جاهزة للتركيب'), { site:id, lv:'مهم', actor:(v.by || v._byName || who), at:at });
    else if (minState(v) === 'returned' && minState(p) !== 'returned' && may('approve'))
      notifPush(capInScope(id) ? 'رفضها قسم الكاميرات' : 'رفضتها إدارة التوجيه', id + (!capInScope(id) && v.minNote ? ' \u2014 ' + v.minNote : ''), { site:id, lv:'عاجل', actor:(v.by || v._byName || who), at:at });
    else if (rv === 'revisit' && pv !== 'revisit' && notifConcerns(v))
      notifPush('تحتاج زيارة أخرى', id + (v.revisitNote ? ' \u2014 ' + v.revisitNote : ''), { to:v.by || '', site:id, lv:'عاجل', actor:(v.by || v._byName || who), at:at });
    return;
  }
  if (kind === 'inss'){
    if (v.status === 'مُركّب' && !v.approved && (p.status !== 'مُركّب' || (v.at || 0) !== (p.at || 0)) && may('approve'))
      notifPush('تركيب تم', id + ' \u00b7 ' + who + ' \u2014 ' + t('بانتظار التدقيق'), { site:id, lv:'مهم', actor:(v.by || v._byName || who), at:at });
    else if (v.approved && !p.approved && notifConcerns(v))
      notifPush('اعتماد', t('اعتُمد تركيب') + ' ' + id, { to:v.by || '', site:id, lv:'مهم', actor:(v.by || v._byName || who), at:at });
    return;
  }
  if (kind === 'diss' || kind === 'maints'){
    if ((v.to === me || v.assignedTo === me) && p.to !== me && p.assignedTo !== me)
      notifPush('إسناد', id + ' \u2014 ' + t(kind === 'diss' ? 'فك' : 'صيانة'), { to:me, site:id, lv:'مهم', actor:(v.by || v._byName || who), at:at });
  }
}

PV.NOTIF_LV = { عاجل:3, مهم:2, عادي:1 };

PV.STEP_KINDS = {
  visit:   { n:'زيارة مسح',   i:'\u{1F50D}', code:'SR' },
  install: { n:'تركيب',        i:'\u{1F527}', code:'IR' },
  dis:     { n:'فك',           i:'\u{1F9E9}', code:'UR' },
  maint:   { n:'صيانة',        i:'\u{1F6E1}', code:'MR' },
  hand:    { n:'تسليم',        i:'\u{1F91D}', code:'HO' },
  newsite: { n:'موقع جديد',   i:'\u{1F4CD}', code:'NS' }
};

function stepAgo(at){
  var m = Math.floor((Date.now() - at) / 60000);
  if (m < 1) return t('الآن');
  if (m < 60) return t('منذ') + ' ' + nm(m) + ' ' + t('د');
  if (m < 1440) return t('منذ') + ' ' + nm(Math.floor(m / 60)) + ' ' + t('س');
  return fmtDate(at);
}

var CLASH = {};

function clashNote(kind, id, local, remote){
  if (!remote || !remote._by || remote._by === STATE.meta.uid) return;
  var q = null;
  for (var i = 0; i < STATE.queue.length; i++) if (STATE.queue[i].kind === kind && STATE.queue[i].id === id){ q = STATE.queue[i]; break; }
  if (!q) return;
  var by = (typeof dispName === 'function' && dispName(remote._byName || remote._by)) || remote._byName || remote._by;
  CLASH[id] = { kind:kind, by:by, at:+remote._at || Date.now(), mine:q.at };
  notifPush('تعديل متزامن', id + ' — ' + t('عدّلها') + ' ' + by + ' ' + t('وفي جهازك تعديل لم يُرفَع بعد: سيُرفَع فوق تعديله — راجع النقطة'),
            { site:id, lv:'مهم', to:STATE.meta.name || '' });
  logEvent('تصادم تعديلٍ — ' + id + ' \u00b7 ' + by, id);
}

function clashPill(id){
  var c = CLASH[id];
  if (!c) return '';
  return '<span class="pill bad" title="' + esc(t('عدّلها غيرُك بينما تعديلُك لم يُرفَع')) + '">\u26A0 ' + esc(t('تعديل متزامن')) + ' \u00b7 ' + esc(c.by) + '</span>';
}

function notifPush(kind, text, opt){
  opt = opt || {};

  var n = { id:uid36(), kind:kind, text:String(text || ''),
            lv:opt.lv || 'عادي', to:opt.to || '', site:opt.site || '',
            by:opt.actor || STATE.meta.name || '', at:+opt.at || Date.now(), read:false };
  notifStore().unshift(n);
  if (notifStore().length > PV.NOTIF_MAX) notifStore().length = PV.NOTIF_MAX;
  CORE.saveSoon();
  logEvent('إشعار — ' + kind + ' · ' + n.text.slice(0, 60), n.site || '', n.by, n.at);
  if (PV.NOTIF_LV[n.lv] >= 2) notifSystem(n);

  notifPop(n);
  syncBadge();
  if (CUR === 'notif') render(1);
  return n;
}

function npopMuted(){ return lsGet('drb14.npop') === '0' || Date.now() < (+lsGet('drb14.nmute') || 0); }

function nsysMuted(){ return lsGet('drb14.nsys') === '0' || Date.now() < (+lsGet('drb14.nmute') || 0); }

PV.NPOP_BURST = { at:0, n:0, el:null };

function notifSettingsCard(){
  var pop = lsGet('drb14.npop') !== '0', sys = lsGet('drb14.nsys') !== '0', mute = +lsGet('drb14.nmute') || 0, muted = Date.now() < mute;
  return card('الإشعارات على هذا الجهاز',
    '<div class="actions">'
    + btn((pop ? '\u2713 ' : '') + t(pop ? 'النوافذ المنبثقة تعمل — أوقفها' : 'شغّل النوافذ المنبثقة'), pop ? 'btn-quiet' : 'btn-secondary', ' data-nset="npop"')
    + btn((sys ? '\u2713 ' : '') + t(sys ? 'إشعارات الجهاز تعمل — أوقفها' : 'شغّل إشعارات الجهاز'), sys ? 'btn-quiet' : 'btn-secondary', ' data-nset="nsys"')
    + (muted ? btn('' + t('ألغ الكتم'), 'btn-secondary', ' data-nset="unmute"') : btn('' + t('كتم حتى الغد'), 'btn-quiet', ' data-nset="tomorrow"'))
    + '</div>'
    + (muted ? '<p class="hint">' + esc(t('مكتوم حتى')) + ' ' + esc(fmtDT(mute)) + '</p>' : '')
    + '<p class="hint">' + esc(t('الجرس يعد كل شيءٍ دائمًا — هذا يوقف الإزعاج لا الإشعارات. ولإيقافها من النظام نفسِه: آيفون ← الإعدادات ← الإشعارات ← «متابعة المشروع» ← أوقف «السماح بالإشعارات». أندرويد: اضغط مطوّلًا على الإشعار ← إيقاف.')) + '</p>');
}

PV.POP_T = 0;

function notifPop(n){
  if (!PV.FB_CFG.apiKey && Date.now() - (PV.IN_AT || (PV.IN_AT = Date.now())) < 20000) return;   /* the open demo: the bell already counts what waited */
  if (!n || typeof document === 'undefined' || !document.body) return;
  if (npopMuted()) return;
  var wrap0 = document.getElementById('notifPop'), now0 = Date.now();

  if (now0 - PV.NPOP_BURST.at < 3000){ PV.NPOP_BURST.n++; } else { PV.NPOP_BURST = { at:now0, n:1, el:null }; }
  PV.NPOP_BURST.at = now0;
  if (PV.NPOP_BURST.n > 2 && wrap0){
    if (!PV.NPOP_BURST.el || !PV.NPOP_BURST.el.parentNode){
      while (wrap0.firstChild) wrap0.removeChild(wrap0.firstChild);
      PV.NPOP_BURST.el = document.createElement('div'); PV.NPOP_BURST.el.className = 'notif-pop'; PV.NPOP_BURST.el.dir = 'auto';
      PV.NPOP_BURST.el.style.cssText = 'background:var(--card,#161b22);border:1px solid var(--line,#2a2f36);border-inline-start:4px solid #E8C34B;border-radius:12px;padding:10px 12px;box-shadow:0 10px 30px rgba(0,0,0,.45);cursor:pointer;position:relative';
      wrap0.appendChild(PV.NPOP_BURST.el);
      setTimeout(function(){ if (PV.NPOP_BURST.el && PV.NPOP_BURST.el.parentNode) PV.NPOP_BURST.el.remove(); }, 9000);
    }
    PV.NPOP_BURST.el.setAttribute('data-p', 'notif');
    PV.NPOP_BURST.el.innerHTML = '<button type="button" class="npop-x" data-npopx="1" aria-label="' + esc(t('إغلاق')) + '">\u2715</button>'
      + '<div style="font-weight:700;font-size:13px">\u{1F514} ' + nm(PV.NPOP_BURST.n) + ' ' + esc(t('إشعاراتٍ جديدة')) + '</div>'
      + '<div class="hint" style="margin:2px 0 0;font-size:12.5px">' + esc(t('اضغط لرؤيتها في الجرس')) + ' \u00b7 <a href="#" data-nmute="1">' + esc(t('كتم ساعة')) + '</a></div>';
    return;
  }
  var wrap = document.getElementById('notifPop');
  if (!wrap){
    wrap = document.createElement('div'); wrap.id = 'notifPop';
    wrap.style.cssText = 'position:fixed;top:56px;inset-inline-end:12px;z-index:150;display:flex;flex-direction:column;gap:8px;max-width:min(360px,92vw)';
    document.body.appendChild(wrap);
  }
  var lv = n.lv === 'عاجل' ? '#E05252' : (n.lv === 'مهم' ? '#E8C34B' : '#3B9BF5');
  var el = document.createElement('div');
  el.className = 'notif-pop'; el.dir = 'auto';
  el.setAttribute('data-npop', n.id);
  el.style.cssText = 'background:var(--card,#161b22);border:1px solid var(--line,#2a2f36);border-inline-start:4px solid ' + lv
    + ';border-radius:12px;padding:10px 12px;box-shadow:0 10px 30px rgba(0,0,0,.45);cursor:pointer;animation:npop .25s ease';
  el.style.position = 'relative';
  el.innerHTML = '<button type="button" class="npop-x" data-npopx="1" aria-label="' + esc(t('إغلاق')) + '">\u2715</button>'
    + '<div style="font-weight:700;font-size:13px;padding-inline-end:26px">' + esc(t(n.kind)) + '</div>'
    + '<div class="hint" style="margin:2px 0 0;font-size:12.5px">' + esc(n.text) + '</div>'
    + '<div class="hint" style="margin:4px 0 0;font-size:12px"><a href="#" data-nmute="1">' + esc(t('كتم ساعة')) + '</a></div>';
  wrap.appendChild(el);
  clearTimeout(PV.POP_T);
  setTimeout(function(){ if (el.parentNode) el.remove(); }, 9000);
  while (wrap.children.length > 3) wrap.removeChild(wrap.firstChild);
}

function notifCan(){
  return (typeof Notification !== 'undefined') && Notification.permission === 'granted';
}

function notifSystem(n){
  if (!notifCan() || nsysMuted()) return;
  var body = n.text + (n.site ? ' · ' + n.site : '');
  try {

    if (SW_STATE && SW_STATE.reg && SW_STATE.reg.showNotification){
      SW_STATE.reg.showNotification('المقاول — ' + n.kind, { body:body, tag:n.id, dir:'rtl', lang:'ar' });
      return;
    }
    new Notification('المقاول — ' + n.kind, { body:body, dir:'rtl', lang:'ar' });
  } catch (e){ LS_ERR = e; }
}

function myCrews(who){
  var out = [];
  var me = techsList().filter(function(x){ return x.n === who; })[0];
  if (me && me.crew) out.push(me.crew);
  crewsList().forEach(function(c){
    if ((c.members || []).indexOf(who) > -1 && out.indexOf(c.n) < 0) out.push(c.n);
  });
  return out;
}

function notifForMe(n){
  var me = STATE.meta.name || '';
  if (!n.to) return true;
  if (n.to === me) return true;
  if (myCrews(me).indexOf(n.to) > -1) return true;
  if (may('users')) return true;
  return false;
}

function notifMine(){
  return notifStore().filter(notifForMe);
}

function notifUnread(){
  return notifMine().filter(function(n){ return !n.read; }).length;
}
