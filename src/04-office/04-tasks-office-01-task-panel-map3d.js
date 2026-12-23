/* Task panel, challenge-point window, field/office work on a challenge, and the 3D map toggle. */
function chalUpd(key, note, dir){
  note = String(note || '').trim().slice(0, 400); if (!key || !note) return false;
  if (typeof canWriteEvents === 'function' && !canWriteEvents()){ toast(t('هذا الحساب يقرأ ولا يكتب')); return false; }
  var now = Date.now(), e = { id:uid36(), ts:now, at:fmtTime(now, { hour:'2-digit', minute:'2-digit' }), day:dayKey(now), what:(dir === 'office' ? 'تعليمات للميدان — ' : 'تحديث من الميدان — ') + note, by:STATE.meta.name || '', dev:DEV_ID, chal:String(key), dir:dir === 'office' ? 'office' : 'field' };
  STATE.events.unshift(e); if (STATE.events.length > 500) STATE.events.length = 500;
  if (!STATE.evlog) STATE.evlog = {}; STATE.evlog[e.id] = e; CORE.dirty('evlog', e.id, e); return true;
}
function chalUpds(key){ var L = (STATE.events || []).filter(function(e){ return e && e.chal === String(key); }); var seen = {}; return L.filter(function(e){ if (seen[e.id]) return false; seen[e.id] = 1; return true; }).sort(function(a, b){ return (b.ts || 0) - (a.ts || 0); }); }
function chalUpdNote(e){ return String(e.what || '').replace(/^(تحديث من الميدان|تعليمات للميدان) — /, ''); }
function chalUpdBox(key){
  var U = chalUpds(key), last = U[0], can = (typeof canWriteEvents !== 'function') || canWriteEvents();
  var h = '<div class="chup" style="margin:4px 0 0">';
  if (last) h += '<div class="hint" style="margin:0">' + (last.dir === 'office' ? '\u{1F4CB} ' : '\u{1F6E0} ') + esc(chalUpdNote(last)) + ' <span class="num">\u2014 ' + esc(dispName(last.by) || last.by || '') + ' \u00b7 ' + esc(last.day || '') + '</span>' + (U.length > 1 ? ' <details style="display:inline"><summary class="hint" style="display:inline;cursor:pointer">+' + nm(U.length - 1) + '</summary>' + U.slice(1).map(function(e){ return '<div class="hint" style="margin:2px 0 0">' + (e.dir === 'office' ? '\u{1F4CB} ' : '\u{1F6E0} ') + esc(chalUpdNote(e)) + ' <span class="num">\u2014 ' + esc(dispName(e.by) || e.by || '') + ' \u00b7 ' + esc(e.day || '') + '</span></div>'; }).join('') + '</details>' : '') + '</div>';
  if (can){
    h += PV.CHUP_OPEN === key
      ? '<div class="wt-row" style="gap:6px;margin:4px 0 0;flex-wrap:wrap"><textarea data-chupdtxt="' + esc(key) + '" rows="2" style="flex:1;min-width:180px" placeholder="' + esc(t('ما الذي حدث في الميدان؟')) + '"></textarea>' + btn(t('أرسل'), 'btn-primary btn-sm', ' data-chupdgo="' + esc(key) + '"') + btn(t('إلغاء'), 'btn-quiet btn-sm', ' data-chupdx="1"') + '</div>'
      : '<div style="margin:4px 0 0">' + btn('\uFF0B ' + t('تحديث'), 'btn-quiet btn-sm', ' data-chupd="' + esc(key) + '"') + '</div>';
  }
  return h + '</div>';
}

function chalAssignBox(cat){
  var f = (mfuData().fch || {})[cat] || {}, parts = [];
  if (f.owner) parts.push(t('من سيحلّه') + ': ' + f.owner);
  if (f.m) parts.push(t('آلية المعالجة') + ': ' + f.m);
  if (f.desc) parts.push(t('وصف المعالجة') + ': ' + f.desc);
  if (f.due) parts.push(t('آخر تاريخ') + ': ' + f.due);
  if (f.task) parts.push(t('مهمة المعالجة') + ' #' + f.task);
  return parts.length ? '<div class="hint" style="margin:2px 0 0">\u{1F4CB} ' + esc(parts.join(' \u00b7 ')) + '</div>' : '';
}

