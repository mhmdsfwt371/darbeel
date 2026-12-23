/* Account document, identity from auth, pending-activation state, cause fixes that release blocked work, backup/Drive status, and the 'what depends on a person' continuity card. */
var PZ_ARM = 0;

function myDocFix(){
  if (!myUid()){ toast(t('سجّل الدخول أولًا')); return; }

  if (!FB.ready || !FB.db){
    if (!STATE.meta.online){ toast(t('لا شبكة')); return; }
    return FB.init().then(function(ok){
      if (!ok){ toast(t('لا شبكة')); return false; }
      return myDocFix();
    });
  }
  return DB.col('users').doc(myUid()).get().then(function(doc){
    FB.readCount = (FB.readCount || 0) + doc.size;
    if (doc && doc.exists){
      STATE.users[myUid()] = Object.assign({}, doc.data());
      MYDOC.has = true;
      var back0 = permRelease(false);

      CORE._busy = false;
      return CORE.flush().then(function(sent){
        toast(t('الوثيقة موجودة')
              + (back0 ? ' \u00b7 ' + nm(back0) + ' ' + t('عادت للرفع') : '')
              + ' \u00b7 ' + t('رُفع') + ' ' + nm(sent || 0)
              + ' \u00b7 ' + t('بقي') + ' ' + nm(STATE.queue.length));
        render(1); return true;
      });
    }

    var boss = typeof isBossHere === 'function' && isBossHere();
    var v = { name:STATE.meta.name || lgRemembered() || '', user:STATE.meta.name || '',
              role:boss ? 'admin' : 'tech', active:!!boss, at:Date.now(), self:true, _by:myUid(), _at:Date.now() };
    return DB.col('users').doc(myUid()).set(v).then(function(){
      STATE.users[myUid()] = v;
      MYDOC.has = true;
      if (boss){ var back1 = permRelease(true); logEvent('إنشاء وثيقة حساب صاحب المشروع — ' + myUid()); toast(t('الوثيقة موجودة') + (back1 ? ' \u00b7 ' + nm(back1) + ' ' + t('عادت للرفع') : '')); render(1); return true; }
      ROLE = 'tech'; STATE.meta.role = 'tech';
      logEvent('إنشاء وثيقة حساب ذاتيًّا (ينتظر التفعيل) — ' + myUid());
      toast(t('أُنشئت وثيقة حسابك — تنتظر تفعيل المكتب، وعملُك يبقى على هذا الجهاز ويُرفَع بعد التفعيل'));
      render(1); return true;
    }).catch(function(e){
      softErr('إنشاء وثيقة الحساب', e, 'تعذّر إنشاء وثيقة حسابك — راجع المكتب');
      return false;
    });
  }).catch(function(e){
    softErr('قراءة وثيقة الحساب', e, 'تعذّرت قراءة وثيقة حسابك');
    return false;
  });
}

function contSave(){
  if (!may('perms')){ toast(t('تسمية البدائل للأدمن')); return; }
  var d = {}; contRes().forEach(function(r){ var el = document.getElementById('ct_' + r[0]); d[r[0]] = el ? String(el.value || '').trim() : ''; });
  d.at = Date.now(); d.by = STATE.meta.name || '';
  contLoad.d = d; contCard.ed = 0;
  CORE.set('cfg', 'continuity', d); CORE.saveSoon();
  logEvent('تسمية البدائل للموارد المعتمدة على شخص');
  toast(t('حُفظت البدائل')); render(1);
}
function contCard(){
  if (!may('settings')) return '';
  contLoad(); if (typeof extBridgeLoad === 'function') extBridgeLoad();
  var D = contLoad.d || {}, rows = [], now = Date.now();
  var B = (typeof EXT !== 'undefined') ? EXT.bridge : null, bh = B ? (now - B.at) / 3600000 : null;
  rows.push([esc(t('آخر جسر لنظام البطاقات')), B ? pill(bh < 12 ? 'حديث' : bh < 48 ? 'قديم' : 'متوقّف', bh < 12 ? 'ok' : bh < 48 ? 'warn' : 'bad') + ' ' + esc(pilotAgo(B.at)) + (B.by ? ' \u00b7 ' + esc(dispName(B.by)) : '') : pill('لم يُشغَّل', 'off')]);
  var m = PV.BK_STATE.meta, ma = bkAgeDays(m);
  rows.push([esc(t('آخر نسخة احتياطية')), m ? pill(m.ok && ma <= 1 ? 'اليوم' : 'متأخرة', m.ok && ma <= 1 ? 'ok' : 'warn') + ' <span class="num">' + esc(String(m.at || '').slice(0, 10)) + '</span>' : '<span class="hint" style="margin:0">' + esc(t('يُقرأ…')) + '</span>']);
  var dl = ((contLoad.dl || {}).items || []).map(function(x){ return { at:x.at, what:x.what, d:Math.ceil((Date.parse(x.at) - now) / 86400000) }; })
    .filter(function(x){ return isFinite(x.d) && x.d >= 0; }).sort(function(a, b){ return a.d - b.d; });
  var key = dl.filter(function(x){ return /مفتاح الدفع/.test(x.what); })[0];
  rows.push([esc(t('انتهاء مفتاح الدفع')), key ? pill(key.d > 30 ? 'سليم' : 'يقترب', key.d > 30 ? 'ok' : 'bad') + ' <span class="num">' + esc(key.at) + '</span> \u00b7 ' + nm(key.d) + ' ' + esc(t('يوم')) : '\u2014']);
  if (dl[0]) rows.push([esc(t('أقرب موعد')), esc(dl[0].what) + ' \u00b7 <span class="num">' + esc(dl[0].at) + '</span> (' + nm(dl[0].d) + ' ' + esc(t('يوم')) + ')']);
  var named = contRes().filter(function(r){ return D[r[0]]; }).length;
  var res = contRes().map(function(r){
    return [esc(t(r[1])), contCard.ed && may('perms') ? '<input id="ct_' + r[0] + '" dir="auto" value="' + esc(D[r[0]] || '') + '" placeholder="' + esc(t('اسم البديل')) + '">'
      : (D[r[0]] ? esc(D[r[0]]) : pill('غير مسمّى', 'warn'))];
  });
  return card((named < contRes().length ? '\u26A0 ' : '\u{1F91D} ') + t('ما يعتمد على شخص'),
    table(['البند', 'الحالة'], rows)
    + '<h4 style="margin:12px 0 6px">' + esc(t('البدائل المسمّاة')) + ' (' + nm(named) + '/' + nm(contRes().length) + ')</h4>'
    + table(['المورد', 'البديل'], res)
    + (may('perms') ? '<div class="actions" style="margin:8px 0 0">' + (contCard.ed ? btn('\u2713 ' + t('احفظ البدائل'), 'btn-primary btn-sm', ' data-ctsave="1"') : btn('\u270F ' + t('سم البدائل'), 'btn-secondary btn-sm', ' data-cted="1"')) + '</div>' : '')
    + '<p class="hint" style="margin:8px 0 0">' + esc(t('التفاصيل في دليل التسليم §٧ وفي دليل العمليات (دورتا الجسر والربط).')) + '</p>');
}

