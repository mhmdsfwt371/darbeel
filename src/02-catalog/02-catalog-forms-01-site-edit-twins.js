/* Site rows from the registry (siteRow/loadSites), zone-of-type rules, editing site data without a visit (override layer), bulk data corrections, twin points on one coordinate, permanent delete. */
function siteZone(x){ if (prjGen()) return 'cor'; return (x && x.type === 'مجمع') ? 'camp' : 'cor'; }

function siteRow(r, camp){
  var nul = function(v){ return /^null$/i.test(String(v == null ? '' : v).trim()) ? '' : v; };
  return {
    id:r[0], name:String(r[1] == null ? '' : r[1]).replace(/\bNull\b/g, '\u061F'),
    zone:zoneOf(SITES_RAW.z[r[2]] || '', r[1] || ''), type:(SITES_RAW.t[r[3]] || ''),
    work:(SITES_RAW.w[r[4]] || ''),
    lat:r[5], lng:r[6],
    sq:nul(r[7]) || '', sign:nul(r[8]) || '', co:nul(r[9]) || '',

    net:    camp ? (r[10] || '') : '',
    region: camp ? (r[11] || '') : (r[10] || ''),
    fstat:  camp ? 'لم يبدأ'     : (r[11] || 'لم يبدأ'),
    inout:  r[12] || ''
  };
}

function loadSites(){
  var out = [];
  SITES_RAW.g.forEach(function(r){ out.push(siteRow(r, true)); });
  SITES_RAW.p.forEach(function(r){ out.push(siteRow(r, false)); });
  STATE.sites = out;
  siteOvApply();
  return out;
}

PV.SITE_ED = 0; PV.SITE_HIDE = '';
function maySiteEdit(){ return typeof ROLE !== 'undefined' && rankOf(ROLE) >= rankOf('engineer'); }

function maySiteEditBasic(){ return typeof ROLE !== 'undefined' && rankOf(ROLE) >= rankOf('supervisor'); }

function mayBoundsEdit(){ return typeof ROLE !== 'undefined' && rankOf(typeof effRole === 'function' ? effRole(ROLE) : ROLE) >= rankOf('supervisor'); }
function mayPhotoEdit(){ return typeof ROLE !== 'undefined' && rankOf(typeof effRole === 'function' ? effRole(ROLE) : ROLE) >= rankOf('supervisor'); }
function siteOvApply(){
  var ov = STATE.siteOv || {};
  var keep = [], hid = [];
  STATE.sites.forEach(function(x){
    var o = ov[x.id]; if (o) Object.assign(x, o);
    if (x.deleted) return;
    if (x.hidden) hid.push(x); else keep.push(x);
  });
  STATE.sites = keep; STATE.hiddenSites = hid;
  SITE_IX = null; SITE_TOK = null; if (typeof siteShared === 'function') siteShared.u = null;
}

function dqFar(){
  var byZ = {}, out = [];
  (STATE.sites || []).forEach(function(x){ if (!(+x.lat) || !(+x.lng) || !x.zone) return; (byZ[x.zone] = byZ[x.zone] || []).push(x); });
  Object.keys(byZ).forEach(function(z){ geoOutliers(byZ[z]).far.forEach(function(x){ out.push(x); }); });
  return out;
}
function dqDupPos(){
  var seen = {}, pairs = [];
  (STATE.sites || []).forEach(function(x){
    if (!(+x.lat) || !(+x.lng)) return;
    var k = (+x.lat).toFixed(5) + ',' + (+x.lng).toFixed(5);
    if (seen[k]) pairs.push([seen[k], x]); else seen[k] = x;
  });
  return pairs;
}

function siteKeyOf(x){ return (+x.lat) && (+x.lng) ? (+x.lat).toFixed(5) + ',' + (+x.lng).toFixed(5) : ''; }

function campNameMismatch(){
  var out = [], norm = function(v){ return String(v == null ? '' : v).replace(/\s+/g, '').toLowerCase(); };
  (STATE.sites || []).forEach(function(x){
    if (x.type !== 'مجمع') return; var m = /مربع\s+(.+?)\s+-\s+شاخص\s+(.+)$/.exec(String(x.name || '')); if (!m) return;
    if (norm(m[1]) !== norm(x.sq) || norm(m[2]) !== norm(x.sign)) out.push({ x:x, nSq:m[1].trim(), nSign:m[2].trim() });
  });
  return out;
}

