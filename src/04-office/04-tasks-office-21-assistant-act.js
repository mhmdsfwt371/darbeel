function aqActWho(n){
  var names = {}; Object.keys(STATE.newsites || {}).forEach(function(k){ var v = STATE.newsites[k]; if (v && v.by) names[v.by] = 1; });
  (STATE.sites || []).forEach(function(x){ if (x && x.isNew && x.by) names[x.by] = 1; });
  return Object.keys(names).filter(function(nmv){ return aqNorm(nmv).split(/\s+/).some(function(w){ return w.length > 2 && n.indexOf(w) > -1; }); });
}
function aqActAgo(ms){
  if (!ms) return '';
  var m = Math.round((Date.now() - ms) / 60000);
  if (m < 60) return t('منذ') + ' ' + nm(Math.max(1, m)) + ' ' + t('د');
  if (m < 1440) return t('منذ') + ' ' + nm(Math.round(m / 60)) + ' ' + t('س');
  return t('منذ') + ' ' + nm(Math.round(m / 1440)) + ' ' + t('يوم');
}
function aqActBtn(lbl, spec, cls){
  var m = /^([^\u0600-\u06FF]*\s)?([\s\S]*)$/.exec(String(lbl)), txt = (m[1] || '') + (m[2] ? t(m[2]) : '');
  return '<button type="button" class="btn ' + (cls || 'btn-secondary') + ' btn-sm" data-aqact="' + esc(spec) + '">' + esc(txt) + '</button>'; }
function aqActState(x){
  var r = STATE.recs[x.id], i = STATE.inss[x.id];
  if (i && i.status === 'مُركّب') return t('مُركّب');
  if (r && svVisited(r)) return t('تمت زيارتها');
  return t('لم تُزَر');
}
function aqActRow(x, keep){
  var lk = siteLocked(x.id), canDel = mayDeleteFinal() && !lk;
  return '<div style="border-top:1px solid var(--line, #e2e2e2);padding:8px 0">'
    + '<div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><b><bdi>' + esc(x.id) + '</bdi></b>'
    + (keep ? '<span class="pill ok">\u2B50 ' + esc(t('المقترح تسيبها')) + '</span>' : '') + '</div>'
    + '<div class="hint" style="margin:2px 0 6px">' + esc(x.name || '') + (x.sq || x.sign ? ' \u00b7 ' + esc(t('مربع')) + ' ' + esc(x.sq || '\u2014') + ' \u00b7 ' + esc(t('شاخص')) + ' ' + esc(x.sign || '\u2014') : '')
    + ' \u00b7 ' + esc(aqActState(x)) + (x.by ? ' \u00b7 ' + esc(t('أضافها')) + ' ' + esc(x.by) : '') + (x.at ? ' ' + esc(aqActAgo(x.at)) : '') + '</div>'
    + '<div class="actions" style="margin:0;flex-wrap:wrap;gap:6px">'
    + (maySiteEditBasic() ? aqActBtn('\u270E صحّح بياناتها', 'edit|' + x.id, 'btn-primary') : aqActBtn('افتحها', 'open|' + x.id, 'btn-primary'))
    + aqActBtn('على الخريطة', 'map|' + x.id)
    + (canDel ? aqActBtn('امسحها', 'del|' + x.id, 'btn-quiet') : '')
    + '</div>'
    + (!canDel && mayDeleteFinal() && lk ? '<p class="hint" style="margin:4px 0 0">' + esc(t('لا تُمسح — النقطة') + ' ' + t(lk)) + '</p>' : '')
    + '</div>';
}

