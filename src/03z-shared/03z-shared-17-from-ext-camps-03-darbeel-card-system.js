var EXT = {
  tok: null, expAt: 0,
  readers: null, readersAt: 0,
  tents: null, tentsAt: 0,
  ov: {},
  busy: false, err: ''
};

PV.EXT_API = 'https://cards.invalid/api/v1';

PV.EXT_STREAM = 'https://cards.invalid/stream';

function extTokLoad(){
  if (!may('settings')) return Promise.resolve(null);
  if (!FB.ready || !FB.db){ EXT._tokAsked = false; return Promise.resolve(null); }
  return DB.col('settings').doc('extApi').get().then(function(doc){
    if (!doc || !doc.exists) return;
    var d = doc.data();
    EXT.tok = d.tok || null;
    EXT.expAt = d.expAt || 0;
    if (CUR === 'mfu' && tabCur('mfu') === 'mcamps') render(1);
  }).catch(function(e){ softErr('extApi', e, ''); });
}

function extFetch(url, useBearer){

  var hdrs = {};
  if (useBearer && EXT.tok) hdrs['Authorization'] = 'Bearer ' + EXT.tok;
  return fetch(url, { headers:hdrs, credentials:'omit' });
}

function extReadersLoad(){
  if (EXT.bridge) return Promise.resolve(EXT.readers || null);

  if (!EXT.tok){ EXT.rdErr = ''; return Promise.resolve(EXT.readers || null); }
  if (EXT.readers && Date.now() - EXT.readersAt < 300000) return Promise.resolve(EXT.readers);
  return extFetch(PV.EXT_STREAM, false).then(function(r){
    if (!r.ok) return extFetch(PV.EXT_STREAM, true).then(function(r2){ return r2.ok ? r2.json() : null; });
    return r.json();
  }).then(function(arr){
    if (!arr || !Array.isArray(arr)){ EXT.rdErr = 'تعذّر قراءة بث القرّاء'; return null; }
    EXT.rdErr = '';
    var map = {};
    arr.forEach(function(x){ if (x.readerId) map[extSerKey(x.readerId)] = x; });
    EXT.readers = map; EXT.readersAt = Date.now();
    return map;
  }).catch(function(){ EXT.rdErr = 'تعذّر الوصول إلى بث القرّاء'; return null; });
}

function extTentsLoad(){
  if (EXT.bridge) return Promise.resolve(EXT.tents || null);
  if (!EXT.tok) return Promise.resolve(null);
  if (EXT.tents && Date.now() - EXT.tentsAt < 3600000) return Promise.resolve(EXT.tents);

  var all = {}, by = {}, page = 1, per = 50;
  function fetchPage(){
    return extFetch(PV.EXT_API + '/tents?page=' + page + '&perPage=' + per, true)
      .then(function(r){ return r.ok ? r.json() : null; })
      .then(function(j){
        if (!j || !j.data) return;
        (Array.isArray(j.data) ? j.data : [j.data]).forEach(function(t){
          if (!t.code) return;
          if (!all[t.code]) all[t.code] = t;
          var ck = extCodeKey(t.code); (by[ck] = by[ck] || []).push(t);
        });

        var got = Array.isArray(j.data) ? j.data.length : 0;
        var meta = (j.meta || {}).pagination || j.meta || {};
        var more = (meta.currentPage && meta.lastPage) ? meta.currentPage < meta.lastPage : got >= per;
        if (more && page < 60){ page++; return fetchPage(); }
      });
  }
  return fetchPage().then(function(){
    if (!Object.keys(all).length) return null;
    EXT.tents = all; EXT.tentsBy = by; EXT.tentsAt = Date.now(); return all;
  }).catch(function(){ return null; });
}

function extOvLoad(tentId, forceRefresh){
  if (EXT.bridge) return Promise.resolve((tentId && EXT.ov[tentId]) ? EXT.ov[tentId].data : null);
  if (!EXT.tok || !tentId) return Promise.resolve(null);
  if (!forceRefresh && EXT.ov[tentId] && Date.now() - EXT.ov[tentId].at < 60000)
    return Promise.resolve(EXT.ov[tentId].data);
  return extFetch(PV.EXT_API + '/dashboards/tents/' + tentId + '/overview', true)
    .then(function(r){ return r.ok ? r.json() : null; })
    .then(function(j){
      var d = (j && j.data) ? j.data : null;
      if (d) EXT.ov[tentId] = { data:d, at:Date.now() };
      return d;
    }).catch(function(){ return null; });
}

