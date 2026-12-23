/* Drawing on the map: paths that generate points, dispatch routes, drag before save, areas filled with grids, camp boundaries, office-placed points, and a visible exit for every mode. */
function tfdStart(f, d){
  if (!tfdMay()){ toast(t('رسم المسارات للمهندس فما فوق')); return; }
  PV.TFD.on = true; PV.TFD.f = (f == null ? PV.TFD.f : +f); PV.TFD.d = d || PV.TFD.d; PV.TFD.nodes = []; PV.TFD.paths = []; PV.TFD.pts = []; POP_OPEN = false; PIN_ON = false; if (typeof ROUTE === 'object') ROUTE.on = false;
  tfdGraph().then(function(g){ toast(t(g ? 'اضغط على الخريطة نقطةً بعد نقطة — الخط يمشي على الشوارع وحدَها' : 'تعذّر تحميل شبكة الشوارع — تحقّق من الشبكة')); });
  if (typeof TFW === 'object' && TFW.f < 0){ TFW.f = PV.TFD.f; tfwLoad(); tfwPaint(); }
  if (typeof mapPaint === 'function') mapPaint(); render(1);
}

function tfdUndo(){ PV.TFD.nodes.pop(); if (PV.TFD.pts) PV.TFD.pts.pop(); if (PV.TFD.paths.length >= PV.TFD.nodes.length && PV.TFD.paths.length) PV.TFD.paths.pop(); if (typeof mapPaint === 'function') mapPaint(); render(1); }
function tfdCancel(){ PV.TFD.on = false; PV.TFD.nodes = []; PV.TFD.paths = []; PV.TFD.pts = []; PV.TFD.free = false; if (typeof mapPaint === 'function') mapPaint(); render(1); }

function tfdSave(){
  if (!tfdMay() || !PV.TFD.paths.length){ toast(t('ارسم نقطتين على الأقل')); return false; }
  var pl = []; PV.TFD.paths.forEach(function(p, i){ p.forEach(function(pt, j){ if (i && j === 0) return; pl.push([+pt[0].toFixed(6), +pt[1].toFixed(6)]); }); });
  var all = JSON.parse(JSON.stringify(tfdDrawn())); var fl = all[PV.TFD.f] = all[PV.TFD.f] || {}; var arr = fl[PV.TFD.d] = fl[PV.TFD.d] || []; arr.push(pl);
  CFG.tfwdraw = { floors:all, at:Date.now(), by:STATE.meta.name || '' }; CORE.set('cfg', 'tfwdraw', CFG.tfwdraw);
  logEvent('رسم مسار توجيه — ' + t('الدور') + ' ' + t(PV.TFW_FL[PV.TFD.f]) + ' · ' + t(PV.TFD.d === 'go' ? 'الذهاب' : 'العودة') + ' · ' + Math.round(tfdLen([pl])) + ' م', '');
  toast(t('حُفظ المسار — يُعرَض على الأجهزة كلِّها بدل المولَّد')); PV.TFD.nodes = []; PV.TFD.paths = []; PV.TFD.pts = [];
  if (typeof TFW === 'object'){ TFW.f = PV.TFD.f; tfwPaint(); } if (typeof mapPaint === 'function') mapPaint(); render(1); return true;
}
function tfdClear(f, d){
  if (!tfdMay()) return; var all = JSON.parse(JSON.stringify(tfdDrawn())); if (!all[f] || !all[f][d]) return; delete all[f][d]; if (!Object.keys(all[f]).length) delete all[f];
  CFG.tfwdraw = { floors:all, at:Date.now(), by:STATE.meta.name || '' }; CORE.set('cfg', 'tfwdraw', CFG.tfwdraw); logEvent('حذف مسار توجيه مرسوم — ' + t('الدور') + ' ' + t(PV.TFW_FL[f]) + ' · ' + t(d === 'go' ? 'الذهاب' : 'العودة'), '');
  if (typeof TFW === 'object' && TFW.f >= 0) tfwPaint(); render(1);
}

function routeStart(mode){
  if (!may('settings')){ toast(t('إضافة النقاط للمكتب')); return; }
  ROUTE.on = true; ROUTE.mode = (mode === 'area' ? 'area' : 'line'); ROUTE.pts = []; POP_OPEN = false; PIN_ON = false;
  ROUTE.gen = null; ROUTE.moved = 0;
  PV.RT_MIN = false; drawFlag();
  if (ROUTE.mode === 'area' && ROUTE.every === 250) ROUTE.every = 50;

  if (ROUTE.mode === 'area') ROUTE.type = 'مجمع';
  else if (ROUTE.type === 'مجمع') ROUTE.type = 'ممر';
  toast(t(ROUTE.mode === 'area' ? 'ارسم حدود المجمع: اضغط على الخريطة حول حدوده' : 'ارسم المسار: اضغط على الخريطة نقطةً بعد نقطة'));
  render(1);
}

