/* Drawing board and its modules: survey details, single challenge key, rooms with sensors. */
function routePanelHtml(){
  var area = ROUTE.mode === 'area', camp = area && ROUTE.type === 'مجمع';
  var hits = camp ? areaCampHits() : [];
  var n = routeCount(), big = !area && n > PV.RT_DRAG_MAX;
  var T = typesList();
  var opt = function(v, lbl, cur){ return '<option value="' + esc(v) + '"' + (cur === v ? ' selected' : '') + '>' + esc(lbl) + '</option>'; };
  var hint;
  if (camp){
    hint = hits.length === 1
      ? esc(t('الحدود تضم مجمعا مسجَّلًا — تُربَط به ولا يُنشأ غيرُه')) + ': <b class="num">' + esc(hits[0].id) + '</b>'
      : (hits.length > 1
          ? '<b class="num">' + nm(hits.length) + '</b> ' + esc(t('مجمعاتٍ مسجَّلةٍ داخل الحدود — ارسم حدود مجمعٍ واحد'))
          : esc(t('مجمع واحد بحدوده — بلا نقاطٍ داخله، وتُجدوَل زيارتُه بعد الحفظ.')));
  } else {
    hint = esc(t('ستُضاف')) + ' <b class="num" id="rtN">' + nm(n) + '</b> '
      + esc(t(area ? 'نقطةً داخل المساحة — تُراجَع قبل الحفظ.'
             : (ROUTE.gen ? 'نقطةً — مثبَّتة بعد التحريك، والمسافة لا تغيّرها حتى «أعد التوليد».'
             : (big ? 'نقطةً — أكثر من أن تُسحَب؛ كبّر المسافة لتحريكها.'
                    : 'نقطةً على المسار — اسحب أي نقطةٍ لتحريكها قبل الحفظ.'))))
      + (ROUTE.moved ? ' <span class="pill acc">' + esc(t('حُرِّك')) + ' ' + nm(ROUTE.moved) + '</span>' : '');
  }
  return '<div class="map-route-box' + (PV.RT_MIN ? ' min' : '') + '">'
    + '<div class="wt-row" style="justify-content:space-between;margin:0 0 6px">'
    +   '<b>' + esc(t(camp ? 'مساحة مجمع' : (area ? 'مساحة بنقاط' : 'مسار بنقاط'))) + '</b>'
    +   btn(PV.RT_MIN ? '\u25B2 ' + t('توسيع') : '\u25BC ' + t('طي'), 'btn-quiet btn-sm', ' data-rtmin="1"')
    +   '<span class="hint" style="margin:0">' + esc(t('نقاط الرسم')) + ' <span class="num">' + nm(ROUTE.pts.length) + '</span>'
    +     (!area && ROUTE.pts.length > 1 ? ' \u00b7 ' + nm(routeLen()) + ' ' + esc(t('م')) : '') + '</span></div>'
    + '<div class="grid cols-2" style="gap:6px">'
    + (camp
        ? '<div class="field"><label>' + esc(t('رقم المربع')) + '</label>'
          + '<input dir="auto" value="' + esc(ROUTE.sq) + '" data-rt="sq" placeholder="7-14"></div>'
          + '<div class="field"><label>' + esc(t('رقم الشاخص')) + '</label>'
          + '<input dir="auto" value="' + esc(ROUTE.sign) + '" data-rt="sign" placeholder="57/2"></div>'
        : '<div class="field"><label>' + esc(t('كل كم مترًا')) + '</label>'
          + '<input type="number" min="' + PV.RT_EVERY_MIN + '" step="1" inputmode="numeric" value="' + esc(ROUTE.every) + '" data-rt="every"'
          +   (ROUTE.gen ? ' disabled title="' + esc(t('المسافة مثبَّتة بعد التحريك — «أعد التوليد» يعيدها')) + '"' : '') + '></div>')
    +   '<div class="field"><label>' + esc(t('النوع')) + '</label><select data-rt="type">'

    +     Object.keys(T).map(function(x){ return opt(x, typeShort(x), ROUTE.type); }).join('')
    +     '</select></div>'
    +   '<div class="field"><label>' + esc(t('القطاع')) + '</label><select data-rt="zone">'
    +     zoneOptions().map(function(x){ return opt(x, t(x), ROUTE.zone); }).join('')
    +     '</select></div>'
    +   '<div class="field"><label>' + esc(t(camp ? 'اسم المجمع' : 'اسم المسار')) + '</label>'
    +     '<input dir="auto" value="' + esc(ROUTE.name) + '" data-rt="name" placeholder="'
    +       esc(t(camp ? 'اختياري — يُولَّد من القطاع والمربع' : 'طريق الساحل · طريق المطور…')) + '"></div>'
    + '</div>'
    + '<p class="hint" style="margin:6px 0">' + hint + '</p>'
    + '<div class="actions" style="margin:0">'
    +   btn('' + t(camp ? 'احفظ المجمع' : 'احفظ النقاط'),'btn-primary btn-sm',' data-rtsave="1"')
    +   (ROUTE.gen ? btn('\u21BB ' + t('أعد التوليد'),'btn-quiet btn-sm',' data-rtregen="1"') : '')
    +   btn('\u21A9 ' + t('تراجع'),'btn-quiet btn-sm',' data-rtundo="1"')
    +   btn(t('إلغاء'),'btn-quiet btn-sm',' data-rtcancel="1"')
    + '</div></div>';
}

