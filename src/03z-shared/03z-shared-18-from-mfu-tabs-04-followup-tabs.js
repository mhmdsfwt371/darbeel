PV.MT_TILE = 'background:var(--surface-2);border-radius:14px;padding:12px;touch-action:manipulation';

PV.MT_GRP = [ { k:'make', e:'\u{1F3ED}', c:'#F59E0B', w:[0, 2, 4] }, { k:'study', e:'\u{1F50E}', c:'#E67E22', w:[1, 5] }, { k:'owner', e:'\u{1F91D}', c:'#EF4444', w:[3] }, { k:'access', e:'\u{1F501}', c:'#8D6E63', w:[] } ];

function mtGrpOf(id){
  if (insDone(id)) return ''; var r = STATE.recs[id]; if (!r || !svVisited(r)) return ''; if (!svDone(r)) return 'access';
  var pw = svPrimWhyAny(r); if (pw < 0) return '';
  for (var i = 0; i < PV.MT_GRP.length; i++) if (PV.MT_GRP[i].w.indexOf(pw) > -1) return PV.MT_GRP[i].k; return 'study';
}

function obsLocTags(x){
  var r = STATE.recs[x.id], out = {};
  if (!r || r.deleted || !svVisited(r) || !locApplies(x)) return null;
  var L = locList(r.loc), pick = 'اختيار الفني', txtSrc = 'وصف التحدي أو الملاحظة';
  var map = { 'تحت كوبري':'bridge', 'مدخل نفق':'tin', 'مخرج نفق':'tout', 'نفق — غير محدد':'tgen', 'لوحة استرشادية':'sign', 'بدون إطار معدني للتثبيت':'nomount', 'على مظلة':'canopy' };
  L.forEach(function(v){ if (map[v]) out[map[v]] = pick; });
  if (locOnly(x)) return out;
  if (r.mount === 'لوحة استرشادية') out.sign = pick;
  if (chalCats(r).indexOf('mount') > -1 && !out.nomount) out.nomount = pick;
  if (L.length) return out;

  var nm0 = {}; ccList().forEach(function(o){ nm0[o.n] = 1; if (o.base) nm0[o.base] = 1; });
  var chals = Array.isArray(r.chals) ? r.chals : [];
  var own = arKey(chals.filter(function(c){ return c && !nm0[c] && c !== 'لا توجد تحديات'; }).join(' ')), txt = arKey([r.note || '', r.chal_note || ''].join(' '));
  var hit = function(rx){ return rx.test(own) ? pick : (rx.test(txt) ? txtSrc : ''); };
  var b = chals.indexOf('المسار تحت كوبري') > -1 ? pick : hit(/تحت\s*(ال)?(كوبري|كبري|جسر)|(^|\s)(ال)?(كوبري|كبري)/); if (b) out.bridge = b;
  var ti = hit(/(مدخل|بدايه|بداية)\s*(ال)?نفق/), to = hit(/(مخرج|نهايه|نهاية)\s*(ال)?نفق/);
  if (ti) out.tin = ti; if (to) out.tout = to;
  if (!ti && !to){ var tg = chals.indexOf('المسار داخل نفق') > -1 ? pick : hit(/نفق|انفاق/); if (tg) out.tgen = tg; }
  var sg = hit(/(لوحه|لوحات|لافته|لافتات)\s*(ال)?(استرشاد|ارشاد)|استرشادي|ارشادي/); if (sg) out.sign = sg;
  var cn = hit(/مظله|مظلات/); if (cn) out.canopy = cn;
  return out;
}

PV.MT_COB = [ { k:'ready', n:'مجمعاتها جاهزة', e:'\u2705', c:'#22C55E' }, { k:'prep', n:'فيها تجهيز', e:'\u{1F6E0}', c:'#F59E0B' }, { k:'coord', n:'محتاجة تنسيق', e:'\u26A0\uFE0F', c:'#EF4444' }, { k:'todo', n:'لسه', e:'\u23F3', c:'#475569' } ];

PV.MT_WF = ''; PV.MT_WPOP = false;

PV.MT_WST = [ { k:'done', n:'خلصت', e:'\u2705', c:'#22C55E' }, { k:'late', n:'متأخرة', e:'\u23F0', c:'#EF4444' }, { k:'run', n:'شغالين عليها', e:'\u{1F504}', c:'#2E86DE' }, { k:'wait', n:'لسه', e:'\u23F3', c:'#475569' } ];

PV.MT_WWHO = [ { k:'contractor', n:'المقاول', e:'\u{1F3E2}' }, { k:'min', n:'الهيئة', e:'\u{1F3DB}' }, { k:'co', n:'شركة الخدمة', e:'\u{1F3D8}' }, { k:'other', n:'أخرى', e:'\u{1F465}' } ];
