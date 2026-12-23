function cpCan(x){ return !!x && !x.deleted && !x.hidden && may('edit') && nsOffice(); }

function cpNorm(s){ return String(s || '').replace(/[‎‏]/g, '').replace(/\s+/g, ' ').trim().toLowerCase(); }

function cpNextName(name){
  var s = String(name || '').trim(), used = {};
  (STATE.sites || []).forEach(function(x){ if (x && !x.deleted && x.name) used[cpNorm(x.name)] = 1; });
  var m = /^([\s\S]*?)([0-9]+|[٠-٩]+)([^0-9٠-٩]*)$/.exec(s);
  var head = m ? m[1] : s + ' - ', dg = m ? m[2] : '1', tail = m ? m[3] : '';
  var ar = /[٠-٩]/.test(dg), w = dg.length;
  var n = +dg.replace(/[٠-٩]/g, function(c){ return String(c.charCodeAt(0) - 0x660); });
  for (var i = 0; i < 5000; i++){
    n++; var ds = String(n); while (ds.length < w) ds = '0' + ds;
    if (ar) ds = ds.replace(/[0-9]/g, function(c){ return String.fromCharCode(0x660 + (+c)); });
    if (!used[cpNorm(head + ds + tail)]) return head + ds + tail;
  }
  return s + ' (2)';
}

function cpStart(id){
  var x = siteFind(id);
  if (!cpCan(x)){ toast(t('نسخ النقاط للمكتب')); return; }
  if (typeof PIN_ON !== 'undefined') PIN_ON = false;
  MOVE_ID = '';
  PV.CP = { src:id, n:0, ids:[], at:null, nm:'', near:null, lg:null };
  POP_OPEN = false; drawFlag();
  toast(t('اضغط على الخريطة حيث تريد النسخة'));
  render(1);
}

function cpGhost(at){
  var C = PV.CP; if (!C) return;
  try { if (C.lg) C.lg.clearLayers(); } catch (e){ LS_ERR = e; }
  if (!at || typeof L === 'undefined' || typeof MAP === 'undefined' || !MAP) return;
  try {
    if (!C.lg) C.lg = L.layerGroup().addTo(MAP);
    L.circleMarker([at.lat, at.lng], { renderer:MAP_CV, interactive:false, radius:9, color:'#F59E0B', weight:3, fillColor:'#F59E0B', fillOpacity:0.35 }).addTo(C.lg);
  } catch (e2){ LS_ERR = e2; }
}

function cpPlace(lat, lng){
  var C = PV.CP; if (!C || !C.src) return;
  var x = siteFind(C.src); if (!x){ cpEnd(); return; }
  C.at = { lat:+(+lat).toFixed(7), lng:+(+lng).toFixed(7) };
  C.nm = cpNextName(C.last || x.name || x.id);
  C.near = typeof nsDupNear === 'function' ? nsDupNear(C.at.lat, C.at.lng, x.type) : null;
  cpGhost(C.at);
  render(1);
  setTimeout(function(){ var el = document.getElementById('cpName'); if (el){ try { el.focus(); el.select(); } catch (e){ LS_ERR = e; } } }, 30);
}

function cpCancelAt(){ var C = PV.CP; if (!C) return; C.at = null; C.near = null; cpGhost(null); render(1); }

function cpSave(){
  var C = PV.CP; if (!C || !C.src || !C.at) return;
  var x = siteFind(C.src); if (!x){ cpEnd(); return; }
  var el = document.getElementById('cpName'), name = String(el ? el.value : C.nm).replace(/\s+/g, ' ').trim();
  if (!name){ toast(t('اكتب اسم النقطة الجديدة')); return; }
  var taken = (STATE.sites || []).filter(function(y){ return y && !y.deleted && cpNorm(y.name) === cpNorm(name); })[0];
  if (taken){ toast(t('الاسم مستخدم لنقطة أخرى') + ': ' + (taken.id || '')); return; }
  var id = nsNextId(zoneCode(x.zone), typeCode(x.type));
  var site = cpSiteOf(x, id, name, C.at);
  STATE.sites.push(site); SITE_IX = null; SITE_TOK = null;
  CORE.set('newsites', id, site);

  var rc = cpRecOf(x, id); if (rc) CORE.set('recs', id, rc);
  var np = cpPhotos(x.id, id);
  if (typeof stepDone === 'function') stepDone('newsite', id, 'أضافها المكتب — تُجدوَل زيارتُها', 0);
  logEvent('نسخة نقطة — ' + id + ' · ' + name + ' · ' + t('من') + ' ' + x.id + (rc ? ' · ' + t('بالمسح') : '') + (np ? ' · ' + np + ' ' + t('صورة') : ''), id);
  statBump();
  C.n++; C.ids.push(id); C.last = name; C.at = null; C.near = null; cpGhost(null);
  toast(t('أُضيفت النسخة') + ' ' + nm(C.n) + ' · ' + name);
  if (typeof mapPaint === 'function'){ try { mapPaint(true); } catch (e){ LS_ERR = e; } }
  render(1);
}

