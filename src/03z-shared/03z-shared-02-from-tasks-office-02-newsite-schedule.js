var NEWSITE = { lat:0, lng:0, zone:'البساتين', type:'مجمع', sq:'', sign:'',
                co:'', coReq:'', tents:'', reason:'', why:'', note:'', photos:{}, nm:'', center:'', chals:[] };

PV.NS_CENTERS = [['السدرة', 'السدرة'], ['طريق الساحل', 'محطات طريق الساحل'], ['النخيل', 'النخيل']];

PV.NS_REASONS_PT = ['نقطة جديدة لم تكن في السجل', 'موقعها في السجل خاطئ', 'سبب آخر'];

var NS_CO_OPEN = false; PV.NS_CO_Q = '';

PV.NS_REASONS = ['مجمع جديد لم يكن موجودًا','مجمع انقسم إلى أكثر من واحد',
                  'عدم وجود تخصيص','تغيّر ترقيم الشاخص',
                  'الشاخص مفقود أو غير واضح','سبب آخر'];

PV.NS_PHOTOS = ['صورة الشاخص أو اللوحة بأرقامها واضحة','لقطة عامة للموقع','المدخل',
                 'نقطة التركيب المقترحة','أي عائق أو ملاحظة'];

function nsNear(){
  var la = NEWSITE.lat || (PV.MYPOS && PV.MYPOS.lat), lo = NEWSITE.lng || (PV.MYPOS && PV.MYPOS.lng);
  if (!la || !lo) return null;
  var me = { lat:la, lng:lo };
  return STATE.sites.filter(function(x){ return x.lat && x.lng; })
    .map(function(x){ return { s:x, d:(distKm(me, x) || 0) * 1000 }; })
    .filter(function(x){ return x.d < 140; })
    .sort(function(a,b){ return a.d - b.d; }).slice(0, 5);
}

function coHit(c, q){
  if (!q) return true;
  var s2 = String(q).toLowerCase();
  return c.toLowerCase().indexOf(s2) > -1 || String(coName(c)).toLowerCase().indexOf(s2) > -1;
}

function nsCoRows(){
  var q = String(PV.NS_CO_Q || '').trim();
  return CO_LIST.filter(function(c){ return coHit(c, q); });
}

function nsCoCard(){
  var rows = nsCoRows();
  return card('شركة تقديم الخدمة — القائمة الموحّدة',
    '<div class="field"><input type="search" id="nsCoQ" data-nsq="1" value="' + esc(PV.NS_CO_Q) + '" '
    + 'placeholder="' + esc(t('ابحث باسم الشركة')) + '" spellcheck="false"></div>'
    + '<div style="max-height:44vh;overflow:auto;border:1px solid var(--line);border-radius:var(--radius-sm)">'
    + (rows.length
        ? rows.map(function(c){

            return '<button type="button" class="btn btn-quiet" data-nscopick="' + esc(c) + '" '
              + 'style="width:100%;justify-content:flex-start;text-align:start;border:0;'
              + 'border-bottom:1px solid var(--line-2);border-radius:0;min-height:44px">'
              + '<i style="width:10px;height:10px;border-radius:50%;background:' + coColor(c)
              + ';flex:0 0 auto;margin-inline-end:8px"></i>' + esc(coName(c)) + '</button>';
          }).join('')
        : '<p class="hint" style="padding:14px">' + esc(t('لا نتائج')) + '</p>')
    + '</div>'
    + '<div class="grid cols-2" style="margin-top:12px">'
    + '<div class="field"><label>' + esc(t('اسم شركة غير موجودة بالقائمة')) + '</label>'
    + '<input id="nsCoNew" dir="auto" placeholder="' + esc(t('يعتمده المهندس قبل أن يُستعمل')) + '"></div>'
    + '<div class="field"><label>&nbsp;</label>'
    + btn('+ إضافة للقائمة','btn-secondary',' data-nscoreq="1" style="width:100%"') + '</div>'
    + '</div>'
    + '<p class="hint">' + esc(t('غير الموجودة تُطلب من المهندس ولا تدخل القائمة قبل اعتماده.')) + '</p>',
    btn('إغلاق','btn-quiet btn-sm',' data-nsco="0"'));
}

function nsOffice(){ return rankOf(effRole(ROLE)) >= rankOf('engineer'); }

PV.TYPE_CODE = { 'باب مسرح':'HGT', 'مجمع':'CMP', 'ممر':'RDR', 'كاميرا':'CAM', 'محطة':'STN', 'جسر':'STD', 'بوابة':'GTE', 'مبنى':'BLD',
                  'LPR':'LPR', 'جيت واي':'GTW', 'حساس حرارة ورطوبة':'THS' };
