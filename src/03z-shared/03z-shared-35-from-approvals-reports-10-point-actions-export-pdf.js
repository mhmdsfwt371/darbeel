PV.BOOT_AT = Date.now();

var POP_OPEN = false, POP_JUST = 0, POP_EV = null;

function popOpenAt(id, ev){
  POP_EV = (ev && (ev.originalEvent || ev.detail && ev.detail.originalEvent)) || ev || null;
  POP_JUST = Date.now();
  POP_SITE = id; POP_OPEN = true; render();
}

function expAllowed(k){ var p = EXP.page[k] || k; return typeof seesPage === 'function' ? seesPage(p) : true; }
