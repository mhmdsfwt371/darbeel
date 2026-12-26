/* Projects: switching between them, starting one in a minute from a template or from a finished project, and changing everything a project is made of from its own screens. */
PV.PRJS_AT = 0; PV.NP = null; PV.PSEL = {};
function prjsMapLocal(){ if (!PV.PRJS){ try { PV.PRJS = JSON.parse(lsGet('drb.prjs') || '{}') || {}; } catch (e){ PV.PRJS = {}; } } return PV.PRJS; }
function prjPullLocal(force){
  if (!FB.ready || !FB.db || (!force && Date.now() - PV.PRJS_AT < 6e4)) return Promise.resolve(); PV.PRJS_AT = Date.now();
  return DB.col('projects').get().then(function(sn){ var m = {}; sn.forEach(function(d){ m[d.id] = d.data(); }); PV.PRJS = m; lsSet('drb.prjs', JSON.stringify(m)); var me = m[PV.PID];
    if (me && (+me._at || 0) > (+PV.PRJ._at || 0) && !PV.PRJ_DIRTY){ var was = JSON.stringify([PV.PRJ.types, PV.PRJ.zones, PV.PRJ.items]); prjPut(me); if (prjGen() && JSON.stringify([me.types, me.zones, me.items]) !== was) prjVocab(); render(1); } prjChip(); if (document.getElementById('prjList')) prjSheet(); }).catch(function(e){ softErr('سحب المشاريع', e, ''); });
}
/* Configured cloud projects require an authenticated UID and current server evidence.
 * Keep the standalone local demo's previous behavior; this is not full tenant cache isolation.
 */
