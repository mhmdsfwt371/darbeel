/* The project this window works in: its place (time zone, currency, week, units) and its own vocabulary (point types, devices, survey questions, kit rules, checks, parties). The profile is read before anything else is built, so every list below starts from it. */
PV.PID = 'main';
PV.PRJ_GLOBAL = /^(drb\.pid|drb\.prj|drb\.prjs|drb\.auth|drb14\.(dev|theme|lang|skin|user|session|liteoff|boot|navpin|legacy|drv|sideoff|tour|nmute|wn|whats))/;
PV.GEO = {   /* country: [time zone, currency, first day of the week, days off, units, phone code] (day 0 is Sunday) */
  SA:['Asia/Riyadh','SAR',0,[5,6],'m','966'], AE:['Asia/Dubai','AED',1,[6,0],'m','971'], EG:['Africa/Cairo','EGP',0,[5,6],'m','20'], KW:['Asia/Kuwait','KWD',0,[5,6],'m','965'], QA:['Asia/Qatar','QAR',0,[5,6],'m','974'], BH:['Asia/Bahrain','BHD',0,[5,6],'m','973'], OM:['Asia/Muscat','OMR',0,[5,6],'m','968'], JO:['Asia/Amman','JOD',0,[5,6],'m','962'], MA:['Africa/Casablanca','MAD',1,[6,0],'m','212'], TR:['Europe/Istanbul','TRY',1,[6,0],'m','90'],
  PK:['Asia/Karachi','PKR',1,[6,0],'m','92'], IN:['Asia/Kolkata','INR',1,[0],'m','91'], ID:['Asia/Jakarta','IDR',1,[6,0],'m','62'], MY:['Asia/Kuala_Lumpur','MYR',1,[6,0],'m','60'], SG:['Asia/Singapore','SGD',1,[6,0],'m','65'], JP:['Asia/Tokyo','JPY',1,[6,0],'m','81'], CN:['Asia/Shanghai','CNY',1,[6,0],'m','86'], KR:['Asia/Seoul','KRW',1,[6,0],'m','82'], AU:['Australia/Sydney','AUD',1,[6,0],'m','61'], NZ:['Pacific/Auckland','NZD',1,[6,0],'m','64'],
  GB:['Europe/London','GBP',1,[6,0],'m','44'], IE:['Europe/Dublin','EUR',1,[6,0],'m','353'], DE:['Europe/Berlin','EUR',1,[6,0],'m','49'], FR:['Europe/Paris','EUR',1,[6,0],'m','33'], ES:['Europe/Madrid','EUR',1,[6,0],'m','34'], IT:['Europe/Rome','EUR',1,[6,0],'m','39'], NL:['Europe/Amsterdam','EUR',1,[6,0],'m','31'], SE:['Europe/Stockholm','SEK',1,[6,0],'m','46'], PL:['Europe/Warsaw','PLN',1,[6,0],'m','48'],
  US:['America/New_York','USD',0,[6,0],'ft','1'], CA:['America/Toronto','CAD',0,[6,0],'m','1'], MX:['America/Mexico_City','MXN',1,[6,0],'m','52'], BR:['America/Sao_Paulo','BRL',0,[6,0],'m','55'], CL:['America/Santiago','CLP',1,[6,0],'m','56'], ZA:['Africa/Johannesburg','ZAR',1,[6,0],'m','27'], KE:['Africa/Nairobi','KES',1,[6,0],'m','254'], NG:['Africa/Lagos','NGN',1,[6,0],'m','234']
};
PV.TZ_MORE = ['Asia/Riyadh','Asia/Dubai','Africa/Cairo','Europe/London','Europe/Berlin','America/New_York','America/Chicago','America/Denver','America/Los_Angeles','America/Sao_Paulo','Asia/Kolkata','Asia/Singapore','Asia/Tokyo','Australia/Sydney','Australia/Perth','UTC'];
PV.PRJ_MAIN = { id:'main', classic:true, tpl:'season', name:'مشروع دربيل', geo:'SA', status:'live' };
PV.PRJ = PV.PRJ_MAIN;
(function(){
  var get = function(k){ try { return localStorage.getItem(k); } catch (e){ return null; } }, id = get('drb.pid') || '', raw = null;
  try { raw = JSON.parse(get('drb.prj.' + (id || 'main')) || 'null'); } catch (e){ raw = null; }
  if (id && id !== 'main' && raw){ PV.PID = id; PV.PRJ = raw; }
  else if (raw) PV.PRJ = Object.assign({}, PV.PRJ_MAIN, raw, { classic:true, id:'main' });
})();
function prjGen(){ return !PV.PRJ.classic; }
/* Records of a project live under it; accounts and the list of projects are shared. */
function prjCol(n){ return PV.PID === 'main' || /^(users|presence|projects)$/.test(n) ? n : 'projects/' + PV.PID + '/' + n; }
function prjKey(k){ return !PV.PID || PV.PID === 'main' || PV.PRJ_GLOBAL.test(k) ? k : k + '@' + PV.PID; }
var LSP = { getItem:function(k){ return localStorage.getItem(prjKey(k)); }, setItem:function(k, v){ localStorage.setItem(prjKey(k), v); }, removeItem:function(k){ localStorage.removeItem(prjKey(k)); } };
function prjGeo(){ var P = PV.PRJ, g = PV.GEO[P.geo] || PV.GEO.SA; return { tz:P.tz || g[0], cur:P.cur || g[1], first:P.first != null ? +P.first : g[2], off:Array.isArray(P.off) ? P.off : g[3], unit:P.unit || g[4], ph:g[5] }; }

