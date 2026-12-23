function stepDone(kind, siteId, detail, pts){
  var K = PV.STEP_KINDS[kind] || { n:kind, i:'', code:'' };
  var who = STATE.meta.name || '';
  var rec = { at:Date.now(), kind:kind, site:siteId || '', by:who,
              detail:String(detail || ''), pts:cfgN(pts) || 0 };
  STATE.steps = STATE.steps || [];
  rec.id = uid36();
  STATE.steps.unshift(rec);
  if (STATE.steps.length > 300) STATE.steps.length = 300;

  CORE.set('steps', rec.id, rec);
  CORE.saveSoon();

  notifPush('تم', K.i + ' ' + t(K.n) + (siteId ? ' \u00b7 ' + siteId : '')
            + (detail ? ' \u00b7 ' + detail : '')
            + (rec.pts ? ' \u00b7 ' + nm(rec.pts) + ' ' + t('نقطة') : ''),

            { site:siteId || '', lv:'عادي' });
  return rec;
}

function svClashAhead(id){
  var cur = STATE.recs[id];
  if (!cur || !cur._by || cur._by === STATE.meta.uid) return null;
  if (!FORM.openedAt || !(+cur._at > FORM.openedAt)) return null;
  return { by:(typeof dispName === 'function' && dispName(cur._byName || cur._by)) || cur._by, at:+cur._at };
}
