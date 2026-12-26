/* Parts picker, three items missing from the worker, the point's full history, and the first-run tour. */
var SOL_LINES = {}, SOL_Q = ''; PV.PAT_NAME = '';

PV.MYPOS = null; PV.POS_WATCH = 0;

function posWatch(){
  if (!PV.FB_CFG.apiKey) return;   /* the open demo asks for a location only when a button needs it */
  if (typeof navigator === 'undefined' || !navigator.geolocation) return;
  try{
    PV.POS_WATCH = navigator.geolocation.watchPosition(function(p){
      PV.MYPOS = { lat:p.coords.latitude, lng:p.coords.longitude, at:Date.now() };
      if (CUR === 'sites') render(1);
    }, function(e){

      softErr('تحديد الموقع', e,
        (e && e.code === 1) ? 'مُنع تحديد الموقع — اسمح به من إعدادات المتصفّح'
                            : 'تعذّر تحديد الموقع — جرّب في مكانٍ مكشوف');
    }, { enableHighAccuracy:false, maximumAge:60000, timeout:15000 });
  }catch(e){}
}

function distKm(a, b){
  if (!a || !b) return null;
  var R = 6371, dLat = (b.lat - a.lat) * Math.PI / 180, dLng = (b.lng - a.lng) * Math.PI / 180;
  var s = Math.sin(dLat/2) * Math.sin(dLat/2)
        + Math.cos(a.lat * Math.PI/180) * Math.cos(b.lat * Math.PI/180)
        * Math.sin(dLng/2) * Math.sin(dLng/2);
  return R * 2 * Math.atan2(Math.sqrt(s), Math.sqrt(1-s));
}

function distTxt(x){
  var k = distKm(PV.MYPOS, x);
  if (k == null) return '';
  return k < 1 ? (nm(Math.round(k * 1000)) + ' م') : (nm(Math.round(k * 10) / 10) + ' كم');
}

PV.PROBE = { on:false, done:0, up:0, down:0, log:[], t:0 };

function siteLog(id){
  var out = [], push = function(at, what, who, kind, extra){
    if (!at && !who) return;
    out.push({ at:+at || 0, what:what, who:who || '', kind:kind || '', extra:extra || null });
  };
  var r = (STATE.recs || {})[id], ins = (STATE.inss || {})[id], ds = (STATE.diss || {})[id];
  if (r){
    push(r.at, 'الزيارة الميدانية' + (r.access && r.access !== 'تم الوصول' ? ' — ' + t('تعذّر الوصول') : ''), r.by, 'visit');
    if (r.revisitAt) push(r.revisitAt, 'رُدّت لزيارةٍ أخرى' + (r.revisitNote ? ' — ' + r.revisitNote : ''), r.revisitBy, 'back');
    if (r.apprAt || r.review === 'approved') push(r.apprAt || r.at, 'الاعتماد التقني', r.apprBy || r.by, 'ok');
    if (r.minAt) push(r.minAt, minState(r) === 'returned' ? ('أعادتها الهيئة' + (r.minNote ? ' — ' + r.minNote : '')) : 'اعتماد الهيئة', r.minBy, minState(r) === 'returned' ? 'back' : 'ok');
    if (r.briefAt) push(r.briefAt, 'خلاصة الزيارة' + (r.bst ? ' — ' + t(r.bst) : '') + (r.brief ? ': ' + r.brief : ''), r.briefBy, 'note');
  }
  if (ins) push(ins.at, 'التركيب' + (ins.status ? ' — ' + t(ins.status) : '') + (ins.note ? ': ' + ins.note : ''), ins.by, 'ins');
  if (ds)  push(ds.at, 'الفك' + (ds.note ? ' — ' + ds.note : ''), ds.by, 'dis');
  if (ins && ins.briefAt) push(ins.briefAt, 'خلاصة التركيب' + (ins.bst ? ' — ' + t(ins.bst) : '') + (ins.brief ? ': ' + ins.brief : ''), ins.briefBy, 'note');
  if (ds && ds.briefAt) push(ds.briefAt, 'خلاصة الفك' + (ds.bst ? ' — ' + t(ds.bst) : '') + (ds.brief ? ': ' + ds.brief : ''), ds.briefBy, 'note');

  if (r && r.phN){
    var got = (typeof photosOf === 'function' ? photosOf(id) : []).filter(function(p){ return !(p[1] || {}).del; }).length;
    if (got < r.phN) push(r.at + 1, t('أُخذت') + ' ' + nm(r.phN) + ' ' + t('صور') + ' — ' + t('وصل') + ' ' + nm(got) + ' — ' + t('والباقي في طابور جهاز الفني أو تعذّر رفعُه'), 'back');
  }

  (typeof photosOf === 'function' ? photosOf(id) : []).forEach(function(p){
    var ph = p[1] || {};
    push(ph.at, 'صورة' + (ph.kind ? ' — ' + t(ph.kind) : '') + (ph.del ? ' (' + t('محذوفة') + ')' : ''), ph.by, 'photo', p[0]);
  });

  Object.keys(STATE.tasks || {}).forEach(function(k){
    var x = STATE.tasks[k];
    if (x && x.site === id) push(x.at, 'إسناد ' + t(kindLabel(x.kind) || '') + (x.to ? ' — ' + x.to : ''), x.by, 'task');
  });

  var EV = (STATE.evlog && Object.keys(STATE.evlog).length) ? Object.keys(STATE.evlog).map(function(k){ return STATE.evlog[k]; })
          : (STATE.events || []);
  EV.forEach(function(e){
    if (!e) return;
    if (e.site === id || (e.what && String(e.what).indexOf(id) > -1)) push(e.ts, e.what, e.by, 'ev');
  });
  (PV.SITE_LOG_MORE[id] || []).forEach(function(e){ push(e.ts, e.what, e.by, 'ev'); });
  out.sort(function(a, b){ return b.at - a.at; });

  var seen = {}, uniq = [];
  out.forEach(function(x){
    var k = x.at + '|' + x.what + '|' + x.who;
    if (!seen[k]){ seen[k] = 1; uniq.push(x); }
  });
  return uniq;
}