function aqActDupGroups(who){
  var near = function(a, b){ var r = Math.PI / 180, x = (b.lng - a.lng) * r * Math.cos(a.lat * r), y = (b.lat - a.lat) * r; return 6371000 * Math.sqrt(x * x + y * y); };
  var key = function(x){ return String(x.sq || '').replace(/\s+/g, '') + '|' + String(x.sign || '').replace(/\s+/g, ''); };
  var adds = (STATE.sites || []).filter(function(x){ return x && x.isNew && +x.lat && +x.lng && (!who.length || who.indexOf(x.by) > -1); });
  var all = (STATE.sites || []).filter(function(x){ return x && +x.lat && +x.lng; });
  var used = {}, groups = [];
  adds.sort(function(a, b){ return (b.at || 0) - (a.at || 0); }).forEach(function(a){
    if (used[a.id]) return;
    var g = all.filter(function(b){
      if (b.id === a.id || used[b.id] || b.zone !== a.zone || b.type !== a.type) return false;
      var sameKey = a.type === 'مجمع' && key(a) !== '|' && key(a) === key(b);
      return sameKey || near({ lat:+a.lat, lng:+a.lng }, { lat:+b.lat, lng:+b.lng }) < 40;
    });
    if (!g.length) return;
    g.unshift(a); g.forEach(function(x){ used[x.id] = 1; }); groups.push(g);
  });

  var pick = function(g){
    var reg = g.filter(function(x){ return !x.isNew; })[0]; if (reg) return reg.id;
    var done = g.filter(function(x){ return STATE.inss[x.id] || svVisited(STATE.recs[x.id]); })[0]; if (done) return done.id;
    return g.slice().sort(function(a, b){ return (a.at || 0) - (b.at || 0); })[0].id;
  };
  return { groups:groups, pick:pick };
}
function aqActDups(who){
  var G = aqActDupGroups(who), groups = G.groups, pick = G.pick;
  if (!groups.length) return aqCard(t('النقاط المكرَّرة'), '<p style="margin:0">' + esc(t('لا نقاط مضافةً فوق بعضها') + (who.length ? ' ' + t('لـ') + ' ' + who.join('، ') : '')) + ' \u2713</p>'
    + '<p class="hint" style="margin:6px 0 0">' + esc(t('أبحث في ما أُضيف يدويًّا: نفس المربع والشاخص، أو أقل من ٤٠ مترًا ونفس النوع.')) + '</p>');
  return groups.slice(0, 6).map(function(g, gi){
    var keep = pick(g), ids = g.map(function(x){ return x.id; });
    return aqCard('' + t('مجموعة مكرَّرة') + ' ' + nm(gi + 1) + ' \u00b7 ' + nm(g.length) + ' ' + t('نقاط'),
      '<p class="hint" style="margin:0 0 4px">' + esc(t('سيب واحدةً وصحّح بياناتها من لوحة المجمع، وامسح الباقي.')) + (mayDeleteFinal() ? '' : ' ' + esc(t('الحذف للمهندس فما فوق — صحّح البيانات وبلّغ المهندس.'))) + '</p>'
      + g.map(function(x){ return aqActRow(x, x.id === keep); }).join(''),
      aqActBtn('اعرض المجموعة على الخريطة', 'map|' + ids.join(','), 'btn-primary'));
  }).join('') + (groups.length > 6 ? '<p class="hint">' + esc(t('والباقي')) + ' ' + nm(groups.length - 6) + ' ' + esc(t('مجموعة')) + '</p>' : '');
}