PV.EXT_MATCH_STATE = null;

function extMatchLoad(forceRefresh){
  if (!forceRefresh && PV.EXT_MATCH_STATE && Date.now() - PV.EXT_MATCH_STATE.at < 300000)
    return Promise.resolve(PV.EXT_MATCH_STATE);
  EXT.busy = true; EXT.err = '';
  return Promise.all([extReadersLoad(), extTentsLoad()]).then(function(res){

    var matched = [], unmatched = [];
    (STATE.sites || []).forEach(function(x){
      var ins = STATE.inss[x.id]; if (!ins || ins.status !== 'مُركّب') return;
      var L = extLink(x);
      var tent = L.tent || (L.reader ? extTentByCode(L.reader.locationName) : null);
      if (!tent && !L.reader){ if (L.ser) unmatched.push(L.ser); return; }
      matched.push({ serial:L.ser, tentCode:tent ? tent.code : ((L.reader && L.reader.locationName) || ''), tentId:tent ? tent.id : '', tentMeta:tent,
                     reader:L.reader, point:{ id:x.id, name:x.name || x.id, zone:x.zone || '' }, by:L.by, warn:L.warn });
    });
    PV.EXT_MATCH_STATE = { matched:matched, unmatched:unmatched, at:Date.now() };
    if (EXT.rdErr) EXT.err = EXT.rdErr;
    EXT.busy = false; render(1); return PV.EXT_MATCH_STATE;
  }).catch(function(e){ EXT.busy = false; EXT.err = String(e); render(1); return null; });
}

PV.EXT_OV_LOADED = {};

function extSerKey(v){ var d = String(v == null ? '' : v).replace(/\D/g, ''); return d.replace(/^0+/, '') || d; }

function extCodeKey(c){
  return String(c == null ? '' : c).replace(/[\u0660-\u0669]/g, function(d){ return String(d.charCodeAt(0) - 0x660); })
    .replace(/\s+/g, '').replace(/[-_\\]/g, '/').toLowerCase();
}

function extTentByCode(code){ var L = EXT.tentsBy && EXT.tentsBy[extCodeKey(code)]; return (L && L[0]) || null; }

function extTentForSite(x){
  if (!x || x.type !== 'مجمع' || !x.sign || !EXT.tentsBy || !+x.lat) return null;
  var L = EXT.tentsBy[extCodeKey(x.sign)] || [], best = null;
  L.forEach(function(tn){
    var la = +tn.latitude, ln = +tn.longitude; if (!la || !ln) return;
    var d = geoDist([+x.lat, +x.lng], [la, ln]); if (!best || d < best.d) best = { t:tn, d:d };
  });
  return (best && best.d <= 300) ? best : null;
}

function extLink(x){
  var ins = STATE.inss[x.id], ser = extReaderSerial(ins);
  var rd = (ser && EXT.readers) ? EXT.readers[extSerKey(ser)] || null : null;
  if (x && x.nk){
    var key = extNameKey(x.nk), M = extNames(), hit = M && M[key];
    var on = { ser:ser, reader:rd, tent:extTentByCode(x.nk), dist:null, by:'name', warn:'', missing:!!(M && !hit) };
    if (!rd && hit && hit.rd.length) on.reader = EXT.readers[hit.rd[0]] || null;
    if (rd && rd.locationName && extNameKey(rd.locationName) !== key) on.warn = String(rd.locationName);
    extSerNewOf(on, ser, x.nk);
    return on;
  }
  var ts = extTentForSite(x), exp = ts ? ts.t.code : ((x && x.type === 'مجمع' && x.sign) ? x.sign : '');
  var o = { ser:ser, reader:rd, tent:ts ? ts.t : null, dist:ts ? Math.round(ts.d) : null, by:ts ? 'sign' : (rd ? 'serial' : ''), warn:'' };
  if (rd && exp && rd.locationName && extCodeKey(rd.locationName) !== extCodeKey(exp)) o.warn = String(rd.locationName);
  if (ts) extSerNewOf(o, ser, ts.t.code);
  return o;
}

