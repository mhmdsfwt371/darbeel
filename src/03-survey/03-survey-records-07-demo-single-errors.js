/* Demo-point kits, single-point form, production error capture, events carrying their point and actor. */
function insPrefill47(s, parts){ if (prjGen()) return '';
  var e = s && s.ex47; if (!e) return '';
  if (FORM._pre47 === s.id) return FORM._pre47msg || '';
  FORM._pre47 = s.id; FORM._pre47msg = '';
  if (STATE.inss[s.id] && STATE.inss[s.id].status && STATE.inss[s.id].status !== 'مسودّة') return '';
  var did = [];
  var put = function(re, v, lbl){
    if (!v) return;
    var it = (parts || []).filter(function(i){ return re.test(i.code) || re.test(i.name || ''); })[0];
    if (!it || FORM.serials[it.code]) return;
    FORM.serials[it.code] = v; did.push(t(lbl));
  };
  put(/^rdr|قارئ/i, e.rdr, 'القارئ'); put(/راوتر|router|rtr/i, e.rtr, 'الراوتر'); put(/كاميرا|^cam/i, e.cam, 'الكاميرا');
  if (!FORM.prefix && (e.net || siteNetBase(s))){ FORM.prefix = e.net || siteNetBase(s); did.push(t('الشبكة')); }
  FORM._pre47msg = did.join('، ');
  return FORM._pre47msg;
}

function ex47SiteCard(x){
  var e = x && x.ex47; if (!e) return '';
  var r = function(k, v){ return v ? '<div><span class="k">' + esc(t(k)) + '</span><span dir="ltr" class="num">' + esc(v) + '</span></div>' : ''; };
  var nb = siteNetBase(x), diff = e.net && nb && e.net !== nb;
  return card('أجهزة موسم ٢٠٢٦',
    '<div class="pop-rows" style="margin:0">'
    + r('الاسم في الملف', e.nm) + r('سيريال القارئ', e.rdr) + r('سيريال الراوتر', e.rtr) + r('سيريال الكاميرا', e.cam)
    + r('الشبكة', e.net ? e.net + '.0/24' : '')
    + (e.ready ? '<div><span class="k">' + esc(t('الجاهزية')) + '</span><span>' + esc(e.ready) + '</span></div>' : '')
    + (e.crane ? '<div><span class="k">' + esc(t('يحتاج رافعة')) + '</span><span>' + esc(t(/^(y|yes|نعم)/i.test(e.crane) ? 'نعم' : 'لا')) + '</span></div>' : '')
    + (e.eng ? '<div><span class="k">' + esc(t('المهندس')) + '</span><span>' + esc(e.eng) + '</span></div>' : '')
    + r('التاريخ', e.at)
    + '</div>'
    + (diff ? alertBox('warn', t('شبكة الملف') + ' ' + e.net + ' ' + t('تختلف عن شبكة النقطة') + ' ' + nb) : ''));
}
function demoTag(x){ return (x && x.pilot) ? ' ' + pill('' + t('ديمو'), 'warn') : ''; }
function insRevs(ins){ return (ins && Array.isArray(ins.revs)) ? ins.revs : []; }
function insRevSnap(ins){
  return { at:+ins.at || 0, by:ins.by || '', status:ins.status || '', parts:Object.assign({}, ins.parts || {}),
           serials:Object.assign({}, ins.serials || {}), pts:cfgN(ins.pts), approved:!!ins.approved };
}
function partsDiff(a, b){
  a = a || {}; b = b || {}; var out = [];
  Object.keys(Object.assign({}, a, b)).forEach(function(k){
    var d = cfgN(b[k]) - cfgN(a[k]); if (!d) return;
    out.push((d > 0 ? '+' : '\u2212') + nm(Math.abs(d)) + ' ' + itemName(k));
  });
  return out;
}
function demoRevsHtml(x, ins){
  var R = insRevs(ins); if (!x || !x.pilot || !ins) return '';
  var all = R.concat([insRevSnap(ins)]);
  var rows = all.map(function(r, i){
    var df = i ? partsDiff(all[i - 1].parts, r.parts) : [];
    return [(i === all.length - 1 ? '<b>' : '') + t('تجهيزة') + ' ' + nm(i + 1) + (i === all.length - 1 ? ' \u00b7 ' + t('الحالية') + '</b>' : ''),
            '<span class="num">' + esc(r.at ? fmtTime(r.at, { day:'2-digit', month:'2-digit' }) : '\u2014') + '</span><br><span class="hint" style="margin:0">' + esc(dispName(r.by || '')) + '</span>',
            N(r.pts), N(insRevPhotoN(x.id, i + 1)),
            i ? (df.length ? esc(df.join(' \u00b7 ')) : '<span class="hint" style="margin:0">' + esc(t('بلا تغيير في القطع')) + '</span>') : '<span class="hint" style="margin:0">' + esc(t('أول تركيب')) + '</span>'];
  }).reverse();
  return '<div class="hint" style="margin:12px 0 4px;font-weight:700">' + esc(t('تجهيزات الديمو')) + ' <span class="num">' + nm(all.length) + '</span></div>'
    + table(['التجهيزة','التاريخ','النقاط','الصور','ما تغيّر'], rows)
    + (may('settings') && Object.keys(ins.parts || {}).length
        ? '<div class="actions" style="margin:8px 0 0">' + btn('\u2B50 ' + t('اعتمد التجهيزة الحالية قياسيّة'),'btn-secondary btn-sm',' data-demostd="' + esc(x.id) + '"') + '</div>'
        : '');
}