function aqActMissing(q, n, who){
  var code = (/n\d{3}[a-z]{0,2}/i.exec(q) || /drb-[a-z]{3}-[a-z]{3}-n?\d{3,4}[a-z]{0,2}/i.exec(q) || [])[0];
  var hits = [];
  if (code){
    var C = code.toUpperCase();
    var pool = (STATE.sites || []).concat(STATE.hiddenSites || []);
    pool.forEach(function(x){ if (x && String(x.id).toUpperCase().indexOf(C) > -1) hits.push(x); });
    Object.keys(STATE.newsites || {}).forEach(function(k){ if (k.toUpperCase().indexOf(C) > -1 && !hits.some(function(h){ return h.id === k; })) hits.push(Object.assign({ id:k }, STATE.newsites[k])); });

    Object.keys(STATE.siteOv || {}).forEach(function(k){ var o = STATE.siteOv[k]; if (o && o.deleted && k.toUpperCase().indexOf(C) > -1 && !hits.some(function(h){ return h.id === k; })) hits.push({ id:k, deleted:true, name:o.name || '' }); });
  } else {
    var since = Date.now() - 2 * 86400000;
    Object.keys(STATE.newsites || {}).forEach(function(k){ var v = STATE.newsites[k]; if (v && (v.at || 0) > since && (!who.length || who.indexOf(v.by) > -1)) hits.push(Object.assign({ id:k }, v, siteFind(k) || {})); });
    hits.sort(function(a, b){ return (b.at || 0) - (a.at || 0); });
  }
  var filt = typeof FILT === 'object' && FILT && Object.keys(FILT).some(function(k){ return FILT[k]; });
  var rows = hits.slice(0, 8).map(function(x){
    var vis = siteFind(x.id), hid = (STATE.hiddenSites || []).some(function(h){ return h.id === x.id; }), ov = (STATE.siteOv || {})[x.id] || {};
    var del = (x.deleted || ov.deleted), why, btns = '';
    if (del){ why = '' + t('مُسحت نهائيًّا') + (ov.delBy || x.by ? ' \u00b7 ' + (ov.delBy || x.by) : '') + (ov.delAt || x.at ? ' ' + aqActAgo(ov.delAt || x.at) : ''); }
    else if (hid){ why = '' + t('مخفيّة') + (ov.hidBy ? ' \u00b7 ' + ov.hidBy : ''); if (maySiteEdit()) btns = aqActBtn('\u21BA استعدها', 'restore|' + x.id, 'btn-primary'); }
    else if (vis){ why = '\u2705 ' + t('موجودة في السجل وعلى الخريطة') + (filt ? ' — ' + t('لكن تصفية الخريطة قد تخفيها') : ''); btns = aqActBtn('اعرضها على الخريطة', 'map|' + x.id, 'btn-primary') + (filt ? ' ' + aqActBtn('امسح التصفية', 'unfilt|' + x.id) : '') + ' ' + aqActBtn('افتحها', 'open|' + x.id); }
    else { why = '\u23F3 ' + t('مسجَّلة ولم تصل سجل هذا الجهاز بعد'); btns = aqActBtn('\u21BB اسحب الآن', 'pull|' + x.id, 'btn-primary'); }
    return '<div style="border-top:1px solid var(--line, #e2e2e2);padding:8px 0"><b><bdi>' + esc(x.id) + '</bdi></b>'
      + '<div class="hint" style="margin:2px 0 6px">' + esc(x.name || '') + (x.by ? ' \u00b7 ' + esc(t('أضافها')) + ' ' + esc(x.by) + ' ' + esc(aqActAgo(x.at)) : '') + '</div>'
      + '<div style="margin:0 0 6px">' + esc(why) + '</div>' + (btns ? '<div class="actions" style="margin:0;flex-wrap:wrap;gap:6px">' + btns + '</div>' : '') + '</div>';
  }).join('');
  var mine = (STATE.queue || []).filter(function(it){ return it && it.kind === 'newsites'; }).length;
  var tips = '<p class="hint" style="margin:8px 0 0">' + esc(t('لو اللي ضافها لا يراها هو نفسه: يقفل التطبيق ويفتحه مرتين ليصل آخر إصدار. ولو لم تظهر هنا إطلاقًا فهي لم تُرفع من جهازه بعد — يفتح الشبكة ويضغط «زامِن الآن».')) + '</p>'
    + (mine ? '<p class="hint" style="margin:4px 0 0">' + esc(t('على هذا الجهاز')) + ' ' + nm(mine) + ' ' + esc(t('إضافة تنتظر الرفع')) + '</p>' : '');
  if (!hits.length) return aqCard(t('نقطة لا تظهر'), '<p style="margin:0">' + esc(code ? t('لا نقطة بهذا الكود على هذا الجهاز') + ': ' + code : t('لا إضافاتٍ يدويةً في آخر يومين') + (who.length ? ' ' + t('لـ') + ' ' + who.join('، ') : '')) + '</p>' + tips,
    aqActBtn('\u21BB اسحب الآن', 'pull|', 'btn-primary'));
  return aqCard(code ? t('أين النقطة') + ' ' + code : t('الإضافات اليدوية في آخر يومين') + (who.length ? ' \u00b7 ' + who.join('، ') : ''), rows + tips);
}

function aqActRecent(who){
  var since = Date.now() - 7 * 86400000, L = (STATE.sites || []).filter(function(x){ return x && x.isNew && (x.at || 0) > since && (!who.length || who.indexOf(x.by) > -1); })
    .sort(function(a, b){ return (b.at || 0) - (a.at || 0); });
  var by = {}; L.forEach(function(x){ var k = x.by || t('بلا اسم'); by[k] = (by[k] || 0) + 1; });
  if (!L.length) return aqCard(t('الإضافات اليدوية'), '<p style="margin:0">' + esc(t('لا إضافاتٍ في آخر سبعة أيام')) + '</p>');
  return aqCard(t('الإضافات اليدوية — آخر ٧ أيام') + ' \u00b7 ' + nm(L.length),
    Object.keys(by).sort(function(a, b){ return by[b] - by[a]; }).map(function(k){ return aqRow(k, nm(by[k])); }).join('')
    + L.slice(0, 8).map(function(x){ return aqActRow(x, false); }).join(''),
    aqActBtn('اعرضها كلها على الخريطة', 'map|' + L.slice(0, 60).map(function(x){ return x.id; }).join(','), 'btn-primary')
    + (rankOf(ROLE) >= rankOf('supervisor') ? ' ' + aqGo('المضاف يدويًا', 'page|added') : '') + ' ' + aqActBtn('فيها مكرَّر؟', 'ask|في نقط مكررة'));
}