function mapQResHtml(q){
  q = String(q || '').trim(); if (!q) return '';
  var L = siteSearch(q, 8);
  if (!L.length) return '<div style="padding:10px 14px;border-radius:12px;background:rgba(10,16,30,.85);color:#fff;font-size:14px">' + esc(t('لا نتائج')) + '</div>';
  return '<div style="max-height:42vh;overflow-y:auto;border-radius:12px;background:rgba(10,16,30,.9)">' + L.map(function(x){
    return '<button type="button" data-fly="' + esc(x.id) + '" style="display:block;width:100%;text-align:start;min-height:48px;padding:8px 14px;border:0;border-bottom:1px solid rgba(255,255,255,.1);background:transparent;color:#fff;font:inherit;font-size:14px">'
      + '<b>' + esc(siteKey(x)) + '</b> \u00b7 ' + esc((x.name || '').slice(0, 40)) + (x.zone ? ' <span style="opacity:.75">\u00b7 ' + esc(t(x.zone)) + '</span>' : '') + '</button>';
  }).join('') + '</div>';
}
function mapUIHtml(){
  var busy = (typeof MAP_SELECT !== 'undefined' && MAP_SELECT)
          || (typeof MOVE_ID !== 'undefined' && MOVE_ID);

  var mq = mapUIHtml.s || (mapUIHtml.s = { open:false, q:'' });
  return '<div class="' + (busy ? 'map-busy-on' : '') + '"></div>'
    + '<div class="map-top' + (MAP_3D ? ' m3-top' : '') + '">'
    +   (mq.open ? '<div style="flex:1 1 100%;display:flex;flex-direction:column;gap:6px;margin-bottom:2px">'
    +     '<input id="mapQ" type="search" value="' + esc(mq.q) + '" placeholder="' + esc(t('ابحث بالمعرّف أو الشاخص')) + '" aria-label="' + esc(t('ابحث بالمعرّف أو الشاخص')) + '" dir="auto" autocomplete="off"'
    +     ' style="min-height:44px;border-radius:12px;border:1px solid rgba(255,255,255,.25);background:rgba(10,16,30,.85);color:#fff;padding:0 14px;font:inherit;font-size:15px">'
    +     '<div id="mapQRes">' + mapQResHtml(mq.q) + '</div></div>' : '')
    +   (MAP_3D ? m3uiTop(mq) : mapTopFold(''
    +   '<button type="button" class="map-chip' + (mq.open ? ' on' : '') + '" data-mapq="' + (mq.open ? '0' : '1') + '">' + esc(t('بحث')) + '</button>'
    +   Object.keys(LAYERS).map(function(k){
          return '<button type="button" class="map-chip '+(FIELD_MODE===k?'on':'')+'" data-mode="'+k+'">'
            + LAYERS[k].i + ' ' + esc(t(LAYERS[k].n)) + '</button>';
        }).join('')
    +   '<button type="button" class="map-chip'+(MAP_SAT?' on':'')+'" data-sat="1">'
    +     esc(t('قمر صناعي'))+'</button>'

    +   '<button type="button" class="map-chip'+(MAP_3D?' on':'')+'" data-m3="1" title="'
    +     esc(t(MAP_3D ? 'العودة إلى الخريطة المسطّحة' : 'الخريطة بالتضاريس والأعمدة'))+'">'
    +     (MAP_3D ? '\u25A6 ' : '\u26F0 ')+esc(t(MAP_3D ? '٢د' : '٣د'))+'</button>'

    +   '<button type="button" class="map-chip'+(brdSt().on?' on':'')+'" data-brd="1">'+esc(t('محطات الإركاب'))+(brdSt().on && brdCount() ? ' \u00b7 <span class="num">' + nm(brdCount()) + '</span>' : '')+'</button>'
    +   '<button type="button" class="map-chip'+(IOT.on?' on':'')+'" data-iot="1">'+esc(t('الحساسات'))+(IOT.on ? (function(){ var k = iotCount(); return ' \u00b7 ' + (k.loading ? '\u2026' : nm(k.s)); })() : '')+'</button>'
    +   (IOT.on ? '<button type="button" class="map-chip'+(PV.IOT_HEALTH?' on':'')+'" data-iothealth="1">'+esc(t('صحة الحساسات'))+'</button>' : '')

    +   ((FILT.zone === 'كاميرات المتابعة' || (FILT.floor !== '' && FILT.floor != null)) ? '<span class="chip-pair">' + [['', 'كل الأدوار'], ['0', 'الأرضي'], ['1', 'الأول'], ['2', 'الثاني'], ['3', 'الثالث'], ['4', 'الرابع']].map(function(f){
          var on = String(FILT.floor) === f[0] && !(f[0] === '' && FILT.floor !== ''); return '<button type="button" class="map-chip' + (on ? ' on' : '') + '" data-ffl="' + f[0] + '">' + esc(t(f[1])) + '</button>'; }).join('') + '</span>' : '')

    +   (FILT.zone === 'كاميرات المتابعة' || FILT.mck ? '<span class="chip-pair">' + PV.MC_KINDS.map(function(k){ return '<button type="button" class="map-chip' + (FILT.mck === k[0] ? ' on' : '') + '" data-fmck="' + k[0] + '">' + (k[0] === 'pri' ? '\u2B50 ' : '\u{1F4F7} ') + esc(t(k[1])) + '</button>'; }).join('') + '</span>' : '')

    +   '<button type="button" class="map-chip'+(liveState().on?' on':'')+'" data-live="1">'+esc(t('الحي'))+(liveState().on ? (function(){ var n = liveCounts(); return ' \u00b7 ' + nm(n.on) + ' / ' + nm(n.on + n.off); })() : '')+'</button>'

    +   '<button type="button" class="map-chip'+(timeState().on?' on':'')+'" data-time="1">\u23F3 '+esc(t('الزمن'))+'</button>'

    +   '<button type="button" class="map-chip'+(heatPaint.on?' on':'')+'" data-heat="1">'+esc(t(heatLabel()))+'</button>'

    +   '<button type="button" class="map-chip'+(covPaint.on?' on':'')+'" data-cov="1">'+esc(t('التغطية'))+'</button>'

    +   (MAP_3D ? '<button type="button" class="map-chip'+((typeof phPinOn !== 'function' || phPinOn())?' on':'')+'" data-phpin="1">'+esc(t('الصور'))+'</button>' : '')

    +   (MAP_3D ? '<button type="button" class="map-chip'+((typeof tentOn !== 'function' || tentOn())?' on':'')+'" data-tent="1">'+esc(t('الغرف'))+'</button>' : '')

    +   (MAP_3D ? '<button type="button" class="map-chip'+((typeof dtwPaint !== 'function' || dtwPaint.on !== false)?' on':'')+'" data-twin="1">'+esc(t('الأجهزة'))+'</button>' : '')
    +   '<button type="button" class="map-chip'+(filtOn()?' on':'')+'" data-mfilt="'
    +     (MAP_FILT_OPEN?'0':'1')+'">'
    +     '\u2261 '+esc(t('تصفية'))+(filtOn()?' \u00b7 '+nm(layerFiltered().length):'')+'</button>'

    +   (rankOf(ROLE) >= rankOf('supervisor') && !isCrewRole(ROLE) ? '<button type="button" class="map-chip acc" data-apick="1">'
    +     '\u2795 '+esc(t('إسناد'))+'</button>' : '')
    +   (rankOf(ROLE) >= rankOf('supervisor') ? '<button type="button" class="map-chip'+(MAP_SELECT?' on':'')+'" data-selmap="'
    +     (MAP_SELECT?'0':'1')+'">'
    +     '\u2611 '+esc(t('تحديد'))+(SEL_N?' \u00b7 '+nm(SEL_N):'')+'</button>' : '')
    +   (PV.MY_ONLY || isCrewRole(ROLE) ? '<button type="button" class="map-chip on" data-myonly="0">'
    +     '\u25C9 '+esc(t('مهامي'))+'</button>' : '')
    +   '<span class="chip-pair">'
    +     '<button type="button" class="map-chip'+(PV.CO_MODE?' on':'')+'" data-comode="'+(PV.CO_MODE?'0':'1')+'">'
    +       '\u25C9 '+esc(t('الشركات'))+(PV.CO_SEL.length?' \u00b7 '+nm(PV.CO_SEL.length):'')+'</button>'
    +     '<button type="button" class="map-chip chip-caret'+(CO_OPEN?' on':'')+'" data-co="1"'
    +       ' aria-label="'+esc(t('اختر الشركات'))+'">\u25BE</button>'
    +   '</span>'
    ))
    + propChip()
    + '</div>'

    + (MAP_3D ? m3uiSheet() + m3uiViews() : '')
    + (MAP_FILT_OPEN ? '<div class="map-sheet">'
        + '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px">'
        +   '<p class="hint" style="margin:0 0 9px;flex:1">'
        +     esc(t('التصنيف الكامل في «المواقع» — وهذه تصفية سريعة للخريطة.')) + '</p>'
        +   '<button type="button" class="btn btn-quiet btn-sm" data-mfilt="0" aria-label="'
        +     esc(t('إغلاق')) + '" style="flex:0 0 auto">✕</button>'
        + '</div>'
        + catBar(0)
        + '<div class="wt-row" style="margin-top:10px;gap:6px;flex-wrap:wrap;align-items:center">'
        +   '<span class="hint" style="margin:0">' + esc(t('طبقات الخريطة')) + '</span>'
        +   '<button type="button" class="cat' + (POIL.on.authority ? ' on' : '') + '" data-poil="authority">' + esc(t('مباني الهيئة')) + '</button>'
        +   '<button type="button" class="cat' + (POIL.on.dispatch ? ' on' : '') + '" data-poil="dispatch">' + esc(t('أماكن التوجيه')) + '</button>'
        +   '<button type="button" class="cat' + (IOT.on ? ' on' : '') + '" data-iot="1">' + esc(t('تخطيط حساسات البساتين')) + '</button>'
        +   (IOT.on ? (function(){ var k = iotCount(); return '<span class="hint" style="margin:0">' + nm(k.g) + ' ' + esc(t('جيت واي')) + ' \u00b7 ' + nm(k.s) + ' ' + esc(t('حساسًا')) + '</span>' + btn('\u2B07 ' + t('إكسل الحساسات'), 'btn-quiet btn-sm', ' data-iotx="1"'); })() : '')
        + '</div>'
        + '<div class="actions" style="margin-top:10px">'
        + btn('عرض','btn-primary btn-sm',' data-mfilt="0"')
        + btn('مسح التصفية','btn-secondary btn-sm',' data-mclear="1"')
        + btn('التصنيف الكامل','btn-secondary btn-sm',' data-p="sites"')
        + '</div></div>' : '')

    + (PIN_ON
        ? '<div class="map-route-box"><div class="wt-row" style="justify-content:space-between;margin:0">'
          + '<b>' + esc(t('اضغط على الخريطة حيث تريد النقطة')) + '</b>'
          + btn('\u2716 ' + t('إلغاء'), 'btn-quiet btn-sm', ' data-pincancel="1"')
          + '</div></div>'
        : '')
    + (typeof cpBarHtml === 'function' ? cpBarHtml() : '')
    + (ROUTE.on ? routePanelHtml() : '')
    + tfdPanelHtml()
    + (IOT.edit ? iotPanelHtml() : '')
    + timeBarHtml()
    + mvdBarHtml()
    + (typeof teWalkHtml === 'function' ? teWalkHtml() : '')
    + (BED ? bedPanelHtml() : '')
    + (PV.SPLIT ? splitPanelHtml() : '')
    + (MAP_3D ? m3uiFab() : '<div class="map-fab">'

    +   (function(){ if (PV.FAB_ON == null) PV.FAB_ON = lsGet('drb14.fab') === '1'; var busy = PIN_ON || (PV.TFD && PV.TFD.on) || (ROUTE && ROUTE.on), on = PV.FAB_ON || busy;
          return '<button type="button" class="map-chip lg-toggle" data-fab="' + (on ? '0' : '1') + '" title="' + esc(t(on ? 'إخفاء أدوات الخريطة' : 'إظهار أدوات الخريطة')) + '">' + (on ? '\u25BE ' + esc(t('إخفاء الأدوات')) : '\u25B4 ' + esc(t('الأدوات'))) + '</button>'
            + (on ? '' : '<!--fab-folded-->'); })()
    +   (!(PV.FAB_ON || PIN_ON || (PV.TFD && PV.TFD.on) || (ROUTE && ROUTE.on)) ? '' : ''
    +   ((may('edit') || ROLE === 'viewer') ? btn('+ '+t('موقع غير مسجّل'),'btn-primary btn-sm',' data-newsite="1"') : '')
    +   (ROLE === 'viewer' ? btn((PIN_ON ? '\u23F3 ' + t('اضغط على الخريطة') : '' + t('نقطة هنا')), PIN_ON ? 'btn-danger btn-sm' : 'btn-secondary btn-sm', ' data-pin="1"') : '')
    +   (may('settings')
          ? btn((PIN_ON ? '\u23F3 ' + t('اضغط على الخريطة') : '' + t('نقطة هنا')),
                PIN_ON ? 'btn-danger btn-sm' : 'btn-secondary btn-sm', ' data-pin="1"')
            + (tfdMay() ? btn((PV.TFD.on ? '\u270F ' + t('جارٍ رسم المسار') : '' + t('رسم مسار التوجيه')), PV.TFD.on ? 'btn-danger btn-sm' : 'btn-secondary btn-sm', ' data-tfd="1"') : '')
            + btn((ROUTE.on && ROUTE.mode === 'line' ? '\u270F ' + t('جارٍ الرسم') : '' + t('مسار بنقاط')),
                (ROUTE.on && ROUTE.mode === 'line') ? 'btn-danger btn-sm' : 'btn-secondary btn-sm', ' data-route="1"')
            + btn((ROUTE.on && ROUTE.mode === 'area' ? '\u270F ' + t('جارٍ الرسم') : '' + t('مساحة بنقاط')),
                (ROUTE.on && ROUTE.mode === 'area') ? 'btn-danger btn-sm' : 'btn-secondary btn-sm', ' data-area="1"') : '')
    +   btn('\u25CE '+t('موقعي'),'btn-light btn-sm',' data-locate="1"'))
    + '</div>')

    + '<div class="map-stack">' + layerBar() + (MAP_3D ? m3uiLegendBtn() + '</div>' : '')
      + (MAP_3D ? '' : '<button type="button" class="map-chip lg-toggle" data-legend="' + (LEGEND_ON ? '0' : '1') + '" title="'
      +   esc(t(LEGEND_ON ? 'إخفاء حالات النقاط' : 'إظهار حالات النقاط')) + '">'
      +   (LEGEND_ON ? '\u25BE ' + esc(t('إخفاء الحالات')) : '\u25B4 ' + esc(t('الحالات'))) + '</button>'
      + (LEGEND_ON ? '<div class="map-legend">' + legendRows() + '</div>' : '')
    + '</div>')
    + mapSelBar() + moveBar()
    + (CO_OPEN ? coFiltHtml() : '')
    + (ASN_PICK ? asnPickHtml() : '')
    + (ASN_OPEN ? asnSheet() : '')
    + (POP_OPEN ? popHtml() : '')
    + propSheetHtml() + (PROP_POP ? propPopHtml() : '');
}