/* Clock of the project, whatever the clock of the phone: summer time included. */
PV.TZ_MEMO = {};
function tzOff(ts, tz){
  tz = tz || prjGeo().tz; ts = +ts || Date.now(); var k = tz + Math.floor(ts / 9e5), m = PV.TZ_MEMO[k]; if (m !== undefined) return m;
  var v = 10800000; if (tz !== 'Asia/Riyadh') try {
    var F = tzOff.f = tzOff.f || {}, f = F[tz] || (F[tz] = new Intl.DateTimeFormat('en-US', { timeZone:tz, hourCycle:'h23', year:'numeric', month:'numeric', day:'numeric', hour:'numeric', minute:'numeric', second:'numeric' })), o = {};
    f.formatToParts(new Date(ts)).forEach(function(p){ o[p.type] = +p.value; }); v = Date.UTC(o.year, o.month - 1, o.day, o.hour, o.minute, o.second) - Math.floor(ts / 1000) * 1000;
  } catch (e){ v = 0; }
  return (PV.TZ_MEMO[k] = v);
}
function tzOpt(o){ o = o || {}; return o.timeZone ? o : Object.assign({ timeZone:prjGeo().tz }, o); }
/* 0 Sunday .. 6 Saturday, in the project's own day. */
function prjDow(ts){ return new Date((+ts || Date.now()) + tzOff(ts)).getUTCDay(); }
function dayOff(ts){ return prjGeo().off.indexOf(prjDow(ts)) > -1; }

