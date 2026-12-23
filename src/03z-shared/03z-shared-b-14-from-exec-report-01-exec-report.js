function execOvSeed(){
  if (CFG.execOvSeeded || typeof may !== 'function' || !may('settings') || (typeof PV.CFG_PULLED !== 'undefined' && !PV.CFG_PULLED)) return 0;
  CFG.execOv = CFG.execOv || {}; var n = 0;
  Object.keys(PV.EXEC_OV).forEach(function(id){ if (!CFG.execOv[id]){ CFG.execOv[id] = { s:PV.EXEC_OV[id], by:'قرار المالك — الملف ٣', at:Date.now() }; n++; } });
  CFG.execOvSeeded = Date.now(); cfgPushSoon('execOv'); cfgPushSoon('execOvSeeded'); CFG_VER = (typeof CFG_VER === 'number' ? CFG_VER : 0) + 1;
  if (n) logEvent('نُقلت ' + n + ' من قرارات التقرير التنفيذي إلى السحابة'); return n;
}

function execOvSet(id, st){
  if (!may('settings')){ toast(t('تصنيف التقرير للمهندس وحدَه')); return false; }
  CFG.execOv = CFG.execOv || {}; CFG.execOv[id] = st && EXEC_L[st] ? { s:st, by:(STATE.meta && STATE.meta.name) || '', at:Date.now() } : null;
  cfgPushSoon('execOv'); CFG_VER = (typeof CFG_VER === 'number' ? CFG_VER : 0) + 1; statBump(); return true;
}