function prjCloudScoped(){ return !!(PV.FB_CFG && PV.FB_CFG.apiKey); }
function prjCloudUid(){
  var u = FB && FB.auth && FB.auth.currentUser, uid = u && typeof u.uid === 'string' ? u.uid : '';
  return uid && STATE.meta && STATE.meta.uid === uid ? uid : '';
}
function prjClearIndexUI(){
  if (typeof document !== 'undefined' && document.getElementById){
    var e = document.getElementById('prjList'); if (e) e.textContent = '';
  }
}
function prjResetProjectIndex(){
  if (!prjCloudScoped()) return; // Preserve offline demo storage; do not erase user data.
  PV.PRJS_SCOPE_UID = null; PV.PRJS = Object.create(null); PV.PRJS_ADMIN = false; PV.PRJS_AT = 0;
  PV.PRJS_REQ = (PV.PRJS_REQ || 0) + 1; prjClearIndexUI();
}
function prjScopeSync(){
  var uid = prjCloudUid();
  if (PV.PRJS_CLOUD_INDEX !== true || PV.PRJS_SCOPE_UID !== uid){
    prjResetProjectIndex(); PV.PRJS_SCOPE_UID = uid; PV.PRJS_CLOUD_INDEX = true;
  }
  return uid;
}
function prjsMap(){
  if (!prjCloudScoped()){ if (PV.PRJS_CLOUD_INDEX === true){ PV.PRJS = null; PV.PRJS_CLOUD_INDEX = false; PV.PRJS_SCOPE_UID = null; PV.PRJS_ADMIN = false; PV.PRJS_AT = 0; PV.PRJS_REQ = (PV.PRJS_REQ || 0) + 1; } return prjsMapLocal(); }
  prjScopeSync(); return PV.PRJS || (PV.PRJS = Object.create(null));
}
function prjRememberIndex(){
  if (!prjCloudScoped()) lsSet('drb.prjs', JSON.stringify(PV.PRJS));
}
function prjCloudBackendReady(){ return !!(FB.ready && FB.db && !(typeof window !== 'undefined' && window.firebase && window.firebase.local === true)); }
function prjRequestActive(uid, req){
  return prjCloudScoped() && prjCloudBackendReady() && prjScopeSync() === uid && PV.PRJS_REQ === req;
}
function prjIn(p){ return typeof FB.open === 'function' ? FB.open(p) : p; }
function prjPull(force){
  if (!prjCloudScoped()){ prjsMap(); return prjPullLocal(force); }
  var uid = prjScopeSync();
  if (!uid || !prjCloudBackendReady()){ PV.PRJS = Object.create(null); PV.PRJS_ADMIN = false; prjClearIndexUI(); return Promise.resolve(); }
  if (!force && Date.now() - PV.PRJS_AT < 6e4) return Promise.resolve();
  PV.PRJS_AT = Date.now(); var req = PV.PRJS_REQ = (PV.PRJS_REQ || 0) + 1, u = FB.auth.currentUser;
  var claim = (u && typeof u.getIdTokenResult === 'function') ?
    Promise.resolve().then(function(){ return u.getIdTokenResult(); }).then(function(x){ return !!(x && x.claims && x.claims.project_admin === true); }).catch(function(){ return false; }) :
    Promise.resolve(false);
  return claim.then(function(admin){
    if (!prjRequestActive(uid, req)) return null;
    var q = DB.col('projects');
    if (!admin) q = q.where('team', 'array-contains', uid);
    return q.get({ source:'server' }).then(function(sn){ return { sn:sn, admin:admin }; });
  }).then(function(result){
    if (!result || !prjRequestActive(uid, req)) return;
    var m = Object.create(null);
    result.sn.forEach(function(d){
      var p = prjIn(d.data() || {});
      if (d.id !== 'main' && (result.admin || (Array.isArray(p.team) && p.team.indexOf(uid) !== -1))) m[d.id] = p;
    });
    PV.PRJS = m; PV.PRJS_ADMIN = result.admin; // Cloud index is memory-only.
    var me = m[PV.PID]; if (!me && PV.PID !== 'main'){ prjRevoked(); return; }
    if (me && (+me._at || 0) > (+PV.PRJ._at || 0) && !PV.PRJ_DIRTY){
      var was = JSON.stringify([PV.PRJ.types, PV.PRJ.zones, PV.PRJ.items]);
      prjPut(me); if (prjGen() && JSON.stringify([me.types, me.zones, me.items]) !== was) prjVocab(); render(1);
    }
    if (me) prjChip();
    if (typeof document !== 'undefined' && document.getElementById('prjList')) prjSheet();
  }).catch(function(e){
    if (!prjRequestActive(uid, req)) return;
    PV.PRJS = Object.create(null); PV.PRJS_ADMIN = false; prjClearIndexUI(); softErr('سحب المشاريع', e, '');
  });
}
/* Keeps the profile this window works by, on the device too. */
function prjPut(P){ PV.PRJ = PV.PID === 'main' ? Object.assign({}, PV.PRJ_MAIN, P, { classic:true, id:'main' }) : P; lsSet('drb.prj.' + PV.PID, JSON.stringify(PV.PRJ)); prjTouch(); }
function prjVocab(){
  CAT_DEF = prjTypes(); CAT_DEF_BASE = JSON.parse(JSON.stringify(CAT_DEF)); STATE.types = {}; STATE.items = []; DATA.items = prjItems(); TAX_G = prjZones(); TAX_T = Object.keys(CAT_DEF).map(function(k){ return CAT_DEF[k].l; }); PV.MX_ZONES = prjZones(); PV.TAX_DEF = {}; Object.keys(CAT_DEF).forEach(function(k){ PV.TAX_DEF[CAT_DEF[k].l] = CAT_DEF[k]; });
  VISIT_WHY = PV.PRJ.why || PV.TPL_WHY; CHAL_CATS = PV.PRJ.cc || PV.TPL_CC; CFG_VER++; PV.KIT_MEMO = null; catCached.why = catCached.cc = null; PV.WKEY_CACHE.map = null; if (typeof statBump === 'function') statBump();
}
/* One change to the project: kept here, sent to everyone. */
function prjSave(patch, say){
  if (!prjMay()){ toast(t('إعدادات المشروع للمهندس وحده')); return false; }
  var P = Object.assign({}, PV.PRJ, patch, { _at:Date.now(), by:STATE.meta.name || '' }); PV.PRJ_DIRTY = 1; prjPut(P); prjsMap()[PV.PID] = PV.PRJ; prjRememberIndex(); if (prjGen()) prjVocab();
  if (prjGen() && patch.items) patch.items.forEach(function(i){ [['itPts', +i.pts || 1], ['itPrice', +i.price || 0], ['itPrep', +i.prep || 0], ['itAsm', +i.asm || 0]].forEach(function(a){ if (cfgGet(a[0], i.code) !== a[1]) cfgSet(a[0], i.code, a[1]); }); });
  var doc = Object.assign({}, PV.PRJ); if (PV.PID === 'main'){ delete doc.classic; } CORE.set('projects', PV.PID, doc); setTimeout(function(){ PV.PRJ_DIRTY = 0; }, 4000);
  logEvent('إعدادات المشروع: ' + (say || Object.keys(patch).join('، ')), ''); prjChip(); return true;
}
function prjMay(){ return may('settings') && rankOf(ROLE) >= rankOf('engineer'); }
function prjSees(P){ if (prjCloudScoped()){ var uid = prjScopeSync(); return !!(uid && P && P.id !== 'main' && (PV.PRJS_ADMIN === true || (Array.isArray(P.team) && P.team.indexOf(uid) !== -1))); } return !P.team || !P.team.length || rankOf(ROLE) >= rankOf('engineer') || P.team.indexOf((STATE.meta || {}).uid || '') > -1 || P.team.indexOf(STATE.meta.name || '') > -1; }
function prjAll(){ var m = prjsMap(), cloud = prjCloudScoped(), L = Object.keys(m).map(function(k){ return cloud ? Object.assign(Object.create(null), m[k], { id:k }) : Object.assign({ id:k }, m[k]); }); if (!cloud && !m[PV.PID]) L.push(PV.PRJ); return L.filter(function(P){ return prjSees(P) && (!P.gone || P.id === PV.PID); }).sort(function(a, b){ return a.id === PV.PID ? -1 : b.id === PV.PID ? 1 : (+b.at || 0) - (+a.at || 0); }); }
function prjSwitch(pid, page){
  if (pid === PV.PID){ prjClose(); return; } var P = prjsMap()[pid]; if (!P || (prjCloudScoped() && !prjSees(Object.assign(Object.create(null), P, { id:pid })))) return;
  toast(t('يُفتح') + ' ' + prjNm(P)); try { if (CORE.flush) CORE.flush(); } catch (e){ LS_ERR = e; }
  var go = function(){ try { localStorage.setItem('drb.pid', pid); if (pid === 'main') localStorage.setItem('drb.prj.main', JSON.stringify(P)); else localStorage.setItem('drb.prj.' + pid, JSON.stringify(P)); if (page) localStorage.setItem(pid === 'main' ? 'drb14.page' : 'drb14.page@' + pid, JSON.stringify({ at:Date.now(), cur:page, tab:'' })); } catch (e){ LS_ERR = e; }
    if (LDB.flush) LDB.flush(); if (PV.TABX) PV.TABX.save(); setTimeout(function(){ if (PV.PRJ_GO) PV.PRJ_GO(pid); else location.reload(); }, 350); };
  var n = 0, wait = function(){ if ((STATE.queue || []).length && n++ < 12){ setTimeout(wait, 150); return; } if (typeof CORE.persist === 'function') try { CORE.persist(); } catch (e){ LS_ERR = e; }
    var reg = pid === 'main' || !FB.db ? Promise.resolve() : FB.db.collection('projects/' + pid + '/settings').doc('registry').get().then(function(x){ var d2 = x && x.exists ? regDecode(x.data()) : null; if (d2 && !regEmpty(d2)) localStorage.setItem('drb.reg@' + pid, JSON.stringify(d2)); }).catch(function(e){ LS_ERR = e; });
    Promise.race([reg, new Promise(function(r){ setTimeout(r, 5000); })]).then(go); }; wait();
}
/* Which project this is, always in sight. */
function prjChip(){
  var b = document.getElementById('prjBtn'), host = document.querySelector('.sidebar .brand'); if (!host) return; if (!b){ b = document.createElement('button'); b.type = 'button'; b.id = 'prjBtn'; b.setAttribute('data-prj', 'sheet'); host.parentNode.insertBefore(b, host.nextSibling); }
  var P = PV.PRJ, h = '<i style="background:' + esc(P.clr || '#0E7C66') + '">' + esc(P.ic || '\u{1F3DF}\uFE0F') + '</i><span><b>' + esc(t(P.name)) + '</b><small>' + esc(t(P.client || prjTplName(P))) + '</small></span><em aria-hidden="true">\u2304</em>'; if (b.innerHTML !== h) b.innerHTML = h; b.setAttribute('aria-label', t('المشاريع'));
  var m = document.getElementById('prjTop'), c = document.getElementById('crumb'); if (c && !m){ m = document.createElement('button'); m.type = 'button'; m.id = 'prjTop'; m.setAttribute('data-prj', 'sheet'); c.parentNode.insertBefore(m, c); } if (m){ m.textContent = P.ic || '\u{1F3DF}\uFE0F'; m.setAttribute('aria-label', t('المشاريع') + ': ' + t(P.name)); m.title = t(P.name); }
}
function prjTplName(P){ return (PV.TPL[P.tpl] || {}).n || 'فعاليات ومواسم'; }
PV.STG_N = { plan:'التخطيط', survey:'المسح الميداني', exec:'التنفيذ', hand:'التسليم', eval:'التقييم', done:'مغلق' };
function prjPath(st, small, S){ var pc = S && S.n && st !== 'done' ? { survey:(S.sa == null ? S.sv : S.sa) / S.n, exec:S.ins / S.n, hand:S.hand / S.n } : {}, i = PV.STAGES.map(function(s){ return s[0]; }).indexOf(st); if (st === 'done') i = 5; return '<ol class="pj-path' + (small ? ' sm' : '') + '">' + PV.STAGES.map(function(s, k){ var half = k < i && pc[s[0]] != null && pc[s[0]] < 1; return '<li class="' + (half ? 'half' : k < i ? 'ok' : k === i ? 'on' : '') + '"' + (k === i ? ' aria-current="step"' : '') + '><i>' + (half ? nm(Math.floor(pc[s[0]] * 100)) + pctS() : k < i ? '\u2713' : nm(k + 1)) + '</i><span>' + esc(t(s[1])) + '</span></li>'; }).join('') + '</ol>'; }
/* A project's name as its owner wrote it: the open project's own wording never touches another one's name. */
function pctS(){ return LANG === 'ar' ? '٪' : '%'; }
function prjNm(P){
  var s = PV.SAY, g = PV.GSAY; if (P.id !== PV.PID) PV.SAY = PV.GSAY = null;
  try { return t(P.name); } finally { PV.SAY = s; PV.GSAY = g; }
}
function prjCard(P){
  var S = P.id === PV.PID ? prjSum() : P.sum, st = S ? prjStage(S, P) : P.stage || 'plan', pc = S && S.n ? Math.floor(S.hand / S.n * 100) : null, left = P.end ? isoGap(dayKey(Date.now()), P.end) : null;
  return '<button type="button" class="pj-card' + (P.id === PV.PID ? ' cur' : '') + '" data-prjgo="' + esc(P.id) + '" style="--pj:' + esc(P.clr || '#0E7C66') + '"><i class="pj-ic">' + esc(P.ic || '\u{1F3DF}\uFE0F') + '</i><span class="hm-m"><b>' + esc(prjNm(P)) + '</b><small>' + [esc(t(prjTplName(P))), esc(geoName(P.geo || 'SA')), S && S.n ? esc(nPts(S.n)) : ''].filter(Boolean).join(' \u00b7 ') + '</small>' + prjPath(st, 1, S) + '</span><span class="pj-e">' + (P.id === PV.PID ? '<em>' + esc(t('مفتوح')) + '</em>' : '') + (pc != null ? '<b class="num">' + nm(pc) + pctS() + '</b><small>' + esc(t('سُلّم')) + '</small>' : '') + (st !== 'done' && left != null ? '<small class="' + (left < 0 ? 'bad' : '') + '">' + esc(left < 0 ? t('فات موعده') : (LANG === 'ar' ? t('باقي') + ' ' + hmDn(left) : hmDn(left) + ' ' + t('باقية على الموعد'))) + '</small>' : '') + '</span></button>';
}
function prjSheet(){ prjPull(); shBox('المشاريع', '<div id="prjList" class="pj-list">' + prjAll().map(prjCard).join('') + '</div>', (prjMay() ? btn('مشروع جديد', 'btn-primary', ' data-prj="new"') : '') + (tmMay() ? '<button type="button" class="btn btn-secondary" data-prj="team">' + esc(ordSay('فريق المشروع', 'Project team')) + '</button>' : '') + ordButtons() + btn('إغلاق', 'btn-quiet', ' data-prj="close"')); }
/* Who works in this project. On a real cloud only the owner changes it, and the access rules say the same. */
function tmMay(){ return prjCloudOn() && prjGen() && isBossHere(); }
function tmOpen(){
  if (!tmMay()) return; PV.TM = null; shBox('المشاريع', '<p class="hint">' + esc(t('جارٍ التحميل')) + '</p>', btn('إغلاق', 'btn-quiet', ' data-prj="close"'));
  FB.db.collection('users').get().then(function(sn){ PV.TM = []; sn.forEach(function(d){ var u = d.data() || {}; if (u.active !== false && !u.deleted) PV.TM.push({ id:d.id, n:u.name || u.user || d.id, r:u.role || '' }); }); tmDraw(); }).catch(function(e){ softErr('فريق المشروع', e, 'تعذّر التحميل'); });
}
function tmDraw(){
  var T = Array.isArray(PV.PRJ.team) ? PV.PRJ.team : [];
  shBox('المشاريع', '<h3>' + esc(ordSay('فريق ', 'Team of ')) + esc(prjNm(PV.PRJ)) + '</h3><p class="hint">' + esc(ordSay('من لم تحدده لا يرى المشروع.', 'Anyone not ticked cannot see the project.')) + '</p><div class="pj-mix">'
    + PV.TM.map(function(u){ var on = T.indexOf(u.id) > -1, me = u.id === (STATE.meta || {}).uid; return '<label><span>' + esc(u.n) + ' · ' + esc(t((ROLES[u.r] || {}).n || u.r)) + '</span><input type="checkbox" style="width:24px;height:24px" data-tmu="' + esc(u.id) + '"' + (on ? ' checked' : '') + (me ? ' disabled' : '') + '></label>'; }).join('') + '</div>', btn('إغلاق', 'btn-quiet', ' data-prj="close"'));
}
function tmSet(uid, on){ if (!tmMay()) return false; var T = (Array.isArray(PV.PRJ.team) ? PV.PRJ.team : []).filter(function(x){ return x !== uid; }); if (on) T.push(uid); return prjSave({ team:T }, 'فريق المشروع'); }
/* On a real cloud, every way in ends here: a first password is changed before anything else, then the owner starts a first project and everyone else picks from theirs. */
function prjWelcome(){
  if (!prjCloudOn() || !(STATE.meta || {}).uid || !FB.db) return;
  var go = function(){
    if (PW){ setTimeout(go, 700); return; } if (prjGen()) return;
    prjPull(true).then(function(){ if (!prjAll().length && isBossHere()) npOpen(); else prjSheet(); });
  };
  FB.db.collection('users').doc(STATE.meta.uid).get().then(function(d){ if (d.exists && (d.data() || {}).mustChange && !PW) pwOpen(true); }).catch(function(e){ LS_ERR = e; }).then(go);
}
function prjClose(){ PV.NP = null; shClose(); }

