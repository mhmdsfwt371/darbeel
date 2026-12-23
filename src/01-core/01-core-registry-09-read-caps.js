/* No silent cap on a read (V47.26). A read with a cap must say what happens when the cap is reached: it moves its */
PV.CAP_SKEW = 5000;
PV.CAP_FUTURE = 60000;
PV.CAP_PAGES = 10;
PV.TASKS_MINE_CAP = 2000;
PV.CAP_HITS = {};

function capHit(where, cap){
  var h = PV.CAP_HITS[where] = PV.CAP_HITS[where] || { n:0, cap:cap, at:0 };
  h.n++; h.at = Date.now();
  if (h.n === 1 && typeof softErr === 'function') softErr('سقف القراءة — ' + where, 'بلغت القراءة سقفَها (' + cap + ') — قد يكون ما بعده ناقصًا', '');
  return h.n;
}

function capSeen(sn, cap, where){ if (sn && cap && sn.size >= cap) capHit(where, cap); return sn; }

function capOfQuery(fn){
  var s = String(fn || ''); if (/orderBy\([^)]*desc/.test(s)) return 0;
  var m = /\.limit\(([0-9.]+(?:e[0-9]+)?)\)/i.exec(s); return m ? +m[1] : 0;
}

function capRange(filt, filt2){
  var is = function(f){ return !!f && f.length === 3 && f[0] === '_at' && f[1] === '>'; };
  return is(filt) || is(filt2);
}

function capCursor(docs, cap, now){
  var at = function(d){ var v = d && typeof d.data === 'function' ? d.data() : null; return v && typeof v._at === 'number' ? v._at : 0; };
  var last = (docs || []).length - 1;
  while (last >= 0 && at(docs[last]) > now + PV.CAP_FUTURE) last--;
  if (last < 0) return null;
  var edge = Math.min(at(docs[last]), now) - PV.CAP_SKEW, i = last;
  while (i > 0 && at(docs[i]) > edge) i--;
  if (last - i > cap / 2) i = last;
  return docs[i];
}

function capListen(q, cap, roll, label, onSnap, onErr){
  var h = { cur:null, dead:false, rolls:0 };
  var step = function(st){
    if (h.dead || h.cur !== st || !st.next) return;
    var f = st.off; st.off = null; h.rolls++;
    try { if (f) f(); } catch (e){ if (typeof softErr === 'function') softErr('إغلاق إنصات', e, ''); }
    open(q.startAfter(st.next));
  };
  var open = function(qq){
    var st = { off:null, next:null }; h.cur = st;
    st.off = qq.onSnapshot(function(sn){
      onSnap(sn);
      if (h.dead || h.cur !== st || !cap || sn.size < cap) return;
      var c = roll ? capCursor(sn.docs || [], cap, Date.now()) : null;
      if (!c){ capHit(label, cap); return; }
      st.next = c;
      if (st.off) step(st);
    }, onErr);
    if (st.next) step(st);
  };
  open(q);
  var stop = function(){ h.dead = true; var st = h.cur; if (st && st.off){ var f = st.off; st.off = null; f(); } };
  stop.rolls = function(){ return h.rolls; };
  return stop;
}

function capPaged(q, cap, each, label, page){
  return q.limit(cap).get().then(function(snap){
    FB.readCount = (FB.readCount || 0) + snap.size;
    snap.forEach(each);
    var d = snap.docs;
    if (snap.size < cap || !d || !d.length) return;
    if ((page || 0) + 1 >= PV.CAP_PAGES){ capHit(label, cap * PV.CAP_PAGES); return; }
    return capPaged(q.startAfter(d[d.length - 1]), cap, each, label, (page || 0) + 1);
  });
}
