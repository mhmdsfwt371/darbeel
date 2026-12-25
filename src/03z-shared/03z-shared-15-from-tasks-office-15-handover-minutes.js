PV.HAND_SEQ = 0;

function handReady(x){
  var r = STATE.inss[x.id];
  return !!(r && r.status === 'مُركّب' && r.approved && !r.hand);
}

PV.HO_PARTIES = { owner:'الهيئة المنظمة', agency:'إدارة المشاريع الرقمية',
                   contractor:'المقاول', consultant:'استشاري الإشراف',
                   project:'مشروع دربيل' };

PV.HO_SIGNERS = [
  { n:'', role:'مدير برامج رقمية', org:'الهيئة المنظمة' },
  { n:'', role:'مدير البرنامج',    org:'شركة المقاول' },
  { n:'', role:'مدير المشروع',     org:'شركة المقاول' },
  { n:'', role:'مهندس الموقع',     org:'شركة المقاول' }
];

var HO_TPL = {
  'مجمع':   { t:'محضر استلام عهدة',           loc:'رقم المجمع',   to:'شركة تقديم الخدمة',
              pledge:'تتعهد الشركة ({co}) بتسليم الأجهزة سليمةً بعد الموسم بموجب محضر تسليمٍ كما استلمتها بلا خدوشٍ أو كسور.' },
  'ممر':    { t:'محضر استلام الممرات',        loc:'اسم الممر ورقم المظلة', to:'الهيئة المنظمة',
              pledge:'يُسلَّم النظام متكاملًا مع تشغيل القارئ والكاميرا والتأكد من عملهما بكفاءة.' },
  'محطة':   { t:'محضر استلام محطات القطار',   loc:'اسم المحطة والبوابة',   to:'الهيئة المنظمة',
              pledge:'يُسلَّم النظام متكاملًا ومربوطًا بشبكة المحطة، ويُتأكَّد من عمله بكفاءة.' },
  'جسر':    { t:'محضر استلام المدرجات',        loc:'الدور والمدخل',         to:'الهيئة المنظمة',
              pledge:'يُسلَّم النظام متكاملًا في موضعه من الجسر ويُتأكَّد من عمله بكفاءة.' },
  'بوابة':  { t:'محضر استلام مبنى السرو',      loc:'البوابة',               to:'الهيئة المنظمة',
              pledge:'يُسلَّم النظام متكاملًا عند البوابة ويُتأكَّد من عمله بكفاءة.' },
  'كاميرا': { t:'محضر استلام كاميرات الهيئة', loc:'الموضع',               to:'الهيئة المنظمة',
              pledge:'تُسلَّم الكاميرا مركَّبةً ومربوطةً ومُختبَرةً على شبكة الهيئة.' },
  'مبنى':   { t:'محضر استلام المباني',        loc:'المبنى والدور',         to:'الهيئة المنظمة',
              pledge:'يُسلَّم النظام متكاملًا في موضعه ويُتأكَّد من عمله بكفاءة.' }
};

function hoTpl(x){ if (prjGen()) return { t:'محضر استلام أعمال', loc:'المكان', to:t(PV.PRJ.client || 'العميل'), pledge:t('يُسلَّم النظام مركّبًا ومربوطًا بالمنصة بعد التأكد من وصول قراءاته.') }; return HO_TPL[x && x.type] || HO_TPL['مجمع']; }

function hoParty(k){ if (prjGen()) return t({ owner:PV.PRJ.client || 'العميل', agency:'', contractor:PV.PRJ.contractor || 'المقاول', consultant:PV.PRJ.consultant || '', project:PV.PRJ.name }[k] || ''); return (CFG.hoParties || {})[k] || PV.HO_PARTIES[k]; }

function hoSigners(){ if (prjGen()) return [['مدير المشروع', 'contractor'], ['مهندس الموقع', 'contractor'], ['ممثل العميل', 'owner']].concat(PV.PRJ.consultant ? [['مهندس الاستشاري', 'consultant']] : []).map(function(x){ return { n:'', role:x[0], org:hoParty(x[1]) }; });
  var L = CFG.hoSigners;
  return (Array.isArray(L) && L.length) ? L : PV.HO_SIGNERS;
}

function hoLocOf(x){
  if (!x) return '';
  var bits = [];
  if (x.sq)   bits.push(x.sq);
  if (x.sign) bits.push(x.sign);
  if (x.name && x.name !== x.sq) bits.push(x.name);
  return bits.join(' \u00b7 ') || '\u2014';
}