/* A new project: what it is, where, and when. The rest comes ready from the template. */
function npOpen(from){ var td = dayKey(Date.now()), g = prjGeo(); PV.NP = { tpl:'', geo:PV.PRJ.geo || 'SA', start:td, end:isoAdd(td, 120), name:'', client:'', budget:'', from:from || '', mix:{}, zones:'' }; if (from) PV.NP.tpl = PV.PRJ.tpl; npDraw(); }
function npBase(){ var N = PV.NP; return N.from ? prjReuse() : tplBuild(N.tpl || 'blank'); }
function npKeep(){ var N = PV.NP; if (!N) return; ['name', 'client', 'start', 'end', 'budget', 'zones'].forEach(function(k){ var e = document.getElementById('np_' + k); if (e) N[k] = e.value; }); var m = document.querySelectorAll('[data-npn]'); if (m.length){ N.mix = {}; Array.prototype.forEach.call(m, function(e){ N.mix[e.getAttribute('data-npn')] = Math.max(0, Math.floor(cfgN(e.value))); }); } }
function npDraw(){
  var N = PV.NP, G = Object.keys(PV.GEO).sort(function(a, b){ return arCmp(geoName(a), geoName(b)); }), base = N.tpl ? npBase() : null, g = PV.GEO[N.geo], f = function(k, l, ty, x){ return '<div class="field"><label for="np_' + k + '">' + esc(t(l)) + '</label><input id="np_' + k + '" type="' + (ty || 'text') + '" value="' + esc(N[k]) + '" dir="auto"' + (x || '') + '></div>'; };
  var tpl = N.from ? '<p class="hm-sub">' + esc(t('من مشروع')) + ' <b>' + esc(t(PV.PRJ.name)) + '</b></p>' : '<div class="pj-tpl">' + Object.keys(PV.TPL).map(function(k){ var T = PV.TPL[k]; return '<button type="button" data-nptpl="' + k + '" class="' + (N.tpl === k ? 'on' : '') + '" aria-pressed="' + (N.tpl === k) + '" style="--pj:' + T.c + '"><i>' + esc(T.i) + '</i><b>' + esc(t(T.n)) + '</b><small>' + esc(Object.keys(T.types).map(function(x){ return t(T.types[x].l); }).join('، ')) + '</small></button>'; }).join('') + '</div>';
  var more = !base ? '' : '<div class="grid cols-2">' + f('name', 'اسم المشروع') + f('client', 'العميل') + '<div class="field"><label for="np_geo">' + esc(t('البلد')) + '</label><select id="np_geo">' + G.map(function(c){ return '<option value="' + c + '"' + (c === N.geo ? ' selected' : '') + '>' + esc(geoName(c)) + '</option>'; }).join('') + '</select></div>' + f('budget', t('الميزانية') + ' (' + curName(g[1]) + ')', 'number', ' min="0" inputmode="numeric"') + f('start', 'البداية', 'date') + f('end', 'النهاية', 'date') + '</div>'
    + '<div class="pj-geo">' + [[t('التوقيت'), tzName(g[0])], [t('العملة'), curName(g[1])], [t('الإجازة'), dowNames(g[3])], [t('القياس'), t(g[4] === 'ft' ? 'قدم' : 'متر')]].map(function(x){ return '<span><small>' + esc(x[0]) + '</small><b>' + esc(x[1]) + '</b></span>'; }).join('') + '</div>'
    + '<div class="field"><label for="np_zones">' + esc(t('المناطق')) + '</label><input id="np_zones" dir="auto" value="' + esc(N.zones || base.zones.map(function(z){ return t(z); }).join('، ')) + '"></div>'
    + '<h3>' + esc(t('كم نقطة في كل منطقة')) + '</h3><div class="pj-mix">' + Object.keys(base.types).map(function(k){ return '<label><span>' + esc(base.types[k].i) + ' ' + esc(t(base.types[k].l)) + '</span><input type="number" min="0" inputmode="numeric" data-npn="' + esc(k) + '" value="' + esc(N.mix[k] || '') + '" placeholder="' + nm(0) + '"></label>'; }).join('') + '</div>';
  shBox('مشروع جديد', ordBrief(N) + tpl + more, (base ? btn('أنشئ المشروع', 'btn-primary', ' data-prj="make"') : '') + btn('إلغاء', 'btn-quiet', ' data-prj="close"'));
}
function curLong(c){ try { return new Intl.DisplayNames([LANG], { type:'currency' }).of(c) || c; } catch (e){ return c; } }
function dowNames(L){ return L.map(function(d){ return new Date(Date.UTC(2027, 0, 3 + d)).toLocaleDateString(locOf(), { weekday:'long', timeZone:'UTC' }); }).join(LANG === 'en' ? ', ' : '، '); }
function splitL(v){ return String(v || '').split(/[،,;\n]+/).map(function(x){ return x.trim(); }).filter(function(x, i, a){ return x && a.indexOf(x) === i; }); }
function ptCode(P, ty){ var L = Object.keys(P.types || {}); return 'T' + (L.indexOf(ty) + 1); }
function npMake(){
  npKeep(); var N = PV.NP, b = npBase(), nmv = N.name.trim(), at = Date.now(), me = STATE.meta.name || ''; if (!nmv){ toast(t('اكتب اسم المشروع')); var e = document.getElementById('np_name'); if (e) e.focus(); return; }
  if (!N.start || !N.end || N.end <= N.start){ toast(t('موعد النهاية بعد البداية')); return; }
  var id = 'p' + at.toString(36), P = Object.assign(b, { id:id, name:nmv, client:N.client.trim(), geo:N.geo, start:N.start, end:N.end, budget:cfgN(N.budget), warranty:12, code:'P' + at.toString(36).slice(-3).toUpperCase(), status:'live', closed:'', team:prjCloudScoped() ? [prjCloudUid()] : [], lang:LANG, at:at, by:me, zones:splitL(N.zones).length ? splitL(N.zones) : b.zones }), L = [];
  if (N.order){ P.order = N.order; P.brief = N.brief; }
  P.contractor = PV.PRJ.contractor || ''; P.zones.forEach(function(z){ Object.keys(P.types).forEach(function(ty){ for (var i = 0; i < Math.min(2000, N.mix[ty] || 0); i++) L.push({ zone:z, type:ty }); }); });
  var seq = {}; L.forEach(function(x){ var q = seq[x.type] = (seq[x.type] || 0) + 1; x.id = P.code + '-' + ptCode(P, x.type) + '-' + ('000' + q).slice(-4); x.name = t(x.type) + ' ' + nm(q); x.sign = String(q); });
  prjCreate(P, L).then(function(){ prjsMap()[id] = P; prjRememberIndex(); shClose(); prjSwitch(id, 'prj'); }).catch(function(err){ softErr('إنشاء مشروع', err, 'لم يُنشأ المشروع، أعد المحاولة'); });
}
function prjCreate(P, sites){
  var was = PV.PID, docs = prjDocs(P, sites, STATE.meta.name || '', Date.now()), W = [], u = (typeof FB === 'object' && FB.uid) || ''; if (P.keep){ docs.settings.pmo = { lessons:P.keep, stake:{}, wplan:{}, retros:{} }; delete P.keep; }
  Object.keys(docs).forEach(function(c){ Object.keys(docs[c]).forEach(function(k){ W.push(['projects/' + P.id + '/' + c, k, docs[c][k]]); }); });
  P.sum = { n:sites.length, sv:0, ins:0, ok:0, hand:0, at:Date.now() }; P.stage = 'plan'; var b = FB.db.batch(), now = Date.now(); W.forEach(function(w){ b.set(FB.db.collection(w[0]).doc(w[1]), FB.clean(Object.assign({}, w[2], { _at:now, _by:u }))); }); b.set(FB.db.collection('projects').doc(P.id), FB.clean(Object.assign({}, P, { _at:now, _by:u }), prjCloudOn())); return b.commit();
}
/* What a finished project teaches the next one: its real kits, questions, challenges and lessons. */
function prjReuse(){
  var P = JSON.parse(JSON.stringify(PV.PRJ)), K = {}, N = {}; ['id', 'name', 'client', 'start', 'end', 'budget', 'sum', 'stage', 'closed', 'closedAt', 'order', 'brief', 'team', '_at', '_by', 'at', 'by', 'code', 'classic', 'gone'].forEach(function(k){ delete P[k]; }); if (!prjGen()) return tplBuild('blank');
  (STATE.sites || []).forEach(function(s){ var i = STATE.inss[s.id]; if (!i || !i.approved || !i.parts) return; N[s.type] = (N[s.type] || 0) + 1; var k = K[s.type] = K[s.type] || {}; Object.keys(i.parts).forEach(function(c){ k[c] = (k[c] || 0) + cfgN(i.parts[c]); }); });
  Object.keys(K).forEach(function(ty){ var o = {}; Object.keys(K[ty]).forEach(function(c){ var m = K[ty][c] / N[ty]; if (m >= .5) o[c] = Math.round(m); }); if (Object.keys(o).length) P.kits[ty] = o; });
  P.rules = (P.rules || []).map(function(r){ return r.per ? Object.assign({}, r, { off:0 }) : r; }); var C = {}; Object.keys(STATE.recs || {}).forEach(function(k){ (STATE.recs[k].chalCats || []).forEach(function(c){ C[c] = (C[c] || 0) + 1; }); }); P.cc = (P.cc || PV.TPL_CC).slice().sort(function(a, b){ return (C[b.k] || 0) - (C[a.k] || 0); });
  var L = {}; pmoList('lessons').forEach(function(x, i){ L['L' + (i + 1)] = { t:x.t, d:x.d || '', w:t(PV.PRJ.name), c:x.c || '', a:x.a || '', o:x.o || '', at:Date.now(), by:STATE.meta.name || '' }; }); P.keep = L; P.from = PV.PID; return P;
}

