/* Follow-up file export from its template, events log, classification by action, and the audit trail read from the database in batches. */
PV.FUP_ROWS = [

  [73,'البساتين','مجمع','sv'],   [74,'البساتين','مجمع','asn'], [75,'البساتين','مجمع','ins'],
  [76,'البساتين','مجمع','ip'],   [77,'البساتين','مجمع','ok'],
  [79,'التلال','مجمع','sv'], [80,'التلال','مجمع','asn'],[81,'التلال','مجمع','ins'],
  [82,'التلال','مجمع','ip'], [83,'التلال','مجمع','ok'],
  [85,'البساتين','ممر','sv'],    [86,'البساتين','ممر','asn'],   [87,'البساتين','ممر','ins'],
  [88,'البساتين','ممر','ip'],    [89,'البساتين','ممر','ok'],
  [91,'التلال','ممر','sv'],  [92,'التلال','ممر','asn'], [93,'التلال','ممر','ins'],
  [94,'التلال','ممر','ip'],  [95,'التلال','ممر','ok'],
  [97,'البساتين','جسر','sv'],    [98,'البساتين','جسر','asn'],   [99,'البساتين','جسر','ins'],
  [100,'البساتين','جسر','ip'],   [101,'البساتين','جسر','ok'],
  [103,'البساتين','محطة','sv'],  [104,'البساتين','محطة','asn'], [105,'البساتين','محطة','ins'],
  [106,'البساتين','محطة','ip'],  [107,'البساتين','محطة','ok'],
  [109,'التلال','محطة','sv'],[110,'التلال','محطة','asn'],[111,'التلال','محطة','ins'],
  [112,'التلال','محطة','ip'],[113,'التلال','محطة','ok'],
  [115,'التلال','بوابة','sv'],[116,'التلال','بوابة','asn'],[117,'التلال','بوابة','ins'],
  [118,'التلال','بوابة','ip'],[119,'التلال','بوابة','ok'],
  [127,'البساتين','كاميرا','sv','تفعيل كاميرا قائمة'],[128,'البساتين','كاميرا','asn','تفعيل كاميرا قائمة'],[129,'البساتين','كاميرا','ins','تفعيل كاميرا قائمة'],
  [130,'البساتين','كاميرا','ip','تفعيل كاميرا قائمة'],[131,'البساتين','كاميرا','ok','تفعيل كاميرا قائمة'],

  [133,'البساتين','كاميرا','sv','ترقية كاميرا'],  [134,'البساتين','كاميرا','asn','ترقية كاميرا'],
  [135,'البساتين','كاميرا','ins','ترقية كاميرا'], [136,'البساتين','كاميرا','ip','ترقية كاميرا'],
  [137,'البساتين','كاميرا','ok','ترقية كاميرا'],

  [158,'البساتين','*','dis'], [159,'التلال','*','dis'],

  [44,'*','*','ipAll'],
  [45,'*','*','custody'],
  [160,'*','*','disJudge'],
  [161,'*','*','custBack'],
  [151,'*','*','health'],
  [154,'*','*','esc']
];