function mapDraw(){
  if (!document.getElementById('mapBox')) return;
  mapLoad().then(function(ok){
    if (!ok){ mapFallback(); return; }
    mapInit();
    mapTheme();
  });
}

function mapFallback(){
  var el = document.getElementById('mapBox');
  if (!el) return;
  el.innerHTML = '<div style="padding:22px;color:#9BA5AF;font-size:13.5px;line-height:1.9">'
    + esc(t('تعذّر تحميل الخريطة — تعمل بلا شبكة أو تعذّر المزوّد.')) + '<br>'
    + esc(t('المواقع متاحة من تبويب «المواقع» وبحثها يعمل محليًّا.')) + '</div>';
}

var SITE_Q = '';

function fieldRecords(){
  var E = (STATE.events || []).slice(0, 40);
  return card('السجلات',
    E.length
      ? '<div class="timeline">' + E.map(function(e){
          return '<div class="tl-item"><div class="tl-t">' + esc(e.what || '') + '</div>'

            + '<div class="tl-s"><span class="num">'
            + esc(typeof e.at === 'string' ? e.at
                  : (e.ts ? fmtTime(e.ts, { hour:'2-digit', minute:'2-digit' }) : '—'))
            + '</span> · ' + esc(e.by || '') + '</div></div>';
        }).join('') + '</div>'
      : '<p class="hint" style="margin:0">' + esc(t('لا سجلاتٍ بعد — تظهر هنا أفعالُك أولًا بأول.')) + '</p>');
}

