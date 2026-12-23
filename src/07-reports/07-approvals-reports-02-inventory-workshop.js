/* Inventory, purchases and catalogue from movements, workshop requests (CR/AR/IR), request log and the single item key. */
function regSet(id, patch){
  if (!may('approve')){ toast(t('تعديل الإسناد للمهندس وحده')); return; }
  var x = STATE.tasks[id];
  if (!x){ toast(t('لا إسناد بهذا المعرّف')); return; }
  if (x.status === 'معتمد'){ toast(t('إسناد منجَز لا يُعدَّل')); return; }
  var wasTo = x.to || '', wasWhen = x.when || '';
  Object.keys(patch).forEach(function(k){ x[k] = patch[k]; });
  CORE.set('tasks', id, x);
  logEvent('تعديل إسناد — ' + (x.no || id) + ' \u00b7 ' + wasTo + ' ' + wasWhen
           + ' \u2192 ' + (x.to || '') + ' ' + (x.when || ''));
  if (patch.to && patch.to !== wasTo)
    notifPush('إسناد', (x.no || '') + ' \u00b7 ' + x.site, { to:patch.to, site:x.site, lv:'عادي' });
  statBump();
}
function regDel(id){
  if (!may('approve')){ toast(t('حذف الإسناد للمهندس وحده')); return; }
  var x = STATE.tasks[id];
  if (!x) return;
  if (x.status === 'معتمد'){ toast(t('إسناد منجَز لا يُحذَف — نقاط صاحبه بُنيت عليه')); return; }
  if (x.kind === 'visit' && svDone(STATE.recs[x.site])){
    toast(t('زِيرت النقطة فعلًا — اعتمد الزيارة أو ردّها بدل الحذف')); return;
  }
  delete STATE.tasks[id]; if (typeof TK_IX !== 'undefined') TK_IX = null;
  CORE.rm('tasks', id);
  logEvent('حذف إسناد — ' + (x.no || id) + ' \u00b7 ' + x.site);
  toast(t('حُذف الإسناد'));
  statBump(); render(1);
}
function workReqList(){
  return Object.keys(STATE.workReqs || {}).map(function(k){ return STATE.workReqs[k]; })
    .sort(function(a,b){ return (b.at || 0) - (a.at || 0); });
}

function workReqAdd(kind, item, qty, to){
  if (!may('edit')){ toast(t('طلب الورشة يحتاج صلاحية تعديل')); return; }
  var q = cfgN(qty);
  if (!item){ toast(t('اختر صنفًا')); return; }
  if (!q){ toast(t('اكتب كميةً غير صفر')); return; }
  if (kind === 'issue' && !to){ toast(t('اختر من يُصرَف له')); return; }
  var id = 'wr' + Date.now().toString(36) + Math.random().toString(36).slice(2,5);
  var rec = { id:id, no:reqNext(kind, 'workReqs', id), kind:kind, item:item, qty:q, qtyDone:0,
              to:to || '', status:'مطلوب', by:STATE.meta.name || '', at:Date.now() };
  STATE.workReqs = STATE.workReqs || {};
  STATE.workReqs[id] = rec;
  CORE.set('workReqs', id, rec);
  logEvent({ prep:'طلب تهيئة — ', asm:'طلب تجميع — ', issue:'طلب صرف — ' }[kind] + rec.no + ' \u00b7 '
           + itemName(item) + ' \u00d7' + nm(q) + (to ? ' \u2190 ' + to : ''));
  if (to) notifPush('طلب صرف', rec.no + ' \u00b7 ' + itemName(item) + ' \u00d7' + nm(q), { to:to, lv:'عادي' });
  toast(rec.no + ' \u00b7 ' + t('أُنشئ الطلب'));
  statBump();
  render(1);
}
function workReqComplete(id, qtyDone){
  if (!may('edit')){ toast(t('تنفيذ طلب الورشة يحتاج صلاحية تعديل')); return; }
  var r = STATE.workReqs && STATE.workReqs[id];
  if (!r){ toast(t('لا طلب بهذا المعرّف')); return; }
  var q = cfgN(qtyDone);
  if (!q){ toast(t('اكتب الكمية المُنفَّذة')); return; }
  var remain = r.qty - cfgN(r.qtyDone);
  if (q > remain){ toast(t('المتبقّي من الطلب') + ': ' + nm(remain)); return; }
  r.qtyDone = cfgN(r.qtyDone) + q;
  r.status = r.qtyDone >= r.qty ? 'تم' : 'قيد التنفيذ';
  r.doneBy = STATE.meta.name || '';
  r.doneAt = Date.now();
  CORE.set('workReqs', id, r);

  var mvKind = { prep:'تهيئة', asm:'تجميع', issue:'صرف' }[r.kind] || 'تهيئة';
  var mv = { id:uid36(), at:Date.now(), kind:mvKind, item:r.item, qty:q,
             by: r.kind === 'issue' ? (r.to || r.doneBy) : r.doneBy, req:r.no };
  STATE.moves = STATE.moves || [];
  STATE.moves.push(mv);
  CORE.dirty('moves', mv.id, mv);
  logEvent({ prep:'تنفيذ تهيئة — ', asm:'تنفيذ تجميع — ', issue:'تنفيذ صرف — ' }[r.kind] + r.no
           + ' \u00b7 ' + nm(q) + (r.kind === 'issue' && r.to ? ' \u2190 ' + r.to : ''));
  toast(r.no + ' \u00b7 ' + (r.status === 'تم' ? t('اكتمل الطلب') : t('تحديث مُسجَّل')));
  statBump();
  render(1);
}