function extReaderSerial(ins){
  var S = (ins && ins.serials) || {}, out = '';
  Object.keys(S).forEach(function(k){
    if (out) return; var v = String(S[k] || '').trim(); if (!v) return;
    if (/^rdr/i.test(k) || /قارئ/.test(itemName(k))) out = v;
  });
  return out;
}

function pilotDarbeel(x){
  var ins = STATE.inss[x.id], ser = extReaderSerial(ins), o = { ser:ser, loc:'', at:0, occ:'', by:'', warn:'' };
  if (EXT.readers || EXT.tentsBy){
    var L = extLink(x); o.by = L.by; o.warn = L.warn; o.missing = !!L.missing;
    if (L.reader){ o.loc = L.reader.locationName || ''; o.at = Date.parse(L.reader.timestamp || '') || 0; }
    else if (L.tent) o.loc = L.tent.code || '';
    var tn = L.tent || (L.reader ? extTentByCode(L.reader.locationName) : null);
    var ov = tn && EXT.ov[tn.id] && EXT.ov[tn.id].data;
    if (ov && ov.occupancyStatus){
      var c = ov.occupancyStatus, tot = (c.currentlyOccupied || 0) + (c.withoutBracelet || 0) + (c.fromOtherCamps || 0);
      o.occ = (c.totalCapacity ? Math.round(tot / c.totalCapacity * 100) + '٪ · ' : '') + tot + ' / ' + (c.totalCapacity || 0);
    }
    if (o.loc || o.by || o.missing) return o;
  }

  var Z = STATE.extSnap && STATE.extSnap.sites && STATE.extSnap.sites[x.id];
  if (!Z || (ser && Z.ser && extSerKey(Z.ser) !== extSerKey(ser))) return o;
  var C = STATE.extSnap.camps && STATE.extSnap.camps[Z.code];
  o.loc = Z.code || ''; o.at = Date.parse(Z.ts || '') || 0; o.snap = true; o.by = Z.by || ''; o.warn = Z.warn || '';
  if (C){ var tt = C.w + C.wo + C.ot; o.occ = (C.cap ? Math.round(tt / C.cap * 100) + '٪ · ' : '') + tt + ' / ' + C.cap; }
  return o;
}

function extCheckText(o){
  if (!o) return '\u2014';
  if (o.warn) return '\u26A0 ' + t('القارئ على') + ' ' + o.warn;
  if (o.missing) return '\u26A0 ' + t('اسم الربط غير موجودٍ في النظام');
  if (o.by === 'name' && o.at) return o.ser ? '\u2713 ' + t('مطابق — الاسم والقارئ') : '\u2713 ' + t('بالاسم — بلا سيريالٍ للتحقق');
  if (o.by === 'name') return '\u2713 ' + t('بالاسم') + (o.ser ? ' \u00b7 ' + t('القارئ لم يظهر بعد') : '');
  if (o.by === 'sign' && o.at) return '\u2713 ' + t('مطابق — الشاخص والقارئ');
  if (o.by === 'sign') return '\u2713 ' + t('بالشاخص') + (o.ser ? ' \u00b7 ' + t('القارئ لم يظهر بعد') : '');
  if (o.by === 'serial') return '\u2713 ' + t('بالسيريال');
  return o.ser ? t('القارئ لم يظهر بعد') : '\u2014';
}

function extCheckPill(x){
  if (!x || !STATE.inss[x.id]) return '';
  pilotKick();
  var o = pilotDarbeel(x); if (!o.by && !o.warn && !o.ser) return '';
  return pill(extCheckText(o), (o.warn || o.missing) ? 'bad' : (o.by ? 'ok' : 'warn'));
}

function pilotKick(){
  if (EXT._plAt && Date.now() - EXT._plAt < 60000) return;
  EXT._plAt = Date.now();
  extBridgeLoad();
  var tk = (!EXT.tok && !EXT._tokAsked) ? (EXT._tokAsked = true, extTokLoad()) : Promise.resolve(null);
  if (!may('settings')){ extSnapLoad(); return; }
  tk.then(function(){ return extReadersLoad(); }).then(function(){
    if ((EXT.tok || EXT.bridge) && !EXT.busy) return extMatchLoad().then(function(st){
      var ids = {}; (st ? st.matched : []).forEach(function(m){
        var p = siteFind(m.point.id); if (p && p.pilot && m.tentId && !ids[m.tentId]){ ids[m.tentId] = 1; extOvLoad(m.tentId); }
      });
      setTimeout(extSnapMaybe, 4000);
    });
  }).then(function(){ render(1); }).catch(function(e){ softErr('بيانات نظام البطاقات للتجارب', e, ''); });
}

