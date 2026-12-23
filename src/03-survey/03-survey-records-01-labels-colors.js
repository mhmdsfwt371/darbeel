/* Human-readable labels for recorded data, texts written about a point, layer colour by approval stage, field names and company names per UI language. */
var SV_LABELS = { hrm_ent:'الجهة المسؤولة عن الباب', hrm_n:'عدد المداخل', ctype:'نوع المجمع', tbar:'الحاجز التنظيمي للتوجيه — العدد',
  access:'الوصول', mount:'نوع التركيب', loc:'موقع النقطة', power:'مصدر الكهرباء', power_src:'مصدر الطاقة',
  power_note:'ملاحظة الكهرباء', power_yn:'كهرباء الموقع', pdist:'بُعد مصدر الكهرباء',
  p24:'تيار ٢٤ ساعة', height:'الارتفاع (م)', cable:'الكابل (م)',
  len_m:'الطول المتاح (م)', wid_m:'العرض المتاح (م)', hgt_m:'الارتفاع المتاح (م)',
  fit:'مناسب للتركيب؟', tents:'عدد الغرف', gates:'عدد البوابات', corr_w:'عرض الممر',
  kits:'الأطقم', kits_done:'الأطقم المنفَّذة', jam_pos:'موضع المدرجات',
  old_base:'قاعدة قديمة', old_cable:'كابل قديم', old_net:'شبكة قديمة',
  cam_ok:'الكاميرا سليمة', router_sp:'سرعة الراوتر', metal:'العارضة الحديدية',
  n_ant:'الهوائيات', n_rdr:'القارئات', n_cam:'الكاميرات', n_sens:'الحساسات',
  civil:'أعمال مدنية', equip:'المعدّات', hours:'ساعات العمل', crew_n:'عدد الفريق',
  chal_note:'تفصيل التحدي', note:'ملاحظة الميدان'
};
PV.SV_ORDER = ['access','hrm_ent','hrm_n','mount','loc','power','power_src','power_yn','pdist','p24','power_note',
  'len_m','wid_m','hgt_m','fit','height','cable','tents','gates','corr_w','jam_pos','metal',
  'n_ant','n_rdr','n_cam','n_sens','kits','kits_done','old_base','old_cable','old_net',
  'cam_ok','router_sp','civil','equip','hours','crew_n','chal_note','note'];

function svTexts(id){
  var r = STATE.recs[id] || {}, ins = STATE.inss[id] || {}, out = [];
  var add = function(src, txt, who, at){
    txt = String(txt == null ? '' : txt).trim();
    if (txt) out.push({ src:src, txt:txt, who:who || '', at:at || 0 });
  };
  add('ملاحظة الميدان', r.note, r.by, r.at);
  add('تفصيل التحدي', r.chal_note, r.by, r.at);
  add('ملاحظة الكهرباء', r.power_note, r.by, r.at);
  add('سبب إعادة الزيارة', r.revisitNote, r.revisitBy, r.revisitAt);
  add('ملاحظة الهيئة', r.minNote, r.minBy, r.minAt);
  add('ملاحظة التركيب', ins.note, ins.by, ins.at);
  add('سبب تعذُّر الوصول', r.access && r.access !== 'تم الوصول' ? r.accessWhy || '' : '', r.by, r.at);
  return out;
}
function svFieldRows(r){
  if (!r) return '';
  var out = '';
  PV.SV_ORDER.forEach(function(k){
    var v = r[k];
    if (v === '' || v === null || v === undefined) return;
    if (typeof v === 'number' && !isFinite(v)) return;

    out += '<div><span class="k">' + esc(t(SV_LABELS[k] || k)) + '</span><span>' + esc(t(String(v))) + '</span></div>';
  });
  return out;
}
PV.BRIEF_C = { 'تمام':'#3AD6A0', 'تحدٍّ':'#E05252', 'ملاحظة':'#E8C34B' };

function briefPhase(){ return (FILT.demo || FIELD_MODE === 'install') ? 'install' :
   FIELD_MODE === 'dis' ? 'dis' : 'survey'; }
function briefRec(id, ph){ ph = ph || briefPhase(); var r = ph === 'install' ? (STATE.inss || {})[id] : ph === 'dis' ? (STATE.diss || {})[id] : (STATE.recs || {})[id]; return r && !r.voided && !r.deleted ? r : null; }
function briefOf(id, ph){
  var r = briefRec(id, ph);
  if (!r) return null;
  var st = String(r.bst || '').trim(), d = String(r.brief || '').trim();
  if (!st && !d) return null;
  return { st:st || 'ملاحظة', d:d, by:r.briefBy || r.by || '', at:r.briefAt || r.at || 0 };
}

function briefRing(id, ph){
  var b = briefOf(id, ph);
  return b ? (PV.BRIEF_C[b.st] || '#E8C34B') : '';
}
function briefMay(){ var r = effRole(ROLE); if (r === 'exec') return false; return rankOf(r) >= 90 || r === 'viewer' || may('edit'); }