function fupPct(zone, type, stage, work){
  var mk = zone + '|' + type + '|' + stage + '|' + (work || '');
  if (FUP_MEMO && mk in FUP_MEMO) return FUP_MEMO[mk];
  var v = fupPctRaw(zone, type, stage, work);
  if (FUP_MEMO) FUP_MEMO[mk] = v;
  return v;
}
function fupPctRaw(zone, type, stage, work){

  if (stage === 'ipAll'){
    var ins = Object.keys(STATE.inss || {}).filter(function(k){
      return STATE.inss[k] && STATE.inss[k].status === 'مُركّب'; });
    if (!ins.length) return null;
    var withIp = ins.filter(function(k){
      var x = siteFind(k); return x && x.net && x.ipRtr && x.ipRdr; }).length;
    return Math.round(withIp * 100 / ins.length);
  }
  if (stage === 'custody' || stage === 'custBack'){
    var mv = (STATE.moves || []).filter(Boolean);
    if (!mv.length) return null;
    var out = mv.filter(function(m){ return m && m.kind === 'صرف'; }).length;
    if (stage === 'custody') return out ? 100 : 0;
    var back = mv.filter(function(m){ return m && m.kind === 'إرجاع'; }).length;
    return out ? Math.min(100, Math.round(back * 100 / out)) : null;
  }
  if (stage === 'disJudge'){
    var D = Object.keys(STATE.diss || {}).map(function(k){ return STATE.diss[k]; })
      .filter(function(x){ return x && x.status === 'تم الفك'; });
    if (!D.length) return null;
    return Math.round(D.filter(function(x){ return x.cond; }).length * 100 / D.length);
  }
  if (stage === 'health'){
    var ins2 = Object.keys(STATE.inss || {}).filter(function(k){
      return STATE.inss[k] && STATE.inss[k].approved; });
    if (!ins2.length) return null;
    return Math.round(ins2.length * 100 / Math.max(1, (STATE.sites || []).length));
  }
  if (stage === 'esc'){
    var due = (typeof escDue === 'function') ? escDue() : [];
    var open = Object.keys(STATE.fixreqs || {}).length;
    if (!open && !due.length) return null;
    return open ? Math.round((open - due.length) * 100 / open) : 100;
  }
  var L = (STATE.sites || []).filter(function(x){
    return x.zone === zone && (type === '*' || x.type === type)
      && (!work || x.work === work);
  });
  if (!L.length) return null;
  var n = 0;
  L.forEach(function(x){
    var rec = STATE.recs[x.id], ins = STATE.inss[x.id];
    if (stage === 'sv'  && svVisited(rec)) n++;
    else if (stage === 'asn' && asnOf(x.id)) n++;
    else if (stage === 'ins' && ins && ins.status === 'مُركّب') n++;
    else if (stage === 'ip'  && x.net && x.ipRtr && x.ipRdr) n++;
    else if (stage === 'ok'  && ins && ins.approved) n++;
    else if (stage === 'dis' && (STATE.diss || {})[x.id]
             && STATE.diss[x.id].status === 'تم الفك') n++;
  });
  return Math.round(n * 100 / L.length);
}

