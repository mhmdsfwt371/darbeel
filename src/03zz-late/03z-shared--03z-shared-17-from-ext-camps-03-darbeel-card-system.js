function pilotSites(){ return (STATE.sites || []).filter(function(x){ return x && x.pilot; }); }

function pilotNet(x){
  var HB = STATE.hb || {}, up = 0, n = 0, at = 0;
  Object.keys(HB).forEach(function(k){
    var h = HB[k]; if (!h || h.site !== x.id || !h.st) return;
    n++; if (h.st === 'up') up++;
    var ts = Date.parse(h.ts || '') || +h.ts || 0; if (ts > at) at = ts;
  });
  if (n) return { st: up === n ? 'متصل' : up ? 'متصل جزئيًّا' : 'غير متصل', at:at, src:'أداة الفحص', up:up, n:n };
  var me = HB[x.id];
  if (me && typeof me.alive === 'boolean') return { st: me.alive ? 'متصل' : 'غير متصل', at:+me.at || 0, src:'فحص المتصفح', up:me.alive ? 1 : 0, n:1 };
  var nk = pilotDarbeel(x);
  if (nk.at) return { st: Date.now() - nk.at < 30 * 60000 ? 'متصل' : 'غير متصل', at:nk.at, src:'نظام البطاقات', up:0, n:0 };
  return { st:'لا إشارة', at:0, src:'', up:0, n:0 };
}