function fieldTools(){

  var S9 = siteStats(), pend9 = CORE.pending();
  return stats([['المواقع', N(S9.total)], ['تمت الزيارة', N(S9.surveyed), 'acc'], ['التركيب', N(S9.installed), 'ok'],
                ['غير مزامن', N(pend9), pend9 ? 'wrn' : '']])
    + card('التصديرات',
        '<div class="actions">'
        + btn('⬇ إكسل — المواقع','btn-secondary',' data-xls="sites"')
        + (may('exportAll')
            ? btn('🌍 KMZ مفصّل — كل النقاط المخطط تركيبها بكل الفلاتر','btn-primary',' data-kmz="full"')
            + btn('🌍 KMZ — البساتين والتلال لجوجل إيرث','btn-secondary',' data-kmz="main"')
            + btn('🌍 KMZ — إعادة تركيب ٢٠٢٦','btn-secondary',' data-kmz="redo"')
            + btn('🌍 KMZ — بلون الشركة','btn-secondary',' data-kmz="co"')
            : '')
        + btn('ملف للطباعة — تقرير اليوم','btn-secondary',' data-print="1"')
        + btn('\u{1F5FA} GeoJSON — ' + t('المواقع بحالتها'),'btn-secondary',' data-geojson="1"')
        + '</div>')
    + deviceCards()
    + card('المزامنة',
        '<div class="actions">' + btn('مزامنة الآن','btn-primary',' data-pull="1"')

        + '<span class="hint" style="margin:0">'+esc(t('آخر مزامنة'))+' <span class="num">' + esc(agoTxt(STATE.meta.lastSync)) + '</span></span></div>');
}