function cpEnd(){
  var C = PV.CP; if (!C) return;
  cpGhost(null);
  try { if (C.lg && typeof MAP !== 'undefined' && MAP) MAP.removeLayer(C.lg); } catch (e){ LS_ERR = e; }
  var x = siteFind(C.src) || {};
  if (C.n){
    notifPush('موقع جديد', t('أُضيفت نسخ من النقطة') + ' ' + (x.name || C.src) + ' (' + nm(C.n) + ')' + (STATE.meta.name ? ' — ' + STATE.meta.name : ''), { site:C.ids[0], lv:'عادي' });
    toast(t('انتهى النسخ') + ' · ' + nm(C.n));
  }
  PV.CP = null; drawFlag(); render(1);
}

function cpBarHtml(){
  var C = PV.CP; if (!C || !C.src) return '';
  var x = siteFind(C.src) || {};
  var head = '<div class="wt-row" style="justify-content:space-between;margin:0">'
    + '<b>⧉ ' + esc(t('نسخ')) + ' ' + bdi(x.name || C.src) + (C.n ? ' · ' + esc(t('أُضيفت')) + ' ' + nm(C.n) : '') + '</b>'
    + btn('✔ ' + t('إنهاء'), 'btn-secondary btn-sm', ' data-cpend="1"') + '</div>';
  if (!C.at) return '<div class="map-route-box" id="cpBar">' + head
    + '<p class="hint" style="margin:6px 0 0">' + esc(t('اضغط على الخريطة حيث تريد النسخة. تأخذ النسخة بيانات النقطة وبيانات المسح والصور، ويتغير الاسم والمكان فقط، ثم تعدل فيها كأي نقطة.')) + '</p></div>';
  return '<div class="map-route-box" id="cpBar">' + head
    + '<div class="field" style="margin:8px 0 0"><label for="cpName">' + esc(t('اسم النقطة الجديدة')) + '</label>'
    + '<input id="cpName" dir="auto" autocomplete="off" value="' + esc(C.nm) + '"></div>'
    + (C.near ? '<p class="hint" id="cpNear" style="margin:4px 0 0;color:var(--wrn,#F59E0B)">⚠ ' + esc(t('بجوارها نقطة مسجلة')) + ': '
        + bdi(C.near.x.name || C.near.x.id) + ' (' + nm(Math.round(C.near.d)) + ' ' + esc(t('م')) + ')</p>' : '')
    + '<div class="actions" style="margin:8px 0 0">' + btn('➕ ' + t('أضف النسخة'), 'btn-primary btn-sm', ' data-cpsave="1"')
    + btn(t('إلغاء'), 'btn-quiet btn-sm', ' data-cpx="1"') + '</div></div>';
}

PV.CP_SKIP = { id:1, name:1, lat:1, lng:1, ex47:1, net:1, ipCam:1, ipRdr:1, ipRtr:1, pilot:1, pilotBy:1, pilotAt:1, hidden:1, deleted:1,
  hidBy:1, hidAt:1, delBy:1, delAt:1, dupOf:1, nearOf:1, replOf:1, copyOf:1, movedFrom:1, movedAt:1, movedBy:1, _tax:1, _taxV:1, _taxC:1, _by:1, _at:1 };
function cpSiteOf(x, id, name, at){
  var o = {}; Object.keys(x || {}).forEach(function(k){ if (!PV.CP_SKIP[k] && typeof x[k] !== 'function') o[k] = x[k]; });
  return Object.assign(o, {
    id:id, name:name, lat:at.lat, lng:at.lng,
    work:(x.work && x.work !== 'إعادة تركيب ٢٠٢٦') ? x.work : 'موقع جديد',
    chals:(x.chals || []).slice(), region:x.region || ('منطقة ' + x.zone), fstat:'لم يبدأ',
    isNew:true, approved:false, by:STATE.meta.name || '', at:Date.now(), origin:'office',
    copyOf:x.id, note:(x.note ? x.note + ' — ' : '') + t('نسخة من') + ' ' + (x.name || x.id)
  });
}

function cpRecOf(x, id){
  var r = (STATE.recs || {})[x.id]; if (!r || r.deleted) return null;
  var c = JSON.parse(JSON.stringify(r));
  ['ctype', 'tbar'].forEach(function(k){ var cs = typeof ctSrc === 'function' ? ctSrc(r, k) : null; if (cs && cs.by){ c[k + 'By'] = cs.by; c[k + 'At'] = cs.at || 0; } });
  delete c.edits; delete c._by; delete c._at;
  return Object.assign(c, { id:id, by:STATE.meta.name || '', at:Date.now(), copyOf:x.id });
}

function cpPhotos(from, to){
  var n = 0; if (typeof photosOf !== 'function') return 0;
  photosOf(from).forEach(function(p){
    var ph = p[1] || {}; if (ph.del) return;
    var seq = typeof photoNext === 'function' ? photoNext(to) : n + 1, key = to + '-' + seq;
    var np = Object.assign({}, ph, { site:to, seq:seq, copyOf:p[0], copyBy:STATE.meta.name || '', copyAt:Date.now() }); delete np.data; delete np._by; delete np._at;
    STATE.photos = STATE.photos || {}; STATE.photos[key] = np; CORE.set('photos', key, np); n++;
  });
  if (n && typeof phTouch === 'function') phTouch();
  return n;
}
