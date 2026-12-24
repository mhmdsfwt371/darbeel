function riskDel(id){
  if (!may('settings')){ toast(t('سجل المخاطر للمهندس وحده')); return; }
  var L = risksList(), x = L.filter(function(r){ return r.id === id; })[0];
  if (!x) return;
  if (x.st === 'مغلق'){ toast(t('الخطر المغلق يبقى في السجل للرجوع إليه — لا يُحذَف')); return; }
  STATE.risks = L.filter(function(r){ return r.id !== id; });
  riskSave();
  logEvent('حذف خطر — ' + id + ' \u00b7 ' + x.t, id);
  toast(t('حُذف الخطر'));
  render(1);
}

function riskAdd(){
  if (!may('settings')){ toast(t('سجل المخاطر للمهندس وحده')); return; }
  var g = function(id){ var e = document.getElementById(id); return e ? String(e.value || '').trim() : ''; };
  var tt = g('rkT');
  if (!tt){ toast(t('اكتب وصف الخطر')); return; }
  var L = risksList();

  var id = riskNextId(L), x = { id:id, t:tt, ctx:g('rkX'), p:riskNum(g('rkP')) || 3, i:riskNum(g('rkI')) || 3,
           st:riskSt({ st:g('rkS') }), plan:g('rkPl'), own:g('rkO') || (STATE.meta.name || ''), due:riskDueIso(g('rkD')), ref:g('rkRf'),
           at:Date.now(), by:STATE.meta.name || '' };
  if (g('rkC')) x.cat = g('rkC');
  if (g('rkR')) x.resp = g('rkR');
  L.push(x);
  riskSave();
  logEvent('خطر جديد — ' + id + ' \u00b7 ' + tt, id);
  toast(id + ' \u00b7 ' + t('سُجِّل الخطر'));
  render(1);
}

function riskImportWb(wb){
  var sn = (wb && wb.SheetNames || []).filter(function(n){ return String(n).replace(/\s+/g, ' ').trim() === 'سجل المخاطر'; })[0];
  if (!sn) return { err:'لا ورقة باسم «سجل المخاطر» في الملف' };
  return riskFromAoa(XLSX.utils.sheet_to_json(wb.Sheets[sn], { header:1, raw:true, defval:'' }));
}
function riskImport(file){
  if (!may('settings')){ toast(t('سجل المخاطر للمهندس وحده')); return; }
  if (!file) return;
  xlsxLoad().then(function(ok){
    if (!ok){ toast(t('تعذّر تحميل مكتبة إكسل')); return; }
    var fr = new FileReader();
    fr.onload = function(){
      try {
        var R = riskImportWb(XLSX.read(new Uint8Array(fr.result), { type:'array', cellDates:true }));
        if (R.err){ toast(t(R.err)); PV.RISK_IMP = null; render(1); return; }
        PV.RISK_IMP = { list:R.list, name:String(file.name || '') };
        render(1);
      } catch (e){ softErr('استيراد سجل المخاطر', e, 'تعذّرت قراءة الملف'); }
    };
    fr.readAsArrayBuffer(file);
  });
}
function riskImportApply(){
  if (!may('settings')){ toast(t('سجل المخاطر للمهندس وحده')); return false; }
  var P = PV.RISK_IMP; PV.RISK_IMP = null;
  if (!P || !P.list || !P.list.length){ render(1); return false; }
  var now = Date.now(), by = STATE.meta.name || '';
  STATE.risks = P.list.map(function(x){ return Object.assign({}, x, { at:now, by:by }); });
  riskSave();
  logEvent('استيراد سجل المخاطر — ' + P.list.length + ' خطرًا');
  toast(t('استُورد سجل المخاطر') + ': ' + nm(P.list.length));
  render(1);
  return true;
}

