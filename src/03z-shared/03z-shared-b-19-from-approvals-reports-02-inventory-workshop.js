function itemRename(code, name){
  var x = itemsList().filter(function(i){ return i.code === code; })[0];
  if (!x) return;
  x.name = String(name || '').trim() || x.name;
  itemSave();
}