function m3Load(){
  if (M3_READY || (typeof window !== 'undefined' && window.maplibregl)){ M3_READY = true; return Promise.resolve(true); }
  if (PV.M3_LOADING) return PV.M3_LOADING;
  PV.M3_LOADING = new Promise(function(res){
    var css = document.createElement('link');
    css.rel = 'stylesheet'; css.href = 'vendor/maplibre/maplibre-gl.css';
    document.head.appendChild(css);
    var js = document.createElement('script');
    js.src = 'vendor/maplibre/maplibre-gl.js';
    js.onload = function(){ M3_READY = true; res(true); };
    js.onerror = function(){ PV.M3_ERR = 'تعذّر تحميل محرّك العرض الثلاثي'; PV.M3_LOADING = null; res(false); };
    document.head.appendChild(js);
    setTimeout(function(){ if (!M3_READY){ PV.M3_ERR = 'تأخّر تحميل محرّك العرض'; PV.M3_LOADING = null; res(false); } }, 15000);
  });
  return PV.M3_LOADING;
}

function m3Style(){
  if (PV.MAP_DRAWN) return drawnStyle3d(MAP_SAT);
  if (MAP_SAT) return { version:8,
    sources:{ sat:{ type:'raster', tiles:[TILES.esri], tileSize:256, maxzoom:18, attribution:'&copy; Esri' } },
    layers:[{ id:'sat', type:'raster', source:'sat', paint:{ 'raster-saturation':-0.25, 'raster-brightness-max':0.86, 'raster-contrast':0.06 } }] };
  return 'https://tiles.openfreemap.org/styles/liberty';
}

function m3Layers(){
  if (!M3) return;
  try {
    if (!PV.MAP_DRAWN && !M3.getSource('dem')){
      M3.addSource('dem', { type:'raster-dem', tiles:['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'],
                            encoding:'terrarium', tileSize:256, maxzoom:14, attribution:'Terrain &copy; Mapzen/AWS' });

      if (m3uiState().terrain) M3.setTerrain({ source:'dem', exaggeration:1 });
    }
  } catch (e){ LS_ERR = e; }
  try {
    var P = m3Points();
    covLayers3d();
    heatLayers3d();
    if (!M3.getSource('drbc')){
      M3.addSource('drbc', { type:'geojson', data:{ type:'FeatureCollection', features:m3Cols(P) } });
      M3.addLayer({ id:'drb-cols', type:'fill-extrusion', source:'drbc',
        paint:{ 'fill-extrusion-color':['get','color'], 'fill-extrusion-height':['+', ['coalesce', ['get','base'], 0], ['get','h']],
                'fill-extrusion-base':['coalesce', ['get','base'], 0], 'fill-extrusion-opacity':0.92 } });

      M3.addLayer({ id:'drb-cols-line', type:'line', source:'drbc', filter:['==', ['get','foot'], 1],
        paint:{ 'line-color':['case', ['==', ['get','sel'], 1], '#ffffff', 'rgba(11,18,32,.7)'],
                'line-width':['case', ['==', ['get','sel'], 1], 2.6, 1.2] } });
    }
    if (!M3.getSource('drb')){
      M3.addSource('drb', { type:'geojson', data:{ type:'FeatureCollection', features:P } });

      M3.addLayer({ id:'drb-pts', type:'circle', source:'drb', filter:['==', ['get','foot'], 0],
        paint:{ 'circle-radius':['interpolate', ['linear'], ['zoom'], 12, 4, 15, 6.5, 18, 10], 'circle-pitch-alignment':'map',
                'circle-color':['get','color'],
                'circle-stroke-width':['case', ['==', ['get','sel'], 1], 2.5, 1],
                'circle-stroke-color':['get','ring'] } });
    }

    tentLayers();
    if (typeof iotFieldLoad === 'function') iotFieldLoad();
    if (!M3.getSource('drbiot')){
      M3.addSource('drbiot', { type:'geojson', data:{ type:'FeatureCollection', features:(typeof m3IotFeatures === 'function' ? m3IotFeatures() : []) } });

      M3.addSource('drbbst', { type:'geojson', data:{ type:'FeatureCollection', features:[] } });
      M3.addLayer({ id:'drb-bst', type:'circle', source:'drbbst', paint:{ 'circle-radius':['interpolate', ['linear'], ['zoom'], 12, 3, 16, 6, 18, 8], 'circle-color':'#F59E0B', 'circle-stroke-width':1.5, 'circle-stroke-color':'#3B2A05' } });

      M3.addLayer({ id:'drb-iot-pt', type:'circle', source:'drbiot', filter:['==', ['geometry-type'], 'Point'],
        paint:{ 'circle-radius':['interpolate', ['linear'], ['zoom'], 11, 2.5, 15, 5, 18, 7], 'circle-color':['get','color'],
                'circle-stroke-width':['case', ['==', ['get','kind'], 'g'], 1.5, 0.8], 'circle-stroke-color':'#ffffff',

                'circle-opacity':['interpolate', ['linear'], ['zoom'], 14, ['case', ['==', ['get','kind'], 'g'], 0.95, 0], 15, 0.95],
                'circle-stroke-opacity':['interpolate', ['linear'], ['zoom'], 14, ['case', ['==', ['get','kind'], 'g'], 1, 0], 15, 1] } });
      M3.addLayer({ id:'drb-iot', type:'fill-extrusion', source:'drbiot', filter:['==', ['geometry-type'], 'Polygon'], minzoom:16.5,
        paint:{ 'fill-extrusion-color':['get','color'], 'fill-extrusion-height':['get','h'], 'fill-extrusion-base':['coalesce', ['get','base'], 0], 'fill-extrusion-opacity':0.96 } });
    }
    if (typeof dtwLayers === 'function') dtwLayers();

    var lyr = (M3.getStyle().layers || []).filter(function(l){ return /building/i.test(l.id) && l.type === 'fill-extrusion'; })[0];
    if (lyr) M3.setPaintProperty(lyr.id, 'fill-extrusion-opacity', 0.45);
  } catch (e){ LS_ERR = e; }
}