function campCircles(){
  var out = { inside:[], outside:[] }; if (typeof campFoot !== 'function' || typeof POLY !== 'object' || !POLY) return out;
  var withFoot = [], bare = [];
  (STATE.sites || []).forEach(function(x){ if (x.type !== 'مجمع' || !(+x.lat && +x.lng)) return; var r = campFoot(x); if (r && r.length > 2) withFoot.push({ x:x, r:r }); else bare.push(x); });
  var inR = function(lat, lng, r){ var c = false; for (var i = 0, j = r.length - 1; i < r.length; j = i++){ var yi = r[i][1], yj = r[j][1], xi = r[i][0], xj = r[j][0]; if (((yi > lat) !== (yj > lat)) && (lng < (xj - xi) * (lat - yi) / (yj - yi) + xi)) c = !c; } return c; };
  bare.forEach(function(x){
    var h = null; for (var i = 0; i < withFoot.length && !h; i++) if (inR(+x.lat, +x.lng, withFoot[i].r)) h = withFoot[i].x;
    if (h) out.inside.push({ dup:x, keep:h, both:!!(svVisited((STATE.recs || {})[x.id]) && svVisited((STATE.recs || {})[h.id])) });
    else out.outside.push(x);
  });
  return out;
}
function twinOf(x){
  if (!x) return null;
  var k = siteKeyOf(x); if (!k) return null;
  for (var i = 0; i < STATE.sites.length; i++){
    var y = STATE.sites[i];
    if (y !== x && y.id !== x.id && y.zone === x.zone && y.type === x.type && siteKeyOf(y) === k) return y;
  }
  return null;
}

function dqNoCo(){ return (STATE.sites || []).filter(function(x){ return !String(x.co || '').trim() && x.type === 'مجمع'; }); }

function dqNoSign(){ return (STATE.sites || []).filter(function(x){ return x.type === 'مجمع' && (!String(x.sq || '').trim() || !String(x.sign || '').trim()); }); }

function siteOvSet(id, patch){
  STATE.siteOv = STATE.siteOv || {};
  STATE.siteOv[id] = Object.assign({}, STATE.siteOv[id] || {}, patch);
  CORE.set('sites', id, patch);
}

var SITE_DEL = '';
function siteDelLinks(id){
  var L = [];
  if (STATE.recs && STATE.recs[id]) L.push(t('سجل زيارة'));
  if (STATE.inss && STATE.inss[id]) L.push(t('سجل تركيب'));
  if (STATE.diss && STATE.diss[id]) L.push(t('سجل فك'));
  if (STATE.maints && STATE.maints[id]) L.push(t('سجل صيانة'));
  var tk = 0; Object.keys(STATE.tasks || {}).forEach(function(k){ var w = STATE.tasks[k]; if (w && w.site === id) tk++; });
  if (tk) L.push(nm(tk) + ' ' + t('مهام'));
  return L;
}

function mayDeleteFinal(){ return typeof rankOf === 'function' && rankOf(ROLE) >= rankOf('engineer'); }

function siteDropLocal(id){
  var n = (STATE.sites || []).length;
  STATE.sites = (STATE.sites || []).filter(function(y){ return y.id !== id; });
  if (STATE.hiddenSites) STATE.hiddenSites = STATE.hiddenSites.filter(function(y){ return y.id !== id; });
  if (STATE.sites.length !== n){ SITE_IX = null; SITE_TOK = null; if (typeof statBump === 'function') statBump(); }
}

function siteNetBase(x){
  var v = (typeof S47 !== 'undefined' && S47) ? s47Of(x.id) : null;
  return String((x && x.net) || (v && v.sub) || '').trim().replace(/\/\d+$/, '').replace(/\.0$/, '').replace(/\.+$/, '');
}
function s47Fields(){ return [['nat','الجنسية'], ['dom','الجهة المصرِّحة'], ['cap','السعة المسجّلة ٢٠٢٦'], ['pct','نسبة إنجاز ٢٠٢٦'],
                  ['dj','عدد أجهزة ٢٠٢٦'], ['tst','حالة الاختبار'], ['obst','عائق مسجَّل'], ['iss','ملاحظة مسجَّلة'], ['team','الفريق المسجَّل']]; }
function s47View(x){
  var v = (typeof S47 !== 'undefined' && S47) ? s47Of(x.id) : null;
  if (!v && !(x && x.s47o && Object.keys(x.s47o).length)) return null;
  return Object.assign({}, v || {}, (x && x.s47o) || {});
}