function routeUndo(){
  if (ROUTE.gen){ routeRegen(); return; }
  ROUTE.pts.pop(); if (typeof mapPaint === 'function') mapPaint(); render(1);
}

function routeRegen(){
  ROUTE.gen = null; ROUTE.moved = 0;
  render(1);
}

function polyFlat(P){
  var out = [];
  P.forEach(function(p){ out.push(+(+p[0]).toFixed(6), +(+p[1]).toFixed(6)); });
  return out;
}

function polyCentroid(P){
  var a = 0, cx = 0, cy = 0, m = [0, 0];
  for (var i = 0, j = P.length - 1; i < P.length; j = i++){
    var f = P[j][0] * P[i][1] - P[i][0] * P[j][1];
    a += f; cx += (P[j][0] + P[i][0]) * f; cy += (P[j][1] + P[i][1]) * f;
  }
  P.forEach(function(p){ m[0] += p[0] / P.length; m[1] += p[1] / P.length; });
  if (Math.abs(a) < 1e-12) return m;
  var c = [cx / (3 * a), cy / (3 * a)];

  return polyIn(c, P) ? c : (polyIn(m, P) ? m : [P[0][0], P[0][1]]);
}

function areaCampSave(){
  var P = ROUTE.pts;
  if (P.length < 3){ toast(t('ارسم ثلاث نقاطٍ على الأقل لتحديد المساحة')); return false; }
  var sq = String(ROUTE.sq || '').trim(), sign = String(ROUTE.sign || '').trim();
  if (sq && !PV.NS_SQ_RE.test(sq)){ toast(t('رقم المربع: أرقام أو أرقام-أرقام — مثال 7 أو 7-14')); return false; }
  if (sign && !PV.NS_SIGN_RE.test(sign)){ toast(t('الصيغة: اسم الغرفة/رقم الشارع — مثال 57/2 أو 12أ/8')); return false; }
  var hits = areaCampHits();
  if (hits.length > 1){ toast(nm(hits.length) + ' ' + t('مجمعاتٍ مسجَّلةٍ داخل الحدود — ارسم حدود مجمعٍ واحد')); return false; }
  var flat = polyFlat(P), who = STATE.meta.name || '', stamp = Date.now();
  if (hits.length === 1){

    var x = hits[0];
    var patch = { poly:flat, polyBy:who, polyAt:stamp };
    if (sq && !x.sq) patch.sq = sq;
    if (sign && !x.sign) patch.sign = sign;
    Object.assign(x, patch);
    if (x.isNew) CORE.set('newsites', x.id, x);
    else siteOvSet(x.id, patch);
    SITE_IX = null; SITE_TOK = null;
    statBump();
    logEvent('حدود مجمع — ' + x.id + ' \u00b7 ' + nm(P.length) + ' رأسًا', x.id);
    toast(x.id + ' \u00b7 ' + t('رُبطت الحدود بالمجمع المسجَّل'));
    routeCancel();
    return x.id;
  }
  var zone = ROUTE.zone || 'البساتين';
  var pre = zoneCode(zone);
  var id = 'DRB-' + pre + '-CMP-A' + String(stamp).slice(-6);
  var c = polyCentroid(P);
  var name = String(ROUTE.name || '').trim()
          || (zone + (sq ? ' - مربع ' + sq : '') + (sign ? ' - شاخص ' + sign : '') + (sq || sign ? '' : ' - مجمع ' + id.split('-').pop()));
  var site = { id:id, name:name, zone:zone, type:'مجمع', work:'موقع جديد',
    lat:+c[0].toFixed(6), lng:+c[1].toFixed(6), sq:sq, sign:sign, co:'', region:'منطقة ' + zone,
    fstat:'لم يبدأ', inout:'', isNew:true, approved:false, by:who, at:stamp,
    origin:'office', src:'area', poly:flat };
  STATE.sites.push(site);
  CORE.set('newsites', id, site);
  SITE_IX = null; SITE_TOK = null;
  statBump();
  stepDone('newsite', id, 'مجمع بحدوده — أضافه المكتب', 0);
  notifPush('موقع جديد', typeof nsAddedText === 'function' ? nsAddedText({ id:id, type:'مجمع', zone:zone, sq:sq, sign:sign, by:who }) : t('تمت إضافة') + ' ' + t('مجمع') + ' ' + t('جديد') + ' \u2014 ' + zone, { site:id, lv:'عادي' });
  logEvent('مجمع جديد بحدوده — ' + id + ' \u00b7 ' + zone, id);
  routeCancel();

  visitAsnOpen([id], true);
  toast(id + ' \u00b7 ' + t('مجمع بحدوده — جدوِل زيارتَه الآن'));
  return id;
}
function routeSave(){
  if (ROUTE.mode === 'area' && ROUTE.type === 'مجمع'){ areaCampSave(); return; }
  var pts = ROUTE.mode === 'area' ? areaPoints() : routeGen();
  if (ROUTE.mode === 'area' && pts.length < 1){ toast(t('ارسم ثلاث نقاطٍ على الأقل لتحديد المساحة')); return; }
  if (ROUTE.mode !== 'area' && pts.length < 2){ toast(t('ارسم نقطتين على الأقل')); return; }
  if (!ROUTE.zone || !ROUTE.type){ toast(t('اختر القطاع والنوع')); return; }
  var base = String(ROUTE.name || '').trim() || (t(ROUTE.type) + ' ' + t(ROUTE.zone));
  var pre = 'DRB-' + zoneCode(ROUTE.zone) + '-' + ({ 'LPR':'LPR', 'كاميرا':'CAM', 'جيت واي':'GTW', 'حساس حرارة ورطوبة':'THS' }[ROUTE.type] || 'COR') + '-';
  var n = 0, stamp = Date.now(), made = [];
  pts.forEach(function(p, i){
    var id = pre + String(stamp).slice(-6) + '-' + String(i + 1);
    var site = { id:id, name:base + ' — ' + nm(i + 1),
      zone:ROUTE.zone, type:ROUTE.type, work:'موقع جديد',
      lat:p[0], lng:p[1], sq:'', sign:'', co:'', region:'منطقة ' + ROUTE.zone,
      fstat:'لم يبدأ', inout:'', isNew:true, approved:false,
      by:STATE.meta.name || '', at:stamp, route:base, every:cfgN(ROUTE.every) || 250,
      origin:'office', moved:ROUTE.gen ? 1 : 0 };
    STATE.sites.push(site);
    CORE.set('newsites', id, site);
    made.push(id);
    n++;
  });
  SITE_IX = null; SITE_TOK = null;
  logEvent('مسار جديد — ' + base + ' · ' + nm(n) + ' نقطة كل ' + nm(cfgN(ROUTE.every) || 250) + ' متر');
  routeCancel();

  visitAsnOpen(made, true);
  toast(nm(n) + ' ' + t('نقطةً أُضيفت على المسار') + ' \u00b7 ' + t('جدوِل زيارتَها'));
  if (typeof mapPaint === 'function') mapPaint();
}

