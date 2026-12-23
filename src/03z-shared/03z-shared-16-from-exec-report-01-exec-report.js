var EXEC_L = {
  READY:['لا توجد تحديات — جاهزة للتركيب', 'إدراج النقاط في جدول التركيب'],
  READY_COORD:['لا توجد تحديات — جاهزة للتركيب', 'التنسيق مع الجهة المسئولة '],
  READY_OP:['لا توجد تحديات تشغيليه حتى الان — جاهزة للتشغيل', 'إدراج النقاط في جدول التركيب'],
  TECH:['يحتاج الى زيارة تقنية', 'معدة للعمل على تشغيل الكاميرات'],
  MOUNT:['لا يوجد سطح تثبيت — يحتاج هيكلًا أو عمودًا', 'تصنيع وتوريد هياكل أو أعمدة تثبيت وتركيبها في النقاط'],
  MOUNT_SH:['لا يوجد سطح تثبيت — يحتاج هيكلًا أو عمودًا', 'تصنيع وتوريد هياكل أو عمل مظلات وتركيبها في النقاط'],
  MOUNT_E:['لا يوجد سطح تثبيت — يحتاج هيكلًا أو عمودًا + الكهرباء', 'تصنيع وتوريد هياكل أو أعمدة تثبيت وتركيبها في النقاط'],
  ELEC:['يوجد تحدى وهو الكهرباء', 'مناقشة كيفية التوصيل في النخيل مع الجهة المختصة'],
  PERMIT:['يحتاج تصريح دخول', 'التنسيق مع الجهة المسئولة '],
  LOC:['الموقع الموجود غير صحيح', 'نحتاج دعم في تحديد الموقع'],
  BLOCK:['عائق في الموقع أو منظومة قائمة لجهة أخرى', 'التنسيق مع الجهة المالكة لمعالجة العائق أو اعتماد موقع بديل، والتنسيق مع المنظومة القائمة'],
  SCOPE:['التأكيد على ما إذا كانت ضمن نطاق العمل ', ''],
  SP_GARDENS:['دراسة عدد الفعلي للكاميرات المراد تغطيتها', 'معرفة العدد الفعلي+الية التشغيل '],
  SP_HILLS:['دراسة عدد الفعلي للكاميرات المراد تغطيتها', 'مناقشة العدد الفعلي+الية التشغيل '],
  WAIT_SINDYAN:['في انتظار تحديد مسارات المؤدية لجبل السنديان ', ''],
  WAIT_SARW:['في انتظار تحديد مسارات المؤدية لمبنى السرو  ', ''],
  WAIT_TRAIN:['في انتظار تحديد مسارات المستخدمة لتوجيه القطار ', ''],
  HILLS_BTH:['اعتماد نقاط الممرات، لضمان عدم تكرار نقاط التغطية', ''],
  INSTALLED:['تم التركيب', 'تم التركيب واعتماده']
};

PV.EXEC_ORDER_L = ['PERMIT', 'LOC', 'BLOCK', 'TECH', 'ELEC', 'MOUNT', 'MOUNT_SH', 'MOUNT_E', 'SCOPE', 'WAIT_SINDYAN', 'WAIT_SARW', 'WAIT_TRAIN', 'HILLS_BTH', 'SP_GARDENS', 'SP_HILLS', 'READY', 'READY_COORD', 'READY_OP', 'INSTALLED'];

PV.EXEC_PICK = ['READY', 'MOUNT', 'MOUNT_E', 'TECH', 'BLOCK', 'LOC', 'PERMIT', 'ELEC'];

function execOvOf(id){ var c = (CFG.execOv || {})[id]; if (c && c.s && EXEC_L[c.s]) return c.s; return CFG.execOvSeeded ? '' : (PV.EXEC_OV[id] || ''); }

function execAutoOf(x){ return execStatus(STATE.recs[x.id], execPolicy(execT1(x), execT2(x) || '', execT3(x), execT4(x)), x, true); }

function execLabelOf(st){ return String((EXEC_L[st] || [''])[0]).split(' — ')[0].trim(); }

PV.EXEC_MEMO = { v:'', m:null };

function execStatusMemo(x){ var v = (typeof STAT_VER !== 'undefined' ? STAT_VER : 0) + ':' + (typeof CFG_VER !== 'undefined' ? CFG_VER : 0); if (PV.EXEC_MEMO.v !== v){ PV.EXEC_MEMO.v = v; PV.EXEC_MEMO.m = {}; } var m = PV.EXEC_MEMO.m; if (m[x.id] === undefined){ m[x.id] = execStatus(STATE.recs[x.id], execPolicy(execT1(x), execT2(x) || '', execT3(x), execT4(x)), x); } return m[x.id]; }

