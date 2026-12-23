/* (V39.20) owner: the twin must live, not only record. The Darbeel card system bridge already brings two */
function liveState(){ return liveState.s || (liveState.s = { on:false, at:0 }); }

function liveOf(x){
  if (!x || typeof extLink !== 'function' || typeof EXT !== 'object') return { link:false, on:false, at:0 };
  var o = { link:false, on:false, at:0 };
  try {
    if (EXT.readers || EXT.tentsBy){ var L = extLink(x); if (L && L.reader){ var st = extRdState(L.reader); o.link = true; o.on = !!(st && st.on); o.at = (st && st.ts) || 0; return o; } }
    var Z = STATE.extSnap && STATE.extSnap.sites && STATE.extSnap.sites[x.id];
    if (Z && Z.ts){ o.link = true; o.at = Date.parse(Z.ts) || 0; var ref = (STATE.extSnap.at || Date.now()); o.on = o.at > 0 && ref - o.at <= 15 * 60000; }
  } catch (e){ LS_ERR = e; }
  return o;
}

function liveOcc(x){
  if (!x || x.type !== 'مجمع') return null;
  try {
    if (typeof extLink === 'function' && typeof EXT === 'object' && (EXT.readers || EXT.tentsBy)){
      var L = extLink(x), tn = L && (L.tent || (L.reader ? extTentByCode(L.reader.locationName) : null));
      var ov = tn && EXT.ov && EXT.ov[tn.id] && EXT.ov[tn.id].data, c = ov && ov.occupancyStatus;
      if (c){ var tot = (c.currentlyOccupied || 0) + (c.withoutBracelet || 0) + (c.fromOtherCamps || 0); return { pct:c.totalCapacity ? Math.round(tot / c.totalCapacity * 100) : 0, tot:tot, cap:c.totalCapacity || 0 }; }
    }
    var Z = STATE.extSnap && STATE.extSnap.sites && STATE.extSnap.sites[x.id], C = Z && STATE.extSnap.camps && STATE.extSnap.camps[Z.code];
    if (C){ var tt = (C.w || 0) + (C.wo || 0) + (C.ot || 0); return { pct:C.cap ? Math.round(tt / C.cap * 100) : 0, tot:tt, cap:C.cap || 0 }; }
  } catch (e){ LS_ERR = e; }
  return null;
}

function liveColorOf(x){
  var occ = liveOcc(x);
  if (occ) return occ.pct >= 90 ? '#E05252' : occ.pct >= 60 ? '#F5A623' : '#3ED598';
  var p = liveOf(x);
  return !p.link ? '#5B6570' : p.on ? '#3ED598' : '#E05252';
}

function liveSensor(camp, id){
  var L = STATE.iotLive && STATE.iotLive[camp], r = L && L.s && L.s[id]; if (!r) return null;
  var ref = +L.at || Date.now(); return { on:(+r.at || 0) > 0 && ref - r.at <= 30 * 60000, at:+r.at || 0, v:r.v };
}
function liveCounts(){
  var n = { on:0, off:0, none:0, camps:0 };
  (STATE.sites || []).forEach(function(x){ if (liveOcc(x)){ n.camps++; return; } var p = liveOf(x); if (!p.link) n.none++; else if (p.on) n.on++; else n.off++; });
  return n;
}

function liveTextOf(x){
  var occ = liveOcc(x); if (occ) return t('الإشغال') + ' ' + nm(occ.pct) + '\u066A \u00b7 ' + nm(occ.tot) + ' / ' + nm(occ.cap);
  var p = liveOf(x); if (!p.link) return t('غير مربوطة بنظام البطاقات');
  return (p.on ? '' + t('متصل عند آخر جسر') : '' + t('غير متصل')) + (p.at ? ' \u00b7 ' + t('آخر قراءة') + ' ' + pilotAgo(p.at) : '');
}

function liveKick(){ try { if (typeof pilotKick === 'function') pilotKick(); } catch (e){ LS_ERR = e; } liveState().at = Date.now(); }
