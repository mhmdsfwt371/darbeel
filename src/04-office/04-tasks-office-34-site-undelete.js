PV.UNDEL_OPEN = false;

function undelList(){
  var ov = STATE.siteOv || {}, ns = STATE.newsites || {}, L = [];
  Object.keys(ov).forEach(function(id){
    var o = ov[id], v = ns[id]; if (!o || !o.deleted || !v || !(+(o.lat || v.lat)) || siteFind(id)) return;
    L.push({ id:id, name:v.name || '', type:v.type || '', zone:v.zone || '', by:o.delBy || '', at:+o.delAt || 0 });
  });
  return L.sort(function(a, b){ return b.at - a.at || String(a.id).localeCompare(String(b.id)); });
}
function undelSite(id){
  if (rankOf(effRole(ROLE)) < rankOf('admin')){ toast(t('استرجاع المحذوف نهائيا لإدارة المشروع')); return false; }
  if (PV.VIEW_AS){ toast(t('وضع العرض — لا شيء يُحفَظ')); return false; }
  var v = (STATE.newsites || {})[id], o = (STATE.siteOv || {})[id] || {};
  if (!v || siteFind(id)) return false;
  var who = STATE.meta.name || '', now = Date.now(), back = { deleted:false, hidden:false, undelBy:who, undelAt:now };
  var doc = Object.assign({}, v, back); delete doc._tax; delete doc._taxV; delete doc._taxC;
  STATE.newsites[id] = doc; CORE.set('newsites', id, doc);
  siteOvSet(id, { deleted:false, hidden:false, delBy:'', delAt:0, hidBy:'', hidAt:0, undelBy:who, undelAt:now, wasDel:{ by:o.delBy || '', at:o.delAt || 0 } });

  var x = Object.assign({}, doc, STATE.siteOv[id] || {}, { deleted:false, hidden:false });
  STATE.sites.push(x); SITE_IX = null; SITE_TOK = null; if (typeof siteKey === 'function') siteKey.u = null;
  logEvent('استرجاع نقطةٍ محذوفةٍ نهائيًّا — ' + id + ' · ' + (x.name || '') + ' · ' + t('حذفها') + ' ' + (o.delBy || '') + ' ' + (o.delAt ? fmtDT(o.delAt) : ''), id);
  statBump(); return true;
}
function undelCard(){
  if (rankOf(effRole(ROLE)) < rankOf('admin')) return '';
  var L = undelList(); if (!L.length) return '';
  var head = '<div class="actions" style="margin:0 0 8px">' + btn((PV.UNDEL_OPEN ? '\u25B2 ' : '\u25BC ') + t('اعرض'), 'btn-secondary btn-sm', ' data-undelopen="1"') + '</div>';
  return cardFlush(t('نقاط محذوفة نهائيا') + ' — ' + nm(L.length),
    '<p class="hint" style="margin:0 0 8px">' + esc(t('تعود النقطة باسمها ومكانها ونوعها وتصنيفها. ما كان لها من مسح أو تركيب حذف معها ولا يعود.')) + '</p>' + head
    + (PV.UNDEL_OPEN ? table(['النقطة', 'الاسم', 'النوع', 'حذفها', 'متى', 'إجراء'], L.slice(0, 200).map(function(r){
        return ['<span class="num">' + esc(r.id) + '</span>', bdi(r.name), esc(t(r.type)), esc(dispName(r.by) || '—'), '<span class="num">' + esc(r.at ? fmtDT(r.at) : '—') + '</span>',
                btn('\u21A9 ' + t('استرجاع'), 'btn-secondary btn-sm', ' data-undel="' + esc(r.id) + '"')]; })) : ''));
}