function m3Click(id, ev){
  if (typeof MAP_SELECT !== 'undefined' && MAP_SELECT){
    if (!asnOf(id)){ selToggle(id); m3Paint(); render(1); }
    else toast(t('هذه النقطة مُسندة بالفعل'));
    return;
  }
  popOpenAt(id, ev);
}
function m3Init(){
  if (PV.LITE){ toast(t('الوضع الخفيف: بلا خريطةٍ مجسَّمة')); return false; }
  var el = document.getElementById('m3Box');
  if (!el || !window.maplibregl) return false;
  if (M3){ try { M3.resize(); } catch (e){ LS_ERR = e; } m3Paint(); return true; }
  try {
    M3 = new maplibregl.Map({
      container:el, style:m3Style(),
      center:[PV.MAP_HOME[1], PV.MAP_HOME[0]], zoom:14.2, pitch:50, bearing:0, maxPitch:80,
      attributionControl:{ compact:true }
    });
  } catch (e){ PV.M3_ERR = String(e && e.message || e).slice(0, 90); M3 = null; return false; }
  M3.addControl(new maplibregl.NavigationControl({ visualizePitch:true }), 'bottom-right');
  M3.on('error', function(ev){ if (ev && ev.error) LS_ERR = ev.error; });
  M3.on('style.load', m3Layers);
  M3.on('moveend', function(){ if (MAP_3D) m3Count(m3Points()); });
  var hit = function(ev){ if (ev.originalEvent && ev.originalEvent._drbIot) return; if (typeof teClick === 'function' && teClick(ev)) return;    var f = ev.features && ev.features[0]; if (f && f.properties && f.properties.id) m3Click(f.properties.id, ev); };

  M3.on('click', function(ev){
    if (!MAP_3D || (ev.originalEvent && ev.originalEvent._drbIot)) return;
    if (typeof teClick === 'function' && teClick(ev)) return;
    var lys = ['drb-iot-pt', 'drb-iot', 'drb-twin', 'drb-pts', 'drb-cols'].filter(function(l){ return M3.getLayer(l); }), fs = [];
    try { fs = M3.queryRenderedFeatures([[ev.point.x - 4, ev.point.y - 4], [ev.point.x + 4, ev.point.y + 4]], { layers:lys }); } catch (eQ){ LS_ERR = eQ; }
    var best = null; lys.some(function(l){ best = fs.filter(function(f){ return f.layer && f.layer.id === l; })[0]; return !!best; });
    if (!best) return;
    var L0 = best.layer.id;
    if (L0 === 'drb-iot' || L0 === 'drb-iot-pt'){ if (typeof m3IotClick === 'function') m3IotClick(best, ev); }
    else if (L0 === 'drb-twin'){ if (typeof dtwClick === 'function') dtwClick(best, ev); }
    else hit({ features:[best], lngLat:ev.lngLat, point:ev.point, originalEvent:ev.originalEvent, preventDefault:function(){ try { ev.preventDefault(); } catch (e){ LS_ERR = e; } } });
    if (ev.originalEvent) ev.originalEvent._drbIot = true;
  });

  M3.on('dblclick', 'drb-cols', function(ev){ var f = ev.features && ev.features[0]; if (f && f.properties && f.properties.id && f.properties.foot){ ev.preventDefault(); if (m3Enter(f.properties.id) && typeof teWalkOn === 'function') teWalkOn(); } });

  var HL = ['drb-iot-pt', 'drb-iot', 'drb-twin', 'drb-pts', 'drb-cols'];
  M3.on('mousemove', function(ev){
    if (!MAP_3D) return;
    var lys = HL.filter(function(l){ return M3.getLayer(l); }), fs = [];
    try { fs = M3.queryRenderedFeatures([[ev.point.x - 3, ev.point.y - 3], [ev.point.x + 3, ev.point.y + 3]], { layers:lys }); } catch (eQ){ LS_ERR = eQ; }
    var best = null; lys.some(function(l){ best = fs.filter(function(f){ return f.layer && f.layer.id === l; })[0]; return !!best; });
    if (best) m3Hover(ev, m3HoverHtml(best.layer.id, best.properties));
    else if (!(typeof teState === 'function' && teState().hover)) m3Hover(null);
  });
  M3.on('click', function(ev){
    if (ev.originalEvent && ev.originalEvent._drbIot) return;
    if (typeof IOT === 'object' && IOT.edit && ev.lngLat){ try { if (M3.queryRenderedFeatures(ev.point, { layers:['drb-iot'] }).length) return; } catch (eQ){ LS_ERR = eQ; } iotMapClick({ lat:ev.lngLat.lat, lng:ev.lngLat.lng }); }
  });

  M3.on('moveend', function(){ if (MAP_3D && typeof dtwPaint === 'function') dtwPaint(); if (MAP_3D){ covPaint3d(); heatPaint3d(); tentPaint(); phPinPaint(); teMaybe(); m3ovPaint();

    var zb = M3.getZoom() >= 18, U = m3uiState(); if (zb !== U.band){ U.band = zb; if (typeof m3Paint === 'function') m3Paint(); } } });

  M3.on('mousemove', function(ev){ if (MAP_3D) teHit(ev); });
  M3.on('mouseenter', 'drb-iot', function(){ M3.getCanvas().style.cursor = 'pointer'; });
  M3.on('mouseleave', 'drb-iot', function(){ M3.getCanvas().style.cursor = ''; });
  M3.on('mouseenter', 'drb-pts', function(){ M3.getCanvas().style.cursor = 'pointer'; });
  M3.on('mouseleave', 'drb-pts', function(){ M3.getCanvas().style.cursor = ''; });
  return true;
}

