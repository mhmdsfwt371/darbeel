PV.CAM_KIND = 'كاميرات المتابعة';

PV.CAM_LISTS = [
  ['all',     'كل الكاميرات', function(){ return true; }, ''],
  ['react',   'إعادة تفعيل',  function(x){ return scopeOf(x) === 'react'; }, PV.SCOPE[0][2]],
  ['new',     'تركيب جديد',   function(x){ return scopeOf(x) === 'new'; }, PV.SCOPE[1][2]],
  ['visited', 'تمت زيارتها',  function(x){ return svVisited(STATE.recs[x.id]); }, ''],
  ['ins',     'تم تركيبها',   function(x){ return mfuInstalled(x); }, '#27AE60'],
  ['demo',    'تركيب ديمو',   function(x){ return !!x.pilot; }, '#2E86DE']
];
function camSites(){ return (STATE.sites || []).filter(function(x){ return onlyPass(x, [PV.CAM_KIND]); }); }

function camNetTxt(x){
  var c = typeof camNetOf === 'function' ? camNetOf(x) : null, rx = '', cams = '', st = '';
  if (c){
    rx = [c.cpe ? 'CPE ' + c.cpe : '', c.ant || '', c.sector || ''].filter(Boolean).join(' · ');
    cams = (c.cams || []).map(function(k){ return [t('كاميرا') + ' ' + (k.n || ''), k.model || '', k.ip || '', k.vlan ? 'VLAN ' + k.vlan : ''].filter(Boolean).join(' · '); }).join(' | ');
    st = c.status || '';
  }
  if (!cams && x.ipCam) cams = t('كاميرا') + ' · ' + x.ipCam;
  if (!rx && x.ipRtr) rx = x.ipRtr;
  return [rx, cams, st];
}
PV.CAM_Q = ''; PV.CAM_ALL = false; PV.CAM_SHOW = 12;
function camDetail(){
  var q = String(PV.CAM_Q || '').trim().toLowerCase(), C = camSites();
  var L = C.filter(function(x){ if (!q) return true; var n = camNetTxt(x); return (x.id + ' ' + (x.name || '') + ' ' + n.join(' ')).toLowerCase().indexOf(q) > -1; })
    .sort(function(a, b){ return String(a.name || a.id).localeCompare(String(b.name || b.id), 'ar', { numeric:true }); });
  var withNet = C.filter(function(x){ return camNetTxt(x)[1]; }).length;
  return card(t('تفاصيل الكاميرات') + ' — ' + nm(C.length),
    '<p class="hint" style="margin:0 0 8px">' + esc(t('بيانات الشبكة من تقرير كاميرات الهيئة ٢٠٢٦ أو مما سجله المكتب.')) + ' ' + esc(t('لها بيانات شبكة')) + ': ' + N(withNet) + ' ' + esc(t('من')) + ' ' + N(C.length) + '</p>'
    + '<div class="actions" style="margin:0 0 8px;gap:8px;flex-wrap:wrap"><input id="camQ" dir="auto" autocomplete="off" style="flex:1;min-width:200px" placeholder="' + esc(t('ابحث بالاسم أو العنوان أو رقم الكاميرا')) + '" value="' + esc(PV.CAM_Q || '') + '">'
    + btn('' + t('القائمة والتصدير'), 'btn-secondary btn-sm', ' data-svlist="cam|net"') + '</div>'
    + (L.length ? table(['النقطة', 'الاسم', 'الفئة', 'المستقبل وعنوانه', 'الكاميرات وعناوينها', 'حالة الربط'], L.slice(0, PV.CAM_ALL || q ? 300 : PV.CAM_SHOW).map(function(x){ var n = camNetTxt(x);
        return [siteIdHtml(x), bdi(x.name || ''), esc(t(taxOf(x).t)), n[0] ? '<bdi dir="ltr" class="num">' + esc(n[0]) + '</bdi>' : '—',
                n[1] ? n[1].split(' | ').map(function(s){ return '<div><bdi dir="ltr" class="num">' + esc(s) + '</bdi></div>'; }).join('') : '—', n[2] ? '<bdi dir="ltr">' + esc(n[2]) + '</bdi>' : '—']; }))
      + (L.length > PV.CAM_SHOW && !q ? '<div class="actions" style="margin:8px 0 0">' + btn(PV.CAM_ALL ? t('اعرض أقل') : t('اعرض الكل') + ' (' + nm(L.length) + ')', 'btn-quiet btn-sm', ' data-camall="1"') + '</div>' : '')
      : '<p class="hint" style="margin:0">' + esc(t('لا كاميرا تطابق البحث.')) + '</p>'));
}

