function attKey(uid, day){ return uid + '_' + day; }

function attToday(){ return (STATE.att || {})[attKey(myUid(), dayKey(Date.now()))] || null; }

function hm(ms){ var d = new Date(ms); return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }

function attMyCard(){
  if (!isFieldRole(ROLE)) return '';
  var r = attToday();
  var st = !r || !r.in ? 'none' : (r.out ? 'done' : 'in');
  return card('' + t('يومي'),
      (st === 'none' ? '<p class="hint" style="margin:0 0 8px">' + esc(t('لم تبدأ بعد — اضغط حين تصل موقع العمل.')) + '</p>'
       : st === 'in' ? '<p style="margin:0 0 8px">' + esc(t('بدأت')) + ' <b class="num">' + esc(hm(r.in.at)) + '</b>'
           + (r.in.ok === false ? ' ' + pill('خارج النطاق','wrn') : '') + '</p>'
       : '<p style="margin:0 0 8px">' + esc(t('بدأت')) + ' <b class="num">' + esc(hm(r.in.at)) + '</b> \u00b7 '
           + esc(t('أنهيت')) + ' <b class="num">' + esc(hm(r.out.at)) + '</b> \u00b7 ' + nm(r.hours || 0) + ' ' + esc(t('ساعة')) + '</p>'),
      st === 'none' ? btn('\u25B6 ' + t('بدأت يومي'),'btn-primary btn-sm',' data-attin="1"')
      : st === 'in' ? btn('\u25A0 ' + t('أنهيت يومي'),'btn-secondary btn-sm',' data-attout="1"')
      : '');
}

var ROUTE_POS = null;

function routeTasks(){
  var me = STATE.meta.name || '', out = [];
  Object.keys(STATE.tasks || {}).forEach(function(k){
    var x = STATE.tasks[k];
    if (x.to !== me || x.status === 'معتمد') return;
    var st = siteFind(x.site);
    if (!st || !st.lat || !st.lng) return;
    out.push({ task:x, site:st });
  });
  return out;
}

function routeOrder(items, from){
  var left = items.slice(), order = [], cur = from;
  while (left.length){
    var bi = 0, bd = Infinity;
    for (var i = 0; i < left.length; i++){
      var d = cur ? distKm(cur, left[i].site) : 0;
      if (d < bd){ bd = d; bi = i; }
    }
    var pick = left.splice(bi, 1)[0];
    pick.d = cur ? bd : null;
    order.push(pick);
    cur = { lat:pick.site.lat, lng:pick.site.lng };
  }
  return order;
}

function kmTxt(k){ return k < 1 ? (nm(Math.round(k * 1000)) + ' ' + t('م')) : (nm(Math.round(k * 10) / 10) + ' ' + t('كم')); }

function mapsUrl(lat, lng, label){
  var ios = /iPhone|iPad|iPod/i.test(navigator.userAgent || '');
  return ios
    ? 'https://maps.apple.com/?daddr=' + lat + ',' + lng + '&q=' + encodeURIComponent(label || '')
    : 'https://www.google.com/maps/dir/?api=1&destination=' + lat + ',' + lng + '&travelmode=walking';
}

PV.FH_PREP = 0;

function fhNearest(n){
  var P = (typeof PV.MYPOS === 'object' && PV.MYPOS) || (typeof ROUTE_POS === 'object' && ROUTE_POS) || null; if (!P) return null;
  var out = [];
  (STATE.sites || []).forEach(function(x){ if (!+x.lat || !+x.lng) return; var r = STATE.recs[x.id]; if (r && svDone(r)) return; out.push({ x:x, d:distKm(P, x) }); });
  out.sort(function(a, b){ return a.d - b.d; });
  return out.slice(0, n || 5);
}

function fhToday(){
  var me = STATE.meta.name || '', day = dayKey(), O = { n:0, reach:0, un:0, ch:0, ids:[] };
  Object.keys(STATE.recs || {}).forEach(function(id){
    var r = STATE.recs[id]; if (!r || r.by !== me || dayKey(+r.at || 0) !== day) return;
    O.n++; O.ids.push(id);
    if (r.access && r.access !== 'تم الوصول') O.un++; else O.reach++;
    if (chalKeys(r.chals || []).some(function(k){ return k && k !== 'لا توجد تحديات'; })) O.ch++;
  });
  O.photos = (typeof PHOTO_Q === 'object' && PHOTO_Q) ? PHOTO_Q.length : 0;
  O.queue = (typeof CORE === 'object' && CORE.pending) ? (+CORE.pending() || 0) : 0;
  return O;
}

function fhTodayText(O){
  var L = [t('ملخص يوم') + ' ' + dayKey() + ' \u2014 ' + (STATE.meta.name || ''),
           t('زرت') + ' ' + O.n + ' ' + t('نقطة') + ': ' + t('وصلت') + ' ' + O.reach + '، ' + t('تعذّر') + ' ' + O.un + '، ' + t('فيها تحديات') + ' ' + O.ch + '.'];
  if (O.ids.length) L.push(t('النقاط') + ': ' + O.ids.slice(0, 20).join('، ') + (O.ids.length > 20 ? ' …' : ''));
  L.push(O.queue || O.photos ? t('بانتظار الرفع') + ': ' + O.queue + ' ' + t('تسجيل') + '، ' + O.photos + ' ' + t('صورة') : t('كل عملي مرفوع'));
  return L.join('\n');
}