function curName(c){ c = c || prjGeo().cur; if (c === 'SAR') return LANG === 'ar' ? 'ريال' : LANG === 'ur' ? 'ریال' : 'SAR'; if (LANG === 'en') return c; if (LANG === 'ar' && (c === 'INR' || c === 'PKR')) return c === 'INR' ? 'روبية هندية' : 'روبية باكستانية'; try { return new Intl.DisplayNames([LANG], { type:'currency' }).of(c) || c; } catch (e){ return c; } }
function geoName(c){ try { return new Intl.DisplayNames([LANG], { type:'region' }).of(c) || c; } catch (e){ return c; } }
function tzName(z){ var s = String(z).split('/').pop().replace(/_/g, ' '); try { var p = new Intl.DateTimeFormat(LANG === 'ar' ? 'ar-EG' : LANG === 'ur' ? 'ur-PK' : 'en-GB', { timeZone:z, timeZoneName:'longGeneric' }).formatToParts(new Date()).filter(function(x){ return x.type === 'timeZoneName'; })[0]; return p ? p.value : s; } catch (e){ return s; } }
function prjCloudOn(){ return !!(PV.FB_CFG && PV.FB_CFG.apiKey); }
/* People are read inside their own organisation only; the access rules refuse a wider list. */
function prjOrg(){ return String((STATE.meta || {}).org || ''); }
function prjOrgQ(q){ return prjCloudOn() && !isBossHere() ? q.where('org', '==', prjOrg()) : q; }
/* The owner is known by a claim the server signs, asked for once at sign-in. */
function prjClaim(u){
  PV.BOSS_UID = ''; if (!prjCloudOn() || !u || typeof u.getIdTokenResult !== 'function') return Promise.resolve(false);
  return Promise.resolve().then(function(){ return u.getIdTokenResult(true); }).then(function(x){ var y = !!(x && x.claims && x.claims.project_admin === true); if (y) PV.BOSS_UID = u.uid; return y; }).catch(function(){ return false; });
}
/* What this device keeps belongs to one account. Another account signing in, or signing out, clears it first. */
function prjWipeLocal(){
  if (!prjCloudOn()) return Promise.resolve(false);
  var L = [], base = 'darbeel-v14', dbs = [base], i, k;
  try { for (i = 0; i < localStorage.length; i++) L.push(localStorage.key(i)); } catch (e){ LS_ERR = e; }
  L.forEach(function(x){ if (!/^drb(14)?[.]/.test(x)) return; k = /^drb[.]prj[.](.+)$/.exec(x); if (k && k[1] !== 'main') dbs.push(base + '@' + k[1]); if (!/^drb14[.](dev|theme|lang|skin)$/.test(x)) try { localStorage.removeItem(x); } catch (e){ LS_ERR = e; } });
  if (typeof idbDrop === 'function') try { idbDrop(); } catch (e){ LS_ERR = e; }
  if (typeof indexedDB === 'undefined') return Promise.resolve(true);
  return Promise.all(dbs.filter(function(x, n, a){ return a.indexOf(x) === n; }).map(function(n){ return new Promise(function(res){ try { var q = indexedDB.deleteDatabase(n); q.onsuccess = q.onerror = q.onblocked = function(){ res(); }; setTimeout(res, 4000); } catch (e){ LS_ERR = e; res(); } }); })).then(function(){ return true; });
}
/* Access was taken away while the app was open: the copy on this device goes, and with a stopped account the session too. */
function prjRevoked(out){
  if (!prjCloudOn() || PV.WIPING) return; PV.WIPING = true;
  if (out) try { FB.auth.signOut(); } catch (e){ LS_ERR = e; }
  var go = function(){ location.reload(); }; return prjWipeLocal().then(go, go);
}
/* true when the device was cleared for a new owner and the page is reloading. */
function prjOwnDevice(uid){
  if (!prjCloudOn() || !uid) return Promise.resolve(false); var was = ''; try { was = localStorage.getItem('drb.owner') || ''; } catch (e){ LS_ERR = e; }
  var mark = function(){ try { localStorage.setItem('drb.owner', uid); } catch (e){ LS_ERR = e; } };
  if (was === uid) return Promise.resolve(false);
  PV.WIPING = true; return prjWipeLocal().then(function(){ mark(); location.reload(); return true; });
}
/* What a label says follows the project: its currency, its name, and plain words where the first project had words of its own. */
PV.WORDS = {
  ar:[[/متابعة مشروع دربيل|مشروع دربيل/g, '\u0001'], [/(\s*[—·-]\s*)?(ل|ب)?موسم ٢٠٢[٥-٨](هـ)?/g, ''], [/الشاخص/g, 'الرقم'], [/شاخص/g, 'رقم'], [/المربعات/g, 'المناطق'], [/المربع/g, 'المنطقة'], [/المجمعات/g, 'المواقع'], [/المجمع/g, 'الموقع'], [/مجمعات/g, 'مواقع'], [/مجمع/g, 'موقع'], [/شركات الخدمة/g, 'الجهات'], [/شركة الخدمة/g, 'الجهة'], [/بعد الموسم/g, 'بعد المشروع'], [/الموسم/g, 'المشروع'], [/الممرات/g, 'النقاط'], [/(^|[^ء-ي])ممرات(?![ء-ي])/g, '$1نقاط'], [/بمولّد المجمع/g, 'بالمولّد'], [/الهيئة المنظمة|الهيئة/g, 'العميل']],
  en:[[/(follow-up of )?(the )?Darbeel project/gi, '\u0001'], [/(\s*[—·-]\s*)?\bseason 202[5-8]\b/gi, ''], [/\b([Cc])ompounds\b/g, function(m, c){ return c === 'C' ? 'Sites' : 'sites'; }], [/\b([Cc])ompound\b/g, function(m, c){ return c === 'C' ? 'Site' : 'site'; }], [/202[5-8]\s?season/g, 'project'], [/\bseason\b/g, 'project'], [/\bSeason\b/g, 'Project'], [/\bsignposts\b/g, 'numbers'], [/\bsignpost\b/g, 'number'], [/\bSignpost\b/g, 'Number'], [/\bcorridor and bridge\b/g, 'high'], [/\bcorridors\b/g, 'points'], [/\bcorridor\b/g, 'point'], [/\b[Tt]he [Aa]uthority\b|\bAuthority\b/g, 'Client'], [/\bauthority\b/g, 'client']], ur:[[/شاخص/g, 'نمبر'], [/اتھارٹی/g, 'کلائنٹ']]
};
function prjTouch(){ PV.SAY = prjGen() || prjGeo().cur !== 'SAR'; PV.SAY_M = {}; PV.SAY_N = 0; PV.TZ_MEMO = {}; }
function prjSay(s){
  if (typeof s !== 'string' || !s) return s; var k = LANG + s, m = PV.SAY_M[k]; if (m !== undefined) return m; var o = s, g = prjGen() && PV.GEN_SAY; if (g && g[s] !== undefined) return (PV.SAY_M[k] = g[s]);
  if (prjGeo().cur !== 'SAR') o = o.replace(/ريال(ًا|ات|اً|ا)?|ریال|\bSAR\b|\b[Rr]iyals?\b/g, curName());
  if (prjGen()) (PV.WORDS[LANG] || []).forEach(function(w){ o = o.replace(w[0], w[1]); }); o = o.replace(/\u0001/g, PV.PRJ.name || ''); if (o !== s) o = o.replace(/^\s*[—·-]\s*|\s*[—·-]\s*$/g, '').trim() || o;
  if (PV.SAY_N++ > 6000){ PV.SAY_M = {}; PV.SAY_N = 0; } return (PV.SAY_M[k] = o);
}
prjTouch();
function unitLen(){ return prjGeo().unit === 'ft' ? 'قدم' : 'متر'; }