function m3Hover(ev, html){
  if (!ev || !html){ if (m3Hover.p){ try { m3Hover.p.remove(); } catch (e){ LS_ERR = e; } m3Hover.p = null; } if (M3) M3.getCanvas().style.cursor = ''; return; }
  if (!m3HoverOk()) return;
  if (m3PopOpen.p) return;
  try {
    if (!m3Hover.p) m3Hover.p = new maplibregl.Popup({ closeButton:false, closeOnClick:false, maxWidth:'260px', offset:10 });
    m3Hover.p.setLngLat(ev.lngLat).setHTML('<div class="iot-pop" dir="auto" style="font-size:12.5px">' + html + '</div>').addTo(M3);
    M3.getCanvas().style.cursor = 'pointer';
  } catch (e){ LS_ERR = e; }
}

function m3HoverHtml(layer, p){
  if (!p) return '';
  if (layer === 'drb-iot-pt' || layer === 'drb-iot'){
    var c = typeof iotOf === 'function' ? iotOf(p.camp) : null, m = c ? ((p.kind === 's' ? c.sm : c.gm) || [])[+p.i] || {} : {};
    return '<b>' + esc(p.kind === 's' ? t('حساس') : t('جيت واي')) + ' <span class="num">' + esc(p.did || m.id || '') + '</span></b>'
      + (m.model ? ' \u00b7 ' + esc(m.model) : '') + (m.tag ? ' \u00b7 ' + esc(t('العلامة')) + ' ' + esc(m.tag) : '')
      + (m.room ? ' \u00b7 ' + esc(t('الغرفة')) + ' ' + esc(m.room) : '') + ' \u00b7 ' + esc(t(m.status || 'مخطط')) + (m.serial ? '<br><span class="num">' + esc(m.serial) + '</span>' : '')
      + (p.kind === 's' && typeof iotValHtml === 'function' ? iotValHtml(p.camp, +p.i) : (typeof liveIotLine === 'function' ? liveIotLine(m.serial) : ''));
  }
  if (layer === 'drb-twin'){ var xs = siteFind(p.site), kk = p.kind || (typeof dtwKinds === 'function' ? dtwKinds(p.code).k : '');
    return '<b>' + esc(t(p.code === 'gw' ? 'جيت واي' : itemName(p.code))) + '</b><br><span class="num" dir="ltr">' + esc(typeof dtwIpText === 'function' ? dtwIpText(xs, kk, p.i) : '') + '</span>' + (p.serial ? '<br><span class="num">' + esc(p.serial) + '</span>' : '') + '<br><span class="hint" style="margin:0">' + esc(xs ? (xs.name || xs.id) : p.site) + '</span>'; }
  var x = siteFind(p.id); if (!x) return '';
  return '<b>' + esc(x.name || x.id) + '</b><br><span class="hint" style="margin:0">' + esc(typeof svLabel === 'function' ? svLabel(x) : '') + '</span>'
    + (liveState().on ? '<br>' + esc(liveTextOf(x)) : '');
}