function riskSignals(){
  var out = [], v = (typeof evm === 'function') ? evm() : null;
  if (v && v.SPIx && v.SPIx < 0.9)  out.push(['bad', t('الجدول متأخّر') + ' — SPI ' + nm(v.SPI), 'plan']);
  if (v && v.CPIx && v.CPIx < 0.9)  out.push(['bad', t('الكلفة تتجاوز') + ' — CPI ' + nm(v.CPI), 'evm']);
  var rev = 0, blocked = 0;
  Object.keys(STATE.recs).forEach(function(k){
    var r = STATE.recs[k];
    if (svReview(r) === 'revisit') rev++;
    if (r && r.access && r.access !== 'تم الوصول') blocked++;
  });
  if (blocked) out.push([blocked > 20 ? 'bad' : 'wrn', nm(blocked) + ' ' + t('زيارةً متعذّرةً تحتاج قرارًا'), 'stuck']);
  if (rev)     out.push(['wrn', nm(rev) + ' ' + t('زيارةً مردودةً تنتظر إعادة'), 'svappr']);
  if (typeof NCRS !== 'undefined'){
    var maj = NCRS.filter(function(x){ return x.st !== 'مغلق' && x.st !== 'ملغى' && x.sev === 'جوهري'; }).length;
    if (maj) out.push(['bad', nm(maj) + ' ' + t('بلاغ عدم مطابقةٍ جوهريًّا مفتوحًا'), 'ncr']);
  }
  var late = 0, today = dayKey(Date.now());
  Object.keys(STATE.tasks).forEach(function(k){
    var x = STATE.tasks[k];
    if (x && x.status !== 'معتمد' && x.when && x.when < today && !svVisited(STATE.recs[x.site])) late++;
  });
  if (late) out.push([late > 10 ? 'bad' : 'wrn', nm(late) + ' ' + t('مهمةً تجاوزت موعدَها'), 'req']);
  var resPct = cfgGet('reservePct') || 0, reserve = Math.round((cfgGet('budCap') || 0) * resPct / 100);
  if (v && reserve){
    var eaten = Math.max(0, v.EAC - v.BAC);
    if (eaten > reserve)          out.push(['bad', t('التقدير عند الاكتمال تجاوز الاحتياطي') + ' — ' + nm(eaten - reserve), 'budm']);
    else if (eaten > reserve / 2) out.push(['wrn', t('استُهلك نصف الاحتياطي') + ' — ' + nm(eaten) + ' / ' + nm(reserve), 'budm']);
  }

  var offNames = {};
  Object.keys(STATE.users || {}).forEach(function(u){ if (STATE.users[u] && STATE.users[u].active === false && STATE.users[u].name) offNames[STATE.users[u].name] = 1; });
  var orphan = 0;
  Object.keys(STATE.tasks || {}).forEach(function(k){ var x = STATE.tasks[k]; if (x && x.status !== 'معتمد' && offNames[x.to]) orphan++; });
  if (orphan) out.push(['bad', nm(orphan) + ' ' + t('مهمةً على حسابٍ معطَّل — أعد إسنادَها'), 'reqreg']);
  var noNet = STATE.sites.filter(function(x){ return !x.net && !(typeof ipPreset === 'function' && ipPreset(x)); }).length;
  if (noNet > 100) out.push(['wrn', nm(noNet) + ' ' + t('نقطةً بلا بادئة شبكة'), 'ips']);

  if (may('settings')){
    bkFetch(false);
    var bm = PV.BK_STATE.meta, bd = PV.BK_STATE.drive;
    if (bm && !bm.ok) out.push(['bad', t('لا نسخة احتياطيةً تُؤخَذ') + ' — ' + t('BACKUP_KEY غير مضبوط'), 'hb']);
    else if (bm && bkAgeDays(bm) > 2) out.push(['bad', t('آخر نسخةٍ احتياطية منذ') + ' ' + nm(bkAgeDays(bm)) + ' ' + t('يوم'), 'hb']);
    if (bd && !bd.ok) out.push(['wrn', t('النسخة لا تُرفَع إلى درايف') + ' — ' + t('GDRIVE_SA غير مضبوط'), 'hb']);
  }
  if (!out.length) out.push(['ok', t('لا مؤشر خطرٍ حيًّا الآن'), '']);
  return out;
}