function bkCard(){
  bkFetch(false);
  var m = PV.BK_STATE.meta, dv = PV.BK_STATE.drive;
  var rows = [];
  var mOk = !!(m && m.ok), dOk = !!(dv && dv.ok);
  var mAge = bkAgeDays(m), dAge = bkAgeDays(dv);
  rows.push([esc(t('نسخة القاعدة المشفَّرة')),
    m ? (mOk ? pill('أُخذت', mAge <= 1 ? 'ok' : 'warn') + ' <span class="num">' + esc(String(m.at).slice(0, 10)) + '</span>'
             : pill('لم تُؤخَذ', 'off'))
      : '<span class="hint" style="margin:0">' + esc(t('يُقرأ…')) + '</span>',
    m && !mOk ? esc(m.why || '') + (m.fix ? '<br><span class="hint" style="margin:0">' + esc(m.fix) + '</span>' : '')
              : (m ? nm(m.totalDocs || 0) + ' ' + esc(t('وثيقة')) : '')]);
  rows.push([esc(t('الرفع إلى درايف')),
    dv ? (dOk ? pill('وصل', dAge <= 1 ? 'ok' : 'warn') + ' <span class="num">' + esc(String(dv.day || dv.at).slice(0, 10)) + '</span>'
              : pill('لم يُرفَع', 'off'))
       : '<span class="hint" style="margin:0">' + esc(t('يُقرأ…')) + '</span>',
    dv && !dOk ? esc(dv.why || '') + (dv.fix ? '<br><span class="hint" style="margin:0">' + esc(dv.fix) + '</span>' : '')
               : (dv && dv.bytes ? esc(t('بيانات')) + ' ' + nm(Math.round((dv.bytes['backup-full.enc'] || dv.bytes['backup-full.json'] || 0) / 1024)) + ' ' + esc(t('ك.ب'))
                   + ' \u00b7 ' + esc(t('صور')) + ' ' + nm(Math.round((dv.bytes['photos.enc'] || dv.bytes['photos.json'] || 0) / 1024)) + ' ' + esc(t('ك.ب')) : '')]);
  var bad = (m && !mOk) || (dv && !dOk) || (mAge != null && mAge > 2);
  return card((bad ? '\u26A0 ' : '\u{1F5C4} ') + t('النسخ الاحتياطي والدرايف'),
      table(['ما يُنسَخ','آخر مرة','التفصيل'], rows)
      + '<p class="hint" style="margin:8px 0 0">'
      + esc(t('السير يعمل يوميًّا الخامسة والنصف صباحًا. الملفّان علنيّان بلا بيانات — أعداد وحالة؛ والنسخة نفسُها مشفَّرة في المستودع وخام في درايفك وحدَك.'))
      + '</p>'
      + (may('settings')
        ? '<div class="actions" style="margin-top:8px">' + btn('\u21BB ' + t('حدِّث الحالة'),'btn-quiet btn-sm',' data-bkref="1"') + '</div>'
        : ''));
}