function aqActMoves(who){
  var L = [];
  Object.keys(STATE.siteOv || {}).forEach(function(id){
    var o = STATE.siteOv[id]; if (!o) return;
    if (o.movedAt) L.push({ id:id, what:t('النقطة'), by:o.movedBy || '', at:o.movedAt });
    if (o.iot && o.iot.at && typeof o.iot.at === 'number') L.push({ id:id, what:t('الحساسات والجيت واي'), by:o.iot.by || '', at:o.iot.at });
  });
  L = L.filter(function(m){ return !who.length || who.indexOf(m.by) > -1 || who.some(function(w){ return aqNorm(m.by).indexOf(aqNorm(w)) > -1; }); }).sort(function(a, b){ return b.at - a.at; });
  if (!L.length) return aqCard(t('آخر التحريكات'), '<p style="margin:0">' + esc(t('لا تحريكاتٍ مسجَّلة على هذا الجهاز')) + '</p>');
  return aqCard(t('آخر التحريكات') + ' \u00b7 ' + nm(L.length), L.slice(0, 10).map(function(m){
    return '<div class="kk-zl" style="margin:4px 0;align-items:center"><span><bdi>' + esc(m.id) + '</bdi> \u00b7 ' + esc(m.what) + '<br><span class="hint">' + esc(m.by || '\u2014') + ' ' + esc(aqActAgo(m.at)) + '</span></span>'
      + aqActBtn('\u{1F5FA}', 'map|' + m.id) + '</div>';
  }).join(''));
}

function aqAct(q){
  var n = aqNorm(q); if (!n) return '';
  var who = aqActWho(n);
  if (/مكرر|متكرر|دبل|دوبل|فوق بعض|نفس المكان|اتضاف (كذا|مرتين|تلات)|مرتين|تلات مرات|duplicate/.test(n)) return aqActDups(who);
  if (/مش ظاهر|مش باين|مش بتظهر|مش بيظهر|مبتظهرش|مش شايف|اختف|مختفي|راحت فين|راح فين|فين النقطه|مش لاقي|ملقتش|مش موجود/.test(n)) return aqActMissing(q, n, who);
  if (/(ازاي|كيف|اعمل ايه|عايز|عاوز)[^.]{0,25}(احرك|حرك|انقل|اغير مكان)/.test(n)) return aqCard(t('تحريك نقطةٍ أو أجهزتها'),
    '<ol style="margin:0;padding-inline-start:20px"><li>' + esc(t('افتح المجمع على الخريطة واضغطه.')) + '</li><li>' + esc(t('من بطاقته: «✥ تحريك الأجهزة» — تظهر النقطة وحساساتُها والجيت واي كل بعلامة.')) + '</li><li>'
      + esc(t('اسحب العلامة لمكانها الصحيح وأفلتها — يُحفَظ في اللحظة ويصل كل الأجهزة، و«تراجع» يرجع آخر تحريك.')) + '</li></ol>'
      + (mayIot() ? '' : '<p class="hint" style="margin:6px 0 0">' + esc(t('تحريك الحساسات والجيت واي للمشرف فما فوق.')) + '</p>'),
    aqGo('افتح الخريطة', 'page|map') + ' ' + aqActBtn('مين حرّك إيه؟', 'ask|مين حرك'));
  if (/مين حرك|اتحرك|اتنقل|حركها|(^|\s)حرك(ت|وا)?(\s|$)|غير مكان|نقل الحساس|مكان الحساس/.test(n) && !/دفتر|مخزن|مخزون/.test(n)) return aqActMoves(who);
  if (/مين ضاف|اتضاف|الاضافات|ضافوا|اضافات|نقط جديده|مجمعات جديده|ضاف ايه/.test(n)) return aqActRecent(who);
  return '';
}

