PV.SURV_Q = ''; PV.SURV_REOPEN = ''; PV.SURV_ST = '';

function surveyList(){
  return Object.keys(STATE.recs).map(function(id){
    var r = STATE.recs[id], x = siteFind(id);
    if (!x) return null;
    return { id:id, site:x, rec:r, done:svDone(r) };
  }).filter(Boolean).sort(function(a,b){ return (b.rec.at || 0) - (a.rec.at || 0); });
}