function chgAdd(){
  var kind = (document.getElementById('chgKind') || {}).value || 'نطاق';
  var imp  = (document.getElementById('chgImp') || {}).value || 'لا أثر';
  var why  = (document.getElementById('chgWhy') || {}).value || '';
  if (!why.trim()){ toast(t('اكتب المبرّر أولًا')); return; }
  var num = function(id){ var e = document.getElementById(id); return e ? (cfgN(e.value) || 0) : 0; };
  CHANGES.unshift(recNew('CR-', CHANGES, { kind:kind, imp:imp, why:why, by:STATE.meta.name || '',
                 at:Date.now(), st:'مقدَّم',
                 dCost:num('chgCost'), dDays:num('chgDays'), dScope:num('chgScope') }));
  CORE.dirty('changes', CHANGES[0].rid, CHANGES[0]);
  logEvent('طلب تغيير — ' + kind + ' · ' + imp);
  toast(t('قُدّم الطلب'));
  render(1);
}

function chgApply(c, no){
  if (!BASE){ toast(t('لا خط أساسٍ مجمَّدًا بعد — جمّده أولًا من «المعالم»')); return false; }
  var dCost = +c.dCost || 0, dDays = +c.dDays || 0, dScope = +c.dScope || 0;
  if (!dCost && !dDays && !dScope) return false;
  var prev = BASE;
  BASE = JSON.parse(JSON.stringify(prev));
  BASE.ver = (prev.ver || 1) + 1;
  BASE.at = Date.now(); BASE.by = STATE.meta.name || '';
  BASE.bac = Math.round((prev.bac || 0) + dCost);
  BASE.scope = (prev.scope || 0) + dScope;
  BASE.reason = no + ' \u00b7 ' + c.kind;
  BASE.applied = (prev.applied || []).concat([{ no:no, dCost:dCost, dDays:dDays, dScope:dScope, at:Date.now() }]);
  if (dDays){

    ['dueSurvey','dueInstall'].forEach(function(k){
      var v = cfgGet(k);
      if (v) cfgSet(k, null, v + dDays * 86400000);
    });
  }
  CORE.set('baseline', 'v' + BASE.ver, BASE);
  logEvent('خط أساس جديد ' + nm(BASE.ver) + ' — تطبيق ' + no
           + (dCost ? ' \u00b7 كلفة ' + nm(dCost) : '') + (dDays ? ' \u00b7 أيام ' + nm(dDays) : '') + (dScope ? ' \u00b7 نطاق ' + nm(dScope) : ''));
  return true;
}

function chgDecide(i, ok){
  var c = CHANGES[i];
  if (!c) return;
  if (!may('approve')){ toast(t('قرار التغيير للمهندس وحده')); return; }
  if (c.st === 'معتمد' || c.st === 'مرفوض'){ toast(t('قُرِّر من قبل')); return; }
  c.st = ok ? 'معتمد' : 'مرفوض';
  c.decBy = STATE.meta.name || '';
  c.decAt = Date.now();
  var no = c.no, applied = false;
  if (ok) applied = chgApply(c, no);
  c.applied = applied;
  CORE.dirty('changes', c.rid, c);
  logEvent((ok ? 'اعتماد' : 'رفض') + ' طلب تغيير — ' + no + ' \u00b7 ' + c.kind);
  toast(ok ? (applied ? t('اعتُمد وطُبِّق على خط الأساس') + ' \u00b7 ' + nm(BASE.ver) : t('اعتُمد — بلا أثرٍ مقيسٍ على خط الأساس')) : t('رُفض'));
  render(1);
}

function hseAdd(){
  var kind = (document.getElementById('hseKind') || {}).value || '';
  var site = (document.getElementById('hseSite') || {}).value || '';
  var lost = cfgN((document.getElementById('hseLost') || {}).value);
  var why  = (document.getElementById('hseWhy') || {}).value || '';
  if (!why.trim()){ toast(t('اكتب الوصف والإجراء')); return; }
  HSE.incidents.unshift(recNew('INC-', HSE.incidents, { kind:kind, site:site, lost:lost, why:why,
                          by:STATE.meta.name || '', at:Date.now() }));
  HSE.lost += lost;
  CORE.dirty('hse', HSE.incidents[0].rid, HSE.incidents[0]);
  logEvent('حادث سلامة — ' + kind + (site ? ' · ' + site : ''), site);
  toast(t('سُجّل'));
  render(1);
}