function ccGroupsOfSite(x){ var g = typeof mtGrpOf === 'function' ? mtGrpOf(x.id) : ''; return g ? [g] : []; }

function execOvRow(s){
  if (!may('settings') || !s) return '';
  var r = STATE.recs[s.id], cur = execOvOf(s.id), auto = execAutoOf(s), ins = typeof insDone === 'function' && insDone(s.id);
  var sel = '<select data-execov="' + esc(s.id) + '" aria-label="' + esc(t('تصنيف التقرير التنفيذي')) + '"' + (ins ? ' disabled' : '') + '><option value=""' + (cur ? '' : ' selected') + '>' + esc(t('تلقائي')) + ' — ' + esc((EXEC_L[auto] || [''])[0]) + '</option>'
    + PV.EXEC_PICK.map(function(k){ return '<option value="' + k + '"' + (cur === k ? ' selected' : '') + '>' + esc(EXEC_L[k][0]) + '</option>'; }).join('') + '</select>';
  var tv = r && typeof techVisit === 'function' && !s.techDone && techVisit(s, r);
  return '<div class="field" style="margin:10px 0 0"><label>' + esc(t('تصنيف التقرير التنفيذي')) + (cur ? ' <span class="pill acc">' + esc(t('معدَّل يدويًا')) + '</span>' : '') + (ins ? ' <span class="pill ok">' + esc(t('تم التركيب')) + '</span>' : '') + '</label>' + sel + '</div>'
    + (tv ? '<div class="actions" style="margin:8px 0 0">' + btn('\u2714 ' + t('تمت الزيارة التقنية'), 'btn-secondary btn-sm', ' data-techdone="' + esc(s.id) + '" title="' + esc(t('تتحوّل من برتقالي إلى أزرق — زيارة تمّت تنتظر الاعتماد')) + '"') + '</div>'
      : (s.techDone ? '<div class="actions" style="margin:8px 0 0">' + btn('\u21A9 ' + t('أعِدها «تحتاج زيارة تقنية»'), 'btn-quiet btn-sm', ' data-techundo="' + esc(s.id) + '"') + '</div>' : ''));
}

function selExecHtml(){
  var ids = selIds(), tv = ids.filter(function(id){ var x = siteFind(id), r = STATE.recs[id]; return x && r && !x.techDone && techVisit(x, r); }).length;
  return '<div class="field" style="margin:12px 0 0;padding:10px 0 0;border-top:1px solid var(--line)"><label>' + esc(t('المحدَّد في التقرير التنفيذي والزيارة التقنية')) + '</label>'
    + '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">'
    + (tv ? btn('\u2714 ' + t('تمت الزيارة التقنية') + ' (' + nm(tv) + ')', 'btn-secondary btn-sm', ' data-seltech="1" title="' + esc(t('من برتقالي إلى أزرق دفعةً واحدة')) + '"') : '')
    + '<select id="selExec" aria-label="' + esc(t('تصنيف التقرير التنفيذي')) + '" style="flex:1 1 160px"><option value="">' + esc(t('تلقائي')) + '</option>' + PV.EXEC_PICK.map(function(k){ return '<option value="' + k + '">' + esc(EXEC_L[k][0]) + '</option>'; }).join('') + '</select>'
    + btn(t('صنّف') + ' ' + nm(SEL_N), 'btn-secondary btn-sm', ' data-selexec="1"') + '</div></div>';
}

PV.EXEC_POLICY = {
  'السدرة|كاميرات الحافلات':{ all:'READY' }, 'النخيل|كاميرات الحافلات':{ all:'ELEC' }, 'الساحل 1|كاميرات الحافلات':{ all:'MOUNT_E' },
  'الساحل 2|كاميرات الحافلات':{ chal:'MOUNT_E', ready:'READY' }, '*|كاميرات البث@توجيه':{ all:'SCOPE' },
  'البساتين|مجمعات':{ all:'READY' }, 'البساتين|مدرجات':{ all:'READY' }, '*|قطار':{ all:'READY' },
  'البساتين|كاميرات البث':{ chal:'READY_OP', ready:'READY_OP', block:'BLOCK' },
  'البساتين|ممرات':{ chal:'MOUNT_SH', ready:'READY' },
  'التلال|مجمعات':{ chal:'MOUNT_E', ready:'READY' },
  'التلال|ممرات|ممرات الطرق':{ chal:'MOUNT', ready:'READY_COORD' }, 'التلال|ممرات|ممرات جبل السنديان':{ all:'WAIT_SINDYAN' },
  'التلال|ممرات|ممرات مبنى السرو':{ all:'WAIT_SARW' }, 'التلال|ممرات|ممرات القطار':{ all:'WAIT_TRAIN' },
  'التلال|كاميرات الحافلات':{ all:'MOUNT_SH' }, 'التلال|كاميرات البث':{ all:'HILLS_BTH' }
};

