function photoDelete(id, why){
  if (!mayPhotoEdit()){ toast(t('حذف الصور للمشرف فما فوق')); return; }
  var p = (STATE.photos || {})[id];
  if (!p){ toast(t('لا صورة بهذا المعرّف')); return; }
  if (p.del){ toast(t('محذوفة سلفًا')); return; }
  var done = function(){
    var rec = { site:p.site, kind:p.kind, at:p.at, by:p._by || '',
                del:{ by:STATE.meta.name || '', at:Date.now(), why:String(why || '').trim() } };
    STATE.photos[id] = rec;  phTouch();
    CORE.set('photos', id, rec);
    logEvent('حذف صورة — ' + id + (why ? ' · ' + why : ''), id);
    toast(t('حُذفت الصورة'));
    render(1);
  };

  var shared = p.driveId && Object.keys(STATE.photos || {}).some(function(k){ var q = STATE.photos[k]; return k !== id && q && !q.del && q.driveId === p.driveId; });
  if (!p.driveId || shared || !may('delete')){ done(); return; }
  drvAuth()
    .then(function(tok){
      return fetch('https://www.googleapis.com/drive/v3/files/' + p.driveId,
        { method:'DELETE', headers:{ Authorization:'Bearer ' + tok } });
    })
    .then(done)
    .catch(function(){

      logEvent('تعذّر حذف ملف الصورة من درايف — ' + id, id);
      toast(t('عُلِّمت محذوفةً — وتعذّر حذف الملف من درايف'));
      done();
    });
}

function phErr(why){
  var w = String(why || '');
  for (var i = 0; i < PV.PH_ERR.length; i++) if (PV.PH_ERR[i].re.test(w)) return PV.PH_ERR[i];
  return { s:w.slice(0, 60) || 'تعذّر النقل', fix:'' };
}

function photoGalleryHtml(siteId){
  var L = photosOf(siteId), Q = PHOTO_Q.filter(function(q){ return q.site === siteId; }), Fq = PV.PHOTO_FAIL.filter(function(q){ return q.site === siteId; });
  if (!L.length && !Q.length && !Fq.length) return '<p class="hint" style="margin:8px 0 0">' + esc(t('لا صور لهذه النقطة على هذا الجهاز ولا في القاعدة.')) + '</p>';

  var tile = function(img, badge, kind, foot, key){
    return '<div class="field" style="margin:0">'
      + (img ? '<img src="' + esc(img.src) + '" alt="" data-phview="' + esc(key || '') + '" style="width:100%;border-radius:10px;display:block;max-height:260px;object-fit:cover;cursor:zoom-in" loading="lazy">' : '')
      + '<div style="margin-top:6px">' + badge + ' <span class="hint" style="margin:0">' + esc(t(kind || '')) + '</span></div>'
      + (key ? btn('\u2B07 ' + t('تنزيل'),'btn-primary btn-sm',' data-phdl="' + esc(key) + '" style="margin-top:6px"') + ' ' : '')
      + (foot || '') + '</div>';
  };
  var fixes = {};
  var html = '';

  var fold = null; L.forEach(function(x){ if (!fold && x[1] && x[1].folderId) fold = x[1].folderId; });
  if (fold && rankOf(ROLE) >= rankOf('admin'))
    html += '<a class="btn btn-secondary btn-sm" style="margin-top:8px" target="_blank" rel="noopener" href="https://drive.google.com/drive/folders/' + esc(fold) + '">\uD83D\uDCC1 ' + esc(t('مجلد النقطة على الدرايف')) + '</a>';
  html += '<div class="grid cols-2" style="margin-top:8px">';
  L.forEach(function(x){
    var id = x[0], p = x[1];
    if (p.del){ html += tile(null, pill('حُذفت', 'off'), p.kind, '<p class="hint" style="margin:4px 0 0">' + esc(p.del.by || '') + (p.del.why ? ' · ' + esc(p.del.why) : '') + '</p>'); return; }
    if (p.status === 'done' || p.link){
      var th = p.driveId ? 'https://drive.google.com/thumbnail?id=' + encodeURIComponent(p.driveId) + '&sz=w600' : '';
      html += tile(th ? { src:th } : null, pill('على الدرايف ✓', 'ok'), p.kind,
        '<a class="btn btn-secondary btn-sm" style="margin-top:6px" target="_blank" rel="noopener" href="' + esc(p.link || '#') + '" data-pview="' + esc(id) + '">' + esc(t('افتح على الدرايف')) + '</a>'
        + (((typeof mayDeleteFinal === 'function' && mayDeleteFinal()) || (p.by && p.by === STATE.meta.name)) ? ' ' + btn('' + t('احذف الصورة'), 'btn-quiet btn-sm', ' data-phdel="' + esc(id) + '" style="color:#E05252;margin-top:6px"') : ''), id);
    } else if (p.status === 'error'){
      var e1 = phErr(p.why); if (e1.fix) fixes[e1.s] = e1.fix;
      html += tile(p.data ? { src:p.data } : null, pill('خطأ في النقل', 'bad'), p.kind, '<p class="hint" style="margin:4px 0 0">' + esc(t(e1.s)) + '</p>', p.data ? id : '');
    } else {
      html += tile(p.data ? { src:p.data } : null, pill('في القاعدة — ينقلها الخادم إلى الدرايف', 'wrn'), p.kind, '', p.data ? id : '');
    }
  });
  Q.forEach(function(q, qi){ html += tile(q.data ? { src:q.data } : null, pill('في طابور هذا الجهاز — لم تُرفَع بعد', 'wrn'), q.kind, '', q.data ? ('q' + PHOTO_Q.indexOf(q)) : ''); });
  Fq.forEach(function(q){
    var e2 = phErr(q.why); if (e2.fix) fixes[e2.s] = e2.fix;
    html += tile(q.data ? { src:q.data } : null, pill('تعذّر رفعُها', 'bad'), q.kind, '<p class="hint" style="margin:4px 0 0">' + esc(t(e2.s)) + '</p>', q.data ? ('f' + PV.PHOTO_FAIL.indexOf(q)) : '');
  });
  html += '</div>';

  var ks = Object.keys(fixes);
  if (ks.length) html = ks.map(function(k){
    return '<div class="alert warn" style="margin:8px 0 0"><span><b>' + esc(t(k)) + '</b><br>'
      + esc(t(fixes[k])).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>') + '</span></div>';
  }).join('') + html;
  return html;
}

function phRestore(id){
  if (rankOf(effRole(ROLE)) < rankOf('admin')){ toast(t('استرجاع الصور لإدارة المشروع')); return false; }
  var p = (STATE.photos || {})[id]; if (!p || !p.del) return false;
  var np = Object.assign({}, p, { del:null, restored:{ by:STATE.meta.name || '', at:Date.now(), was:p.del } }); delete np.data;
  STATE.photos[id] = np; CORE.set('photos', id, np); phTouch();
  logEvent('استرجاع صورة — ' + id + ' · حذفها ' + ((p.del || {}).by || '') + ' ' + fmtDT((p.del || {}).at), p.site);
  toast(t('استُرجعت الصورة')); return true;
}