function pilotAgo(at){
  if (!at) return '\u2014';
  var m = Math.floor((Date.now() - at) / 60000);
  return m < 2 ? t('الآن') : m < 60 ? m + ' ' + t('د') : m < 2880 ? Math.floor(m / 60) + ' ' + t('س') : Math.floor(m / 1440) + ' ' + t('يوم');
}

function extSnapMaybe(){
  if (!may('settings') || !(EXT.tok || EXT.bridge) || !PV.EXT_MATCH_STATE) return;
  if (EXT._snapAt && Date.now() - EXT._snapAt < 5 * 60000) return;
  var sites = {}, camps = {};
  PV.EXT_MATCH_STATE.matched.forEach(function(m){
    sites[m.point.id] = { ser:m.serial || '', code:m.tentCode || '', ts:(m.reader && m.reader.timestamp) || '', by:m.by || '', warn:m.warn || '' };
    var o = m.tentId && EXT.ov[m.tentId]; if (!o || !o.data) return;
    var c = o.data.occupancyStatus || {}, a = o.data.averageTime || {};
    camps[m.tentCode] = { cap:+c.totalCapacity || 0, w:+c.currentlyOccupied || 0, wo:+c.withoutBracelet || 0, ot:+c.fromOtherCamps || 0,
                          inT:String(a.insideCamp || ''), trT:String(a.transitTime || ''), at:o.at, grp:(m.tentMeta && m.tentMeta.tentGroup) || '' };
  });
  if (!Object.keys(sites).length) return;
  EXT._snapAt = Date.now();
  var doc = { at:EXT._snapAt, by:STATE.meta.name || '', sites:sites, camps:camps, un:PV.EXT_MATCH_STATE.unmatched.length };
  STATE.extSnap = doc;
  CORE.set('cfg', 'extSnap', doc); CORE.saveSoon();
}

function extSnapLoad(){
  if (!FB.ready || !FB.db) return Promise.resolve(null);
  if (EXT._snapLd && Date.now() - EXT._snapLd < 60000) return Promise.resolve(STATE.extSnap || null);
  EXT._snapLd = Date.now();
  return DB.col('settings').doc('extSnap').get().then(function(doc){
    if (doc && doc.exists){ STATE.extSnap = doc.data(); render(1); }
    return STATE.extSnap || null;
  }).catch(function(e){ softErr('لقطة نظام البطاقات', e, ''); return null; });
}

function extNameKey(v){

  var s = String(v == null ? '' : v).replace(/[\u0660-\u0669]/g, function(d){ return String(d.charCodeAt(0) - 0x660); }).trim().toLowerCase();
  if (/^[\d\s\/\\\-_.]+$/.test(s)) return s.replace(/[\s\/\\\-_.]+/g, '/').replace(/^\/+|\/+$/g, '');
  return s.replace(/[\s\/\\\-_.]+/g, '');
}

function extNames(){
  if (!EXT.readers && !EXT.tents) return null;
  var stamp = (EXT.readersAt || 0) + '|' + (EXT.tentsAt || 0);
  if (EXT._nm && EXT._nmAt === stamp) return EXT._nm;
  var M = {};
  Object.keys(EXT.readers || {}).forEach(function(k){
    var r = EXT.readers[k], n = r && r.locationName; if (!n) return;
    var key = extNameKey(n); (M[key] = M[key] || { name:String(n), rd:[], tent:false }).rd.push(k);
  });
  Object.keys(EXT.tents || {}).forEach(function(c){ var key = extNameKey(c); (M[key] = M[key] || { name:c, rd:[], tent:false }).tent = true; });
  EXT._nm = M; EXT._nmAt = stamp; return M;
}

function extLinkedBy(){
  var o = {}; (STATE.sites || []).forEach(function(x){ if (x && x.nk) o[extNameKey(x.nk)] = x.id; }); return o;
}

function extSuggest(x){ var g = extSuggestSrc(x); return g ? g.v : ''; }