function m3From2D(){
  if (!MAP || !M3) return;
  try { var c = MAP.getCenter(); M3.jumpTo({ center:[c.lng, c.lat], zoom:Math.max(11, MAP.getZoom() - 1), pitch:50, bearing:0 }); }
  catch (e){ LS_ERR = e; }
}
function m3Toggle(){
  if (MAP_3D){ m3Off(); return; }
  MAP_3D = true;
  if (!IOT.on && !IOT.touched){ IOT.on = true; try { iotLoad(); } catch (e0){ LS_ERR = e0; } }
  render(1);
  var b3 = document.getElementById('m3Box'); if (b3) b3.hidden = false;
  m3Load().then(function(ok){
    if (!ok || !m3Init()){ toast(t(PV.M3_ERR || 'تعذّر تحميل محرّك العرض الثلاثي')); m3Off(); return; }
    m3From2D(); m3Paint();
    if (mvdState().id) mvdPaint();

    if (!POLY && typeof polyLoad === 'function') polyLoad().then(function(ok2){ if (ok2 && MAP_3D) m3Paint(); });
  });
}
function m3Off(){
  var was = MAP_3D; MAP_3D = false;
  if (typeof phPinClear === 'function') phPinClear();
  if (typeof teClear === 'function') teClear();
  if (typeof m3ovClear === 'function') m3ovClear();
  if (mvdState().id) setTimeout(mvdPaint, 120);
  if (typeof teWalkOff === 'function' && teState().walk) teWalkOff();
  var b3 = document.getElementById('m3Box'); if (b3) b3.hidden = true;
  if (was && MAP && M3){ try { var c = M3.getCenter(); MAP.setView([c.lat, c.lng], Math.round(M3.getZoom() + 1)); } catch (e){ LS_ERR = e; } }
  render(1);
  setTimeout(function(){ try { if (MAP){ MAP.invalidateSize(); mapPaint(); } } catch (e){ LS_ERR = e; } }, 80);
}