function camReg(){
  MFU.lists['cam|net'] = { title:t(PV.CAM_KIND) + ' — ' + t('تفاصيل الكاميرات'),
    base:function(){ var S = camSites(); return { n:S.length, name:t(PV.CAM_KIND), zones:svZoneTot(S) }; },
    head:['النقطة', 'الاسم', 'الفئة', 'المستقبل وعنوانه', 'الكاميرات وعناوينها', 'حالة الربط'],
    rows:function(){ return camSites().map(function(x){ var n = camNetTxt(x); return [x.id, String(x.name || ''), t(taxOf(x).t), n[0], n[1], n[2]]; }); } };

  PV.MC_ROADS.concat([['pri', 'المواقع ذات الأولوية']]).forEach(function(r){
    MFU.lists['cam|r|' + r[0]] = { title:t(PV.CAM_KIND) + ' — ' + t(r[1]),
      base:function(){ var S = camSites(); return { n:S.length, name:t(PV.CAM_KIND), zones:svZoneTot(S) }; },
      head:['النقطة', 'الاسم', 'النوع', 'المواقع ذات الأولوية', 'نطاق العمل', 'الحالة'],
      rows:function(){ return camSites().filter(function(x){ return r[0] === 'pri' ? mcCat(x).pri : mcCat(x).r === r[0]; }).map(function(x){ var c = mcCat(x);
        return [x.id, String(x.name || ''), c.p ? 'PTZ' : t('بوليت'), c.pri ? t('نعم') : '', t(scopeDef(scopeOf(x))[1]), t((LIFE[lifeOf(x)] || {}).n || '')]; }); } };
  });
  PV.CAM_LISTS.forEach(function(L){
    MFU.lists['cam|' + L[0]] = { title:t(PV.CAM_KIND) + ' — ' + t(L[1]),
      base:function(){ var S = camSites(); return { n:S.length, name:t(PV.CAM_KIND), zones:svZoneTot(S) }; },
      head:['النقطة', 'الاسم', 'القطاع', 'النوع', 'وجه العمل', 'نطاق العمل', 'الحالة'],
      rows:function(){ return camSites().filter(L[2]).map(function(x){ var c = taxOf(x);
        return [x.id, String(x.name || ''), t(x.zone || c.g), t(c.t), x.work ? t(x.work) : '', t(scopeDef(scopeOf(x))[1]), t((LIFE[lifeOf(x)] || {}).n || '')]; }); } };
  });
}