/* The warranty ends on the same day of the month, that many months later, or on the last day of a shorter month. */
function hoEnd(h){ var a = new Date(h.at + 108e5), d = a.getUTCDate(), m = +(h.warranty || cfgGet('warranty') || 12); a.setUTCDate(1); a.setUTCMonth(a.getUTCMonth() + m); a.setUTCDate(Math.min(d, new Date(Date.UTC(a.getUTCFullYear(), a.getUTCMonth() + 1, 0)).getUTCDate())); return new Date(+a - 108e5); }
/* How many of these points really have it: the page says what is there, never a fixed "met". */
function hoMet(L, f){ var n = L.filter(function(x){ return f(STATE.inss[x.id] || {}); }).length; return !L.length ? pill('لم يبدأ', '') : n === L.length ? pill('مستوفٍ', 'ok') : '<span class="pill warn">' + nm(n) + ' ' + esc(t('من')) + ' ' + nm(L.length) + '</span>'; }
function hoPhotos(r){ var p = r.photos || []; return p.indexOf('before') > -1 && p.indexOf('after') > -1; }
function hoSerials(r){ return Object.keys(r.parts || {}).every(function(c){ return !hasSerial(c) || !(cfgN(r.parts[c]) > 0) || !!(r.serials || {})[c]; }); }

function hoItems(id){
  var r = STATE.inss[id] || {};
  return Object.keys(r.parts || {}).map(function(k){
    return { item:itemName(k), qty:cfgN(r.parts[k]), sn:(r.serials || {})[k] || '' };
  });
}

function handDocSite(id){
  var s = siteFind(id), r = STATE.inss[id], h = handOf(id);
  if (!s || !r) return '';
  var T = hoTpl(s), IT = hoItems(id);
  var end = h ? hoEnd(h) : null;
  var hijri = function(ms){
    if (PV.PRJ.geo && PV.PRJ.geo !== 'SA') return fmtDate(ms);
    try { return new Intl.DateTimeFormat('ar-SA-u-ca-islamic', { day:'numeric', month:'numeric', year:'numeric' }).format(new Date(ms)); }
    catch (e){ return fmtDate(ms); }
  };
  return '<div class="hdoc">'

    + '<div style="text-align:center;line-height:1.7;margin:0 0 10px">'
    +   '<div>' + esc(geoName(PV.PRJ.geo || 'SA')) + '</div>'
    +   '<div><strong>' + esc(hoParty('owner')) + '</strong></div>'
    +   '<div class="hint" style="margin:0">' + esc(hoParty('agency')) + '</div>'
    + '</div>'
    + '<h3 style="margin:0 0 10px;text-align:center">' + esc(t(T.t)) + '</h3>'

    + table(['البند','البيان','البند','البيان'], [
        [esc(t('اسم المشروع')), esc(hoParty('project')), esc(t('المقاول')), esc(hoParty('contractor'))],
        [esc(t('الاستشاري')), esc(hoParty('consultant')), esc(t('نوع التقديم')), esc(t(h && h.re ? 'إعادة تقديم' : 'جديد'))],
        [esc(t('رقم المحضر')), h ? '<span class="num">' + esc(h.no) + '</span>' : pill('لم يُسلَّم بعد','warn'),
         esc(t('تاريخ المحضر')), h ? '<span class="num">' + esc(hijri(h.at)) + '</span>' : '\u2014'],
        [esc(t('مكان الأعمال')), esc(t(s.zone)), esc(t(T.loc)), '<span class="num">' + esc(hoLocOf(s)) + '</span>']
      ])

    + '<h4 style="margin:14px 0 6px">' + esc(t('الأعمال')) + '</h4>'
    + table(['البند','العدد','السيريال'],
        (IT.length ? IT : [{ item:'\u2014', qty:0, sn:'' }]).map(function(o){
          return [esc(o.item), N(o.qty), o.sn ? '<span class="num" dir="ltr">' + esc(o.sn) + '</span>' : '\u2014'];
        }),
        ['<b>' + t('الإجمالي') + '</b>', N(IT.reduce(function(a, o){ return a + o.qty; }, 0)), ''])

    + table(['البند','البيان'], [
        [esc(t('يُقدَّم إلى')), esc(T.to === 'شركة تقديم الخدمة' ? (coName(s.co) || t(T.to)) : t(T.to))],
        [esc(t('بادئة الشبكة')), s.net ? '<span class="num">' + esc(s.net) + '</span>' : '\u2014'],
        [esc(t('تاريخ التركيب')), '<span class="num">' + esc(fmtDate(r.at || 0)) + '</span>'],
        [esc(t('نفّذه')), esc(dispName(r.by) || '\u2014')],
        [esc(t('اعتمده')), esc(dispName(r.qaBy || r.apprBy || '') || '\u2014')],
        [esc(t('سلَّم')), h ? esc(dispName(h.by)) : '\u2014'],
        [esc(t('استلم عن العميل')), h ? esc(h.to) : '\u2014'],
        [esc(t('نهاية الضمان')), end ? '<span class="num">' + esc(fmtDate(end)) + '</span>' : '\u2014']
      ])

    + '<p style="margin:12px 0 4px"><strong>' + esc(t('تعهدات الاستلام')) + ':</strong> '
    +   esc(String(T.pledge).replace('{co}', coName(s.co) || '')) + '</p>'
    + (h && h.note ? '<p class="hint">' + esc(t('ملاحظات المشرف')) + ': ' + esc(h.note) + '</p>' : '')
    + '<p class="hint">' + esc(t('اعتماد الأعمال لا يُعفي المقاول من مسؤولياته التعاقدية والقانونية.')) + '</p>'

    + '<h4 style="margin:14px 0 6px">' + esc(t('الاعتماد')) + '</h4>'
    + table(['م','الاسم','صفته','الجهة','التوقيع'],
        hoSigners().map(function(g, i2){
          return [N(i2 + 1), esc(g.n || '\u2014'), esc(t(g.role)), esc(g.org),
                  '<div style="height:34px;border-bottom:1px dashed var(--line)"></div>'];
        }))
    + '</div>';
}