var SVD_PICK = '';

PV.CHAL_ALIAS = {
  'لا يوجد سطح تثبيت — يحتاج هيكلًا جديدًا': 'لا يوجد سطح تثبيت',
  'لا يوجد سطح تثبيت — يحتاج عمودًا أو هيكلًا جديدًا': 'لا يوجد سطح تثبيت',
  'أخرى — اذكرها في وصف التحدي': 'أخرى'
};
function chalKey(c){
  c = String(c || '').trim();
  if (PV.CHAL_ALIAS[c]) return PV.CHAL_ALIAS[c];
  if (/^لا يوجد سطح تثبيت/.test(c)) return 'لا يوجد سطح تثبيت';
  if (/^أخرى/.test(c)) return 'أخرى';
  return c;
}
function chalKeys(list){
  var out = [], seen = {};
  (Array.isArray(list) ? list : []).forEach(function(c){ if (!c || c === 'لا توجد تحديات') return; var k = chalKey(c); if (!seen[k]){ seen[k] = 1; out.push(k); } });
  return out;
}

PV.SVD_SRC = { field:'عد الميدان', registry:'سجل الهيئة', avg:'متوسط مقدَّر', none:'بلا عدد' };

var SVD_CARDS = [
  { k:'camps',   t:'مجمعات تمت زيارتها',            w:'زارها الميدان وسُجّلت زيارتُها',                    f:function(o){ return o.camp; },
    of:function(){ return (STATE.sites || []).filter(function(x){ return x.type === 'مجمع'; }).length; } },
  { k:'rooms',   t:'غرف — لكل غرفةٍ حساس',   w:'من عد الميدان، وإلا سجل الهيئة، وإلا متوسط البساتين',  f:function(o){ return o.camp && o.rooms > 0; }, sum:true },
  { k:'nocount', t:'مجمعات بلا عد غرف',      w:'عُدَّت بالمتوسط — تُعَد في الزيارة القادمة',         f:function(o){ return o.camp && o.src !== 'field' && o.src !== 'registry'; } },

  { k:'clean',   t:'بلا تحدٍّ — تُسنَد كما هي', w:'لا شيء يمنع التركيب',                               f:function(o){ return svClean(o.r); } },
  { k:'chal',    t:'فيها تحدٍّ أو تحتاج زيارة أخرى', w:'لا تُجدوَل قبل قرارٍ أو تجهيزٍ أو زيارةٍ أخرى',        f:function(o){ return svObstacle(o.r); } },
  { k:'metal',   t:'تحتاج هيكلًا أو عارضة',     w:'حديد يُشترى ويُجهَّز — يُخطَّط له مبكّرًا',          f:function(o){ return o.metal; } },
  { k:'other',   t:'ممرات ونقاط أخرى',        w:'ما ليس مجمعا مما مُسح',                             f:function(o){ return !o.camp; } },

  { k:'sensors', t:'حساسات مطلوبة للبساتين — تقدير', w:'كل مجمعات البساتين: المعدود بعدِّه، وغيرُه بالمتوسط', f:function(o){ return true; }, sum:true, pool:'gardens' }
];