function extSuggestSrc(x){
  if (!x) return null;
  var ts = extTentForSite(x); if (ts) return { v:String(ts.t.code), src:'الشاخص' };
  var ser = extReaderSerial(STATE.inss[x.id]), rd = (ser && EXT.readers) ? EXT.readers[extSerKey(ser)] : null;
  if (rd && rd.locationName) return { v:String(rd.locationName), src:'القارئ' };
  var o = x.ex47 && x.ex47.rdr && EXT.readers ? EXT.readers[extSerKey(x.ex47.rdr)] : null;
  if (o && o.locationName) return { v:String(o.locationName), src:'قارئ ٢٠٢٦' };
  var M = extNames(), m = /[A-Za-z][A-Za-z0-9_\-.\/]{2,}/.exec(String(x.name || ''));
  if (M && m && M[extNameKey(m[0])]) return { v:M[extNameKey(m[0])].name, src:'اسم النقطة' };
  return null;
}

function extCamCheck(x, tent){
  if (!x || !tent || !tent.id || !EXT.tok) return null;
  var d = EXT.tdet && EXT.tdet[tent.id];
  if (!d){
    EXT._tdq = EXT._tdq || {};
    if (!EXT._tdq[tent.id]){
      EXT._tdq[tent.id] = 1;
      extFetch(PV.EXT_API + '/tents/' + tent.id, true).then(function(r){ return r.ok ? r.json() : null; }).then(function(j){
        var v = j && (j.data || j); EXT.tdet = EXT.tdet || {};
        EXT.tdet[tent.id] = { ip:String((v && v.cameraIP) || '') }; render(1);
      }).catch(function(e){ softErr('تفاصيل الغرفة', e, ''); });
    }
    return { st:'wait' };
  }
  var pre = String(((STATE.inss[x.id] || {}).prefix) || siteNetBase(x) || '').trim();
  if (!d.ip || !pre) return { st:'na' };
  var a = d.ip.split('.').slice(0, 3).join('.'), b = pre.split('.').slice(0, 3).join('.');
  return { st: a === b ? 'ok' : 'bad' };
}

function extNkCard(x){
  if (!x || (!may('settings') && !x.nk)) return '';
  pilotKick();
  var M = extNames(), L = extLink(x), sug = may('settings') ? extSuggest(x) : '';
  var key = x.nk ? extNameKey(x.nk) : '';
  var nameSt = !x.nk ? '\u2014' : !M ? t('يُحمَّل…') : M[key] ? '\u2713 ' + t('موجود في النظام') : '\u26A0 ' + t('غير موجودٍ في النظام');
  var rdSt = !L.ser ? t('لا سيريال قارئ') : !EXT.readers ? t('يُحمَّل…') : !L.reader ? t('القارئ لم يظهر بعد')
           : L.warn ? '\u26A0 ' + t('القارئ على') + ' ' + L.warn : '\u2713 ' + t('على الاسم نفسه');
  var cam = L.tent ? extCamCheck(x, L.tent) : null;
  var camSt = !cam ? t('غير متاحٍ لهذه النقطة') : cam.st === 'wait' ? t('يُحمَّل…') : cam.st === 'na' ? t('لا شبكة مسجَّلة أو لا عنوان') : cam.st === 'ok' ? '\u2713 ' + t('ضمن شبكة النقطة') : '\u26A0 ' + t('خارج شبكة النقطة');
  var rows = '<div class="pop-rows" style="margin:0">'
    + '<div><span class="k">' + esc(t('اسم الربط')) + '</span><span>' + (x.nk ? '<b>' + bdiText(x.nk) + '</b>' : esc(t('غير مربوط'))) + '</span></div>'
    + (x.nk ? '<div><span class="k">' + esc(t('الاسم في النظام')) + '</span><span>' + esc(nameSt) + '</span></div>' : '')
    + '<div><span class="k">' + esc(t('القارئ بسيرياله')) + '</span><span>' + esc(rdSt) + '</span></div>'
    + (L.tent ? '<div><span class="k">' + esc(t('كاميرا الغرفة')) + '</span><span>' + esc(camSt) + '</span></div>' : '')
    + (L.reader ? '<div><span class="k">' + esc(t('حالة القارئ')) + '</span><span>' + esc(extRdStateText(L.reader)) + '</span></div>' : '')
    + '</div>'
    + (L.serNew ? alertBox('warn', t('في النظام على هذا الموقع القارئ') + ' ' + L.serNew + ' ' + t('وسيريال التركيب عندنا') + ' ' + L.ser + ' \u2014 ' + t('إن استُبدل القارئ فاعتمد الجديد'))
        + (may('settings') ? '<div class="actions" style="margin:6px 0 0">' + btn('' + t('اعتمد سيريال النظام') + ' ' + L.serNew, 'btn-secondary btn-sm', ' data-nkser="' + esc(x.id) + '|' + esc(L.serNew) + '"') + '</div>' : '') : '')
    + (L.tent || L.reader ? '<div class="actions" style="margin:8px 0 0">' + btn('' + t('عرض النظرة العامة'), 'btn-quiet btn-sm', ' data-ovopen="' + esc(x.id) + '"') + '</div>' : '');
  var edit = '';
  if (may('settings')){
    var linked = extLinkedBy(), opts = '';
    if (M) Object.keys(M).sort().forEach(function(k){ if (!linked[k] || linked[k] === x.id) opts += '<option value="' + esc(M[k].name) + '">'; });
    edit = '<div style="display:flex;gap:6px;flex-wrap:wrap;margin:8px 0 0">'
      + '<input id="nkIn' + esc(x.id) + '" list="nkList' + esc(x.id) + '" dir="ltr" autocomplete="off" style="flex:1;min-width:160px" value="' + esc(x.nk || '') + '" placeholder="' + esc(t(M ? 'ابحث في أسماء النظام' : 'اسم الموقع كما في النظام')) + '">'
      + (opts ? '<datalist id="nkList' + esc(x.id) + '">' + opts + '</datalist>' : '')
      + btn(t('احفظ الربط'), 'btn-primary btn-sm', ' data-nksave="' + esc(x.id) + '"')
      + (x.nk ? btn(t('فُك الربط'), 'btn-quiet btn-sm', ' data-nkclear="' + esc(x.id) + '"') : '')
      + '</div>'
      + (sug && extNameKey(sug) !== key ? '<div class="actions" style="margin:6px 0 0">' + btn('\u2728 ' + t('اقتراح') + ': ' + sug, 'btn-secondary btn-sm', ' data-nksug="' + esc(x.id) + '|' + esc(sug) + '"') + '</div>' : '');
  }
  return card('الربط بنظام البطاقات', rows + edit);
}