function fieldHelperCard(){
  if (!isFieldRole(ROLE)) return '';
  var near = fhNearest(5), O = fhToday(), bm = (typeof BASEMAP === 'object' && BASEMAP) || {};
  var ok = function(b, yes, no){ return '<span class="pill ' + (b ? 'ok' : 'wrn') + '">' + (b ? '\u2713 ' : '') + esc(b ? yes : no) + '</span>'; };
  return card('' + t('مساعد الميدان'),
      '<h4 style="margin:0 0 6px">' + esc(t('الأقرب إلي — تحتاج زيارة')) + '</h4>'
    + (near ? (near.length ? table(['النقطة', 'المسافة', ''], near.map(function(o){ return [siteIdHtml(o.x) + '<span class="hint" style="margin:0">' + esc(String(o.x.name || '').slice(0, 30)) + '</span>', '<span class="num">' + esc(kmTxt(o.d)) + '</span>',
          btn('\u25C8 ' + t('على الخريطة'), 'btn-quiet btn-sm', ' data-fly="' + esc(o.x.id) + '"') + ' <a class="btn btn-quiet btn-sm" target="_blank" rel="noopener" href="' + esc(mapsUrl(o.x.lat, o.x.lng, o.x.id)) + '">\u2197 ' + esc(t('اتجاهات')) + '</a>']; }))
            : '<p class="hint" style="margin:0">' + esc(t('لا نقاط تحتاج زيارة')) + '</p>')
         : '<p class="hint" style="margin:0 0 6px">' + esc(t('حدِّد موقعك لتظهر أقرب النقاط إليك')) + '</p>' + btn('' + t('حدِّد موقعي'), 'btn-primary btn-sm', ' data-fhpos="1"'))
    + '<h4 style="margin:12px 0 6px">' + esc(t('ملخّص يومي الجاهز')) + '</h4>'
    + '<pre style="white-space:pre-wrap;margin:0 0 6px;font:inherit;background:var(--surface-2);color:var(--ink);padding:8px;border-radius:8px">' + esc(fhTodayText(O)) + '</pre>'
    + '<div class="actions" style="margin:0">' + btn(t('نسخ'), 'btn-secondary btn-sm', ' data-fhcopy="1"') + btn('' + t('واتساب'), 'btn-secondary btn-sm', ' data-fhwa="1"') + '</div>'
    + '<h4 style="margin:12px 0 6px">' + esc(t('تجهيز اليوم بلا نت')) + '</h4>'
    + '<div class="chips" style="margin:0 0 6px">' + ok(!!bm.have, t('خريطة الجهاز محمّلة'), t(bm.loading ? 'خريطة الجهاز تُنزَّل…' : 'خريطة الجهاز لم تُنزَّل')) + ' '
    + ok(!O.queue, t('لا تسجيلات معلّقة'), nm(O.queue) + ' ' + t('تسجيل بانتظار الرفع')) + ' ' + ok(!O.photos, t('لا صور معلّقة'), nm(O.photos) + ' ' + t('صورة بانتظار الرفع')) + ' '
    + ok(!!near, t('موقعي معروف'), t('موقعي غير محدَّد')) + '</div>'
    + '<div class="actions" style="margin:0">' + btn('' + t('جهّز يومي'), 'btn-primary btn-sm', ' data-fhprep="1"') + btn('' + t('زامن الآن'), 'btn-secondary btn-sm', ' data-pull="1"') + '</div>'
    + (PV.FH_PREP ? '<p class="hint" style="margin:6px 0 0">' + esc(t('بدأ التجهيز')) + ' \u00b7 ' + esc(agoTxt(PV.FH_PREP)) + '</p>' : ''));
}

function routeCard(){
  if (!isFieldRole(ROLE)) return '';
  var items = routeTasks();
  if (!items.length) return '';
  var order = routeOrder(items, ROUTE_POS);
  var total = order.reduce(function(a, o){ return a + (o.d || 0); }, 0);
  return cardFlush('' + t('طريق اليوم') + ' \u2014 ' + nm(order.length),
      (ROUTE_POS
        ? '<p class="hint" style="margin:0 0 8px">' + esc(t('من موقعك — الأقرب أوّلًا، ثم كل تاليةٍ أقرب إلى سابقتها')) + ' \u00b7 '
          + esc(t('المجموع')) + ' ' + esc(kmTxt(total)) + '</p>'
        : '<p class="hint" style="margin:0 0 8px">' + esc(t('بترتيب الإسناد — اضغط «من موقعي» ليُرتَّب من الأقرب')) + '</p>')
      + table(['#','النقطة','النوع','المسافة',''],
          order.map(function(o, i){
            var st = o.site, x = o.task;
            return [N(i + 1),
                    '<strong>' + esc(st.id) + '</strong><br><span class="hint" style="margin:0">' + esc((st.name || '').slice(0, 26)) + '</span>',
                    pill(kindLabel(x.kind), 'acc'),
                    o.d != null ? '<span class="num">' + esc(kmTxt(o.d)) + '</span>' : '\u2014',
                    '<a class="btn btn-quiet btn-sm" target="_blank" rel="noopener" href="' + esc(mapsUrl(st.lat, st.lng, st.id)) + '">' + esc(t('اتجاهات')) + '</a>'];
          })),
      btn('' + t('من موقعي'),'btn-primary btn-sm',' data-routego="1"'));
}

