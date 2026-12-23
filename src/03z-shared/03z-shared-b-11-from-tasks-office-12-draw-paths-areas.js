function routeCancel(){ ROUTE.on = false; ROUTE.pts = []; ROUTE.gen = null; ROUTE.moved = 0; drawFlag(); if (typeof mapPaint === 'function') mapPaint(); render(1); }

function routeLive(){
  var el = document.getElementById('rtN');
  if (el) el.textContent = nm(routeCount());
  if (typeof mapPaintDebounced === 'function') mapPaintDebounced();
}

function pinCancel(){
  if (!PIN_ON) return;
  PIN_ON = false; drawFlag();
  toast(t('أُلغي وضع النقطة'));
  render(1);
}