/* Settings of the open project. Every table row here is what the field forms, the kits and the reports are built from. */
function ptIn(path, v, x){ return '<input data-pp="' + esc(path) + '" value="' + esc(v == null ? '' : v) + '" dir="auto"' + (x || '') + '>'; }
function ptSel(path, v, L){ return '<select data-pp="' + esc(path) + '">' + L.map(function(o){ return '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(v == null ? '' : v) ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select>'; }
function ptCk(path, v){ return '<label class="pj-ck"><input type="checkbox" data-pp="' + esc(path) + '"' + (v ? ' checked' : '') + '><span></span></label>'; }
function ptDel(path){ return '<button type="button" class="btn btn-quiet btn-sm" data-ppdel="' + esc(path) + '" aria-label="' + esc(t('حذف')) + '">\u2715</button>'; }
function ptAdd(kind, l){ return btn(l, 'btn-secondary btn-sm', ' data-ppadd="' + kind + '"'); }
function ptGuard(h){ return prjMay() ? h() : alertBox('info', 'إعدادات المشروع للمهندس وحده'); }
function prjBasics(){
  var P = PV.PRJ, g = prjGeo(), f = function(l, h){ return '<div class="field"><label>' + esc(t(l)) + '</label>' + h + '</div>'; }, tz = [g.tz].concat(PV.TZ_MORE, Object.keys(PV.GEO).map(function(k){ return PV.GEO[k][0]; })).filter(function(x, i, a){ return a.indexOf(x) === i; }), cu = ['SAR'].concat(Object.keys(PV.GEO).map(function(k){ return PV.GEO[k][1]; })).filter(function(x, i, a){ return a.indexOf(x) === i; });
  var S = prjSum(), st = prjStage(S); return '<section class="hm-hero pj-hero" style="--pj:' + esc(P.clr || '#0E7C66') + '"><div class="hm-tags"><b>' + esc(t(prjTplName(P))) + '</b><span>' + esc(geoName(P.geo || 'SA')) + '</span></div><h2>' + esc(t(P.name)) + '</h2>' + prjPath(st, 0, S) + '</section>'
    + card('بيانات المشروع', '<div class="grid cols-2">' + f('الاسم', ptIn('name', t(P.name))) + f('العميل', ptIn('client', t(P.client || ''))) + f('المقاول', ptIn('contractor', t(P.contractor || ''))) + f('الاستشاري', ptIn('consultant', t(P.consultant || ''))) + (prjGen() ? f('البداية', ptIn('start', P.start, ' type="date"')) + f('النهاية', ptIn('end', P.end, ' type="date"')) + f(t('الميزانية') + ' (' + curName() + ')', ptIn('budget', P.budget, ' type="number" min="0" data-num="1"')) + f('الضمان بالأشهر', ptIn('warranty', P.warranty || 12, ' type="number" min="0" data-num="1"')) : '') + '</div>')
    + card('البلد والوقت والعملة', '<div class="grid cols-2">' + f('البلد', ptSel('geo', P.geo || 'SA', Object.keys(PV.GEO).map(function(k){ return [k, geoName(k)]; }).sort(function(a, b){ return arCmp(a[1], b[1]); }))) + f('المنطقة الزمنية', ptSel('tz', g.tz, tz.map(function(z){ return [z, tzName(z) + ' \u00b7 ' + z.split('/').pop().replace(/_/g, ' ')]; }))) + f('العملة', ptSel('cur', g.cur, cu.map(function(c){ return [c, curLong(c)]; }).sort(function(a, b){ return arCmp(a[1], b[1]); }))) + f('وحدة القياس', ptSel('unit', g.unit, [['m', t('متر')], ['ft', t('قدم')]])) + '</div>'
      + '<div class="field"><label>' + esc(t('أيام الإجازة')) + '</label><div class="chips">' + [0, 1, 2, 3, 4, 5, 6].map(function(d){ var on = g.off.indexOf(d) > -1; return '<button type="button" class="chip' + (on ? ' on' : '') + '" aria-pressed="' + on + '" data-ppoff="' + d + '">' + esc(dowNames([d])) + '</button>'; }).join('') + '</div></div><div class="pj-geo"><span><small>' + esc(t('الوقت الآن في المشروع')) + '</small><b>' + esc(fmtTime(Date.now())) + '</b></span><span><small>' + esc(t('اليوم')) + '</small><b>' + esc(fmtDate(Date.now(), { weekday:'long', day:'numeric', month:'long' })) + '</b></span><span><small>' + esc(t('مثال')) + '</small><b>' + esc(nm(12500) + ' ' + curName()) + '</b></span></div>')
    + (prjGen() ? '<div class="actions">' + (P.closed ? btn('أعد فتح المشروع', 'btn-secondary', ' data-prj="reopen"') : '') + '</div>' : '');
}
function prjTypesTab(){
  var P = PV.PRJ, T = P.types || {}, U = {}; (STATE.sites || []).forEach(function(s){ U[s.type] = (U[s.type] || 0) + 1; }); var R = {}; Object.keys(STATE.inss || {}).forEach(function(k){ var i = STATE.inss[k]; Object.keys((i || {}).parts || {}).concat(Object.keys((((i || {}).solution) || {}).items || {})).forEach(function(c){ R[c] = 1; }); });
  return card('أنواع النقاط', table(['الرمز', 'النوع', 'الاسم على الشاشات', 'اللون', 'الشكل', 'النقاط', ''], Object.keys(T).map(function(k){ var v = T[k], p = 'types.' + k + '.'; return [ptIn(p + 'i', v.i, ' style="width:64px;text-align:center" maxlength="4"'), '<b>' + esc(t(k)) + '</b>', ptIn(p + 'l', t(v.l)), ptIn(p + 'c', v.c, ' type="color"'), ptSel(p + 's', v.s || 'circle', SHAPES.map(function(s){ return [s[0], t(s[1])]; })), nm(U[k] || 0), U[k] ? '' : ptDel('types.' + k)]; })) + '<div class="inline-form"><input id="ppNew_type" dir="auto" placeholder="' + esc(t('نوع جديد')) + '">' + ptAdd('type', 'أضف نوعًا') + '</div>')
    + card('الأجهزة والقطع', table(['الرمز', 'الاسم', t('السعر') + ' (' + curName() + ')', 'النقاط', 'له رقم تسلسلي', ''], (P.items || []).map(function(i, n){ var p = 'items.' + n + '.'; return ['<bdi>' + esc(i.code) + '</bdi>', ptIn(p + 'n', t(i.n)), ptIn(p + 'price', i.price, ' type="number" min="0" data-num="1"'), ptIn(p + 'pts', i.pts, ' type="number" min="0" data-num="1"'), ptCk(p + 'sr', i.sr), R[i.code] ? '' : ptDel('items.' + n)]; })) + '<div class="inline-form"><input id="ppNew_item" dir="auto" placeholder="' + esc(t('اسم الجهاز')) + '">' + ptAdd('item', 'أضف جهازًا') + '</div>');
}
PV.QK = [['num', 'رقم'], ['pick', 'اختيار'], ['multi', 'أكثر من اختيار'], ['text', 'نص']];
PV.QU = [['', '\u2014'], ['len', 'طول'], ['area', 'مساحة'], ['temp', 'حرارة'], ['dBm', 'dBm']];
function prjQsTab(){
  var P = PV.PRJ, Q = P.qs || [], T = Object.keys(typesList()); PV.PQ = PV.PQ || 'sv'; var L = Q.map(function(q, i){ return { q:q, i:i }; }).filter(function(o){ return (o.q.st || 'sv') === PV.PQ && !o.q.off; });
  return '<div class="chips">' + [['sv', 'في المسح'], ['ins', 'عند التركيب']].map(function(x){ return '<button type="button" class="chip' + (PV.PQ === x[0] ? ' on' : '') + '" data-ppq="' + x[0] + '">' + esc(t(x[1])) + '</button>'; }).join('') + '</div>'
    + '<div class="pj-qs">' + L.map(function(o, n){ var q = o.q, p = 'qs.' + o.i + '.'; return '<section class="card"><div class="card-body"><div class="pj-qh"><b class="num">' + nm(n + 1) + '</b>' + ptIn(p + 'l', t(q.l)) + '<button type="button" class="btn btn-quiet btn-sm" data-ppup="' + o.i + '"' + (n ? '' : ' disabled') + ' aria-label="' + esc(t('أعلى')) + '">\u2191</button>' + ptDel('qs.' + o.i) + '</div><div class="pj-qr">' + ptSel(p + 'kind', q.kind, PV.QK.map(function(x){ return [x[0], t(x[1])]; }))
        + (q.kind === 'num' ? ptSel(p + 'u', q.u || '', PV.QU.concat(PV.QU.some(function(x){ return x[0] === (q.u || ''); }) ? [] : [[q.u, q.u]]).map(function(x){ return [x[0], t(x[1])]; })) : '') + (q.kind === 'pick' || q.kind === 'multi' ? ptIn(p + 'o', (q.o || []).map(function(x){ return t(x); }).join('، '), ' data-list="1" placeholder="' + esc(t('الاختيارات بينها فاصلة')) + '"') : '')
        + '<label class="pj-ck"><input type="checkbox" data-pp="' + p + 'req"' + (q.req ? ' checked' : '') + '><span>' + esc(t('إلزامي')) + '</span></label></div><div class="chips">' + T.map(function(ty){ var on = !q.ty || !q.ty.length || q.ty.indexOf(ty) > -1; return '<button type="button" class="chip' + (on ? ' on' : '') + '" aria-pressed="' + on + '" data-ppty="' + o.i + '|' + esc(ty) + '">' + esc(t((typesList()[ty] || {}).l || ty)) + '</button>'; }).join('') + '</div></div></section>'; }).join('') + '</div>'
    + '<div class="inline-form"><input id="ppNew_q" dir="auto" placeholder="' + esc(t('سؤال جديد')) + '">' + ptAdd('q', 'أضف سؤالًا') + '</div>';
}
function prjKitsTab(){
  var P = PV.PRJ, T = P.types || {}, I = P.items || [], it = I.map(function(i){ return [i.code, t(i.n)]; }), qs = (P.qs || []).filter(function(q){ return q.st !== 'ins' && !q.off; }), qn = function(k){ var q = prjQ(k); return q ? t(q.l) : k; };
  return card('الأجهزة المعتادة لكل نوع', '<div class="pj-kits">' + Object.keys(T).map(function(k){ var K = (P.kits || {})[k] || {}, rest = it.filter(function(x){ return !(x[0] in K); }); return '<div><h3>' + esc(T[k].i) + ' ' + esc(t(T[k].l)) + '</h3>' + Object.keys(K).map(function(c){ return '<div class="fm-part"><label>' + esc(itemName(c) === c ? c : t(itemName(c))) + '</label><input type="number" min="0" data-num="1" data-pp="kits.' + esc(k) + '.' + esc(c) + '" value="' + esc(K[c]) + '"></div>'; }).join('') + (rest.length ? '<select data-ppkit="' + esc(k) + '" aria-label="' + esc(t('أضف قطعة')) + '"><option value="">' + esc(t('أضف قطعة')) + '</option>' + rest.map(function(x){ return '<option value="' + esc(x[0]) + '">' + esc(x[1]) + '</option>'; }).join('') + '</select>' : '') + '</div>'; }).join('') + '</div>')
    + card('ما تغيّره إجابات المسح', (P.rules || []).length ? table(['إذا كان', '', 'القيمة', 'أضف', 'العدد', ''], (P.rules || []).map(function(r, n){ var p = 'rules.' + n + '.', k = r.per || r.q, q = prjQ(k), it2 = ptSel(p + 'code', r.code, it); return r.per ? [ptSel(p + 'per', r.per, qs.filter(function(x){ return x.kind === 'num'; }).map(function(x){ return [x.k, t(x.l)]; })), esc(t('لكل')), ptIn(p + 'each', r.each, ' type="number" min="1" data-num="1"'), it2, ptIn(p + 'n', r.n, ' type="number" min="1" data-num="1"'), ptDel('rules.' + n)]
        : [ptSel(p + 'q', r.q, qs.map(function(x){ return [x.k, t(x.l)]; })), ptSel(p + 'op', r.op, [['=', '='], ['!=', '\u2260'], ['>', '>'], ['<', '<']]), q && q.o ? ptSel(p + 'v', r.v, q.o.map(function(x){ return [x, t(x)]; })) : ptIn(p + 'v', r.v), it2, ptIn(p + 'n', r.n, ' type="number" min="1" data-num="1"'), ptDel('rules.' + n)]; })) : '', ptAdd('rule', 'أضف قاعدة') + ' ' + ptAdd('per', 'قاعدة بالعدد'));
}
function prjZonesTab(){
  var P = PV.PRJ, U = {}, C = P.cc || PV.TPL_CC, W = P.why || PV.TPL_WHY; (STATE.sites || []).forEach(function(s){ U[s.zone] = (U[s.zone] || 0) + 1; });
  return card('المناطق', table(['المنطقة', 'النقاط', ''], prjZones().map(function(z, i){ return [U[z] ? '<b>' + esc(t(z)) + '</b>' : ptIn('zones.' + i, t(z)), nm(U[z] || 0), U[z] ? '' : ptDel('zones.' + i)]; })) + '<div class="inline-form"><input id="ppNew_zone" dir="auto" placeholder="' + esc(t('منطقة جديدة')) + '">' + ptAdd('zone', 'أضف منطقة') + '</div>')
    + card('الجهات', table(['الجهة', 'دورها', ''], (P.parties || []).map(function(x, i){ return [ptIn('parties.' + i + '.v', t(x.v || (x.k === 'owner' ? P.client : x.k === 'contractor' ? P.contractor : x.k === 'consultant' ? P.consultant : '') || '')), ptIn('parties.' + i + '.n', t(x.n)), i > 1 ? ptDel('parties.' + i) : '']; })) + '<div class="inline-form"><input id="ppNew_party" dir="auto" placeholder="' + esc(t('جهة جديدة')) + '">' + ptAdd('party', 'أضف جهة') + '</div>')
    + card('أسباب تعذّر المسح', table(['السبب', 'عند من', 'صورة إثبات', ''], W.map(function(x, i){ return [ptIn('why.' + i + '.n', t(x.n)), ptIn('why.' + i + '.who', t(x.who || '')), ptCk('why.' + i + '.photo', x.photo), i > 4 ? ptDel('why.' + i) : '']; }))) + card('تحديات التركيب', table(['التحدي', 'عند من', ''], C.map(function(x, i){ return [ptIn('cc.' + i + '.n', t(x.n)), ptIn('cc.' + i + '.who', t(x.who || '')), ptDel('cc.' + i)]; })) + '<div class="inline-form"><input id="ppNew_cc" dir="auto" placeholder="' + esc(t('تحدٍّ جديد')) + '">' + ptAdd('cc', 'أضف تحديًا') + '</div>');
}
function prjCritTab(){ var C = PV.PRJ.crit || PV.TPL_CRIT; return card('معايير النجاح', table(['المعيار', '', 'المستهدف', 'الوحدة', 'مُفعّل'], C.map(function(c, i){ return ['<b>' + esc(t(c.n)) + '</b>', esc(critOp(c.op)), ptIn('crit.' + i + '.v', c.v, ' type="number" data-num="1"'), esc(t(c.u)), ptCk('crit.' + i + '.on', !c.off)]; }))); }
/* Points: pasted from a sheet, or added by count. A point needs a type and an area; its place on the map may come later from the survey. */
function prjPtsTab(){
  var T = Object.keys(typesList()), U = {}; (STATE.sites || []).forEach(function(s){ var k = s.zone + '|' + s.type; U[k] = (U[k] || 0) + 1; }); var R = PV.PP_READ;
  return card('النقاط', table(['المنطقة'].concat(T.map(function(k){ return typesList()[k].l; })), prjZones().map(function(z){ return ['<b>' + esc(t(z)) + '</b>'].concat(T.map(function(k){ return '<span class="pj-n"><b class="num">' + nm(U[z + '|' + k] || 0) + '</b><input type="number" min="0" inputmode="numeric" placeholder="+" data-ppn="' + esc(z) + '|' + esc(k) + '" aria-label="' + esc(t('أضف')) + '"></span>'; })); })), btn('أضف العدد', 'btn-secondary btn-sm', ' data-prj="addn"'))
    + card('لصق من جدول', '<textarea id="ppPaste" rows="6" dir="auto" placeholder="' + esc([t('الاسم'), t('النوع'), t('المنطقة'), t('خط العرض'), t('خط الطول')].join('\t')) + '">' + esc(PV.PP_TXT || '') + '</textarea>' + (R ? '<p class="' + (R.bad.length ? 'hm-why' : 'hm-sub') + '">' + esc(nPts(R.ok.length) + ' ' + t('جاهزة للإضافة')) + (R.bad.length ? ' \u00b7 ' + esc(t('صفوف غير مقروءة') + ': ' + R.bad.slice(0, 6).map(function(x){ return nm(x[0]) + ' (' + t(x[1]) + ')'; }).join('، ')) : '') + '</p>' : ''), btn('اقرأ', 'btn-secondary btn-sm', ' data-prj="read"') + (R && R.ok.length ? ' ' + btn(t('أضف') + ' ' + nPts(R.ok.length), 'btn-primary btn-sm', ' data-prj="addp"') : ''));
}
function ppRead(txt){
  var out = { ok:[], bad:[] }, T = typesList(), byT = {}, have = {}; Object.keys(T).forEach(function(k){ [k, t(k), T[k].l, t(T[k].l)].forEach(function(n){ byT[arNorm(n)] = k; }); }); var Z = {}; prjZones().forEach(function(z){ Z[arNorm(z)] = z; Z[arNorm(t(z))] = z; }); (STATE.sites || []).forEach(function(s){ have[arNorm(s.name)] = 1; });
  String(txt || '').split(/\r?\n/).forEach(function(l, i){ if (!l.trim()) return; var c = l.split(/\t|;|\|/); if (c.length < 3) c = l.split(/\s*[,،]\s*/); c = c.map(function(x){ return x.trim(); }); if (!i && /^(الاسم|name|نام)$/i.test(c[0])) return; if (c.length < 3){ out.bad.push([i + 1, 'أعمدة ناقصة']); return; } var ty = byT[arNorm(c[1])], z = Z[arNorm(c[2])] || c[2], la = numOf(c[3]), ln = numOf(c[4]);
    if (!ty){ out.bad.push([i + 1, 'نوع غير معروف']); return; } if (!z){ out.bad.push([i + 1, 'المنطقة ناقصة']); return; } if (have[arNorm(c[0])]){ out.bad.push([i + 1, 'اسم مكرر']); return; } if ((c[3] || c[4]) && !(Math.abs(la) <= 90 && Math.abs(ln) <= 180 && (la || ln))){ out.bad.push([i + 1, 'إحداثيات غير صحيحة']); return; } have[arNorm(c[0])] = 1; out.ok.push({ name:c[0], type:ty, zone:z, lat:la || 0, lng:ln || 0, region:c[5] || '' }); }); return out;
}
function numOf(v){ var s = String(v || '').replace(/[٠-٩]/g, function(c){ return c.charCodeAt(0) - 0x660; }).replace(/[۰-۹]/g, function(c){ return c.charCodeAt(0) - 0x6F0; }).replace(/٫/g, '.'); var n = parseFloat(s); return isFinite(n) ? n : 0; }
function ppAdd(L){
  if (!prjMay() || !L.length) return 0; var P = PV.PRJ, top = {}; (STATE.sites || []).concat(STATE.hiddenSites || []).forEach(function(s){ var m = /-T?\w+-(\d+)$/.exec(s.id); if (m) top[s.type] = Math.max(top[s.type] || 0, +m[1]); });
  var pre = {}; (STATE.sites || []).forEach(function(s){ var m = /^(.+)-\d+$/.exec(s.id); if (m && !pre[s.type]) pre[s.type] = m[1]; });
  L.forEach(function(x){ var q = top[x.type] = (top[x.type] || 0) + 1; x.id = (pre[x.type] || (P.code || 'P') + '-' + ptCode(P, x.type)) + '-' + ('000' + q).slice(-4); if (!x.name) x.name = t(x.type) + ' ' + nm(q); x.sign = String(q); });
  var Z = prjZones(), nz = L.map(function(x){ return x.zone; }).filter(function(z, i, a){ return Z.indexOf(z) < 0 && a.indexOf(z) === i; }); if (nz.length) prjSave({ zones:Z.concat(nz) }, 'مناطق جديدة');
  var all = (STATE.sites || []).concat(STATE.hiddenSites || []).concat(L), R = prjReg(P, all, Date.now(), STATE.meta.name || ''); lsSet('drb.reg', JSON.stringify(R)); lsSet('drb14.regver', R.ver); DB.col('settings').doc('registry').set(Object.assign(prjRegDoc(R), { _at:Date.now(), _by:FB.uid || '' })).catch(function(e){ softErr('حفظ النقاط', e, 'النقاط محفوظة على جهازك ولم تُرفع بعد'); });
  L.forEach(function(x){ STATE.sites.push(siteRow([x.id, x.name, 0, 0, 0, x.lat, x.lng, '', x.sign, '', x.region || '', 'لم يبدأ', ''], false)); var o = STATE.sites[STATE.sites.length - 1]; o.zone = x.zone; o.type = x.type; o.work = t('تركيب جديد'); }); SITE_IX = null; SITE_TOK = null; statBump(); logEvent('إضافة نقاط — ' + L.length, ''); return L.length;
}
var PRJ_TABS = { prj:prjBasics, prjpt:prjPtsTab, prjt:prjTypesTab, prjq:prjQsTab, prjk:prjKitsTab, prjz:prjZonesTab, prjc:prjCritTab };
PAGE.prj = { t:'إعدادات المشروع', l:'بيانات المشروع وأنواعه وأسئلته ومناطقه.', body:function(){ return tabHead('prj') + '<div class="pj">' + ptGuard(PRJ_TABS[tabCur('prj')] || prjBasics) + '</div>'; } };

function ppSet(path, v){
  var P = JSON.parse(JSON.stringify(PV.PRJ)), ks = path.split('.'), k0 = ks[0]; if (k0 === 'crit' && !P.crit) P.crit = JSON.parse(JSON.stringify(PV.TPL_CRIT)); if (k0 === 'why' && !P.why) P.why = JSON.parse(JSON.stringify(PV.TPL_WHY)); if (k0 === 'cc' && !P.cc) P.cc = JSON.parse(JSON.stringify(PV.TPL_CC));
  var o = P; while (ks.length > 1){ var k = ks.shift(); o = o[k] || (o[k] = {}); } var last = ks[0]; if (v === undefined){ if (Array.isArray(o)) o.splice(+last, 1); else delete o[last]; } else o[last] = v; var pt = {}; pt[k0] = P[k0]; return pt;
}
/* What is typed stays as typed; a word shown in another language and left as it was is not a change. */
function ppChange(el){
  var path = el.getAttribute('data-pp'), v = el.type === 'checkbox' ? (el.checked ? 1 : 0) : el.hasAttribute('data-num') ? cfgN(el.value) : el.hasAttribute('data-list') ? splitL(el.value) : el.value.trim(), P = PV.PRJ;
  var cur = path.split('.').reduce(function(o, k){ return o == null ? undefined : o[k]; }, P); if (typeof v === 'string' && typeof cur === 'string' && t(cur) === v) return; if (Array.isArray(v) && Array.isArray(cur)) v = v.map(function(x){ var same = cur.filter(function(c){ return t(c) === x; })[0]; return same || x; });
  if (/^crit\.\d+\.on$/.test(path)){ path = path.replace(/on$/, 'off'); v = v ? 0 : 1; } if (path === 'name' && !v){ toast(t('اكتب اسم المشروع')); render(1); return; }
  if (path === 'geo'){ if (!prjSave({ geo:v, tz:'', cur:'', off:null, unit:'', first:null }, 'البلد')) return; render(1); toast(t('ضُبط الوقت والعملة والإجازة على البلد')); return; }
  var patch = ppSet(path, v), m = /^parties\.(\d+)\.v$/.exec(path); if (m){ var pk = P.parties[+m[1]].k; if (pk === 'owner') patch.client = v; else if (pk === 'contractor' || pk === 'consultant') patch[pk] = v; }
  if (!prjSave(patch, path.split('.')[0])) return; if (path === 'budget') cfgSet('budCap', null, v); if (path === 'warranty') cfgSet('warranty', null, v); if (/^(start|end)$/.test(path) && PV.PRJ.end > PV.PRJ.start) prjReplan(); if (!/\.(l|n|who|v|price|pts)$|^(client|contractor|consultant)$/.test(path)) render(1); else toast(t('حُفظ'));
}
/* New dates move the plan's own rows; what was typed by hand in a row keeps its progress. */
function prjReplan(){ if (!STATE.wbs || !prjGen()) return; var was = {}; wbsRows().forEach(function(r){ was[r.id] = r; }); var L = prjPlan(PV.PRJ).map(function(r){ var o = was[r.id]; return o ? Object.assign({}, o, { s:r.s, e:r.e, dur:r.dur }) : r; }); wbsRows().forEach(function(o){ if (!L.some(function(r){ return r.id === o.id; })) L.push(o); }); var D = isoGap(PV.PRJ.start, PV.PRJ.end), W = Object.assign({}, STATE.wbs, { rows:L, keys:[{ n:t('اكتمال المسح'), d:isoAdd(PV.PRJ.start, D * .38) }, { n:t('اكتمال التركيب'), d:isoAdd(PV.PRJ.start, D * .8) }, { n:t('التسليم الابتدائي'), d:isoAdd(PV.PRJ.start, D * .9) }, { n:t('إغلاق المشروع'), d:PV.PRJ.end }], at:Date.now(), by:STATE.meta.name || '' }); STATE.wbs = W; CORE.set('cfg', 'wbs', W); cfgSet('dueSurvey', null, Date.parse(W.keys[0].d)); cfgSet('dueInstall', null, Date.parse(W.keys[1].d)); }
function prjClick(e){
  var c = function(a){ return e.target.closest ? e.target.closest('[' + a + ']') : null; }, x, v, P = PV.PRJ;
  if ((x = c('data-prjgo'))){ prjSwitch(x.getAttribute('data-prjgo')); return true; }
  if ((x = c('data-nptpl'))){ npKeep(); PV.NP.tpl = x.getAttribute('data-nptpl'); PV.NP.mix = {}; PV.NP.zones = ''; npDraw(); return true; }
  if ((x = c('data-ppq'))){ PV.PQ = x.getAttribute('data-ppq'); render(1); return true; }
  if ((x = c('data-ppoff'))){ v = +x.getAttribute('data-ppoff'); var o = prjGeo().off.slice(), i = o.indexOf(v); if (i > -1) o.splice(i, 1); else o.push(v); if (o.length < 7 && prjSave({ off:o.sort() }, 'أيام الإجازة')) render(1); return true; }
  if ((x = c('data-ppty'))){ v = x.getAttribute('data-ppty').split('|'); var q = P.qs[+v[0]], all = Object.keys(typesList()), L = q.ty && q.ty.length ? q.ty.slice() : all.slice(), j = L.indexOf(v[1]); if (j > -1) L.splice(j, 1); else L.push(v[1]); if (!L.length){ toast(t('السؤال يظهر لنوع واحد على الأقل')); return true; } if (prjSave(ppSet('qs.' + v[0] + '.ty', L.length === all.length ? [] : L), 'أسئلة')) render(1); return true; }
  if ((x = c('data-ppup'))){ var Q = P.qs.slice(), n = +x.getAttribute('data-ppup'), st = Q[n].st || 'sv', m = n - 1; while (m >= 0 && ((Q[m].st || 'sv') !== st || Q[m].off)) m--; if (m >= 0){ var z = Q[m]; Q[m] = Q[n]; Q[n] = z; if (prjSave({ qs:Q }, 'أسئلة')) render(1); } return true; }
  if ((x = c('data-ppdel'))){ v = x.getAttribute('data-ppdel'); var qi = /^qs\.(\d+)$/.exec(v), used = qi && Object.keys(STATE.recs || {}).some(function(k){ var r = STATE.recs[k], a = (r && r.q) || {}; return a[P.qs[+qi[1]].k] != null; }); if (used ? prjSave(ppSet(v + '.off', 1), 'أسئلة') : prjSave(ppSet(v), v.split('.')[0])) render(1); return true; }
  if ((x = c('data-ppadd'))){ ppAddRow(x.getAttribute('data-ppadd')); return true; }
  if ((x = c('data-evles'))){ evLesson(+x.getAttribute('data-evles')); return true; }
  if ((x = c('data-prj'))){ v = x.getAttribute('data-prj');
    if (v === 'sheet') prjSheet(); else if (v === 'close') prjClose(); else if (v === 'new'){ if (prjMay()) npOpen(); } else if (v === 'reuse'){ if (prjMay()) npOpen(PV.PID); } else if (v === 'make') npMake();
    else if (v === 'read'){ PV.PP_TXT = (document.getElementById('ppPaste') || {}).value || ''; PV.PP_READ = ppRead(PV.PP_TXT); render(1); }
    else if (v === 'addp'){ var k = ppAdd((PV.PP_READ || { ok:[] }).ok); PV.PP_TXT = ''; PV.PP_READ = null; toast(t('أُضيفت') + ' ' + nPts(k)); render(1); }
    else if (v === 'addn'){ var A = []; Array.prototype.forEach.call(document.querySelectorAll('[data-ppn]'), function(el){ var w = el.getAttribute('data-ppn').split('|'); for (var h = 0; h < Math.min(2000, Math.floor(cfgN(el.value))); h++) A.push({ zone:w[0], type:w[1] }); }); if (!A.length){ toast(t('اكتب العدد')); return true; } toast(t('أُضيفت') + ' ' + nPts(ppAdd(A))); render(1); }
    else if (v === 'team') tmOpen(); else if (v === 'ordres') ordSave(); else if (v === 'closeprj') evClose(); else if (v === 'reopen'){ if (prjSave({ closed:'', closedAt:0 }, 'إعادة فتح')) render(1); }
    return true; }
  return false;
}
function ppAddRow(kind){
  var P = PV.PRJ, e = document.getElementById('ppNew_' + kind), v = e ? e.value.trim() : '', pt = {}; if (e && !v){ e.focus(); toast(t('اكتب الاسم')); return; }
  if (kind === 'type'){ if ((P.types || {})[v]){ toast(t('موجود بالفعل')); return; } pt.types = Object.assign({}, P.types); pt.types[v] = { l:v, i:'\u25CF', c:'#5B7DB1' }; }
  else if (kind === 'item'){ var n = 1, has = {}; (P.items || []).forEach(function(i){ has[i.code] = 1; }); while (has['d' + n]) n++; pt.items = (P.items || []).concat([{ code:'d' + n, n:v, pts:1, price:0, sr:1 }]); }
  else if (kind === 'q') pt.qs = (P.qs || []).concat([{ k:'q' + Date.now().toString(36), l:v, kind:'text', req:0, st:PV.PQ === 'ins' ? 'ins' : 'sv' }]);
  else if (kind === 'zone'){ if (prjZones().indexOf(v) > -1){ toast(t('موجود بالفعل')); return; } pt.zones = prjZones().concat([v]); }
  else if (kind === 'party') pt.parties = (P.parties || []).concat([{ k:'x' + Date.now().toString(36), n:'', v:v }]);
  else if (kind === 'cc') pt.cc = (P.cc || PV.TPL_CC).concat([{ k:'c' + Date.now().toString(36), n:v, who:'' }]);
  else { var qs = (P.qs || []).filter(function(q){ return q.st !== 'ins' && !q.off && (kind !== 'per' || q.kind === 'num'); }), it = (P.items || [])[0]; if (!qs.length || !it){ toast(t('أضف سؤالًا وجهازًا أولًا')); return; } pt.rules = (P.rules || []).concat([kind === 'per' ? { per:qs[0].k, each:1, act:'per', code:it.code, n:1 } : { q:qs[0].k, op:'=', v:qs[0].o ? qs[0].o[0] : '', act:'add', code:it.code, n:1 }]); }
  if (prjSave(pt, kind)) render(1);
}
if (typeof document === 'object' && document.addEventListener){
  document.addEventListener('click', function(e){ if (e.target.closest && e.target.closest('[data-prj],[data-prjgo],[data-nptpl],[data-ppq],[data-ppoff],[data-ppty],[data-ppup],[data-ppdel],[data-ppadd],[data-evles]')){ if (prjClick(e)){ e.preventDefault(); e.stopPropagation(); } } }, true);
  document.addEventListener('change', function(e){ var el = e.target; if (!el || !el.getAttribute) return; if (el.hasAttribute('data-pp')){ ppChange(el); return; } if (el.hasAttribute('data-tmu')){ if (!tmSet(el.getAttribute('data-tmu'), el.checked)) el.checked = !el.checked; return; } if (el.id === 'np_geo'){ npKeep(); PV.NP.geo = el.value; npDraw(); return; } if (el.hasAttribute('data-ppkit') && el.value){ if (prjSave(ppSet('kits.' + el.getAttribute('data-ppkit') + '.' + el.value, 1), 'أجهزة')) render(1); } });
}
prjChip(); setTimeout(function(){ prjPull(1); }, 1500); PV.PRJ_TICK = setInterval(function(){ if (typeof document === 'object' && !document.hidden && (STATE.meta || {}).name){ prjPull(); prjSumPush(); } }, 9e4);
/* The projects list shows each project's progress without opening it. */
function prjSumPush(){ if (!prjMay() || !(STATE.sites || []).length) return; var s = prjSum(), o = PV.PRJ.sum || {}; if (s.sv === o.sv && s.ins === o.ins && s.ok === o.ok && s.hand === o.hand && s.n === o.n) return; prjPut(Object.assign({}, PV.PRJ, { sum:s, stage:prjStage(s) })); CORE.set('projects', PV.PID, Object.assign({}, PV.PRJ)); }