PV.CAM_TYPES = { 'كاميرا':'كاميرا عادية', 'LPR':'كاميرا قراءة اللوحات' };
function siteEditHtml(x){
  var opt = function(list, cur){ return list.map(function(v){ return '<option value="' + esc(v) + '"' + (v === cur ? ' selected' : '') + '>' + esc(v ? t(v) : '— ' + t('بلا') + ' —') + '</option>'; }).join(''); };
  var cos = []; STATE.sites.forEach(function(y){ if (y.co && cos.indexOf(y.co) < 0) cos.push(y.co); });
  var fld = function(l, inner){ return '<div class="field" style="margin:0 0 8px"><label>' + esc(t(l)) + '</label>' + inner + '</div>'; };
  return card('✏️ ' + t('تعديل بيانات النقطة'),
      fld('اسم الموقع', '<input id="seName" dir="auto" value="' + esc(x.name || '') + '">')
    + '<div class="grid cols-2">'
    + fld('رقم المربع', '<input id="seSq" dir="auto" value="' + esc(x.sq || '') + '">')
    + fld('رقم الشاخص', '<input id="seSign" dir="auto" value="' + esc(x.sign || '') + '">')
    + '</div>'
    + '<div class="grid cols-2">'
    + (maySiteEdit() ? fld('القطاع', '<select id="seZone">' + opt(TAX_G, taxOf(x).g) + '</select>')
      + fld('التصنيف', '<select id="seType">' + opt(TAX_T, taxOf(x).t) + '</select>') : '')
    + '</div>'

    + (maySiteEdit() && PV.CAM_TYPES[x.type] ? fld('نوع الكاميرا', '<select id="seCamT">' + Object.keys(PV.CAM_TYPES).map(function(k){
        return '<option value="' + esc(k) + '"' + (k === x.type ? ' selected' : '') + '>' + esc(t(PV.CAM_TYPES[k])) + '</option>'; }).join('') + '</select>') : '')
    + (maySiteEdit() ? fld('المنطقة', '<input id="seRegion" dir="auto" value="' + esc(x.region || '') + '">') : '')
    + fld('وجه العمل', '<select id="seWork">' + opt([''].concat(SITES_RAW.w.filter(Boolean)), x.work || '') + '</select>')

    + (may('users') ? fld('تركيب ديمو', '<select id="seDemo"><option value=""' + (x.pilot ? '' : ' selected') + '>' + esc(t('لا')) + '</option><option value="1"' + (x.pilot ? ' selected' : '') + '>' + esc(t('نعم، تركيب ديمو')) + '</option></select>') : '')

    + (maySiteEdit() ? fld('نطاق العمل', '<select id="seScope">' + [['', 'تلقائي من وجه العمل'], ['react', 'إعادة تفعيل'], ['new', 'تركيب جديد']].map(function(o){
        return '<option value="' + o[0] + '"' + ((x.scope || '') === o[0] ? ' selected' : '') + '>' + esc(t(o[1])) + (o[0] ? '' : ' \u2014 ' + esc(t(scopeDef(scopeOf(Object.assign({}, x, { scope:'' })))[1]))) + '</option>'; }).join('') + '</select>') : '')
    + fld('شركة الخدمة / المشغّل', '<input id="seCo" dir="auto" list="seCoL" value="' + esc(x.co || '') + '"><datalist id="seCoL">' + cos.map(function(c){ return '<option value="' + esc(c) + '">'; }).join('') + '</datalist>')
    + fld('تصنيف الزوار', '<select id="seInout">' + opt(['', 'داخل', 'خارج'], x.inout || '') + '</select>')
    + (isJmr(x)
        ? '<div class="grid cols-2">'
          + fld('مدخل أو مخرج', '<select id="seGate">' + opt(['', 'مدخل', 'مخرج'], siteGate(x) || '') + '</select>')
          + fld('الدور', '<select id="seFloor">' + ['<option value=""' + (siteFloor(x) == null ? ' selected' : '') + '>— ' + esc(t('بلا')) + ' —</option>'].concat(PV.FLOOR_NAMES.map(function(f, i){ return '<option value="' + i + '"' + (siteFloor(x) === i ? ' selected' : '') + '>' + esc(t(floorName(i))) + '</option>'; })).join('') + '</select>')
          + '</div>'
          + '<p class="hint" style="margin:0 0 8px">' + esc(t('يُضاف الدور والبوابة إلى اسم النقطة فيظهران في الخريطة والقوائم.')) + '</p>'
        : '')

    + fld('نقطة الاتصال (الشبكة)', '<input id="seNet" dir="ltr" inputmode="decimal" placeholder="172.16.230" value="' + esc(siteNetBase(x)) + '">')
    + '<div class="grid cols-3">'
    + fld('عنوان الراوتر', '<input id="seIpRtr" dir="ltr" inputmode="decimal" placeholder="' + esc(siteNetBase(x) ? siteNetBase(x) + '.1' : '') + '" value="' + esc(x.ipRtr || '') + '">')
    + fld('عنوان القارئ', '<input id="seIpRdr" dir="ltr" inputmode="decimal" placeholder="' + esc(siteNetBase(x) ? siteNetBase(x) + '.2' : '') + '" value="' + esc(x.ipRdr || '') + '">')
    + fld('عنوان الكاميرا', '<input id="seIpCam" dir="ltr" inputmode="decimal" placeholder="' + esc(siteNetBase(x) ? siteNetBase(x) + '.3' : '') + '" value="' + esc(x.ipCam || '') + '">')
    + fld('عنوان الجيت واي', '<input id="seIpGw" dir="ltr" inputmode="decimal" value="' + esc(x.ipGw || '') + '">')
    + '</div>'
    + '<p class="hint" style="margin:0 0 8px">' + esc(t('عنوان فارغ يُشتق من الشبكة: ‎.1 راوتر و‎.2 قارئ و‎.3 كاميرا.')) + '</p>'
    + (function(){
        var v = s47View(x); if (!v) return '';
        return '<details class="mfu-add" style="margin:0 0 8px"><summary>' + esc(t('بيانات موسم ٢٠٢٦')) + '</summary><div class="grid cols-2" style="margin-top:8px">'
          + s47Fields().map(function(f){ return fld(f[1], '<input id="seS47' + f[0] + '" dir="auto" value="' + esc(v[f[0]] || '') + '">'); }).join('')
          + '</div></details>';
      })()
    + '<div class="grid cols-2">'
    + fld('خط العرض', '<input id="seLat" type="number" step="0.000001" dir="ltr" value="' + x.lat + '">')
    + fld('خط الطول', '<input id="seLng" type="number" step="0.000001" dir="ltr" value="' + x.lng + '">')
    + '</div>'
    + '<p class="hint" style="margin:0 0 8px">' + esc(t(x.isNew ? 'نقطة مضافة: تُحفَظ في القاعدة، وحذفُها نهائي لا يُستعاد.' : 'تُحفَظ طبقةً فوق بيانات الهيئة ولا تُكتَب زيارة — والإخفاء بدل المحو ويُستعاد.')) + '</p>'
    + (SITE_DEL === x.id
        ? '<p class="hint" style="margin:0 0 8px;color:#E05252"><b>' + esc(t('حذف نهائي لا يُستعاد — يُحذَف معها:')) + '</b> ' + (siteDelLinks(x.id).length ? esc(siteDelLinks(x.id).join('، ')) : esc(t('لا سجلاتٍ مرتبطة'))) + '</p>'
        : '')
    + '<div class="actions">'
    + btn('' + t('احفظ'),'btn-primary btn-sm',' data-sitesave="' + esc(x.id) + '"')
    + btn(t('إلغاء'),'btn-quiet btn-sm',' data-sitecancel="1"')

    + (siteLocked(x.id) ? '<span class="hint" style="margin:0">' + esc(t('لا تُحذَف — النقطة')) + ' ' + esc(t(siteLocked(x.id))) + '</span>'
        : !mayDeleteFinal() ? ''
        : (SITE_DEL === x.id
            ? btn('' + t('تأكيد الحذف النهائي — لا يُستعاد'),'btn-danger btn-sm',' data-sitedelgo="' + esc(x.id) + '"')
            : btn('' + t('حذف نهائي'),'btn-quiet btn-sm',' data-sitedel="' + esc(x.id) + '"')))
    + '</div>');
}
function hiddenSitesCard(){
  var H = STATE.hiddenSites || [];
  if (!H.length || !maySiteEdit()) return '';
  return cardFlush(t('نقاط مخفية') + ' — ' + nm(H.length),

    (ROLE === 'admin' && H.some(function(x){ return dayKey(x.hidAt || 0) === dayKey(Date.now()); }) ? '<div class="actions" style="margin:0 0 8px">' + btn('\u21A9 ' + t('استعِد كل ما حُذف اليوم'),'btn-primary btn-sm',' data-siterestoretoday="1"') + '</div>' : '')
    + table(['النقطة','الاسم','حذفها','متى','إجراء'], H.slice().sort(function(a, b){ return (+b.hidAt || 0) - (+a.hidAt || 0); }).slice(0, 150).map(function(x){
      return [siteIdHtml(siteOf(x)), esc(x.name || ''), esc(dispName(x.hidBy) || '—'), '<span class="num">' + esc(x.hidAt ? fmtDT(x.hidAt) : '—') + '</span>',
              btn('\u21A9 ' + t('استعادة'),'btn-secondary btn-sm',' data-siterestore="' + esc(x.id) + '"')];
    })));
}
