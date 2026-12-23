var SITE_IX = null, SITE_TOK = null;

function srchNorm(v){ return String(v == null ? '' : v).replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[\u0660-\u0669]/g, function(d){ return String(d.charCodeAt(0) - 0x660); }).toLowerCase().trim(); }
function siteIndex(){

  if (SITE_IX && siteIndex.of === STATE.sites && siteIndex.n === STATE.sites.length) return SITE_IX;
  siteIndex.of = STATE.sites; siteIndex.n = STATE.sites.length;
  SITE_IX = Object.create(null);
  SITE_TOK = Object.create(null); PV.SITE_HAY = [];
  STATE.sites.forEach(function(x, i){
    SITE_IX[x.id] = x;

    var keys = [x.id, x.sign, x.sq, siteKey(x)];

    Object.keys(x).forEach(function(k){ var v = x[k]; if ((typeof v === 'string' || typeof v === 'number') && String(v).length < 90 && !/^(lat|lng)$/.test(k)) keys.push(String(v)); });
    (String(x.id || '').match(/\d+/g) || []).forEach(function(d){ keys.push(d); keys.push(String(+d)); });
    var f47 = PV.TAF2026&& PV.TAF2026.m && PV.TAF2026.m[x.id]; if (f47 && f47[0]){ keys.push(f47[0]); keys.push(String(f47[0]).replace(/\s+/g, '')); }
    PV.SITE_HAY[i] = ' ' + keys.map(srchNorm).join(' ') + ' ';
    String(x.name || '').split(/[\s\-—·]+/).forEach(function(t){ if (t.length > 1) keys.push(t); });
    keys.forEach(function(k){
      k = String(k || '').trim();
      if (!k) return;
      if (!SITE_TOK[k]) SITE_TOK[k] = [];
      if (SITE_TOK[k].length < 400) SITE_TOK[k].push(i);
    });
  });
  return SITE_IX;
}

function siteFind(id){ return siteIndex()[id] || null; }

function siteSearch(q, lim){
  lim = lim || 50;
  q = String(q || '').trim();
  if (!q) return STATE.sites.slice(0, lim);
  siteIndex();

  var qn = srchNorm(q), qt = qn.split(/\s+/).filter(Boolean);
  if (qt.length > 1 || !SITE_TOK[q]){
    var hits = [];
    for (var hi = 0; hi < STATE.sites.length && hits.length < lim; hi++){ var hy = PV.SITE_HAY[hi] || ''; if (qt.every(function(w){ return hy.indexOf(w) > -1; })) hits.push(STATE.sites[hi]); }
    if (hits.length || qt.length > 1) return hits;
  }

  if (SITE_TOK[q]){
    var hit = SITE_TOK[q].slice(0, lim).map(function(i){ return STATE.sites[i]; });
    if (hit.length >= lim) return hit;
  }
  var out = [], seen = Object.create(null);
  if (SITE_TOK[q]) SITE_TOK[q].forEach(function(i){
    if (!seen[i] && out.length < lim){ seen[i] = 1; out.push(STATE.sites[i]); }
  });

  if (out.length < lim){
    var ks = Object.keys(SITE_TOK);
    for (var j = 0; j < ks.length && out.length < lim; j++){
      if (ks[j].indexOf(q) < 0) continue;
      SITE_TOK[ks[j]].forEach(function(i){
        if (!seen[i] && out.length < lim){ seen[i] = 1; out.push(STATE.sites[i]); }
      });
    }
  }
  return out;
}

var STAT_CACHE = null, STAT_VER = 0;

function statBump(){
  TK_IX = null; STAT_CACHE = null; STAT_VER++; DB.memoReset(); recLocApply();
  if (typeof insCanonApply === 'function') insCanonApply(); }

function recLocApply(){
  var R = STATE.recs || {}, ov = STATE.siteOv || {};
  Object.keys(R).forEach(function(id){ var r = R[id], L0 = recMove(r); if (!L0) return; var o = ov[id]; if (o && +o.lat && +o.lng) return;
    var x = siteFind(id); if (x && (+x.lat !== +L0.lat || +x.lng !== +L0.lng)){ x.lat = +L0.lat; x.lng = +L0.lng; } });
}