PV.EXEC_OV = { 'DRB-BSN-CAM-0012':'LOC', 'DRB-BSN-CAM-0045':'BLOCK', 'DRB-BSN-CAM-0015':'TECH', 'DRB-STD-CAM-0004':'TECH', 'DRB-STD-CAM-0007':'TECH', 'DRB-STD-CAM-0008':'TECH', 'DRB-BSN-CAM-0041':'READY_OP', 'DRB-BSN-CAM-0043':'READY_OP' };

function execT1(x){ return /^(السدرة|مواقع التوجيه|ميزاف|الترددية)$/.test(x.zone) ? 'مراكز توجيه' : 'قطاعات المشروع'; }

function execT2(x){ var n = String(x.name || '');
  if (execT1(x) === 'مراكز توجيه'){ if (x.zone === 'السدرة' || /السدرة|السدرة/.test(n)) return 'السدرة'; if (x.zone === 'الترددية' || /النخيل/.test(n)) return 'النخيل';
    if (x.zone === 'ميزاف') return 'الساحل 1'; if (x.zone === 'مواقع التوجيه') return 'الساحل 2'; return ''; }
  return x.zone === 'البساتين' ? 'البساتين' : x.zone === 'التلال' ? 'التلال' : /مزدلف/.test(x.zone || '') ? 'المروج' : ''; }

function execT3(x){ var n = String(x.name || ''), ty = String(x.type || '');
  if (execT1(x) === 'مراكز توجيه') return (ty === 'LPR' || /LPR/i.test(n)) ? 'كاميرات الحافلات' : 'كاميرات البث';
  if (ty === 'مجمع') return 'مجمعات';
  if (ty === 'كاميرا' || ty === 'LPR') return x.zone === 'التلال' ? 'كاميرات الحافلات' : 'كاميرات البث';
  if (ty === 'ممر' || ty === 'بوابة') return 'ممرات';
  if (ty === 'محطة' || /قطار/.test(n)) return 'قطار'; if (ty === 'جسر' || /المدرجات/.test(n)) return 'مدرجات'; return ty; }

function execT4(x){ if (execT3(x) !== 'ممرات') return ''; var n = String(x.name || ''); return /السرو/.test(n) ? 'ممرات مبنى السرو' : /السنديان|السنديان/.test(n) ? 'ممرات جبل السنديان' : /القطار|قطار/.test(n) ? 'ممرات القطار' : 'ممرات الطرق'; }

function execPolicy(c1, c2, c3, c4){ return PV.EXEC_POLICY[c2 + '|' + c3 + '|' + c4] || PV.EXEC_POLICY[c2 + '|' + c3] || (c1 === 'مراكز توجيه' && PV.EXEC_POLICY['*|' + c3 + '@توجيه']) || PV.EXEC_POLICY[c2 + '|*'] || PV.EXEC_POLICY['*|' + c3] || null; }

function execStatus(r, pol, x, noOv){
  if (x && typeof insDone === 'function' && insDone(x.id)) return 'INSTALLED';
  var ov = !noOv && x && execOvOf(x.id); if (ov) return ov;
  if (pol && pol.all) return pol.all;
  if (!r || !svVisited(r)) return 'PERMIT';
  if (!svDone(r)){ var why = String(r.access || ''); return /غير موجود|غير مطابق/.test(why) ? 'LOC' : 'PERMIT'; }
  var c = chalCats(r); if (!c.length) return (pol && pol.ready) || 'READY';
  if (pol && pol.block && (c.indexOf('block') > -1 || c.indexOf('legacy') > -1)) return pol.block;
  return (pol && pol.chal) || (c.indexOf('block') > -1 || c.indexOf('legacy') > -1 ? 'BLOCK' : 'MOUNT');
}
