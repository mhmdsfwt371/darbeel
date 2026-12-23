function trialOf(id){ return trialRows().filter(function(x){ return String(x.id) === String(id); })[0] || null; }

function trialSiteNorm(x){ return (typeof arNorm === 'function' ? arNorm(x) : String(x || '')).replace(/\s+/g, ' ').trim(); }

function trialForSite(id){
  var R = trialRows(), x = siteFind(id); var linked = R.filter(function(r){ return r.site === id; })[0]; if (linked) return { row:linked, how:'linked' };
  if (!x) return null; var nmS = trialSiteNorm(x.name || ''), idS = String(id).toLowerCase();
  var m = R.filter(function(r){ if (r.site) return false; var hay = trialSiteNorm((r.n || '') + ' ' + (r.where || '')); return (nmS && nmS.length >= 3 && hay.indexOf(nmS) > -1) || hay.toLowerCase().indexOf(idS) > -1; })[0];
  return m ? { row:m, how:'matched' } : null;
}

function trialLinkExisting(){
  if (!trialMay() || trialLinkExisting.done) return; trialLinkExisting.done = true; var ch = 0;
  (STATE.sites || []).forEach(function(x){ if (!x.pilot) return; var f = trialForSite(x.id); if (f && f.how === 'matched'){ f.row.site = x.id; if (!f.row.where) f.row.where = x.name || x.id; ch++; } });
  if (ch){ trialSave(); logEvent('رُبطت ' + ch + ' نقطة تجربةٍ بسطورها في «التجارب»'); }
}

function trialPick(id, key, val){
  if (!trialMay()) return;
  var r = trialOf(id); if (!r || (key !== 'zone' && key !== 'type')) return;
  r[key] = String(val || '');
  if (key === 'zone' && r.type && trialTypes(r.zone).indexOf(r.type) < 0) r.type = '';
  if (trialSave()) render(1);
}

PV.BUY_PH = null;

function buyPhPrevHtml(){ return PV.BUY_PH ? '\u2713 ' + esc(t('اختيرت صورة الفاتورة')) + ' \u00b7 ' + nm(Math.round((PV.BUY_PH.size || String(PV.BUY_PH.data || '').length * 0.75) / 1024)) + ' ' + esc(t('كيلو')) + ' <button type="button" class="btn btn-quiet btn-sm" data-buyphx="1" style="color:#E05252">' + esc(t('احذفها')) + '</button>' : esc(t('اختيارية — تُرفع مع حفظ الشراء')); }
