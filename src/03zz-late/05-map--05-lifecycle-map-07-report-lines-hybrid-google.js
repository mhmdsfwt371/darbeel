function fontMime(n){ n = String(n || '').toLowerCase(); return /\.woff2$/.test(n) ? ['font/woff2', 'woff2'] : /\.woff$/.test(n) ? ['font/woff', 'woff'] : /\.ttf$/.test(n) ? ['font/ttf', 'truetype'] : ['font/otf', 'opentype']; }

function fontsLoad(){
  if (CFG.fonts && CFG.fonts.r) return Promise.resolve(CFG.fonts);
  if (!(typeof FB === 'object' && FB.db && FB.db.collection)) return Promise.resolve(null);
  return Promise.race([
    DB.col('settings').doc('fonts').get().then(function(d){ if (d && d.exists){ CFG.fonts = Object.assign({}, d.data()); } return CFG.fonts || null; }),
    new Promise(function(res){ setTimeout(function(){ res(null); }, 3500); })
  ]).catch(function(){ return null; });
}

function fontsFace(F){
  if (!F || !F.r) return '';
  var face = function(b64, name, w){ var m = fontMime(name); return '@font-face{font-family:"Abar Mid";font-weight:' + w + ';src:url(data:' + m[0] + ';base64,' + b64 + ') format("' + m[1] + '")}'; };
  return face(F.r, F.rn, 400) + (F.b ? face(F.b, F.bn, 700) : '');
}

function basemapRemove(){
  return caches.open(PV.BASEMAP_CACHE).then(function(c){ return Promise.all([PV.BASEMAP_FILE].concat(BASEMAP_JS).map(function(u){ return c.delete(u); })); }).then(function(){ BASEMAP.have = false; if (BASEMAP.layer && MAP){ try { MAP.removeLayer(BASEMAP.layer); } catch (e){ LS_ERR = e; } BASEMAP.layer = null; } BASEMAP.arc = null; basemapSwap(); toast(t('أُزيلت خريطة القطاعات من الجهاز')); render(1); });
}

function kmzExport(kind){
  if (kind === 'full') return kmzFull(); var gen = prjGen() ? t(PV.PRJ.name) : '';
  var f = null, title = 'المقاول — قارئات بطاقة الزائر ٢٠٢٧', name = 'darbeel.kmz';
  if (kind === 'main'){
    f = function(x){ return x.zone === 'البساتين' || x.zone === 'التلال'; };
    title = 'المقاول — البساتين والتلال · ٢٠٢٧'; name = 'darbeel-gardens-hills.kmz';
  } else if (kind === 'co'){
    f = function(x){ return !PV.CO_SEL.length || PV.CO_SEL.indexOf(x.co) > -1; };
    title = 'المقاول — بلون الشركة'; name = 'darbeel-companies.kmz';
  } else if (kind === 'redo'){
    f = function(x){ return x.work === 'إعادة تركيب ٢٠٢٦'; };
    title = 'المقاول — إعادة تركيب ٢٠٢٦'; name = 'darbeel-redo-2026.kmz';
  } else if (kind === 'sel'){
    f = function(x){ return PV.SEL_IDS.indexOf(x.id) > -1; };
    title = 'المقاول — المحدَّد'; name = 'darbeel-selected.kmz';
  }
  if (gen){ if (kind === 'main') f = null; title = gen; name = kind === 'sel' ? 'points-selected.kmz' : 'points.kmz'; }
  var b = kmzBuild(f, title);
  if (!b.count){ toast('لا نقاط في هذا التحديد'); return false; }
  var zip = zipStore('doc.kml', new TextEncoder().encode(gen || LANG !== 'ar' ? xKml(b.xml) : b.xml));
  var ok = dl(new Blob([zip], { type:'application/vnd.google-earth.kmz' }), name);
  toast(ok ? (nm(b.count) + ' ' + t('نقطةً في الملف')) : 'تعذّر التنزيل');
  return ok;
}

function impTemplate(kind){
  return xlsxLoad().then(function(ok){
    if (!ok){ toast('تعذّر تحميل محرّك إكسل'); return false; }
    var cols = PV.IMP_COLS[kind] || [];
    var rows = [cols];

    if (kind === 'sites' && STATE.sites.length){
      var x = STATE.sites[0];
      rows.push([x.id, x.zone, x.type, x.sign, x.sq, x.co, x.lat, x.lng]);
    } else if (kind === 'items' && DATA.items.length){
      var i = DATA.items[0];
      rows.push([i[0]==='cor'?'ممر':'مجمع', i[2], itPts(i[1]), itPrep(i[1]), itAsm(i[1]), itPrice(i[1])]);
    } else if (kind === 'ips' && STATE.sites.length){
      rows.push([STATE.sites[0].id, '10.20.30', '.1', '.2', '.3']);
    } else {
      rows.push(cols.map(function(){ return ''; }));
    }
    var wb = XLSX.utils.book_new();
    var ws = XLSX.utils.aoa_to_sheet(rows);
    ws['!cols'] = cols.map(function(c){ return { wch:Math.max(14, c.length + 4) }; });
    XLSX.utils.book_append_sheet(wb, ws, 'القالب');
    XLSX.writeFile(wb, 'قالب-' + kind + '.xlsx');
    return true;
  });
}
