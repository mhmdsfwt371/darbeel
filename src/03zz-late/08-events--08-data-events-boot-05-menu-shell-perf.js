function navPush(from){
  if (!from) return;
  if (PV.NAV_HIST[PV.NAV_HIST.length - 1] === from) return;
  PV.NAV_HIST.push(from);
  if (PV.NAV_HIST.length > 20) PV.NAV_HIST.shift();
}

function navBack(){
  CUR = PV.NAV_HIST.length ? PV.NAV_HIST.pop() : (typeof navHome === 'function' ? navHome() : 'mfu');
  render();
}