function m3Restyle(){
  if (!MAP_3D || !M3) return;
  try { M3.setStyle(m3Style()); } catch (e){ LS_ERR = e; }
}
PAGE.co = { m:'المتابعة', t:'الشركات',
  l:'ما لكل شركة خدمةٍ من نقاط، وما يُرسَل إليها من إشعارات.',
  body:function(){
    var head = tabHead('co'), cur = tabCur('co');
    if (cur === 'co') return head + coPopHtml() + coDashCard() + (function(){

    var manage = '';
    if (may('approve')){
      var added = Object.keys(STATE.coreqs || {}).filter(function(k){
        return STATE.coreqs[k] && STATE.coreqs[k].status === 'معتمد'; });
      manage = card('إضافة شركة',
          '<div class="field"><label>' + esc(t('اسم الشركة')) + ' <span class="req">*</span></label>'
          + '<input id="coAddName" dir="auto" placeholder="' + esc(t('كما يُكتَب على لافتة المجمع')) + '"></div>'
          + '<p class="hint">' + esc(t('تدخل القائمة الموحّدة فورًا فيختارها الميدان عند تسجيل موقعٍ جديد. الاسم الحر كان يصنع شركتين من واحدة باختلاف حرف.')) + '</p>',
          btn('➕ أضِف','btn-primary btn-sm',' data-coadd="1"'))

        + (may('settings')
          ? card('إعادة تسمية شركة',
              '<div class="grid cols-2">'
              + '<div class="field"><label>' + esc(t('الاسم الحالي')) + '</label>'
              +   '<select id="coRenFrom">' + Object.keys(siteStats().byCo).sort().map(function(c){
                    var lb = coName(c);
                    return '<option value="' + esc(c) + '">' + esc(lb.length > 40 ? lb.slice(0, 39) + '\u2026' : lb) + '</option>'; }).join('')
              +   '</select></div>'
              + '<div class="field"><label>' + esc(t('الاسم الجديد')) + '</label>'
              +   '<input id="coRenTo" dir="auto" placeholder="' + esc(t('أو اسم شركةٍ قائمةٍ لدمجهما')) + '"></div>'
              + '</div>'
              + '<p class="hint">' + esc(t('تنتقل نقاطُها ودفتر جوالها ومحاضرُها إلى الاسم الجديد — واسمان لشركةٍ واحدة يصيران واحدًا.')) + '</p>',
              btn('\u270E ' + t('أعد التسمية'),'btn-secondary btn-sm',' data-coren="1"'))
          : '')

        + (function(){
            var CM = coCompounds(), keys = Object.keys(CM);
            if (!keys.length) return '';

            PV.CO_CMP = CM; PV.CO_CMP_KEYS = keys;
            var rows = [];
            keys.forEach(function(raw, ri){
              var g = CM[raw];
              rows.push(['<span class="hint" style="margin:0">' + esc(coName(raw).slice(0, 90)) + '</span>',
                         N(g.n),
                         '<div class="chips" style="margin:0">' + g.parts.map(function(pt, pi){
                           var pl = coName(pt);
                           return '<button type="button" class="chip" data-copick="' + ri + ':' + pi + '">'
                             + esc(pl.length > 34 ? pl.slice(0, 33) + '\u2026' : pl) + '</button>';
                         }).join('') + '</div>']);
            });
            return cardFlush('' + t('أسماء مركَّبة — عدة شركاتٍ في سطرٍ واحد') + ' \u2014 ' + nm(keys.length),
              table(['القيمة كما وردت','نقاطها','اختر التي تخدمها'], rows)
              + '<p class="hint" style="margin:8px 0 0">'
              + esc(t('هذه القيم جاءت من الملف بعدة شركاتٍ في سطرٍ واحد — فلا تُختار شركة منها بمفردها ولا تُحسَب لها نقاطُها. اضغط الشركة التي تخدم المجمع فعلًا فتنتقل نقاطُه إليها؛ والأجزاء كلُّها في القائمة الموحّدة أصلًا فتُختار لمجمعاتٍ أخرى.')) + '</p>');
          })()
        + (added.length
          ? cardFlush(t('شركات أُضيفت') + ' — ' + nm(added.length),
              table(['الشركة','أضافها','مواقعُها',''],
                added.map(function(k){
                  var c = STATE.coreqs[k], used = (STATE.sites || []).filter(function(x){ return x.co === (c.name || k); }).length;
                  return ['<strong>' + esc(dispName(c.name || k)) + '</strong>', esc(dispName(c.by2 || c.by || '—')), N(used),
                          used ? '' : btn('حذف','btn-quiet btn-sm',' data-codel="' + esc(c.name || k) + '"')];
                })))
          : '');
    }

    var S = siteStats(), _MANAGE = manage;
    var rows = Object.keys(S.byCo || {})
      .sort(function(a, b){
        var A = coBuckets(a), B = coBuckets(b);
        var pa = A.sv.length / Math.max(1, S.byCo[a]), pb = B.sv.length / Math.max(1, S.byCo[b]);
        return pa - pb || S.byCo[b] - S.byCo[a];
      })
      .slice(0, 60)
      .map(function(c){
        var B = coBuckets(c);
        var cell = function(kind, n2, cls){
          return n2 ? '<button type="button" class="btn btn-quiet btn-sm" data-copop="' + esc(c) + '" data-cok="' + kind + '"'
                      + ' style="font-weight:700' + (cls ? ';color:' + cls : '') + '">' + nm(n2) + '</button>'
                    : '<span class="num hint">' + nm(0) + '</span>';
        };
        return ['<i style="display:inline-block;width:9px;height:9px;border-radius:50%;background:'
                + coColor(c) + ';margin-inline-end:7px"></i>' + esc(c),
                cell('all', S.byCo[c]), cell('sv', B.sv.length), cell('stuck', B.stuck.length, '#E05252'),
                cell('ins', B.ins.length), pct(B.sv.length, S.byCo[c])];
      });
    return _MANAGE + card(t('الشركات') + ' — ' + nm(Object.keys(S.byCo || {}).length),
        table(['الشركة','مواقعها','تم المسح','تحتاج زيارة أخرى','تم التركيب','٪'], rows))
      + '<p class="hint">' + esc(t('الأقل نسبةً أولًا — وستون شركةً في الصفحة. اضغط أي رقمٍ لترى مجمعاته.')) + '</p>';
  })();
    return head + (function(){
    var S = siteStats();
    var cos = Object.keys(S.byCo).sort(function(a,b){ return S.byCo[b] - S.byCo[a]; });
    PV.CO_STALL = {}; mfuObstacles().forEach(function(o){ if (o.x.co) PV.CO_STALL[o.x.co] = (PV.CO_STALL[o.x.co] || 0) + 1; });
    var withTel = cos.filter(function(c){ return !!coTelOf(c); }).length;
    var sel = PV.WA_CO && cos.indexOf(PV.WA_CO) > -1 ? PV.WA_CO : (cos[0] || '');
    return stats([['شركات', N(cos.length), 'acc'],
                  ['لها جوال محفوظ', N(withTel), withTel ? 'ok' : 'wrn'],
                  ['بلا جوال', N(cos.length - withTel), cos.length - withTel ? 'wrn' : 'ok']])

      + card('إشعار شركة',
        '<div class="grid cols-3">'
        + '<div class="field"><label>' + esc(t('الشركة')) + '</label>'
        + '<select id="waCo" data-waco="1">' + cos.slice(0, PG_Q ? 5000 : 200).map(function(c){
            return '<option value="' + esc(c) + '"' + (c === sel ? ' selected' : '') + '>'
              + esc(c.length > 34 ? c.slice(0, 33) + '\u2026' : c)
              + '</option>'; }).join('') + '</select></div>'
        + '<div class="field"><label>' + esc(t('نوع الإشعار')) + '</label>'
        + '<select id="waKind">' + Object.keys(PV.WA_KINDS).map(function(k){
            return '<option value="' + k + '"' + (PV.WA_KIND === k ? ' selected' : '') + '>'
              + PV.WA_KINDS[k].i + ' ' + esc(t(PV.WA_KINDS[k].n)) + '</option>'; }).join('') + '</select></div>'
        + '<div class="field"><label>' + esc(t('الموعد')) + '</label>'
        + '<input id="waWhen" type="date"></div>'
        + '</div>'
        + (sel
          ? '<div class="pop-rows" style="margin:6px 0 0">'
            + '<div><span class="k">' + esc(t('جوال الشركة')) + '</span><span class="num" dir="ltr">'
            +   esc(coTelOf(sel) || '\u2014') + '</span></div>'
            + '<div><span class="k">' + esc(t('نقاطُها')) + '</span><span class="num">' + nm(coStat(sel).n) + '</span></div>'
            + '<div><span class="k">' + esc(t('مُركّب')) + '</span><span class="num">' + nm(coStat(sel).ins) + '</span></div>'
            + '<div><span class="k">' + esc(t('سُلِّم')) + '</span><span class="num">' + nm(coStat(sel).hd) + '</span></div></div>'
          : '')
        + '<p class="hint" style="margin:8px 0 0">' + esc(t('النص يُبنى من حالة الشركة نفسِها — عدد نقاطها وما رُكِّب وما سُلِّم — فلا يُكتَب رقم باليد ولا يُرسَل ما لا يطابق السجل.')) + '</p>',
        '<div class="actions">'
        + btn('' + t('واتساب'),'btn-primary',' data-wa="co"')
        + btn('\u2709 ' + t('بريد رسمي'),'btn-secondary',' data-mailco="1"')
        + btn(t('نسخ النص'),'btn-secondary',' data-wacopy="co"')
        + '</div>')

      + cardFlush(t('الشركات') + ' — ' + nm(cos.length),
          table(['الشركة','ضابط الاتصال','نقاطها','تمت الزيارة','المنجز','المتبقي','متعثر','سُلِّم','جوالها','بريدها',''],
            cos.slice(0, PG_Q ? 5000 : 200).map(function(c){
              var st = coStat(c), ph = coTelOf(c), lz = coLiaisonOf(c), cs = PV.CO_STALL ? (PV.CO_STALL[c] || 0) : 0;
              return [esc(c.length > 30 ? c.slice(0, 29) + '\u2026' : c),
                      may('approve') ? '<input value="' + esc(lz) + '" data-coliaison="' + esc(c) + '" dir="auto" placeholder="' + esc(t('الاسم')) + '" style="width:140px">' : (lz ? esc(lz) : '\u2014'),
                      N(st.n), N(st.sv), N(st.ins), N(Math.max(0, st.n - st.ins)), cs ? '<span class="pill wrn">' + nm(cs) + '</span>' : N(0), N(st.hd),
                      may('approve')
                        ? '<input value="' + esc(ph) + '" data-cotel="' + esc(c) + '" dir="ltr" inputmode="tel" placeholder="05xxxxxxxx" style="width:132px">'
                        : (ph ? '<span class="num" dir="ltr">' + esc(ph) + '</span>' : '\u2014'),
                      may('approve') ? '<input value="' + esc(coEmailOf(c)) + '" data-coemail="' + esc(c) + '" dir="ltr" inputmode="email" placeholder="name@company.com" style="width:170px">' : (coEmailOf(c) ? '<span dir="ltr">' + esc(coEmailOf(c)) + '</span>' : '\u2014'),
                      (coEmailOf(c) ? btn('\u2709', 'btn-quiet btn-sm', ' data-mailsend="plan|' + esc(c) + '" title="' + esc(t('بريد رسمي')) + '"') : '') + (ph ? '<div class="actions" style="margin:0">'
                           + btn('\u{1F4C5}','btn-quiet btn-sm',' data-wasend="plan|' + esc(c) + '" title="' + esc(t('إشعار تركيب قادم')) + '"')
                           + btn('\u{1F91D}','btn-quiet btn-sm',' data-wasend="hand|' + esc(c) + '" title="' + esc(t('إشعار تسليم')) + '"')
                           + btn('\u{1F9E9}','btn-quiet btn-sm',' data-wasend="dis|' + esc(c) + '" title="' + esc(t('إشعار فك')) + '"')
                           + '</div>'
                         : '<span class="hint" style="margin:0">' + esc(t('احفظ الجوال أولًا')) + '</span>')];
            })))
      + '<p class="hint">' + esc(t('الرقم يُصحَّح تلقائيًّا: صفر البداية يصير ٩٦٦ — فلا يُرسَل إلى رقمٍ خاطئ. والجوال يُحفَظ مرةً ويُرفَع، فيجده كل جهاز.')) + '</p>';
  })();
  }};

function waSend(kind, copy){
  var co = (document.getElementById('waCo') || {}).value || PV.WA_CO;
  var kd = (document.getElementById('waKind') || {}).value || PV.WA_KIND;
  var wn = (document.getElementById('waWhen') || {}).value || '';
  waGo(co, kd, wn, copy);
}
