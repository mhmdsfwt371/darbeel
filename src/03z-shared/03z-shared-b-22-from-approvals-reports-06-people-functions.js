function jobSet(id, patch){
  if (!may('users')){ toast(t('الوظائف للمهندس وحده')); return; }
  var j = jobOf(id); if (!j) return;
  Object.keys(patch).forEach(function(k){ j[k] = patch[k]; });
  jobSave();
}

function jobAssign(who, jobId){
  var uid = techUid(who);
  if (!uid) return;
  var u = STATE.users[uid];
  var was = u.job ? (jobOf(u.job) || {}).n : '';
  if (u.job === jobId) return;
  u = Object.assign({}, u, { job:jobId,
    jobLog:(u.jobLog || []).concat([{ job:jobId, at:Date.now(), by:STATE.meta.name || '' }]) });
  STATE.users[uid] = u;
  CORE.set('users', uid, u);
  var now = (jobOf(jobId) || {}).n || '—';
  logEvent('وظيفة — ' + who + ': ' + (was || 'بلا وظيفة') + ' → ' + now);
  notifPush('وظيفة', who + ': ' + (was || 'بلا وظيفة') + ' → ' + now, { to:who, lv:'عادي' });
}

function lessSet(i, patch){
  if (!may('settings')) return;
  var l = lessList()[i]; if (!l) return;
  Object.keys(patch).forEach(function(k){ l[k] = patch[k]; });
  lessSave();
}