function handDocCo(co){
  var L = STATE.sites.filter(function(x){
    var r = STATE.inss[x.id];
    return x.co === co && r && r.status === 'مُركّب' && r.approved;
  });
  var done = L.filter(function(x){ return handDone(x.id); });
  var byType = {};
  L.forEach(function(x){ byType[x.type] = (byType[x.type] || 0) + 1; });
  var items = {};
  L.forEach(function(x){
    var r = STATE.inss[x.id];
    Object.keys(r.parts || {}).forEach(function(c){ items[c] = (items[c] || 0) + cfgN(r.parts[c]); });
  });
  return '<div class="hdoc">'
    + '<h3 style="margin:0 0 2px">' + esc(t('محضر تسليم شركة')) + '</h3>'
    + '<p class="hint" style="margin:0 0 12px">' + esc(co) + ' \u00b7 '
    + esc(t('قارئات بطاقة الزائر — المقاول · موسم ٢٠٢٧')) + '</p>'
    + stats([['نقاط مُركّبة معتمدة', N(L.length), 'acc'],
             ['سُلِّمت', N(done.length), done.length === L.length && L.length ? 'ok' : 'wrn'],
             ['بانتظار التسليم', N(L.length - done.length), L.length - done.length ? 'wrn' : 'ok']])
    + (Object.keys(byType).length
      ? card(t('بالنوع'), table(['النوع','العدد'],
          Object.keys(byType).map(function(k){ return [esc(t(k)), N(byType[k])]; })))
      : '')
    + (Object.keys(items).length
      ? card(t('إجمالي الأجهزة المسلَّمة'),
          table(['الصنف','الكمية'],
            Object.keys(items).sort(function(a, b){ return items[b] - items[a]; })
              .map(function(c){ return [esc(itemName(c)), N(items[c])]; })))
      : '')
    + (L.length
      ? cardFlush(t('النقاط'), table(['النقطة','الاسم','الشبكة','رقم المحضر','التاريخ'],
          L.slice(0, 400).map(function(x){
            var h = handOf(x.id);
            return [siteIdHtml(x),
                    esc((x.name || '').slice(0, 34)),
                    x.net ? '<span class="num">' + esc(x.net) + '</span>' : '\u2014',
                    h ? '<span class="num">' + esc(h.no) + '</span>' : pill('لم يُسلَّم','warn'),
                    h ? '<span class="num">' + esc(fmtDate(h.at)) + '</span>' : '\u2014'];
          })))
      : '')
    + '<div class="grid cols-2" style="margin-top:18px">'
    + '<div><p class="hint" style="margin:0">' + esc(t('عن المنفِّذ — المقاول')) + '</p>'
    +   '<div style="border-bottom:1px solid var(--line);height:42px"></div></div>'
    + '<div><p class="hint" style="margin:0">' + esc(t('عن العميل — الهيئة')) + '</p>'
    +   '<div style="border-bottom:1px solid var(--line);height:42px"></div></div>'
    + '</div></div>';
}