PV.SITE_LOG_MORE = {}; PV.SITE_LOG_BUSY = '';

PV.LOG_KIND = { visit:'\u{1F4CD}', ins:'\u{1F527}', dis:'\u{1F9E9}', photo:'\u{1F4F7}', ok:'\u2705',
                 back:'\u21A9', note:'\u{1F5E8}', task:'\u{1F4CB}', ev:'\u2022' };
function siteLogHtml(id){
  var L = siteLog(id);
  return card(t('سجل النقطة') + ' — ' + nm(L.length),
    '<p class="hint" style="margin:0 0 8px">' + esc(t('كل ما جرى لهذه النقطة من أوّل يوم: من زارها ومن رفع صورَها ومن اعتمدها — بالتاريخ.')) + '</p>'
    + (L.length
        ? '<div class="wt-log">' + L.map(function(x){
            return '<div class="wt-le">'
              + '<span class="hint num" style="margin:0">' + esc(x.at ? fmtDT(x.at) : '—') + '</span> '
              + (PV.LOG_KIND[x.kind] || '\u2022') + ' ' + esc(t(x.what))
              + (x.who ? ' <b>' + esc(dispName(x.who)) + '</b>' : '')
              + (x.kind === 'photo' && x.extra ? ' <a href="#" data-phview="' + esc(x.extra) + '">' + esc(t('الصورة')) + '</a>' : '')
              + '</div>';
          }).join('') + '</div>'
        : '<p class="hint" style="margin:0">' + esc(t('لا سجل بعد لهذه النقطة.')) + '</p>'),
    btn('' + t('اجلب القديم من القاعدة'),'btn-quiet btn-sm',' data-sitelog="' + esc(id) + '"'));
}

var TOUR = { open:false, i:0, skip:null, prime:null };

TOUR.skip = { site:1, sel:1, svappr:1, minappr:1 };

TOUR.prime = ['map', 'mywork', 'wtask', 'mfu', 'perf', 'ipc', 'users', 'sys'];
function tourPages(){
  var r = effRole(ROLE), nav = (ROLES[r] || {}).nav;
  var vis = (nav === '*') ? Object.keys(PAGE).filter(function(k){ return seesRaw(k); })
                          : (nav || []).filter(function(k){ return PAGE[k] && seesRaw(k); });
  vis = vis.filter(function(k){ return !TOUR.skip[k]; });
  var head = TOUR.prime.filter(function(p){ return vis.indexOf(p) > -1; });
  var rest = vis.filter(function(p){ return head.indexOf(p) < 0; });
  return head.concat(rest).slice(0, 8);
}

function tourMaybe(){
  if (!PV.FB_CFG.apiKey || !prjGen()) return;   /* the open demo starts on the work, and a new copy on its first project; the tour stays behind its button */
  try { if (lsGet('drb14.tour') === (myUid() || '1')) return; } catch (e){ return; }
  if (!tourPages().length) return;
  TOUR.i = 0; TOUR.open = true;
}