var SVD_MEMO = null;

function mapTopFold(h){
  var items = [], i = 0;
  while (i < h.length){
    if (h.indexOf('<span class="chip-pair"', i) === i){ var d = 0, j = i;
      while (j < h.length){ var o = h.indexOf('<span', j), c = h.indexOf('</span>', j); if (c < 0){ j = h.length; break; }
        if (o > -1 && o < c){ d++; j = o + 5; } else { d--; j = c + 7; if (d === 0) break; } }
      items.push(h.slice(i, j)); i = j;
    } else if (h.indexOf('<button', i) === i){ var e = h.indexOf('</button>', i); e = e < 0 ? h.length : e + 9; items.push(h.slice(i, e)); i = e; }
    else { var n2 = h.indexOf('<', i + 1); if (n2 < 0) n2 = h.length; items.push(h.slice(i, n2)); i = n2; }
  }
  var G = { stage:/data-mode="/, map:/data-sat="|data-m3="/, layers:/data-(brd|iot|live|time|heat|cov|phpin|tent|twin)="/, more:/data-(apick|selmap|comode)="/ };
  var grp = function(x){ for (var k in G) if (G[k].test(x)) return k; return ''; };
  var isOn = function(x){ return /class="map-chip[^"]*\bon\b/.test(x); };
  var open = PV.MTOP || '', seen = {}, out = '';
  var by = { stage:[], map:[], layers:[], more:[] }; items.forEach(function(x){ var g = grp(x); if (g) by[g].push(x); });
  var label = function(g){
    if (g === 'stage'){ var cur = by.stage.filter(isOn)[0] || by.stage[0] || ''; var m = cur.match(/>([^<]*)<\/button>$/); return (m ? m[1] : esc(t('المرحلة'))); }
    var n = by[g].filter(isOn).length;
    return (g === 'map' ? '' + esc(t('الخريطة')) : g === 'layers' ? '' + esc(t('الطبقات')) : '\u22EF ' + esc(t('المزيد'))) + (n ? ' \u00b7 <span class="num">' + nm(n) + '</span>' : '');
  };

  var GT = { stage:['ما تلوّنه الخريطة', 'اختر المرحلة التي تلوّن بها النقاط'], map:['شكل الخريطة', 'قمر صناعي أو تضاريس ثلاثية الأبعاد'],
             layers:['الطبقات', 'معلومات تُعرَض فوق النقاط — شغّل ما تحتاجه'], more:['أدوات العمل', 'الإسناد والتحديد والتلوين بالشركات'] };
  var openG = open === '*' ? '' : open;
  items.forEach(function(x){
    var g = grp(x); if (!g){ out += x; return; }
    if (!seen[g]){ seen[g] = 1; var on = openG === g, n = by[g].filter(isOn).length;
      out += '<button type="button" class="map-chip ds-mgrp' + (on ? ' open' : '') + (n && g !== 'stage' ? ' has' : '') + '" data-mtop="' + (on ? '' : g) + '" aria-expanded="' + (on ? 'true' : 'false') + '">' + label(g) + ' <span class="ds-caret" aria-hidden="true">' + (on ? '\u25B4' : '\u25BE') + '</span></button>';
    }
  });
  if (open === '*'){
    out += '<div class="ds-msheet" role="dialog"><div class="ds-msh-h"><div><b>' + esc(t('كل أدوات الخريطة')) + '</b></div><button type="button" class="ds-msh-x" data-mtop="" aria-label="' + esc(t('إغلاق')) + '">\u2715</button></div>'
      + ['stage', 'map', 'layers', 'more'].filter(function(g){ return by[g].length; }).map(function(g){ return '<div class="ds-msh-g">' + esc(t(GT[g][0])) + '</div><div class="ds-msh-b">' + by[g].join('') + '</div>'; }).join('') + '</div>';
  }
  if (openG && by[openG] && by[openG].length){
    out += '<div class="ds-msheet" role="dialog" aria-label="' + esc(t(GT[openG][0])) + '"><div class="ds-msh-h"><div><b>' + esc(t(GT[openG][0])) + '</b><small>' + esc(t(GT[openG][1])) + '</small></div>'
      + '<button type="button" class="ds-msh-x" data-mtop="" aria-label="' + esc(t('إغلاق')) + '">\u2715</button></div>'
      + '<div class="ds-msh-b">' + by[openG].join('') + '</div></div>';
  }
  return out;
}
