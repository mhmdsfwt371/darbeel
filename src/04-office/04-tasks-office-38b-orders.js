/* An order from Safwoot opens the new-project form with the request in view, and the project gives its result back under the same number. Files only: nothing is sent. */
PV.ORD_REF = /^[A-Z]{2}-\d{6,12}(-\d{1,3})?$/;
function ordSay(ar, en){ return LANG === 'ar' ? ar : en; }
function ordRead(txt){
  var o; try { o = JSON.parse(txt); } catch (e){ o = null; }
  if (!o || o.schema !== 'safwoot-order/1' || typeof o.ref !== 'string' || !PV.ORD_REF.test(o.ref) || typeof o.request !== 'string' || o.request.length > 4000) return { bad:ordSay('الملف ليس ملف طلب من صفووت.', 'This file is not an order from Safwoot.') };
  return o['for'] === 'darbeel' ? { ref:o.ref, text:o.request } : { bad:ordSay('هذا الطلب لنظام آخر.', 'This order is for another system.') };
}
function ordOpen(txt){
  if (!prjMay()){ alertBox('info', 'إعدادات المشروع للمهندس وحده'); return false; }
  var o = ordRead(txt), m = prjsMap(); if (o.bad){ toast(o.bad); return false; }
  if (Object.keys(m).some(function(k){ return m[k].order === o.ref && !m[k].gone; })){ toast(ordSay('هذا الطلب له مشروع من قبل: ', 'This order already has a project: ') + o.ref); return false; }
  npOpen(); PV.NP.order = o.ref; PV.NP.brief = o.text; PV.NP.name = ordSay('طلب ', 'Request ') + o.ref; npDraw(); return true;
}
function ordBrief(N){ return N.order ? '<div class="field"><b class="num" dir="ltr">' + esc(N.order) + '</b><p style="white-space:pre-line;overflow-wrap:anywhere" dir="auto">' + esc(N.brief) + '</p></div>' : ''; }
/* Done only when every point is handed over. Until then the answer says how far it is. */
function ordResult(){
  var P = PV.PRJ, s = prjSum(); if (!P.order || !s.n) return null; var done = s.hand === s.n;
  return { schema:'safwoot-result/1', ref:P.order, 'for':'darbeel', status:done ? 'done' : 'needs_info', at:new Date().toISOString(), demo:!prjCloudScoped(),
    summary:(prjCloudScoped() ? '' : 'بيانات تجريبية. ') + (done ? 'اكتمل التسليم. ' : 'لم يكتمل بعد. ') + 'النقاط ' + s.n + '، مُسح ' + s.sv + '، رُكّب ' + s.ins + '، سُلّم ' + s.hand + '.' };
}
function ordSave(){ var r = ordResult(); if (r) dl(new Blob([JSON.stringify(r, null, 1)], { type:'application/json' }), r.ref + '.result.json'); else toast(ordSay('أضف نقاط المشروع أولًا.', 'Add the project points first.')); return r; }
function ordButtons(){
  if (!prjMay()) return '';
  return '<label class="btn btn-secondary" style="cursor:pointer">' + esc(ordSay('افتح ملف طلب', 'Open an order file')) + '<input type="file" accept=".json,application/json" data-ordfile="1" style="display:none"></label>'
    + (PV.PRJ.order ? '<button type="button" class="btn btn-secondary" data-prj="ordres">' + esc(ordSay('احفظ نتيجة ', 'Save the result of ') + PV.PRJ.order) + '</button>' : '');
}
if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('change', function(e){
  var el = e.target, f = el && el.getAttribute && el.getAttribute('data-ordfile') && el.files && el.files[0]; if (!f) return; el.value = '';
  if (f.size > 1e5) toast(ordSay('الملف كبير جدًا.', 'The file is too large.')); else f.text().then(ordOpen);
});