var WA_LAST = null;

function techPhone(name){
  var U = STATE.users || {};
  for (var k in U) if (U[k] && U[k].name === name && U[k].ph) return String(U[k].ph);
  var x = techsList(1).filter(function(y){ return y.n === name; })[0];
  return x && x.ph ? String(x.ph) : '';
}

function waAsnCard(){
  if (!WA_LAST || !WA_LAST.ids.length) return '';
  var w2 = WA_LAST, ph = techPhone(w2.to);
  return card('' + t('أبلغ') + ' ' + esc(w2.to),
      '<p class="hint" style="margin:0 0 8px">' + nm(w2.ids.length) + ' ' + esc(t('نقطة')) + ' \u2014 ' + esc(t(kindLabel(w2.kind)))
      + (ph ? '' : ' \u00b7 ' + pill('لا جوال محفوظ','off')) + '</p>',
      btn('' + t('واتساب'),'btn-primary btn-sm',' data-waasn="1"')
      + btn('\u2715','btn-quiet btn-sm',' data-waasnx="0"'));
}

function inboxItems(){
  var out = [], S = siteStats();
  var solWait = 0, qaWait = 0, ncrOpen = 0, chgWait = 0, handReadyN = 0, lateN = 0;
  Object.keys(STATE.inss).forEach(function(k){
    var r = STATE.inss[k];
    if (r && r.solution && r.solution.status === 'مقترح') solWait++;
    if (r && r.status === 'مُركّب' && !r.approved) qaWait++;
  });
  STATE.sites.forEach(function(x){ if (typeof handReady === 'function' && handReady(x)) handReadyN++; });
  if (typeof NCRS !== 'undefined') ncrOpen = NCRS.filter(function(x){ return x.st !== 'مغلق' && x.st !== 'ملغى'; }).length;
  if (typeof CHANGES !== 'undefined') chgWait = CHANGES.filter(function(x){ return x.st === 'مقدَّم'; }).length;
  var today = dayKey(Date.now());
  Object.keys(STATE.tasks).forEach(function(k){
    var x = STATE.tasks[k]; if (!x || x.status === 'معتمد') return;
    if (x.when && x.when < today && !svVisited(STATE.recs[x.site])) lateN++;
  });
  out.push(['زيارات تنتظر اعتمادك', S.pending, 'svappr', S.pending ? 'wrn' : 'ok']);
  out.push(['حلول مقترحة تنتظر اعتمادك', solWait, 'solution', solWait ? 'wrn' : 'ok']);
  out.push(['تركيبات تنتظر التدقيق', qaWait, 'qa', qaWait ? 'wrn' : 'ok']);
  out.push(['نقاط جاهزة للتسليم', handReadyN, 'hand', handReadyN ? 'acc' : 'ok']);
  out.push(['بلاغات عدم مطابقةٍ مفتوحة', ncrOpen, 'ncr', ncrOpen ? 'bad' : 'ok']);
  out.push(['طلبات تغييرٍ معلّقة', chgWait, 'chg', chgWait ? 'wrn' : 'ok']);
  out.push(['مهام تجاوزت موعدَها', lateN, 'req', lateN ? 'bad' : 'ok']);
  out.push(['زيارات مردودة لم تُعَد', S.revisit, 'mywork', S.revisit ? 'wrn' : 'ok']);
  return out;
}

function inboxCard(){
  var L = inboxItems(), total = L.reduce(function(a, x){ return a + x[1]; }, 0);
  return card('' + t('قراراتُك اليوم') + ' — ' + nm(total),
      '<div class="list">' + L.map(function(x){
        return '<div class="list-item"><div class="li-main"><div class="li-t">' + esc(t(x[0])) + '</div></div>'
          + '<div class="li-end"><b class="num" style="margin-inline-end:8px">' + nm(x[1]) + '</b>'
          + (x[1] && seesPage(PARENT[x[2]] || x[2]) ? btn('\u{1F4CD}','btn-quiet btn-sm',' data-p="' + esc(x[2]) + '"') : '')
          + '</div></div>';
      }).join('') + '</div>'
      + '<p class="hint" style="margin:8px 0 0">' + esc(t(total ? 'كل رقمٍ هنا قرار ينتظرك — ويختفي حين تتّخذه.' : 'الطاولة نظيفة — لا قرار ينتظرك الآن.')) + '</p>');
}