function workReqEdit(id, item, qty){
  if (!may('edit')){ toast(t('تعديل طلب الورشة يحتاج صلاحية تعديل')); return; }
  var r = STATE.workReqs && STATE.workReqs[id];
  if (!r){ toast(t('لا طلب بهذا المعرّف')); return; }
  if (r.status === 'تم'){ toast(t('طلب اكتمل لا يُعدَّل')); return; }
  var q = cfgN(qty), done = cfgN(r.qtyDone);
  if (!q){ toast(t('اكتب كميةً غير صفر')); return; }
  if (q < done){ toast(t('نُفِّذ منه') + ' ' + nm(done) + ' — ' + t('لا تُنقَص الكمية دونه')); return; }
  if (item && item !== r.item && done){ toast(t('نُفِّذ جزء منه — لا يُبدَّل صنفُه')); return; }
  var was = itemName(r.item) + ' \u00d7' + nm(r.qty);
  if (item) r.item = item;
  r.qty = q;
  r.status = done >= q ? 'تم' : (done ? 'قيد التنفيذ' : 'مطلوب');
  r.editBy = STATE.meta.name || '';
  r.editAt = Date.now();
  CORE.set('workReqs', id, r);
  logEvent('تعديل طلب ورشة — ' + r.no + ' \u00b7 ' + was + ' \u2192 ' + itemName(r.item) + ' \u00d7' + nm(r.qty));
  toast(r.no + ' \u00b7 ' + t('عُدِّل الطلب'));
  statBump(); render(1);
}
function workReqCancel(id){
  if (!may('edit')){ toast(t('إلغاء طلب الورشة يحتاج صلاحية تعديل')); return; }
  var r = STATE.workReqs && STATE.workReqs[id];
  if (!r) return;
  if (r.qtyDone){ toast(t('طلب نُفِّذ جزء منه لا يُلغى — أكمله أو اتركه')); return; }
  delete STATE.workReqs[id];
  CORE.dirty('workReqs', id, null);
  logEvent('إلغاء طلب ورشة — ' + r.no);
  toast(t('أُلغي الطلب'));
  statBump();
  render(1);
}

function itemZone(code){
  if (!may('settings')){ toast(t('الكتالوج للمهندس وحده')); return; }
  var x = itemsList().filter(function(i){ return i.code === code; })[0];
  if (!x) return;
  x.z = x.z === 'cor' ? 'camp' : 'cor';
  itemSave();
  logEvent('نقل صنف — ' + x.name + ' → ' + (x.z === 'cor' ? 'ممر' : 'مجمع'));
  toast(t('نُقل إلى') + ' ' + t(x.z === 'cor' ? 'الممر' : 'المجمع'));
  render(1);
}
function itemDel(code){
  if (!may('settings')){ toast(t('الكتالوج للمهندس وحده')); return; }
  var L = itemsList(), i = -1;
  L.forEach(function(x, k){ if (x.code === code) i = k; });
  if (i < 0) return;

  var u = 0;
  Object.keys(STATE.inss || {}).forEach(function(id){
    var r = STATE.inss[id];
    if (r && r.parts && r.parts[code]) u++;
  });
  if (u){ toast(t('مستعمل في') + ' ' + nm(u) + ' ' + t('تركيبًا — لا يُحذَف')); return; }

  var inReq = workReqList().filter(function(r){ return r.item === code && r.status !== 'تم'; }).length;
  var inSol = 0;
  Object.keys(STATE.inss || {}).forEach(function(id){
    var so = STATE.inss[id] && STATE.inss[id].solution;
    if (so && so.items && so.items[code]) inSol++;
  });
  if (inReq || inSol){
    toast(t('مستعمل في') + ' ' + nm(inReq) + ' ' + t('طلب ورشةٍ و') + nm(inSol) + ' ' + t('حلًّا — لا يُحذَف'));
    return;
  }
  var nm2 = L[i].name;
  L.splice(i, 1);
  itemSave();
  logEvent('حذف صنف — ' + nm2);
  toast(t('حُذف'));
  render(1);
}

