function geoJsonBuild(){
  var viewer = effRole(ROLE) === 'viewer', full = !viewer;
  var feats = [];
  (STATE.sites || []).forEach(function(x){
    if (!(+x.lat) || !(+x.lng)) return;
    var r = STATE.recs[x.id], ins = STATE.inss[x.id], dis = STATE.diss && STATE.diss[x.id], hd = (typeof handOf === 'function') ? handOf(x.id) : null;
    var life = lifeOf(x);
    var p = { id:x.id, name:x.name || '', zone:x.zone || '', type:x.type || '', camera_kind:camKind(x) || null, block:x.sq || '', sign:x.sign || '', company:x.co || '',
              status:life, status_label:(LIFE[life] || LIFE.todo).n,
              surveyed_at: svVisited(r) ? new Date(+r.at).toISOString() : null,
              installed_at: ins && ins.status === 'مُركّب' ? new Date(+ins.at).toISOString() : null,
              handed_at: hd && hd.at ? new Date(+hd.at).toISOString() : null,
              dismantled_at: dis && dis.status === 'تم الفك' ? new Date(+dis.at).toISOString() : null };
    if (full){
      p.surveyed_by = r ? (r.by || '') : '';
      p.challenges = r ? chalKeys(r.chals) : [];
      p.note = r ? String(r.note || '') : '';
    }
    feats.push({ type:'Feature', id:x.id, geometry:{ type:'Point', coordinates:[+x.lng, +x.lat] }, properties:p });
  });
  return { type:'FeatureCollection', name:'contractor-readers-2027', generated_at:new Date().toISOString(), version:appVer(), features:feats };
}

function geoJsonExport(){
  var g = geoJsonBuild();
  var ok = dl(new Blob([JSON.stringify(g)], { type:'application/geo+json' }), 'contractor-readers-' + dayKey() + '.geojson');
  toast(ok ? (nm(g.features.length) + ' ' + t('نقطةً في الملف')) : t('تعذّر التنزيل'));
  return ok;
}

function poiLoad(){
  if (POIL.data || POIL.busy || typeof fetch !== 'function') return;
  POIL.busy = true;
  fetch('layers/poi.json').then(function(r){ return r.ok ? r.json() : null; }).then(function(d){ POIL.busy = false; if (!d) return; POIL.data = d; poiPaint(); }).catch(function(e){ POIL.busy = false; LS_ERR = e; });
}

function iotLoad(){
  if (IOT.data || IOT.busy || typeof fetch !== 'function') return;
  IOT.busy = true;

  var retry = function(){ IOT.busy = false; IOT.tries = (IOT.tries || 0) + 1; if (IOT.tries < 4) setTimeout(iotLoad, 8000); };
  fetch('layers/gardens-sensors.json').then(function(r){ return r.ok ? r.json() : null; }).then(function(d){ if (!d){ retry(); return; } IOT.busy = false; IOT.tries = 0; IOT.data = d; iotPaint(); if (CUR === 'map' || CUR === 'mfu' || (CUR === 'iotdash' && !((iotDashHtml.F || {}).pop))) render(1); }).catch(function(e){ LS_ERR = e; retry(); });
}