function extBridgeApply(o, save){
  if (!o || o.v !== 1 || !Array.isArray(o.rd) || !Array.isArray(o.tn)) return false;
  var R = {}, T = {}, B = {};
  o.rd.forEach(function(r){ if (r && r[0]) R[extSerKey(r[0])] = { readerId:r[0], locationName:r[1] || '', timestamp:r[2] || '' }; });
  o.tn.forEach(function(r){
    if (!r || !r[1]) return;
    var tn = { id:String(r[0] || ''), code:String(r[1]), latitude:r[2], longitude:r[3], tentGroup:r[4] || '', capacity:r[5] || 0 };
    if (!T[tn.code]) T[tn.code] = tn;
    var ck = extCodeKey(tn.code); (B[ck] = B[ck] || []).push(tn);
  });
  var at = +o.at || Date.now();
  EXT.readers = R; EXT.readersAt = at; EXT.tents = T; EXT.tentsBy = B; EXT.tentsAt = at; EXT.rdErr = ''; EXT.err = '';
  (o.ov || []).forEach(function(v){
    if (!v || !v[0]) return;
    EXT.ov[String(v[0])] = { at:at, data:{ occupancyStatus:{ totalCapacity:+v[1] || 0, currentlyOccupied:+v[2] || 0, withoutBracelet:+v[3] || 0, fromOtherCamps:+v[4] || 0 },
                                            averageTime:{ insideCamp:v[5] || '\u2014', transitTime:v[6] || '\u2014' } } };
  });
  EXT.bridge = { at:at, rd:o.rd.length, tn:o.tn.length, ov:(o.ov || []).length, by:o.by || '' };
  PV.EXT_MATCH_STATE = null; PV.EXT_OV_LOADED = {};
  if (save){

    CORE.set('cfg', 'extBridge', { at:at, by:STATE.meta.name || '', json:JSON.stringify(o) }); CORE.saveSoon();
    logEvent('جسر نظام البطاقات — ' + o.rd.length + ' قارئ · ' + o.tn.length + ' غرفة · ' + (o.ov || []).length + ' إشغال');
  }
  return true;
}

