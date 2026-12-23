/* The assistant: local search with no API, glossary, pending-upload window, diagnostics, usage learning, and the data assistant answering with numbers from the device. */
function assistDiagSig(){ try { var d = assistDiag(); return [d.q, d.pq, d.pf, d.pz, d.on ? 1 : 0, d.lite ? 1 : 0, d.idbBad ? 1 : 0].join('|'); } catch (e){ return ''; } }
function assistLiveSync(){
  if (!ASSIST_OPEN) { assistLiveSync.sig = ''; return; }
  var rs = document.getElementById('assistRes'); if (!rs) return;
  var sig = assistDiagSig(); if (!assistLiveSync.sig){ assistLiveSync.sig = sig; return; }
  if (sig !== assistLiveSync.sig){ assistLiveSync.sig = sig; rs.innerHTML = assistResHtml(); }
}
setInterval(function(){ try { assistLiveSync(); } catch (e){ LS_ERR = e; } }, 2000);