function insKind(site, ins, k){
  return (site && site.pilot) ? 'ins_r' + (insRevs(ins).length + 1) + '_' + k : 'ins_' + k;
}
function insRevPhotoN(id, n){
  var re = new RegExp('^ins_r' + n + '_'), c = 0;
  var hit = function(kind){ kind = String(kind || ''); return re.test(kind) || (n === 1 && /^ins_/.test(kind) && !/^ins_r\d+_/.test(kind)); };
  photosOf(id).forEach(function(e){ var p = e[1]; if (p && !p.del && hit(p.kind)) c++; });
  (typeof PHOTO_Q !== 'undefined' ? PHOTO_Q : []).forEach(function(q){ if (q.site === id && hit(q.kind)) c++; });
  return c;
}

function insPhotoBtn(x, ins){
  if (!x || !ins || ins.status === 'مسودّة') return '';
  return '<label class="btn btn-quiet btn-sm" style="cursor:pointer">' + esc(t('أضِف صورًا لهذا التركيب'))
    + (x.pilot ? ' \u00b7 ' + esc(t('تجهيزة')) + ' ' + nm(insRevs(ins).length + 1) : '')
    + '<input type="file" accept="image/*" multiple data-insph="' + esc(x.id) + '" style="display:none"></label>';
}
function insPhotoAdd(id, files){
  var x = siteFind(id), ins = STATE.inss[id]; if (!x || !ins || !files || !files.length) return;
  toast(t('تُضغط الصور…') + ' (' + nm(files.length) + ')');
  var n = 0;
  files.reduce(function(pr, f){ return pr.then(function(){ return shrink(f, 1280, 0.72).then(function(p){ if (p && p.data){ photoQueue(id, insKind(x, ins, 'extra'), p.data); n++; } }); }); }, Promise.resolve())
    .then(function(){ logEvent('صور تركيب — ' + id + ' · ' + n + (x.pilot ? ' · تجهيزة ' + (insRevs(ins).length + 1) : ''), id);
      toast(t('صعدت الصور إلى طابور الرفع') + ' (' + nm(n) + ')'); render(1); });
}