function camDemoRows(){
  return camSites().filter(function(x){ return !!x.pilot; }).map(function(x){
    var i = STATE.inss[x.id], st = i && i.status && i.status !== 'مسودّة' ? i.status : '';
    var tr = typeof trialForSite === 'function' ? trialForSite(x.id) : null, row = tr && tr.how === 'linked' ? tr.row : null;
    return { x:x, zone:x.zone || taxOf(x).g, ins:st, n:i && typeof insRevs === 'function' ? insRevs(i).length + (st ? 1 : 0) : 0,
             out:row ? (row.out || '') : '', date:row ? (row.date || '') : '', report:row && /^https:\/\//i.test(row.report || '') ? row.report : '' };
  });
}

function mcCard(C){
  var K = mcCounts(C), ins = {}; C.forEach(function(x){ if (mfuInstalled(x)){ var r = mcCat(x).r; ins[r] = (ins[r] || 0) + 1; } });
  var lk = function(key, n){ return n ? '<a href="#" data-svlist="cam|r|' + key + '" class="num">' + nm(n) + ' ›</a>' : '<span class="num">' + nm(0) + '</span>'; };
  var rows = PV.MC_ROADS.filter(function(r){ return K.R[r[0]].n; }).map(function(r){ var o = K.R[r[0]];
    return [esc(t(r[1])), lk(r[0], o.n), '<span class="num">' + nm(o.b) + '</span>', '<span class="num">' + nm(o.p) + '</span>', '<span class="num">' + nm(o.pri) + '</span>', '<span class="num">' + nm(ins[r[0]] || 0) + '</span>']; });
  return card(t('كاميرات المتابعة حسب الموقع والنوع'),
    '<p class="hint" style="margin:0 0 8px">' + esc(t('المواقع ذات الأولوية')) + ': ' + lk('pri', K.K.pri) + ' · ' + esc(t('بوليت')) + ' ' + nm(K.K.b) + ' · PTZ ' + nm(K.K.p) + '</p>'
    + table(['الموقع', 'العدد', 'بوليت', 'PTZ', 'المواقع ذات الأولوية', 'تم تركيبها'], rows));
}
function mfuCams(){
  camReg();
  var C = camSites();
  if (!C.length) return alertBox('info', 'لا كاميرات متابعة في السجل.');
  var n = {}; PV.CAM_LISTS.forEach(function(L){ n[L[0]] = C.filter(L[2]).length; });
  var tile = function(L, sub){
    return '<div class="mfu-kpi" data-svlist="cam|' + L[0] + '" role="button" tabindex="0" style="cursor:pointer" title="' + esc(t('اضغط للقائمة والتصدير')) + '">'
      + '<div class="mfu-kpi-l">' + esc(t(L[1])) + ' ›</div><div class="mfu-kpi-v"' + (L[3] ? ' style="color:' + L[3] + '"' : '') + '>' + nm(n[L[0]]) + '</div>'
      + (sub ? '<div class="hint" style="margin:2px 0 0">' + sub + '</div>' : '') + '</div>'; };
  var of = esc(t('من')) + ' ' + nm(n.all);

  var Z = {}; C.forEach(function(x){ var g = taxOf(x).t, z = Z[g] = Z[g] || { all:0, react:0, new:0, visited:0, ins:0, demo:0 };
    PV.CAM_LISTS.forEach(function(L){ if (L[2](x)) z[L[0]]++; }); });
  var zk = Object.keys(Z).sort(function(a, b){ return Z[b].all - Z[a].all; });
  var D = camDemoRows();

  var man = typeof capManualLinks === 'function' ? capManualLinks() : '';
  return man + '<div class="mfu-kpis" id="mfuCams">'
      + tile(PV.CAM_LISTS[0], esc(t('كاميرات المتابعة في السجل')))
      + tile(PV.CAM_LISTS[1], esc(t('كاميرات قائمة يعاد تفعيلها')))
      + tile(PV.CAM_LISTS[2], esc(t('كاميرات تركب لأول مرة')))
      + tile(PV.CAM_LISTS[3], of) + tile(PV.CAM_LISTS[4], of) + tile(PV.CAM_LISTS[5], esc(t('كاميرات عليها تركيب تجريبي')))
    + '</div>'
    + camDetail()
    + card(t('كاميرات المتابعة حسب الفئة'),

        table(['الفئة', 'العدد', 'إعادة تفعيل', 'تركيب جديد', 'تمت زيارتها', 'تم تركيبها'],
          zk.map(function(g){ var z = Z[g]; return [esc(t(g)), N(z.all), N(z.react), N(z.new), N(z.visited), N(z.ins)]; })))
    + mcCard(C)
    + card('' + t('تركيبات الديمو على كاميرات المتابعة') + ' — ' + nm(D.length),
        D.length
          ? table(['الكاميرا', 'القطاع', 'حالة التركيب', 'عدد التجهيزات', 'نتيجة التجربة', 'التقرير'],
              D.map(function(r){ return [siteIdHtml(r.x) + ' ' + bdi(r.x.name || ''), esc(t(r.zone)), r.ins ? pill(t(r.ins), r.ins === 'مُركّب' ? 'ok' : 'warn') : '<span class="hint" style="margin:0">' + esc(t('لم يسجل تركيب بعد')) + '</span>',
                N(r.n), (r.out ? pill(t(r.out), r.out === 'ناجحة' ? 'ok' : r.out === 'لم تنجح' ? 'off' : 'warn') : '—') + (r.date ? ' <span class="num hint" style="margin:0">' + esc(r.date) + '</span>' : ''),
                r.report ? '<a href="' + esc(r.report) + '" target="_blank" rel="noopener">' + esc(t('فتح التقرير')) + '</a>' : '—']; }))
          : '<p class="hint" style="margin:0">' + esc(t('لا تركيبات ديمو على كاميرات المتابعة حتى الآن. تظهر هنا كل كاميرا تحدد كتركيب ديمو.')) + '</p>');
}