PV.NAME_FIX = {
  'محمد':'Mohamed', 'أحمد':'Ahmed', 'احمد':'Ahmed', 'محمود':'Mahmoud', 'عبدالله':'Abdullah', 'خالد':'Khaled', 'سعد':'Saad', 'فهد':'Fahd',
  'ماجد':'Majed', 'طارق':'Tarek', 'ياسر':'Yasser', 'مصطفى':'Mostafa', 'إبراهيم':'Ibrahim', 'ابراهيم':'Ibrahim', 'علي':'Ali', 'عمر':'Omar',
  'حسن':'Hassan', 'حسين':'Hussein', 'سعيد':'Saeed', 'سالم':'Salem', 'شركة':'Company', 'مؤسسة':'Est.', 'مكتب':'Office', 'فندق':'Hotel', 'مجموعة':'Group',
  'المسرح':'Al-Theatre', 'تلماز':'Talmaz', 'مشغل':'Operator', 'داخلي':'Local', 'المقاول':'Contractor',
  'مدير':'Manager', 'النظام':'System', 'مهندس':'Engineer', 'مشرف':'Supervisor', 'فني':'Technician', 'المسح':'Survey', 'التركيب':'Installation', 'الهيئة':'Authority', 'مراقب':'Observer', 'مسؤول':'Officer', 'المشتريات':'Purchasing', 'المخزن':'Store', 'الحسابات':'Accounts', 'التوجيه':'Dispatch', 'سائق':'Driver', 'مساعد':'Helper', 'تجهيز':'Preparation', 'تجميع':'Assembly', 'الموقع':'Site', 'الإدارة':'Management', 'العليا':'Top'
};

PV.TRANSLIT = {
  'ا':'a','أ':'a','إ':'i','آ':'aa','ب':'b','ت':'t','ث':'th','ج':'j','ح':'h',
  'خ':'kh','د':'d','ذ':'dh','ر':'r','ز':'z','س':'s','ش':'sh','ص':'s','ض':'d',
  'ط':'t','ظ':'z','ع':'a','غ':'gh','ف':'f','ق':'q','ك':'k','ل':'l','م':'m',
  'ن':'n','ه':'h','ة':'a','و':'w','ؤ':'w','ي':'y','ى':'a','ئ':'y','ء':'',
  'ٱ':'a','ـ':'', 'َ':'a','ُ':'u','ِ':'i','ّ':'','ْ':'','ً':'an','ٌ':'un','ٍ':'in'
};

function translitWord(w){
  if (PV.NAME_FIX[w]) return PV.NAME_FIX[w];
  var out = '', i = 0;

  if (w.length > 3 && w.slice(0, 2) === 'ال'){ out = 'Al-'; i = 2; }
  for (; i < w.length; i++){
    var c = w[i];
    out += (PV.TRANSLIT[c] !== undefined) ? PV.TRANSLIT[c] : c;
  }

  return out.replace(/(^|-)([a-z])/g, function(m, a, b){ return a + b.toUpperCase(); });
}

function coName(c){
  if (!c || typeof c !== 'string') return c;
  if (LANG === 'ar' || LANG === 'ur') return c;
  if (!/[؀-ۿ]/.test(c)) return c;
  var fix = (CFG.nameEn || {})[c];
  if (fix) return fix;

  return c.replace(/[\u200E\u200F\u202A-\u202E\u2066-\u2069]/g, '').replace(/\u060C/g, ',').split(/\s+/).filter(Boolean).map(translitWord).join(' ');
}

function dispName(s){
  if (!s || typeof s !== 'string') return s;
  if (LANG === 'ar') return s; if (((D[LANG] || {})[s]) != null) return D[LANG][s]; if (LANG === 'ur') return s;
  if (!/[\u0600-\u06FF]/.test(s)) return s;
  var fix = (CFG.nameEn || {})[s];
  if (fix) return fix;
  return s.split(/\s+/).map(function(wd){ return dispName.words[wd] || (/^[\u0660-\u0669]+$/.test(wd) ? nm(+wd.replace(/[\u0660-\u0669]/g, function(c){ return c.charCodeAt(0) - 0x0660; })) : translitWord(wd)); }).join(' ');
}
dispName.words = { 'فني':'Technician', 'مشرف':'Supervisor', 'مهندس':'Engineer', 'فريق':'Team', 'مساعد':'Assistant', 'سائق':'Driver', 'مندوب':'Representative' };

function catLabel(x){
  var d = catDefOf(x);
  return d ? t(d.l) : t(x.type);
}

function typeLabel(ty){
  var d = CAT_DEF[ty];
  return d ? (d.i + ' ' + t(d.l)) : (ty || '\u2014');
}

function ptsSurvey(x){
  var v = cfgGet('w', x.zone + '|' + catLabel(x));
  if (v) return v;

  return cfgGet('w', catLabel(x));
}

function ptsInstall(x){
  var ins = STATE.inss[x.id];

  if (ins && ins.pts) return ins.pts;
  var byParts = 0;
  if (ins && ins.parts) Object.keys(ins.parts).forEach(function(k){
    byParts += cfgN(ins.parts[k]) * itPts(k);
  });
  if (byParts) return byParts;

  if (ins && ins.solution && ins.solution.status === 'معتمد' && ins.solution.items){
    var bySol = 0;
    Object.keys(ins.solution.items).forEach(function(k){
      bySol += cfgN(ins.solution.items[k]) * itPts(k);
    });
    if (bySol) return bySol;
  }

  var byType = cfgGet('insType', x.type);
  if (byType) return byType;
  return siteZone(x) === 'cor' ? cfgGet('insCor') : cfgGet('insCamp');
}
