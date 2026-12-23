/* Local backend: the same auth and document-store calls the app makes, served from this browser (IndexedDB) instead of a cloud project. Swap it for a real project by filling PV.FB_CFG. */
PV.LOCAL_DB = { name:'darbeel-db', store:'cols', seedVer:3 };
var LDB = (function(){
  var cols = {}, users = {}, subs = [], idb = null, dirty = {}, timer = null, opened = null;
  function copy(v){ return v === undefined ? undefined : (v === null || typeof v !== 'object') ? v : JSON.parse(JSON.stringify(v)); }
  function isMap(v){ return !!v && typeof v === 'object' && !Array.isArray(v); }
  function merge(a, b){ var o = isMap(a) ? a : {}; Object.keys(b).forEach(function(k){ if (b[k] === undefined) return; o[k] = isMap(b[k]) && isMap(o[k]) ? merge(o[k], b[k]) : copy(b[k]); }); return o; }
  function col(n){ return cols[n] || (cols[n] = {}); }
  function fail(code){ var e = new Error(code); e.code = code; return e; }
  function open(){
    if (opened) return opened;
    opened = new Promise(function(res){
      var done = false, fin = function(v){ if (!done){ done = true; res(v); } };
      setTimeout(function(){ fin(false); }, 4000);
      try {
        var r = indexedDB.open(PV.LOCAL_DB.name, 1);
        r.onupgradeneeded = function(){ r.result.createObjectStore(PV.LOCAL_DB.store); };
        r.onerror = function(){ fin(false); };
        r.onsuccess = function(){
          idb = r.result;
          var st = idb.transaction(PV.LOCAL_DB.store, 'readonly').objectStore(PV.LOCAL_DB.store), ks = st.getAllKeys(), vs = st.getAll();
          vs.onsuccess = function(){ (ks.result || []).forEach(function(k, i){ if (k === '@users') Object.assign(users, vs.result[i] || {}); else cols[k] = vs.result[i] || {}; }); fin(true); };
          vs.onerror = function(){ fin(false); };
        };
      } catch (e){ fin(false); }
    }).then(function(ok){
      LDB.noIdb = !ok; if (!ok && PV.TABX && PV.TABX.db){ Object.assign(cols, PV.TABX.db.cols || {}); Object.assign(users, PV.TABX.db.users || {}); PV.TABX.db = null; }
      var m = (cols.settings || {}).demo;
      if (!m || m.seedVer !== PV.LOCAL_DB.seedVer){ if (typeof prjGen === 'function' && prjGen()){ try { localStorage.removeItem('drb.pid'); } catch (e){ LS_ERR = e; } location.reload(); return new Promise(function(){}); } seedAll(); col('settings').demo = { seedVer:PV.LOCAL_DB.seedVer, at:Date.now() }; Object.keys(cols).forEach(touch); touch('@users'); }
      return ok;
    });
    return opened;
  }
  function seedAll(){ var D = { cols:cols, users:users, hash:hash }; if (typeof demoSeed === 'function') demoSeed(D); if (typeof demoProjects === 'function') demoProjects(D); }
  function touch(n){ dirty[n] = 1; if (!timer) timer = setTimeout(save, 120); }
  function save(){
    timer = null; var ks = Object.keys(dirty); dirty = {}; if (!idb || !ks.length) return;
    try { var st = idb.transaction(PV.LOCAL_DB.store, 'readwrite').objectStore(PV.LOCAL_DB.store); ks.forEach(function(k){ st.put(k === '@users' ? users : col(k), k); }); } catch (e){ LS_ERR = e; }
  }
  function hash(s){ var h = 5381, g = 52711; s = String(s); for (var i = 0; i < s.length; i++){ h = (h * 33) ^ s.charCodeAt(i); g = (g * 31) ^ s.charCodeAt(i); } return (h >>> 0).toString(36) + (g >>> 0).toString(36); }
  function notify(n){ subs.forEach(function(s){ if (s.col === n && !s.wait){ s.wait = true; setTimeout(function(){ s.wait = false; s.fire(); }, 0); } }); }

  function DocumentSnapshot(ref, d){ this.id = ref.id; this.ref = ref; this.exists = d !== undefined; this._d = d; this.metadata = { fromCache:false, hasPendingWrites:false }; }
  DocumentSnapshot.prototype.data = function(){ return copy(this._d); };
  DocumentSnapshot.prototype.get = function(k){ return copy(String(k).split('.').reduce(function(o, p){ return o == null ? undefined : o[p]; }, this._d)); };

  function DocumentReference(c, id){ this.parent = c; this.id = String(id); this.path = c.id + '/' + this.id; }
  DocumentReference.prototype.get = function(){ var me = this; return open().then(function(){ return new DocumentSnapshot(me, col(me.parent.id)[me.id]); }); };
  function put(ref, data, opt){ var c = col(ref.parent.id); c[ref.id] = opt && opt.merge ? merge(c[ref.id], data) : copy(data); touch(ref.parent.id); notify(ref.parent.id); }
  function patch(ref, data){
    var c = col(ref.parent.id); if (!c[ref.id]) throw fail('not-found');
    Object.keys(data).forEach(function(k){ var ps = k.split('.'), o = c[ref.id]; while (ps.length > 1){ var p = ps.shift(); o = isMap(o[p]) ? o[p] : (o[p] = {}); } o[ps[0]] = copy(data[k]); });
    touch(ref.parent.id); notify(ref.parent.id);
  }
  function drop(ref){ delete col(ref.parent.id)[ref.id]; touch(ref.parent.id); notify(ref.parent.id); }
  DocumentReference.prototype.set = function(d, o){ var me = this; return open().then(function(){ put(me, d, o); }); };
  DocumentReference.prototype.update = function(d){ var me = this; return open().then(function(){ patch(me, d); }); };
  DocumentReference.prototype.delete = function(){ var me = this; return open().then(function(){ drop(me); }); };
  DocumentReference.prototype.onSnapshot = function(){ var a = args(arguments), me = this, last; return listen(me.parent.id, function(){ var d = col(me.parent.id)[me.id], j = JSON.stringify(d); if (j === last && last !== undefined) return; last = j || ''; a.next(new DocumentSnapshot(me, d)); }, a.err); };

  function args(L){ L = [].slice.call(L); if (L[0] && typeof L[0] === 'object' && !L[0].next) L.shift(); return L[0] && L[0].next ? { next:L[0].next, err:L[0].error } : { next:L[0], err:L[1] }; }
  function listen(name, run, err){ var s = { col:name, fire:function(){ if (s.off) return; try { run(); } catch (e){ if (err) err(e); else LS_ERR = e; } } }; open().then(function(){ if (!s.off){ subs.push(s); s.fire(); } }); return function(){ s.off = true; subs = subs.filter(function(x){ return x !== s; }); }; }

  function rank(v){ return v === null ? 0 : typeof v === 'boolean' ? 1 : typeof v === 'number' ? 2 : typeof v === 'string' ? 3 : 4; }
  function cmp(a, b){ var x = rank(a), y = rank(b); return x !== y ? x - y : a < b ? -1 : a > b ? 1 : 0; }
  function field(id, d, f){ return f === '__name__' ? id : String(f).split('.').reduce(function(o, p){ return o == null ? undefined : o[p]; }, d); }
  function Query(c, q){ this._c = c; this._q = q || { w:[], o:[], n:0, a:null }; }
  function next(me, ch){ var q = me._q; return new Query(me._c || me, Object.assign({ w:q.w, o:q.o, n:q.n, a:q.a }, ch)); }
  Query.prototype.where = function(f, op, v){ return next(this, { w:this._q.w.concat([[f, op, v]]) }); };
  Query.prototype.orderBy = function(f, d){ return next(this, { o:this._q.o.concat([[f, d === 'desc' ? -1 : 1]]) }); };
  Query.prototype.limit = function(n){ return next(this, { n:n }); };
  Query.prototype.startAfter = function(){ return next(this, { a:[].slice.call(arguments) }); };
  Query.prototype._run = function(){
    var q = this._q, c = this._c || this, all = col(c.id), rg = q.w.filter(function(w){ return /[<>]/.test(w[1]); })[0];
    var o = q.o.length ? q.o : rg ? [[rg[0], 1]] : [], L = Object.keys(all).filter(function(id){
      var d = all[id];
      return q.w.every(function(w){
        var v = field(id, d, w[0]), t = w[2]; if (v === undefined) return false;
        switch (w[1]){
          case '==': return JSON.stringify(v) === JSON.stringify(t);
          case '!=': return v !== null && JSON.stringify(v) !== JSON.stringify(t);
          case 'in': return t.indexOf(v) > -1;
          case 'not-in': return t.indexOf(v) < 0;
          case 'array-contains': return Array.isArray(v) && v.indexOf(t) > -1;
          case 'array-contains-any': return Array.isArray(v) && t.some(function(x){ return v.indexOf(x) > -1; });
        }
        if (rank(v) !== rank(t)) return false; var k = cmp(v, t);
        return w[1] === '>' ? k > 0 : w[1] === '>=' ? k >= 0 : w[1] === '<' ? k < 0 : k <= 0;
      }) && o.every(function(s){ return field(id, d, s[0]) !== undefined; });
    });
    var ord = function(a, b){ for (var i = 0; i < o.length; i++){ var k = cmp(field(a, all[a], o[i][0]), field(b, all[b], o[i][0])) * o[i][1]; if (k) return k; } return cmp(a, b) * (o.length ? o[o.length - 1][1] : 1); };
    L.sort(ord);
    if (q.a){
      var s = q.a[0];
      L = L.filter(function(id){
        if (s && s.ref){ var i, k; for (i = 0; i < o.length; i++){ k = cmp(field(id, all[id], o[i][0]), field(s.id, s._d || {}, o[i][0])) * o[i][1]; if (k) return k > 0; } return cmp(id, s.id) * (o.length ? o[o.length - 1][1] : 1) > 0; }
        for (var j = 0; j < q.a.length && j < o.length; j++){ var z = cmp(field(id, all[id], o[j][0]), q.a[j]) * o[j][1]; if (z) return z > 0; } return false;
      });
    }
    return (q.n ? L.slice(0, q.n) : L).map(function(id){ return new DocumentSnapshot(new DocumentReference(c, id), all[id]); });
  };
  function QuerySnapshot(L, ch){ this.docs = L; this.size = L.length; this.empty = !L.length; this._ch = ch; this.metadata = { fromCache:false, hasPendingWrites:false }; }
  QuerySnapshot.prototype.forEach = function(f){ this.docs.forEach(f); };
  QuerySnapshot.prototype.docChanges = function(){ return this._ch || this.docs.map(function(d, i){ return { type:'added', doc:d, oldIndex:-1, newIndex:i }; }); };
  Query.prototype.get = function(){ var me = this; return open().then(function(){ return new QuerySnapshot(me._run()); }); };
  Query.prototype.onSnapshot = function(){
    var a = args(arguments), me = this, was = null;
    return listen((me._c || me).id, function(){
      var L = me._run(), now = {}, ch = [];
      L.forEach(function(d, i){ var j = JSON.stringify(d._d); now[d.id] = [j, d]; if (!was || !was[d.id]) ch.push({ type:'added', doc:d, oldIndex:-1, newIndex:i }); else if (was[d.id][0] !== j) ch.push({ type:'modified', doc:d, oldIndex:i, newIndex:i }); });
      if (was) Object.keys(was).forEach(function(id){ if (!now[id]) ch.push({ type:'removed', doc:was[id][1], oldIndex:0, newIndex:-1 }); });
      var first = !was; was = now; if (first || ch.length) a.next(new QuerySnapshot(L, ch));
    }, a.err);
  };
  function CollectionReference(n){ this.id = n; this.path = n; this._c = null; this._q = { w:[], o:[], n:0, a:null }; }
  CollectionReference.prototype = Object.create(Query.prototype); CollectionReference.prototype.constructor = CollectionReference;
  CollectionReference.prototype.doc = function(id){ return new DocumentReference(this, id === undefined ? hash(Math.random() + ':' + Date.now()) : id); };
  CollectionReference.prototype.add = function(d){ var r = this.doc(); return r.set(d).then(function(){ return r; }); };

  function WriteBatch(){ this._w = []; }
  WriteBatch.prototype.set = function(r, d, o){ d = copy(d); this._w.push(function(){ put(r, d, o); }); return this; };
  WriteBatch.prototype.update = function(r, d){ d = copy(d); this._w.push(function(){ patch(r, d); }); return this; };
  WriteBatch.prototype.delete = function(r){ this._w.push(function(){ drop(r); }); return this; };
  WriteBatch.prototype.commit = function(){ var L = this._w; return open().then(function(){ L.forEach(function(f){ f(); }); }); };

  function Firestore(){}
  Firestore.prototype.collection = function(n){ return new CollectionReference(n); };
  Firestore.prototype.doc = function(p){ var a = p.split('/'); return new CollectionReference(a[0]).doc(a[1]); };
  Firestore.prototype.batch = function(){ return new WriteBatch(); };
  Firestore.prototype.settings = function(){};
  Firestore.prototype.enablePersistence = function(){ return Promise.resolve(); };
  Firestore.prototype.runTransaction = function(fn){ var b = new WriteBatch(); b.get = function(r){ return r.get(); }; return Promise.resolve(fn(b)).then(function(v){ return b.commit().then(function(){ return v; }); }); };

  var SES = 'drb.auth';
  function Auth(main){ this.currentUser = null; this._main = main; this._cb = []; }
  Auth.prototype._user = function(em){ var me = this, u = users[em]; return !u ? null : { uid:u.uid, email:em, getIdToken:function(){ return Promise.resolve(''); }, reload:function(){ return Promise.resolve(); },
    updatePassword:function(p){ if (String(p).length < 6) return Promise.reject(fail('auth/weak-password')); u.h = hash(p); touch('@users'); return Promise.resolve(); },
    reauthenticateWithCredential:function(c){ return u.h === hash(c.p) ? Promise.resolve({ user:me.currentUser }) : Promise.reject(fail('auth/wrong-password')); } }; };
  Auth.prototype._to = function(u){ var me = this; me.currentUser = u; if (me._main){ try { if (u) localStorage.setItem(SES, u.email); else localStorage.removeItem(SES); } catch (e){ LS_ERR = e; } } me._cb.slice().forEach(function(f){ f(u); }); };
  Auth.prototype.signInWithEmailAndPassword = function(em, p){ var me = this; em = String(em).toLowerCase(); return open().then(function(){ if (!users[em]) throw fail('auth/user-not-found'); if (users[em].h !== hash(p)) throw fail('auth/wrong-password'); var u = me._user(em); me._to(u); return { user:u }; }); };
  Auth.prototype.createUserWithEmailAndPassword = function(em, p){ var me = this; em = String(em).toLowerCase(); return open().then(function(){ if (users[em]) throw fail('auth/email-already-in-use'); if (String(p).length < 6) throw fail('auth/weak-password'); users[em] = { uid:'u-' + hash(em), h:hash(p) }; touch('@users'); var u = me._user(em); me._to(u); return { user:u }; }); };
  Auth.prototype.signOut = function(){ this._to(null); return Promise.resolve(); };
  Auth.prototype.setPersistence = function(){ return Promise.resolve(); };
  Auth.prototype.onAuthStateChanged = function(f){ var me = this; me._cb.push(f); open().then(function(){ if (me._main && !me.currentUser){ var em = null; try { em = localStorage.getItem(SES); } catch (e){ LS_ERR = e; } if (em && users[em]) me.currentUser = me._user(em); } f(me.currentUser); }); return function(){ me._cb = me._cb.filter(function(x){ return x !== f; }); }; };

  function app(name){ var a = { name:name, _auth:new Auth(name === '[DEFAULT]') }; a.auth = function(){ return a._auth; }; a.firestore = function(){ return store; }; return a; }
  var store = new Firestore(), apps = [];
  var api = { local:true, apps:apps, initializeApp:function(c, n){ n = n || '[DEFAULT]'; var a = apps.filter(function(x){ return x.name === n; })[0]; if (!a){ a = app(n); apps.push(a); } return a; },
    auth:function(){ return api.initializeApp()._auth; }, firestore:function(){ return store; } };
  api.auth.EmailAuthProvider = { credential:function(e, p){ return { e:e, p:p }; } };
  api.firestore.DocumentReference = DocumentReference; api.firestore.CollectionReference = CollectionReference; api.firestore.WriteBatch = WriteBatch; api.firestore.Firestore = Firestore;
  api.firestore.FieldPath = { documentId:function(){ return '__name__'; } };
  api.firestore.FieldValue = { serverTimestamp:function(){ return Date.now(); }, delete:function(){ return null; } };
  return { api:api, open:open, cols:cols, users:users, hash:hash, flush:save,
    reset:function(){ Object.keys(cols).forEach(function(k){ delete cols[k]; }); Object.keys(users).forEach(function(k){ delete users[k]; }); seedAll(); col('settings').demo = { seedVer:PV.LOCAL_DB.seedVer, at:Date.now() }; Object.keys(cols).forEach(function(k){ touch(k); notify(k); }); touch('@users'); save(); } };
})();