/* Vocabulary of a project made from a template. */
function prjL(o){ return o && typeof o === 'object' ? (o[LANG] || o.en || o.ar || '') : String(o == null ? '' : o); }
function prjTypes(){ var o = {}, T = PV.PRJ.types || {}; Object.keys(T).forEach(function(k){ var v = T[k]; o[k] = { l:v.l || k, i:v.i || '\u25CF', c:v.c || '#8A94A6' }; if (v.s) o[k].s = v.s; }); return o; }
function prjZones(){ return (PV.PRJ.zones || []).slice(); }
function prjItems(){ return (PV.PRJ.items || []).map(function(i){ return ['cor', i.code, i.n, i.pts || 1, i.price || 0, i.prep || 0, i.asm || 0]; }); }
function prjItem(c){ return (PV.PRJ.items || []).filter(function(i){ return i.code === c; })[0] || null; }
function prjQs(type){ return (PV.PRJ.qs || []).filter(function(q){ return !q.off && (!q.ty || !q.ty.length || q.ty.indexOf(type) > -1); }); }
function prjQ(k){ return (PV.PRJ.qs || []).filter(function(q){ return q.k === k; })[0] || null; }
function qUnit(q){ var u = q.u || ''; return u === 'len' ? (prjGeo().unit === 'ft' ? 'قدم' : 'متر') : u === 'area' ? (prjGeo().unit === 'ft' ? 'قدم مربع' : 'متر مربع') : u === 'temp' ? (prjGeo().unit === 'ft' ? 'فهرنهايت' : 'مئوية') : u; }
function qShow(q, v){ if (v === '' || v == null) return ''; if (q.kind === 'num') return nm(v) + (q.u ? ' ' + t(qUnit(q)) : ''); if (Array.isArray(v)) return v.map(function(x){ return t(x); }).join('، '); return t(String(v)); }
function qHit(r, a){ var v = a[r.q], w = r.v; if (v === '' || v == null) return false; switch (r.op){ case '>': return cfgN(v) > cfgN(w); case '<': return cfgN(v) < cfgN(w); case '!=': return Array.isArray(v) ? v.indexOf(w) < 0 : String(v) !== String(w); default: return Array.isArray(v) ? v.indexOf(w) > -1 : String(v) === String(w); } }
/* The kit of a point: what its type always takes, then what its answers add, multiply or take away. */
function prjKit(s, rec){
  var P = PV.PRJ, a = (rec && rec.q) || {}, K = Object.assign({}, (P.kits || {})[s && s.type] || {});
  (P.rules || []).forEach(function(r){ if (r.off || (r.ty && s && r.ty !== s.type) || !r.code) return; if (r.per){ var n = cfgN(a[r.per]); if (n > 0) K[r.code] = Math.ceil(n / (cfgN(r.each) || 1)) * (cfgN(r.n) || 1); return; } if (!qHit(r, a)) return; if (r.act === 'del') delete K[r.code]; else if (r.act === 'set') K[r.code] = cfgN(r.n) || 1; else K[r.code] = (cfgN(K[r.code]) || 0) + (cfgN(r.n) || 1); });
  Object.keys(K).forEach(function(c){ if (!(cfgN(K[c]) > 0)) delete K[c]; }); return K;
}
/* Pages that only the first project's season needs. */
PV.GEN_OFF = { tfwdraw:1, expo:1, co:1, conote:1, mcos:1, mtaf:1, mtafr:1, mhrm:1, mpts:1, mcam:1, mcamap:1, mtafcat:1, mcamps:1, added:1, dis:1, disp:1, disp2:1, integ:1 };
/* Who opens the settings of a project and its evaluation. */
PV.EV_SEE = { prj:['admin', 'engineer'], eval:['admin', 'engineer', 'exec', 'viewer', 'supervisor'], evdev:['admin', 'engineer', 'exec', 'viewer', 'supervisor'], evpar:['admin', 'engineer', 'exec'], evnext:['admin', 'engineer', 'exec'] };
/* The first project keeps its own register, types and field rules; the others are built from these screens. */
PV.PRJ_ONLY = { prjpt:1, prjt:1, prjk:1, prjz:1 };