function tourSpot(){
  try {

    var P0 = TOUR.open ? tourPages() : [], id0 = P0.length ? P0[Math.min(TOUR.i, P0.length - 1)] : '', lit = document.querySelector('.tour-spot');
    if (tourSpot.k === id0 && (id0 ? !!lit : !lit)) return;
    tourSpot.k = id0;
    var old = document.querySelectorAll('.tour-spot');
    for (var i = 0; i < old.length; i++) old[i].classList.remove('tour-spot');
    if (!TOUR.open) return;
    var P = tourPages(); if (!P.length) return;
    var id = P[Math.min(TOUR.i, P.length - 1)];
    var el = document.querySelector('.nav a[data-p="' + id + '"], [data-p="' + id + '"]');
    if (el){
      el.classList.add('tour-spot');
      var sec = el.closest('.nav-section');
      if (sec && sec.getAttribute('data-open') === 'false'){ sec.setAttribute('data-open', 'true'); PV.OPEN[sec.getAttribute('data-g')] = true; }
      if (el.scrollIntoView) setTimeout(function(){ try { if (el.isConnected) el.scrollIntoView({ block:'nearest' }); } catch (e2){ LS_ERR = e2; } }, 900);
    }
  } catch (e){ LS_ERR = e; }
}
function tourHtml(){
  if (!TOUR.open) return '';
  var P = tourPages(); if (!P.length){ TOUR.open = false; return ''; }
  if (TOUR.i >= P.length) TOUR.i = P.length - 1;
  var id = P[TOUR.i], pg = PAGE[id] || {}, last = TOUR.i === P.length - 1;
  return '<div class="wt-back" data-tourclose="0"></div>'
    + '<div class="pop wt-sheet" id="tourSheet" role="dialog" aria-label="' + esc(t('جولة البداية')) + '">'
    + '<div class="pop-head"><div style="min-width:0">'
    +   '<div class="pid hint" style="margin:0">' + esc(t('جولة البداية')) + ' \u00b7 <span class="num">' + nm(TOUR.i + 1) + ' ' + esc(t('من')) + ' ' + nm(P.length) + '</span></div>'
    +   '<h3 style="margin-top:3px">' + esc(t(pg.t || id)) + '</h3></div>'
    +   '<button type="button" class="btn btn-quiet btn-sm pop-x" data-tourclose="0" aria-label="' + esc(t('إغلاق')) + '">\u2715</button></div>'
    + '<div class="pop-body">'
    +   '<div class="hint" style="margin:0 0 6px">' + esc(t('مكانها')) + ': <b>' + esc(t(pg.m || '')) + '</b> \u2190 ' + esc(t(pg.t || '')) + '</div>'
    +   '<p style="margin:0 0 10px;font-size:14px;line-height:1.7">' + esc(t(pg.l || t('شاشة من شاشاتك — افتحها لترى ما فيها.'))) + '</p>'
    +   (TOUR.i === 0
        ? '<div class="alert info" style="margin:0 0 10px"><span>' + esc(t('هذه شاشاتُك أنت — لكل دورٍ شاشاتُه. البند المضيء في القائمة هو مكان هذه الشاشة.')) + '</span></div>'
        : '')
    +   (last
        ? '<div class="alert ok" style="margin:0 0 10px"><span>' + esc(t('وبقيّة الشاشات في القائمة — والمساعد 🧭 يجيبك إن سألتَه بكلماتك، وزر 🛠 يبلّغ عن أي عطل.')) + '</span></div>'
        : '')
    +   '<div class="actions" style="margin:0">'
    +     btn('\u2190 ' + t('افتح هذه الشاشة'),'btn-primary btn-sm',' data-tourgo="' + esc(id) + '"')
    +     btn('\u2039 ' + t('السابق'),'btn-quiet btn-sm',' data-tourprev="1"' + (TOUR.i ? '' : ' disabled'))
    +     btn(last ? '\u2714 ' + t('تمّت الجولة') : t('التالي') + ' \u203A', last ? 'btn-secondary btn-sm' : 'btn-secondary btn-sm', ' data-tournext="1"')
    +   '</div>'
    +   '<p class="hint" style="margin:10px 0 0"><button type="button" class="btn btn-quiet btn-sm" data-tourstop="1">' + esc(t('لا تعرضها ثانيةً')) + '</button></p>'
    + '</div></div>';
}