function aqActMap(ids){
  var P = ids.map(siteFind).filter(function(x){ return x && +x.lat && +x.lng; });
  if (!P.length){ toast(t('لا نقطة ظاهرة لتُعرَض')); return; }
  ASSIST_OPEN = false; navPush(CUR); goPage('map'); render();
  var k = 0;
  (function go(){
    if (typeof MAP !== 'undefined' && MAP){
      if (P.length === 1) MAP.setView([+P[0].lat, +P[0].lng], 19);
      else MAP.fitBounds(P.map(function(x){ return [+x.lat, +x.lng]; }), { padding:[50, 50], maxZoom:19 });
      if (P.length === 1 && typeof POP_SITE !== 'undefined'){ POP_SITE = P[0].id; POP_OPEN = true; render(1); }
      return;
    }
    if (++k < 40) setTimeout(go, 250);
  })();
}

function aqActClick(spec){
  var p = String(spec || '').split('|'), act = p[0], arg = p.slice(1).join('|');
  if (act === 'edit' || act === 'open'){ ASSIST_OPEN = false; DETAIL_ID = arg; CUR = 'site'; if (act === 'edit' && maySiteEditBasic()) PV.SITE_ED = 1; render(); return true; }
  if (act === 'map'){ aqActMap(arg.split(',').filter(Boolean)); return true; }
  if (act === 'unfilt'){ FILT = { zone:'', type:'', work:'', life:'', route:'', stg:'', floor:'', mck:'', mcr:'' }; aqActMap([arg]); return true; }
  if (act === 'del'){
    var x = siteFind(arg); if (!x) return true;
    var links = siteDelLinks(arg);
    if (!confirm(t('مسح نهائي لـ') + ' ' + arg + (x.name ? ' — ' + x.name : '') + (links.length ? '\n' + t('ويُمسح معها') + ': ' + links.join('، ') : '') + '\n' + t('متأكد؟'))) return true;
    if (siteDeleteFinal(arg)){ var rs = document.getElementById('assistRes'); if (rs) rs.innerHTML = assistResHtml(); else render(1); }
    return true;
  }
  if (act === 'restore'){ if (siteRestore(arg) !== false){ var rs2 = document.getElementById('assistRes'); if (rs2) rs2.innerHTML = assistResHtml(); } return true; }
  if (act === 'pull'){
    toast(t('جارٍ السحب…'));
    var done = function(){ var rs3 = document.getElementById('assistRes'); if (rs3) rs3.innerHTML = assistResHtml(); toast(t('اكتمل السحب')); };
    var P1 = typeof FB === 'object' && FB.pullFeeds ? FB.pullFeeds({ only:['sites', 'newsites', 'coreqs'] }) : Promise.resolve();
    Promise.resolve(P1).then(function(){ return typeof pullDelta === 'function' ? pullDelta({ why:'assist' }) : 0; }).then(done, done);
    return true;
  }
  if (act === 'merge' || act === 'cmerge'){
    var ids = arg.split('|'); if (ids.length < 2) return true;
    if (!confirm(t('دمج') + ' ' + ids[1] + ' ' + t('في') + ' ' + ids[0] + '؟')) return true;
    var ok = act === 'merge' ? dupMerge(ids[0], ids[1]) : campMergeInto(ids[0], ids[1]);
    if (ok){ if (act === 'cmerge') toast(ids[1] + ' \u00b7 ' + t('دُمجت في') + ' ' + ids[0]); render(1); }
    return true;
  }
  if (act === 'dups'){ ASSIST_Q = t('في نقط مكررة؟'); ASSIST_OPEN = true; render(); return true; }
  if (act === 'ask'){ ASSIST_Q = arg; var q = document.getElementById('assistQ'); if (q) q.value = arg; var rs4 = document.getElementById('assistRes'); if (rs4) rs4.innerHTML = assistResHtml(); return true; }
  return false;
}