/* Two jobs belong to the first project alone, so the others list neither of them. */
function usrOut(u){ return !!(prjGen() && u && /^(dispatch|c_mcam)$/.test(u.role)); }
/* Earned value of a project whose budget covers devices as well as work: each row of the plan weighs its days, planned to today and really done. */
function prjEv(bac){
  var td = Date.now(), W = 0, P = 0, D = 0; wbsRows().forEach(function(r){ if (!r.s || !r.e || wbsChildren(r.id).length) return; var s = Date.parse(r.s), e = Date.parse(r.e) + 864e5, w = Math.max(1, +r.dur || Math.round((e - s) / 864e5)); if (!(e > s)) return; W += w; P += w * Math.max(0, Math.min(1, (td - s) / (e - s))); D += w * (Math.min(100, +wbsPct(r) || 0) / 100); });
  return W ? { pv:Math.round(bac * P / W), ev:Math.round(bac * D / W) } : null;
}
/* Names a project was given in Arabic, read in the other languages where the dictionary knows them. */
function prjTerms(){
  var d = D[LANG] || {}, k = LANG + PV.PID + (PV.PRJ._at || 0) + (STATE.sites || []).length + '|' + Object.keys(STATE.users || {}).length; if (PV.TERM_K === k && PV.TERM_D === d && Date.now() - PV.TERM_T < 30000) return PV.TERM; PV.TERM_K = k; PV.TERM_D = d; PV.TERM_T = Date.now(); var S = {}, P = PV.PRJ, add = function(x){ x = String(x || '').trim(); if (x.length > 3 && d[x] != null && !S[x]) S[x] = 1; };
  if (prjGen()){ Object.keys(P.types || {}).forEach(function(x){ add(x); add(P.types[x].l); }); (P.items || []).forEach(function(i){ add(i.n); }); (P.zones || []).forEach(add); (P.parties || []).forEach(function(p){ add(p.v); add(p.n); }); (P.qs || []).forEach(function(q){ add(q.l); (q.o || []).forEach(add); }); add(P.name); add(P.client); }
  Object.keys(STATE.users || {}).forEach(function(u){ add((STATE.users[u] || {}).name); }); if (typeof supList === 'function') try { supList().forEach(add); } catch (e){ LS_ERR = e; }
  var L = Object.keys(S).sort(function(a, b){ return b.length - a.length; }); PV.TERM = L.length ? new RegExp('(^|[^\\u0621-\\u064A\\u064B-\\u0652])(' + L.map(function(x){ return x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|') + ')(?![\\u0621-\\u064A\\u064B-\\u0652])', 'g') : null; return PV.TERM;
}
function termSay(s){ var R = prjTerms(), d = D[LANG] || {}, o; if (!R) return s; R.lastIndex = 0; o = s.replace(R, function(m, a, b){ return a + d[b]; }); if (o === s) return s; if (LANG === 'en' && !/[\u0621-\u064A]/.test(o)) o = o.replace(/\u060C/g, ',').replace(/[\u0660-\u0669]/g, function(c){ return String(c.charCodeAt(0) - 0x660); }); return o; }