function pinStart(){
  if (PIN_ON){ pinCancel(); return; }
  if (!may('settings') && ROLE !== 'viewer'){ toast(t('إضافة النقاط للمكتب')); return; }
  PIN_ON = true; POP_OPEN = false; drawFlag();
  toast(t('اضغط على الخريطة حيث تريد النقطة'));
  render(1);
}

function moveStart(id){
  MOVE_ID = id;
  POP_OPEN = false;
  toast(t('اضغط على الموقع الجديد على الخريطة'));
  render(1);
}

function markSurvey(id){
  if (!may('approve')){ toast(t('الزيارة من «نموذج المسح» — وتسجيلُها مباشرةً للمهندس')); return; }
  var rec = STATE.recs[id];
  if (rec){

    toast(t(recIsQuick(rec) ? 'الزيارة مسجّلة — حذف الزيارات موقوف الآن؛ للتصحيح افتح «تعديل المسح»' : 'هذه زيارة بنموذج مسحٍ كامل — لا تُلغى من هنا؛ للتصحيح افتح «تعديل المسح»'));
    return;
  } else {
    CORE.set('recs', id, {
      id:id, by:STATE.meta.name || '', at:Date.now(), quick:1
    });
    logEvent('تمت الزيارة بقرار المهندس — ' + id, id);
    toast(t('سُجّلت الزيارة — بقرار المهندس'));
  }
  statBump(); render(1);
  if (MAP) mapPaint();
}

function markInstall(id, status){
  var s = siteFind(id);
  var cur = STATE.inss[id] || { id:id, parts:{}, serials:{}, pts:0, approved:false };
  if (!insCloseMay()){ toast(t('سجّل التركيب من «نموذج التركيب» بقطعه وسيريالاته وصوره')); return; }
  if (insStatusIs(cur.status, status)){

    if (insStatusIs(status, 'مُركّب')){ toast(cur.approved ? t('مُركّبة ومعتمدة') : t('مُركّبة فعلًا — بانتظار التدقيق الهندسي')); return; }

    var heavy = cur.approved || Object.keys(cur.parts || {}).length || Object.keys(cur.serials || {}).length || (cur.photos && cur.photos.length) || cur.sol || cur.solution;
    toast(t(heavy ? 'لهذا التركيب قطع أو سيريالات أو اعتماد — لا يُلغى من هنا؛ للتصحيح افتح «تعديل التركيب»' : 'الحالة مسجّلة — حذف التركيبات موقوف الآن؛ اختر الحالة الصحيحة بدلها'));
    return;
  } else {
    cur.status = insCanon(status);
    cur.by = STATE.meta.name || '';
    cur.at = Date.now();
    CORE.set('inss', id, cur);
    if (s && status === 'مُركّب' && cur.approved) s.fstat = 'مُركّب';
    logEvent('حالة التركيب «' + status + '» — ' + id, id);
    toast(t(status));
  }
  statBump(); render(1);
  if (MAP) mapPaint();
}