function siteKeyStats(){
  var by = {}, sv = {}, ins = {}, T = { n:0, sv:0, ins:0, noRec:0, stuck:0 }, Z = {};
  STATE.sites.forEach(function(x){
    var k = x.zone + '|' + x.type, r = STATE.recs[x.id], z = taxOf(x).g || 'أخرى';

    var ZZ = Z[z] || (Z[z] = { n:0, sv:0, ins:0, noRec:0, stuck:0 });
    by[k] = (by[k] || 0) + 1; T.n++; ZZ.n++;
    if (!r){ T.noRec++; ZZ.noRec++; }
    else { sv[k] = (sv[k] || 0) + 1; T.sv++; ZZ.sv++;
      if (svStuck(r)){ T.stuck++; ZZ.stuck++; } }
    var st = (STATE.inss[x.id] || {}).status;
    if (st === 'مُركّب' || x.fstat === 'مُركّب'){ ins[k] = (ins[k] || 0) + 1; T.ins++; ZZ.ins++; }
  });

  declaredTypeKeys().forEach(function(k){ if (by[k] == null) by[k] = 0; });
  var keys = Object.keys(by).sort(function(a, b){ return by[b] - by[a]; });
  return { keys:keys, by:by, sv:sv, ins:ins, total:T, zones:Z };
}

function svLabel(r){
  if (!r) return 'لم يُزر';
  if (svStuck(r)) return 'تحتاج زيارة أخرى';
  if (r.review === 'revisit') return 'أعادها المهندس';
  return r.review === 'approved' ? 'معتمدة' : 'تمت الزيارة';
}

function declaredKeys(){
  return (Array.isArray(CFG.mxExtra) ? CFG.mxExtra : []).map(function(x){ return String(x || ''); }).filter(function(k){ return k.indexOf('|') > 0; });
}

function typeOfLabel(lab){
  if (CAT_DEF[lab]) return lab;
  var ks = Object.keys(CAT_DEF);
  for (var i = 0; i < ks.length; i++){ if (CAT_DEF[ks[i]] && CAT_DEF[ks[i]].l === lab) return ks[i]; }
  for (var k in PV.TYPES_OLD_L){ if (PV.TYPES_OLD_L[k].indexOf(lab) > -1 && CAT_DEF[k]) return k; }
  return lab;
}

function declaredTypeKeys(){
  return declaredKeys().map(function(k){ var i = k.indexOf('|'); return k.slice(0, i) + '|' + typeOfLabel(k.slice(i + 1)); });
}

PV.CAM_KINDS = ['Bullet', 'PTZ', 'LPR'];

function camKind(x){
  if (!x) return '';
  if (x.type === 'LPR') return 'LPR';
  if (x.type !== 'كاميرا') return '';
  if (x.cam && PV.CAM_KINDS.indexOf(x.cam) > -1) return x.cam;
  return /\bPTZ\b/i.test(String(x.name || '')) ? 'PTZ' : 'Bullet';
}

function camKindLabel(k){ return { Bullet:t('ثابتة'), PTZ:t('متحرّكة'), LPR:t('قراءة اللوحات (LPR)') }[k] || ''; }

function siteStats(){
  if (STAT_CACHE) return STAT_CACHE;
  var s = STATE.sites, by = {}, co = {}, wk = {}, sv = 0, ins = 0, apv = 0, pend = 0, rev = 0;
  for (var i = 0; i < s.length; i++){
    var x = s[i], k = x.zone + '|' + x.type;
    by[k] = (by[k] || 0) + 1;
    if (x.co) co[x.co] = (co[x.co] || 0) + 1;
    if (x.work) wk[x.work] = (wk[x.work] || 0) + 1;
    var rv = svReview(STATE.recs[x.id]);
    if (rv === 'approved') apv++; else if (rv === 'pending') pend++; else if (rv === 'revisit') rev++;
    if (svVisited(STATE.recs[x.id])) sv++;
    var st = (STATE.inss[x.id] || {}).status;
    if (st === 'مُركّب' || x.fstat === 'مُركّب') ins++;
  }
  declaredTypeKeys().forEach(function(k){ if (by[k] == null) by[k] = 0; });
  STAT_CACHE = { total:s.length, byKey:by, byCo:co, byWork:wk, surveyed:sv, installed:ins,
                 approved:apv, pending:pend, revisit:rev };
  return STAT_CACHE;
}

PV.LIST_PAGE = 40; PV.LIST_SHOWN = 40; var SEL_MODE = false;

