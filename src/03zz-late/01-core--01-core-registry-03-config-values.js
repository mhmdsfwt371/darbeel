function cfgDate(path){
  var v = cfgGet(path);
  return '<input type="date" value="' + (v ? dayKey(v) : '') + '" data-cfgdate="' + path + '">';
}