PV.SV_COPY_KEYS = ['mount', 'power', 'height', 'cable', 'len_m', 'wid_m', 'hgt_m', 'power_yn', 'power_src', 'pdist', 'p24', 'metal', 'civil', 'equip', 'hours', 'crew_n', 'n_ant', 'n_rdr', 'n_cam', 'n_sens', 'corr_w', 'router_sp'];
function svLastMine(s){
  var me = STATE.meta.name || '', best = null;
  Object.keys(STATE.recs || {}).forEach(function(id){ if (id === s.id) return; var r = STATE.recs[id], x = siteFind(id);
    if (!r || r.by !== me || !x || x.type !== s.type || !r.mount) return; if (!best || (+r.at || 0) > (+best.at || 0)) best = r; });
  return best;
}
function svCopyBar(s){
  var L = svLastMine(s); if (!L) return '';
  return '<div class="actions" style="margin:0 0 10px;align-items:center">' + btn('\u21BA ' + t('انسخ من آخر زيارتي'), 'btn-secondary btn-sm', ' data-svcopy="' + esc(L.id) + '"')
    + '<span class="hint" style="margin:0">' + esc(t('التثبيت والكهرباء والمقاسات من')) + ' ' + esc(siteKey(siteOf(L))) + ' \u00b7 ' + esc(t('الصور والتحديات من الموقع')) + '</span></div>';
}

PV.ERR_SEEN = {};
function errCapture(msg, src, line){
  try { boxNote('err', String(msg || '').slice(0, 60) + '@' + String(src || '').split('/').pop().slice(0, 20) + ':' + (line || 0)); } catch (e0){ PV.BOX_ERR = e0; }
  try {
    var key = String(msg || '').slice(0, 80) + '@' + (line || 0);
    if (PV.ERR_SEEN[key]) return;
    if (Object.keys(PV.ERR_SEEN).length >= 20) return;
    PV.ERR_SEEN[key] = 1;
    var ver = (document.querySelector('[data-p="vers"]') || {}).textContent || '';

    var plat = /Indexed Database server|IndexedDB|IDBDatabase|IDBTransaction|in-progress transaction|Failed to update a ServiceWorker|sw\.js load failed/i.test(String(msg || ''));
    if (plat && /Indexed Database|IDB|transaction/i.test(String(msg || '')) && typeof idbRetryNow === 'function' && typeof indexedDB !== 'undefined'){ try { idbRetryNow(); } catch (e1){ PV.IDB_LOG_ERR = e1; } }

    if (plat && /Failed to update a ServiceWorker|sw\.js load failed/i.test(String(msg || '')) && typeof logEventQuiet === 'function'){ logEventQuiet('تحديث عامل الخدمة تعذّر — الشبكة غائبة لحظة الفحص'); return; }
    logEvent((plat ? 'عطل في متصفّح الجهاز — ' : 'خطأ برمجي — ') + String(msg || '').slice(0, 140)
             + ' \u00b7 ' + String(src || '').split('/').pop().slice(0, 40) + ':' + (line || 0)
             + (ver ? ' \u00b7 ' + String(ver).replace(/\s+/g, ' ').trim().slice(0, 20) : ''));
  } catch (e) {}
}
window.addEventListener('error', function(e){ errCapture(e.message, e.filename, e.lineno); });
window.addEventListener('unhandledrejection', function(e){
  var r = e && e.reason;
  errCapture('promise: ' + (r && (r.message || r)), '', 0);
});

function canWriteEvents(){
  var r = effRole(ROLE);
  return ['engineer','admin','supervisor','buyer','store','acct','tech','cprep','casm','cins','helper','driver'].indexOf(r) > -1;
}

function logEvent(what, site, who, when){
  var now = +when || Date.now();
  var mine = STATE.meta.name || '';
  var e = { id:uid36(), ts:now,
            at:fmtTime(now, { hour:'2-digit', minute:'2-digit' }),
            day:dayKey(now),
            what:what, by:String(who || mine), dev:DEV_ID };
  if (who && who !== mine) e.rec = mine;
  if (site) e.site = String(site);
  STATE.events.unshift(e);
  if (STATE.events.length > 500) STATE.events.length = 500;

  if (typeof canWriteEvents === 'function' && !canWriteEvents()) return;
  if (!STATE.evlog) STATE.evlog = {};
  STATE.evlog[e.id] = e;
  CORE.dirty('evlog', e.id, e);
}