function fieldList(){
  var S = siteStats();

  var mineOnly = isCrewRole(ROLE) || (effRole(ROLE) === 'supervisor' && !SITES_ALL);
  var base = mineOnly ? mineFiltered() : filtered();
  var view, total;
  var outside = 0;
  if (SITE_Q){
    var hits = siteSearch(SITE_Q, 4000);
    if (filtOn()){ var allN = hits.length; hits = hits.filter(filtPass); outside = allN - hits.length; }
    total = hits.length;
    view = hits.slice(0, PV.LIST_SHOWN);
  } else {
    total = base.length;

    if (PV.MYPOS && base.length <= 4000){
      var arr = base.slice();
      arr.sort(function(a, b){ return (distKm(PV.MYPOS, a) || 9e9) - (distKm(PV.MYPOS, b) || 9e9); });
      view = arr.slice(0, PV.LIST_SHOWN);
    } else view = base.slice(0, PV.LIST_SHOWN);
  }
  var L = { length: total };
  var scopeBar = mineOnly || (effRole(ROLE) === 'supervisor' && SITES_ALL)
    ? '<div class="chips" style="margin:0 0 8px">'
      + '<span class="chip' + (mineOnly ? ' on' : '') + '">' + esc(t('المُسنَد إلي')) + ' \u00b7 ' + nm(mineFiltered().length) + '</span>'
      + (effRole(ROLE) === 'supervisor'
          ? '<button type="button" class="chip' + (SITES_ALL ? ' on' : '') + '" data-sitesall="' + (SITES_ALL ? '0' : '1') + '">' + esc(t('كل المواقع')) + '</button>'
          : '')
      + '</div>'
    : '';
  return scopeBar + catBar(1) + cardFlush(t('المواقع') + ' — ' + nm(total) + (filtOn() ? ' / ' + nm(S.total) : ''),
    (view.length
      ? '<div class="list">' + view.map(function(x){
          var sv = !!STATE.recs[x.id];
          var a = (typeof asnOf === 'function') ? asnOf(x.id) : null;
          return '<div class="list-item' + (selHas(x.id)?' sel':'') + '" data-site="' + esc(x.id) + '">'
            + (SEL_MODE ? '<input type="checkbox" data-sel="' + esc(x.id) + '"'
                + (selHas(x.id)?' checked':'') + (a?' disabled':'')
                + ' style="width:20px;min-height:20px;flex:0 0 auto">' : '')
            + '<div class="li-main">'
            + '<div class="li-t">' + esc(siteTitle(x)) + (siteSub(x) ? ' <span class="hint" style="margin:0;font-weight:400">\u00b7 ' + esc(siteSub(x)) + '</span>' : '') + '</div>'
            + '<div class="li-s">' + siteIdHtml(x) + ' · '
            +   esc(t(x.zone)) + ' · ' + esc(t(x.type)) + (x.co ? ' · ' + esc(dispName(x.co.slice(0, 26))) : '')
            + '</div></div><div class="li-end">'
            + (typeof distTxt === 'function' && distTxt(x)
                ? '<div class="num" style="margin-bottom:3px">\u{1F4CD} ' + distTxt(x) + '</div>' : '')
            + pill(sv ? 'تمت الزيارة' : 'لم يُزر', sv ? 'ok' : 'warn') + '</div></div>';
        }).join('') + '</div>'
        + (L.length > view.length
          ? '<div style="padding:12px 16px;text-align:center">'
            + btn(t('اعرض') + ' ' + nm(Math.min(PV.LIST_PAGE, L.length - view.length)) + ' ' + t('أخرى') + ' — '
                  + nm(L.length - view.length) + ' ' + t('متبقية'),'btn-secondary btn-sm',' data-more="1"')
            + '</div>'
          : '')
      : '<p class="hint" style="padding:18px;text-align:center;margin:0">' + esc(t('لا نتائج لـ')) + ' «' + esc(SITE_Q) + '»'

        + (outside ? ' ' + esc(t('ضمن التصفية الحالية')) + ' — ' + esc(t('وخارجها')) + ' <b class="num">' + nm(outside) + '</b>.</p>'
            + '<div style="text-align:center;padding:0 0 16px">' + btn(t('ابحث في الكل'), 'btn-primary btn-sm', ' data-sqall="1"') + '</div>'
          : '.</p>')),
    '<form class="inline-form" onsubmit="return false">'
    + '<input type="search" id="siteQ" value="' + esc(SITE_Q) + '" placeholder="'
    +   esc(t('ابحث بالمعرّف أو الشاخص أو المربع')) + '" dir="auto">'
    + btn('بحث','btn-secondary btn-sm',' data-sq="1"')
    + '<span class="hint" style="margin:0">' + nm(view.length) + ' / ' + nm(L.length) + '</span>'
    + btn(SEL_MODE ? 'إنهاء التحديد' : '☑ تحديد', SEL_MODE?'btn-primary btn-sm':'btn-secondary btn-sm',
          ' data-selmode="' + (SEL_MODE?0:1) + '"')
    + (SEL_MODE && SEL_N ? btn('أسند ' + nm(SEL_N),'btn-primary btn-sm',' data-asn="1"') : '')
    + '</form>');
}

var CFG_VER = 0;

var PULL_COL = { recs:'recs', inss:'inss', tasks:'tasks', dismantles:'diss', maints:'maints', stats:'stats',
                 events:'evlog' };