function stageOut(path, code){
  if (!may('settings')){ toast(t('الكتالوج للمهندس وحده')); return; }
  cfgSet(path, code, 0);
  logEvent('إخراج من المرحلة — ' + itemName(code) + ' · ' + path);
  toast(t('أُخرِج من المرحلة'));
  render(1);
}

function stageAdd(path){
  if (!may('settings')){ toast(t('الكتالوج للمهندس وحده')); return; }
  var g = function(id){ var e = document.getElementById(id); return e ? String(e.value || '').trim() : ''; };
  var name = g('itN');
  if (!name){ toast(t('اكتب اسم القطعة')); return; }
  if (itemsList().some(function(i){ return i.name === name; })){ toast(t('موجود بالفعل')); return; }
  var code = 'it' + Date.now().toString(36);
  itemsList().push({ z:g('itZ') || 'camp', code:code, name:name, pts:0, price:0, prep:0, asm:0 });
  itemSave();
  cfgSet(path, code, +g('itS') || 0);
  logEvent('صنف جديد — ' + name + ' · ' + path);
  toast(t('أُضيف الصنف'));
  render(1);
}

function itemAdd(){
  if (!may('settings')){ toast(t('الكتالوج للمهندس وحده')); return; }
  var g = function(id){ var el = document.getElementById(id); return el ? String(el.value || '').trim() : ''; };
  var name = g('itN');
  if (!name){ toast(t('اكتب اسم القطعة')); return; }
  if (itemsList().some(function(i){ return i.name === name; })){ toast(t('موجود بالفعل')); return; }
  var code = 'it' + Date.now().toString(36);
  itemsList().push({ z:g('itZ') || 'camp', code:code, name:name,
                     pts:+g('itP') || 0, price:+g('itR') || 0, prep:0, asm:0 });
  itemSave();
  cfgSet('itPts', code, +g('itP') || 0);
  cfgSet('itPrice', code, +g('itR') || 0);
  logEvent('صنف جديد — ' + name);
  toast(t('أُضيف الصنف'));
  render(1);
}

PV.MOVE_KINDS = ['توريد','صرف','استهلاك','إرجاع','شطب'];

function moveAdd(){
  if (!may('inventory')){ toast(t('المخزون للمهندس وحده')); return; }
  var g = function(id){ var el = document.getElementById(id); return el ? String(el.value || '').trim() : ''; };
  var kind = g('mvKind'), item = g('mvItem'), qty = +g('mvQty') || 0;
  if (!kind || PV.MOVE_KINDS.indexOf(kind) < 0){ toast(t('اختر نوع الحركة')); return; }
  if (!item){ toast(t('اختر الصنف')); return; }
  if (qty <= 0){ toast(t('الكمية أكبر من صفر')); return; }

  var b = stockBalance().filter(function(x){ return x.key === itemKey(item); })[0]
       || { store:0, custody:0 };
  if (kind === 'صرف' && qty > b.store){
    toast(t('المتاح في المخزن') + ': ' + nm(b.store)); return; }
  if (['استهلاك','إرجاع','شطب'].indexOf(kind) > -1 && qty > b.custody){
    toast(t('المتاح في العُهدة') + ': ' + nm(b.custody)); return; }

  var id = uid36();
  var mv = { id:id, kind:kind, item:item, qty:qty,
             by:g('mvBy'), site:g('mvSite'), note:g('mvNote'),
             at:Date.now(), user:STATE.meta.name || '' };
  STATE.moves = STATE.moves || [];
  STATE.moves.push(mv);
  CORE.dirty('moves', id, mv);
  logEvent('حركة مخزون — ' + kind + ' · ' + item + ' × ' + nm(qty));
  toast(t('سُجّلت الحركة'));
  render(1);
}
