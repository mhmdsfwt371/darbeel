function appVer(){
  var b = document.querySelector('.ver-tag');
  if (b && b.getAttribute('data-v')) return b.getAttribute('data-v');
  var m = /V\d+\.\d+/.exec((b && b.textContent) || document.title || '');
  return m ? m[0] : '';
}

function agoTxt(ts){
  if (!ts) return '—';
  var m = Math.round((Date.now() - ts) / 60000);
  if (m < 1) return t('الآن');
  if (m < 60) return t('منذ') + ' ' + nm(m) + ' ' + t('د');
  var h = Math.round(m / 60);
  if (h < 48) return t('منذ') + ' ' + nm(h) + ' ' + t('س');
  return t('منذ') + ' ' + nm(Math.round(h / 24)) + ' ' + t('يوم');
}

PV.PRES = { at:0, ver:'', fetchAt:0 };

function presenceBeat(force){
  var u = myUid();
  if (!u) return false;
  try { if (typeof meActivatedCheck === 'function') meActivatedCheck(); } catch (e){ if (typeof softErr === 'function') softErr('activatedCheck', e, ''); }
  var ver = appVer();
  if (!force && PV.PRES.ver === ver && Date.now() - PV.PRES.at < 10 * 60000) return false;
  PV.PRES.at = Date.now(); PV.PRES.ver = ver;
  var doc = { uid:u, name:STATE.meta.name || '', role:ROLE, ver:ver, at:Date.now(), reads:(typeof FB === 'object' && FB.readCount) || 0,
              day:dayKey(), dev:DEV_ID,
              ua:String((typeof navigator === 'object' && navigator.userAgent) || '').slice(0, 80),

              q:(STATE.queue || []).filter(function(it){ return it.kind !== 'presence' && it.kind !== 'stats'; }).length,
              pz:(STATE.poison || []).length,
              pq:(typeof PHOTO_Q === 'object' && PHOTO_Q.length) || 0, pqAge:phQueueAge() , pfl:(typeof PV.PHOTO_FAIL === 'object' && PV.PHOTO_FAIL.length) || 0 ,
              err:Object.keys(typeof PV.ERR_SEEN === 'object' ? PV.ERR_SEEN : {}).length,
              rms:perfAvg('r'), pms:perfAvg('p'), pulse:!!PULSE_UNSUB, up:Math.round((Date.now() - PV.BOOT_AT) / 60000),

              rd:(typeof readBudget === 'function' ? readBudget() : 0), cp:PV.COLD_N,
              ps:(typeof PERSIST === 'object' ? PERSIST.st : ''), ib:IDB_BAD ? 1 : 0,
              pg:(typeof pageUse === 'function' ? pageUse().n : {}),
              pf:(typeof perfSummary === 'function' ? perfSummary() : null),
              on:(typeof navigator === 'object' && navigator.onLine !== false) };
  if (typeof rdhLast === 'function') doc[rdhKey()] = rdhLast(7);
  if (typeof pghLast === 'function' && typeof rdhKey === 'function') doc['pgh_' + rdhKey().slice(4)] = pghLast(7);
  try { if (typeof reqClaimRun === 'function') reqClaimRun(); } catch (eQ){ LS_ERR = eQ; }
  doc.reg = lsGet('drb14.regver') || '';
  if ((STATE.meta || {}).org) doc.org = STATE.meta.org;
  STATE.presence = STATE.presence || {};
  STATE.presence[u] = doc;
  CORE.dirty('presence', u, doc);
  return true;
}

function presenceFetch(force){
  if (!FB.ready || !FB.db) return Promise.resolve(0);
  if (!force && Date.now() - PV.PRES.fetchAt < 2 * 60000) return Promise.resolve(0);
  PV.PRES.fetchAt = Date.now();
  return prjOrgQ(DB.col('presence')).limit(500).get().then(function(sn){
    capSeen(sn, 500, 'حضور الأجهزة');
    FB.readCount = (FB.readCount || 0) + sn.size;
    STATE.presence = STATE.presence || {};
    sn.forEach(function(d){ if (!usrOut(d.data())) STATE.presence[d.id] = d.data(); });
    if (CUR === 'sys') render(1);
    return sn.size;
  }).catch(function(e){ softErr('سحب نسخ الأجهزة', e, ''); return 0; });
}

function presenceRows(){
  var P = STATE.presence || {};
  return Object.keys(P).map(function(k){ return Object.assign({ uid:k }, P[k] || {}); })
    .sort(function(a, b){ return (b.at || 0) - (a.at || 0); });
}

var WIPE_KEYS = [

  ['recs','سجلات المسح','recs'], ['inss','سجلات التركيب','inss'], ['diss','الفك','diss'],
  ['tasks','المهام','tasks'], ['photos','الصور','photos'], ['moves','حركات المخزون','moves'],
  ['buys','المشتريات','buys'], ['events','سجل الأحداث', null], ['notifs','الإشعارات', null],
  ['coreqs','طلبات الشركات','coreqs'], ['fixreqs','طلبات التصويب','fixreqs'],
  ['newsites','المواقع المقترحة','newsites'], ['stats','اللقطات اليومية','stats'],
  ['bonus','نقاط الزيادة','bonus'], ['workReqs','طلبات الورشة','workReqs']];

PV.SYSREP = { at:0, v:null, err:'' };