function zipRead(buf){
  var u = new Uint8Array(buf), dv = new DataView(buf), out = [], i = 0;
  while (i < u.length - 4){
    if (dv.getUint32(i, true) !== 0x04034b50) break;
    var nLen = dv.getUint16(i + 26, true), xLen = dv.getUint16(i + 28, true);
    var cSize = dv.getUint32(i + 18, true), method = dv.getUint16(i + 8, true);
    var nameB = u.subarray(i + 30, i + 30 + nLen);
    var name = new TextDecoder().decode(nameB);
    var dStart = i + 30 + nLen + xLen;
    out.push({ name:name, method:method, data:u.subarray(dStart, dStart + cSize) });
    i = dStart + cSize;
  }
  return out;
}
function zipWrite(files){
  var enc = new TextEncoder(), parts = [], central = [], off = 0;
  function crc32(b){
    var c, t = zipWrite._t;
    if (!t){ t = zipWrite._t = []; for (var n = 0; n < 256; n++){ c = n;
      for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c; } }
    c = 0 ^ (-1);
    for (var j = 0; j < b.length; j++) c = (c >>> 8) ^ t[(c ^ b[j]) & 0xFF];
    return (c ^ (-1)) >>> 0;
  }
  files.forEach(function(f){
    var nb = enc.encode(f.name), crc = crc32(f.data);
    var h = new Uint8Array(30 + nb.length), hv = new DataView(h.buffer);
    hv.setUint32(0, 0x04034b50, true); hv.setUint16(4, 20, true);
    hv.setUint16(8, 0, true); hv.setUint32(14, crc, true);
    hv.setUint32(18, f.data.length, true); hv.setUint32(22, f.data.length, true);
    hv.setUint16(26, nb.length, true);
    h.set(nb, 30);
    parts.push(h, f.data);
    var c = new Uint8Array(46 + nb.length), cv = new DataView(c.buffer);
    cv.setUint32(0, 0x02014b50, true); cv.setUint16(4, 20, true); cv.setUint16(6, 20, true);
    cv.setUint16(10, 0, true); cv.setUint32(16, crc, true);
    cv.setUint32(20, f.data.length, true); cv.setUint32(24, f.data.length, true);
    cv.setUint16(28, nb.length, true); cv.setUint32(42, off, true);
    c.set(nb, 46);
    central.push(c);
    off += h.length + f.data.length;
  });
  var cLen = central.reduce(function(a, c){ return a + c.length; }, 0);
  var e = new Uint8Array(22), ev = new DataView(e.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(8, files.length, true); ev.setUint16(10, files.length, true);
  ev.setUint32(12, cLen, true); ev.setUint32(16, off, true);
  return new Blob(parts.concat(central, [e]), { type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}

function fupExport(){
  if (!may('exportAll')){ toast(t('التصدير ليس من صلاحيتك')); return; }
  toast(t('يُجهَّز ملف المتابعة…'));
  fetch('templates/followup-template.xlsx').then(function(r){
    if (!r.ok) throw new Error('template ' + r.status);
    return r.arrayBuffer();
  }).then(function(buf){
    var files = zipRead(buf);
    if (!files.length) throw new Error('zip');
    var sheet = files.filter(function(f){ return f.name === 'xl/worksheets/sheet1.xml'; })[0];
    if (!sheet) throw new Error('sheet');
    var xml = new TextDecoder().decode(sheet.data), wrote = 0;

    PV.FUP_ROWS.forEach(function(r){
      var pct = fupPct(r[1], r[2], r[3], r[4]);
      if (pct === null) return;
      var ref = 'F' + r[0];

      var re = new RegExp('(<c r="' + ref + '"[^>]*>)(?:<v>[^<]*</v>)?(</c>)');
      if (!re.test(xml)) return;
      xml = xml.replace(re, '$1<v>' + pct + '</v>$2');
      wrote++;
    });

    sheet.data = new TextEncoder().encode(xml);
    var blob = zipWrite(files);
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'متابعة-المقاول-' + todayISO() + '.xlsx';
    document.body.appendChild(a); a.click(); a.remove();
    logEvent('تصدير ملف المتابعة — ' + wrote + ' صفًّا');
    toast(nm(wrote) + ' ' + t('صفًّا حُدِّث — الباقي يحسبه إكسل عند الفتح'));
  }).catch(function(e){
    softErr('ملف المتابعة', e, 'تعذّر تجهيز ملف المتابعة — جرّب مع اتصال');
  });
}

function evPillKind(what){
  var w = String(what || '');
  if (/اعتُمد|مُنحت/.test(w)) return 'ok';
  if (/حُذف|رُفض|شُطب|سُحبت/.test(w)) return 'off';
  if (/عُدّل|تعديل|تغيير|حُدِّث/.test(w)) return 'warn';
  return 'off';
}

PV.EV_FETCHED = 0; PV.EV_FETCHING = false; var EV_MORE = false, EV_PAGE = 500;

function evFetch(force, mode){
  if (!FB.ready || !FB.db || PV.EV_FETCHING) return;
  if (!force && !mode && PV.EV_FETCHED) return;
  PV.EV_FETCHING = true;
  var q = DB.col('events').orderBy('ts', 'desc');
  var ranged = false;
  if (mode === 'site' && /^DRB-/i.test(String(EVF.q || '').trim())){
    ranged = true; q = DB.col('events').where('site', '==', String(EVF.q).trim());
  } else if (mode === 'range' && (EVF.from || EVF.to)){
    ranged = true;
    if (EVF.to)   q = q.where('ts', '<=', Date.parse(EVF.to));
    if (EVF.from) q = q.where('ts', '>=', Date.parse(EVF.from));
  } else if (mode === 'older'){
    var oldest = evAll().reduce(function(m, e){ return (e.ts && e.ts < m) ? e.ts : m; }, Infinity);
    if (isFinite(oldest)) q = q.where('ts', '<', oldest);
  }
  q.limit(EV_PAGE).get().then(function(sn){
    if (!STATE.evlog) STATE.evlog = {};
    sn.forEach(function(dd){ STATE.evlog[dd.id] = dd.data(); });
    FB.readCount = (FB.readCount || 0) + sn.size;
    EV_MORE = !ranged && sn.size >= EV_PAGE;
    PV.EV_FETCHED = Date.now(); PV.EV_FETCHING = false;
    toast(nm(sn.size) + ' ' + t('حدثًا جُلبت') + (EV_MORE ? ' — ' + t('وثمّة أقدم') : ''));
    if (CUR === 'ev') render(1);
  }).catch(function(e){
    PV.EV_FETCHING = false; PV.EV_FETCHED = Date.now();
    softErr('جلب السجل', e, '');
  });
}

function evSiteHistory(id){ goPage('ev'); EVF = { kind:'', by:'', from:'', to:'', q:id, cat:'' }; PG_Q = id; PG_KEEP = true; render(1); evFetch(true, 'site'); }
