/* What is new, shown once per version. */
var RELEASE_NOTES = [
  { v:'V1.0', d:'2026-12-23', notes:['الإصدار الأول من دربيل'] }
];

function releaseNotesSince(seen, cur){
  var a = verNum(seen), b = verNum(cur);
  return RELEASE_NOTES.filter(function(r){ var k = verNum(r.v); return k > a && k <= b && r.notes && r.notes.length; })
    .sort(function(x, y){ return verNum(y.v) - verNum(x.v); });
}

function wnClose(){ if (WN) lsSet('drb14.seenVer', WN.v); WN = null; render(1); }