function extBridgeLoad(){
  if (!FB.ready || !FB.db) return;
  if (EXT._brAt && Date.now() - EXT._brAt < 60000) return;
  EXT._brAt = Date.now();
  DB.col('settings').doc('extBridge').get().then(function(doc){
    var d = (doc && doc.exists) ? doc.data() : null; if (!d || !d.json) return;
    if (EXT.bridge && EXT.bridge.at >= (+d.at || 0)) return;
    var o = null; try { o = JSON.parse(d.json); } catch (e){ o = null; }
    if (o && extBridgeApply(o, false)){ EXT.bridge.by = d.by || ''; render(1); }
  }).catch(function(e){ softErr('جسر نظام البطاقات', e, ''); });
}

function extBridgePendingApply(){
  if (!FB.ready || !FB.db || !may('settings')) return;
  var raw = EXT._brPend || '';
  if (!raw){ try { raw = sessionStorage.getItem('drb.bridgePending') || ''; } catch (e0){ raw = ''; } }
  if (!raw) return;
  EXT._brPend = ''; try { sessionStorage.removeItem('drb.bridgePending'); } catch (e1){ LS_ERR = e1; }
  var o = null; try { o = JSON.parse(raw); } catch (e2){ o = null; }
  if (!o || !extBridgeApply(o, true)){ toast(t('وصلت بيانات من الإشارة المرجعية لكنها غير مقروءة')); return; }
  toast(t('اعتُمد الجسر') + ' \u00b7 ' + nm(o.rd.length) + ' ' + t('قارئ') + ' \u00b7 ' + nm(o.tn.length) + ' ' + t('غرفة'));
  if (CUR !== 'mfu') goPage('mfu'); render(1);
}

function extRdState(r){
  if (!r) return null;
  var ts = Date.parse(r.timestamp || '') || 0, ref = (EXT.bridge && EXT.bridge.at) || Date.now();
  return { on:!!ts && ref - ts <= 15 * 60000 && ref - ts >= -5 * 60000, ts:ts };
}

function extRdStateText(r){
  var st = extRdState(r); if (!st) return t('لا قارئ ظاهر');
  return (st.on ? '' + t('متصل عند آخر جسر') : '' + t('غير متصل')) + (st.ts ? ' \u00b7 ' + t('آخر قراءة') + ' ' + pilotAgo(st.ts) : '');
}

function extSerNewOf(o, ser, code){
  var M = extNames(), h = M && code && M[extNameKey(code)];
  if (!ser || !h || !h.rd.length) return;
  if (h.rd.indexOf(extSerKey(ser)) > -1) return;
  o.serNew = String((EXT.readers[h.rd[0]] || {}).readerId || h.rd[0]);
}

function extStatusRows(){
  if (!EXT.readers && !EXT.tentsBy) return null;
  var out = [];
  (STATE.sites || []).forEach(function(x){
    if (!x) return;
    var L = extLink(x), rd = L.reader, src = L.by;
    if (!rd && x.ex47 && x.ex47.rdr && EXT.readers){ rd = EXT.readers[extSerKey(x.ex47.rdr)] || null; if (rd && !src) src = '2026'; }
    if (!src && !rd && !x.nk) return;
    var tn = L.tent || (rd ? extTentByCode(rd.locationName) : null), ov = tn && EXT.ov[tn.id] && EXT.ov[tn.id].data;
    var st = extRdState(rd), c = (ov && ov.occupancyStatus) || {};
    var tot = (+c.currentlyOccupied || 0) + (+c.withoutBracelet || 0) + (+c.fromOtherCamps || 0), cap = +c.totalCapacity || 0;
    out.push({ x:x, by:src || (x.nk ? 'name' : ''), code:(tn && tn.code) || x.nk || (rd && rd.locationName) || '', ser:(rd && rd.readerId) || L.ser || (x.ex47 && x.ex47.rdr) || '',
      sig:!rd ? 'none' : st && st.on ? 'on' : 'off', ts:st ? st.ts : 0, ov:!!ov, pct:cap ? Math.round(tot / cap * 100) : null, tot:tot, cap:cap,
      chk:L.warn ? 'warn' : L.serNew ? 'ser' : L.missing ? 'miss' : '' });
  });
  return out;
}