function fixRowX(x, extra, btns){
  return '<div style="border-top:1px solid var(--line, #e2e2e2);padding:7px 0;display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:center">'
    + '<div style="min-width:0"><b><bdi>' + esc(x.id) + '</bdi></b> <span class="hint" style="margin:0">' + esc(t(x.zone || '')) + ' \u00b7 ' + esc(t(x.type || '')) + '</span>'
    + '<div class="hint" style="margin:2px 0 0">' + esc(x.name || '') + (extra ? ' \u2014 ' + extra : '') + '</div></div>'
    + '<div class="actions" style="margin:0;gap:6px;flex-wrap:wrap">' + (btns || '')
    + (maySiteEditBasic() ? aqActBtn('\u270E صحّح', 'edit|' + x.id) : '') + aqActBtn('\u{1F5FA}', 'map|' + x.id) + '</div></div>';
}
function fixSec(icon, title, n, why, body, more){
  return '<div class="card" style="margin:0 0 10px;border-inline-start:4px solid ' + (n ? '#F59E0B' : '#22C55E') + '">'
    + '<h4 style="margin:0 0 4px">' + icon + ' ' + esc(t(title)) + ' <b class="num">' + nm(n) + '</b></h4>'
    + (n ? '<p class="hint" style="margin:0 0 6px">' + esc(t(why)) + '</p>' + body + (more || '') : '<p class="hint" style="margin:0">\u2713 ' + esc(t('لا شيء')) + '</p>') + '</div>';
}
function fixBody(){
  if (rankOf(effRole(ROLE)) < rankOf('engineer')) return '<p class="hint">' + esc(t('تصحيح البيانات للمهندس فما فوق')) + '</p>';
  var cap = 20, moreTo = function(n){ return n > cap ? '<p class="hint" style="margin:6px 0 0">' + esc(t('والباقي')) + ' ' + nm(n - cap) + ' \u2014 ' + esc(t('التصحيح الجماعي في «صحة النظام ← تصحيح البيانات»')) + ' ' + aqGo('افتحها', 'page|dq') + '</p>' : ''; };
  var secs = [];

  var G = aqActDupGroups([]), groups = G.groups;
  secs.push({ n:groups.length, h:fixSec('\u{1F9E9}', 'نقاط مضافة فوق بعضها', groups.length,
    'أُضيفت يدويًّا في المكان نفسِه (أقل من ٤٠ م ونفس النوع) أو بنفس المربع والشاخص — غالبًا الموقع نفسُه مرتين أو ثلاثًا. سيب واحدةً وصحّحها، وامسح الباقي.',
    groups.slice(0, 8).map(function(g, gi){ var keep = G.pick(g);
      return '<div style="margin:6px 0 10px"><div class="pid">' + esc(t('مجموعة')) + ' ' + nm(gi + 1) + ' \u00b7 ' + nm(g.length) + ' ' + esc(t('نقاط')) + ' ' + aqActBtn('اعرض المجموعة على الخريطة', 'map|' + g.map(function(x){ return x.id; }).join(',')) + '</div>'
        + g.map(function(x){ return aqActRow(x, x.id === keep); }).join('') + '</div>'; }).join(''),
    groups.length > 8 ? '<p class="hint">' + esc(t('والباقي')) + ' ' + nm(groups.length - 8) + ' ' + esc(t('مجموعة')) + ' ' + aqActBtn('اعرضها في المساعد', 'dups') + '</p>' : '') });

  var tw = (typeof dqDupPos === 'function' ? dqDupPos() : []).filter(function(p){ return !(p[0].isNew && p[1].isNew); });
  secs.push({ n:tw.length, h:fixSec('\u{1F46F}', 'نقطتان على الإحداثيات نفسِها', tw.length,
    'المجمع أو النقطة مسجَّلة مرتين على الإحداثية نفسِها — فيُزار أحدُهما ويبقى الآخر «لم يُزر» ويُعَد في الإجمالي. اختر الأصل (ما مُسح إن مُسح أحدُهما) وادمج الآخر فيه.',
    tw.slice(0, cap).map(function(p){
      var a = p[0], b = p[1], keep = svDone(STATE.recs[b.id]) && !svDone(STATE.recs[a.id]) ? b : a, dup = keep === a ? b : a;
      return '<div style="margin:4px 0 8px">' + fixRowX(keep, '\u2B50 ' + esc(t('الأصل المقترح')), '') + fixRowX(dup, esc(t('شاخصه')) + ' ' + esc(dup.sign || '\u2014'),
        maySiteEdit() ? aqActBtn('ادمجها في الأصل', 'merge|' + keep.id + '|' + dup.id, 'btn-primary') : '') + '</div>'; }).join(''), moreTo(tw.length)) });

  var CC = typeof campCircles === 'function' ? campCircles().inside : [];
  secs.push({ n:CC.length, h:fixSec('\u2B55', 'مجمع بلا حدود داخل حدود مجمعٍ مسجَّل', CC.length,
    'نقطة مجمعٍ بلا حدودٍ مرسومة تقع داخل حدود مجمعٍ آخر — غالبًا المجمع نفسُه. الدمج ينقل زيارتَه وتركيبَه إلى المسجَّل إن لم يكن له، ثم يُخفيها.',
    CC.slice(0, cap).map(function(o){ return fixRowX(o.dup, esc(t('داخل')) + ' ' + esc(o.keep.id) + (o.both ? ' \u00b7 ' + esc(t('كلاهما مُزار — راجع قبل الدمج')) : ''),
      maySiteEdit() ? aqActBtn('ادمجها فيه', 'cmerge|' + o.keep.id + '|' + o.dup.id, 'btn-primary') : ''); }).join(''), moreTo(CC.length)) });

  var MM = typeof campNameMismatch === 'function' ? campNameMismatch() : [];
  secs.push({ n:MM.length, h:fixSec('\u{1F524}', 'اسم المجمع لا يطابق مربعه وشاخصه', MM.length,
    'الاسم يقول مربعًا أو شاخصًا غير المكتوب في بيانات المجمع — أحدُهما خطأ. صحّح الحقل الخطأ من «✎ صحّح».',
    MM.slice(0, cap).map(function(o){ return fixRowX(o.x, esc(t('الاسم')) + ': ' + esc(o.nSq) + ' / ' + esc(o.nSign) + ' \u00b7 ' + esc(t('البيانات')) + ': ' + esc(o.x.sq || '\u2014') + ' / ' + esc(o.x.sign || '\u2014'), ''); }).join(''), moreTo(MM.length)) });

  var FAR = typeof dqFar === 'function' ? dqFar() : [];
  secs.push({ n:FAR.length, h:fixSec('\u{1F4CD}', 'نقطة بعيدة عن قطاعها', FAR.length,
    'إحداثياتُها بعيدة عن باقي نقاط قطاعها — غالبًا رقم مكتوب خطأ أو التقاط موقعٍ من مكانٍ آخر. افتحها على الخريطة وحرّكها لمكانها أو صحّح الإحداثيات.',
    FAR.slice(0, cap).map(function(x){ return fixRowX(x, (+x.lat).toFixed(5) + ', ' + (+x.lng).toFixed(5), ''); }).join(''), moreTo(FAR.length)) });

  var NS = typeof dqNoSign === 'function' ? dqNoSign() : [], NC = typeof dqNoCo === 'function' ? dqNoCo() : [];
  secs.push({ n:NS.length, h:fixSec('\u{1F3F7}', 'مجمع بلا مربعٍ أو شاخص', NS.length,
    'بلا مربعٍ أو شاخص لا يُعرَف المجمع في الميدان ولا يُطابَق بلوحته. صحّحه من لوحة المجمع.',
    NS.slice(0, cap).map(function(x){ return fixRowX(x, esc(t('مربع')) + ' ' + esc(x.sq || '\u2014') + ' \u00b7 ' + esc(t('شاخص')) + ' ' + esc(x.sign || '\u2014'), ''); }).join(''), moreTo(NS.length)) });
  secs.push({ n:NC.length, h:fixSec('\u{1F3E2}', 'مجمع بلا شركة', NC.length,
    'بلا شركة خدمةٍ لا يُعرَف من يُتواصل معه للتركيب. اختر الشركة من القائمة الموحّدة.',
    NC.slice(0, cap).map(function(x){ return fixRowX(x, '', ''); }).join(''), moreTo(NC.length)) });
  var total = secs.reduce(function(a, s){ return a + (s.n ? 1 : 0); }, 0);

  secs.sort(function(a, b){ return (b.n ? 1 : 0) - (a.n ? 1 : 0); });
  return '<p class="lede" style="margin:0 0 10px">' + esc(t(total ? 'ما يبدو غير معتادٍ في البيانات — كل نوعٍ بعدده وسببه ونقاطه وزر الحل. ما تصحّحه هنا يُسجَّل باسمك ويصل كل الأجهزة.' : 'لا شيء غير معتادٍ في البيانات الآن.')) + '</p>'
    + secs.map(function(s){ return s.h; }).join('');
}
