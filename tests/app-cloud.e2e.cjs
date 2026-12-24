'use strict';
// The real built app (index.html + app-office.js + its own Firebase SDK) in jsdom, against the Auth and Firestore emulators. Fictional data.
const {IDBFactory,IDBKeyRange}=require('fake-indexeddb');
const {JSDOM,VirtualConsole}=require('jsdom'),fs=require('fs'),path=require('path'),http=require('http'),assert=require('assert/strict');
const W=path.resolve(process.argv[2]||'.'),P='demo-darbeel-release-gate',AUTH='http://127.0.0.1:9099',FS='http://127.0.0.1:8080';
const adm=(u,o={})=>fetch(u,{...o,headers:{Authorization:'Bearer owner','Content-Type':'application/json'}}).then(async r=>{const t=await r.text();if(!r.ok)throw Error(u+' '+t);return t?JSON.parse(t):{}});
const enc=v=>v===null?{nullValue:null}:typeof v==='boolean'?{booleanValue:v}:typeof v==='number'?{integerValue:String(v)}:typeof v==='string'?{stringValue:v}:Array.isArray(v)?{arrayValue:{values:v.map(enc)}}:{mapValue:{fields:Object.fromEntries(Object.entries(v).map(([k,x])=>[k,enc(x)]))}};
const put=(p,v)=>adm(`${FS}/v1/projects/${P}/databases/(default)/documents/${p}`,{method:'PATCH',body:JSON.stringify(enc(v).mapValue)});
const list=p=>adm(`${FS}/v1/projects/${P}/databases/(default)/documents/${p}?pageSize=300`).then(r=>r.documents||[]);
const mk=async(u,claims)=>{const r=await adm(`${AUTH}/identitytoolkit.googleapis.com/v1/projects/${P}/accounts`,{method:'POST',body:JSON.stringify({email:u+'@darbeel.local',password:'demo-'+u})});if(claims)await adm(`${AUTH}/identitytoolkit.googleapis.com/v1/projects/${P}/accounts:update`,{method:'POST',body:JSON.stringify({localId:r.localId,customAttributes:JSON.stringify(claims)})});return r.localId};
const wait=ms=>new Promise(r=>setTimeout(r,ms)),until=async(f,ms=15000,why='')=>{const t=Date.now();for(;;){try{const v=await f();if(v)return v}catch(e){}if(Date.now()-t>ms)throw Error('timed out: '+why);await wait(100)}};
const store=new Map();let idb=new IDBFactory(),errs=[];
const srv=http.createServer((q,r)=>{const f=path.join(W,decodeURIComponent(q.url.split('?')[0]));if(f.startsWith(W)&&fs.existsSync(f)&&fs.statSync(f).isFile()){r.end(fs.readFileSync(f))}else{r.statusCode=404;r.end()}});
let html;
// One device: storage and databases live on between page loads, like a real browser.
const open=async()=>{
 const vc=new VirtualConsole();vc.on('jsdomError',e=>{const m=String(e.detail&&e.detail.message||e.message);if(!/Not implemented/.test(m))errs.push(m.slice(0,200))});
 const d=new JSDOM(html,{url:'http://127.0.0.1:5055/index.html',runScripts:'dangerously',resources:'usable',pretendToBeVisual:true,virtualConsole:vc,beforeParse(w){
  w.indexedDB=idb;w.IDBKeyRange=IDBKeyRange;w.matchMedia=()=>({matches:false,addListener(){},addEventListener(){}});w.scrollTo=()=>{};w.confirm=()=>true;w.fetch=fetch;w.Headers=Headers;w.Request=Request;w.Response=Response;w.AbortController=AbortController;w.AbortSignal=AbortSignal;w.TextEncoder=TextEncoder;w.TextDecoder=TextDecoder;
  for(const[k,v]of store)w.localStorage.setItem(k,v);
 }});
 const w=d.window;w.EV=s=>w.eval(s);
 await until(()=>w.EV('typeof npMake==="function" && typeof FB==="object"'),20000,'app loaded');
 return w;
};
const keep=w=>{store.clear();for(let i=0;i<w.localStorage.length;i++){const k=w.localStorage.key(i);store.set(k,w.localStorage.getItem(k))}w.close()};
process.on('uncaughtException',e=>{if(!/jsdom/.test(String(e.stack))){console.log('not ok page crash',e);process.exit(1)}}); // jsdom timers of a page already closed
const login=async(w,u)=>{const r=await w.EV(`FB.signIn(${JSON.stringify(u)},${JSON.stringify('demo-'+u)}).then(function(r){ if(r.ok) ROLE=r.role; return r; })`);return r};
let n=0,bad=0;const T=async(name,f)=>{n++;try{await f();console.log('ok '+n+' - '+name)}catch(e){bad++;console.log('not ok '+n+' - '+name+'\n  '+String(e.stack||e).slice(0,700))}};
(async()=>{
 await new Promise(r=>srv.listen(5055,'127.0.0.1',r));
 html=fs.readFileSync(W+'/index.html','utf8');
 const c0="PV.FB_CFG = { apiKey:'', authDomain:'', projectId:''";assert.equal(html.split(c0).length,2);
 html=html.replace(c0,`PV.FB_CFG = { apiKey:'demo', authDomain:'', projectId:'${P}'`);
 html=html.replace('PV.NET_ALLOW = [];',"PV.NET_ALLOW = ['127.0.0.1:9099','127.0.0.1:8080'];"); // a cloud copy must name its hosts here and in the page policy
 const c1='      FB.db   = window.firebase.firestore();';assert.equal(html.split(c1).length,2);
 html=html.replace(c1,c1+`\n      FB.auth.useEmulator('${AUTH}',{disableWarnings:true}); FB.db.settings({host:'127.0.0.1:8080',ssl:false,experimentalForceLongPolling:true});`);
 await adm(`${AUTH}/emulator/v1/projects/${P}/accounts`,{method:'DELETE'});await adm(`${FS}/emulator/v1/projects/${P}/databases/(default)/documents`,{method:'DELETE'});
 const ID={owner:await mk('owner',{project_admin:true}),admin:await mk('admin'),anna:await mk('anna'),bob:await mk('bob'),tina:await mk('tina'),tom:await mk('tom')};
 const user=(k,role,org)=>put('users/'+ID[k],{name:k,user:k,role,org,active:true});
 await user('owner','admin','main');await user('admin','tech','org-x');await user('anna','engineer','org-a');await user('bob','engineer','org-b');await user('tina','c_field','org-a');await user('tom','tech','org-a');
 for(const k in ID)await put('presence/'+ID[k],{uid:ID[k],name:k,org:{owner:'main',admin:'org-x',anna:'org-a',bob:'org-b',tina:'org-a',tom:'org-a'}[k],at:1});
 await put('settings/roles',{r:{c_field:{n:'Field',base:'tech',rank:30,only:['map','sites']}}});await put('settings/perms',{m:{}});
 await put('projects/pa',{name:'Alpha',team:[ID.anna],closed:'',tpl:'blank',types:{},zones:[],items:[],_at:1});await put('projects/pb',{name:'Beta',team:[ID.bob],closed:'',tpl:'blank',types:{},zones:[],items:[],_at:1});
 await put('projects/pa/recs/secret-a',{note:'ALPHA-SECRET'});
 const pull=async w=>{await w.EV('prjPull(true)');return JSON.parse(w.EV('JSON.stringify(prjAll().map(function(p){return p.id}).sort())'))};
 let w;
 await T('owner signs in by server claim and creates a project with its records in one batch',async()=>{
  w=await open();const r=await login(w,'owner');assert.equal(r.ok,true,JSON.stringify(r));assert.equal(r.role,'admin');assert.equal(w.EV('isBossHere()'),true);
  const res=await w.EV(`(function(){var b=tplBuild('blank');var P=Object.assign(b,{id:'pnew',name:'New',code:'PN',geo:'SA',start:'2027-01-01',end:'2027-02-01',closed:'',team:[prjCloudUid()]});var ty=Object.keys(P.types)[0]||'x',z=P.zones[0]||'z';return prjCreate(P,[1,2,3].map(function(i){return {id:'PN-'+i,zone:z,type:ty,name:'s'+i,sign:String(i)}})).then(function(){return 'done'},function(e){return String(e)})})()`);
  assert.equal(res,'done');assert.ok((await list('projects')).some(d=>d.name.endsWith('/pnew')));
  assert.ok(w.EV('npMake.toString()').includes("team:prjCloudScoped() ? [prjCloudUid()]"));
  assert.deepEqual(await pull(w),['pa','pb','pnew']);assert.equal(w.EV("JSON.stringify(prjsMap().pnew.supply)===JSON.stringify(tplBuild('blank').supply)"),true,'supply list came back changed');assert.equal((await list('projects/pnew/settings')).length>0,true);
  await w.EV('FB.auth.signOut()');keep(w);
 });
 await T('the account named admin@darbeel.local is an ordinary user',async()=>{
  store.clear();idb=new IDBFactory();w=await open();const r=await login(w,'admin');assert.equal(r.ok,true);assert.equal(r.role,'tech');assert.equal(w.EV('isBossHere()'),false);assert.deepEqual(await pull(w),[]);keep(w);
 });
 await T('a member sees only the project they belong to and only people of their organisation',async()=>{
  store.clear();idb=new IDBFactory();store.set('drb.owner',ID.anna);w=await open();await login(w,'anna');assert.deepEqual(await pull(w),['pa']);
  await w.EV('presenceFetch(true)');assert.deepEqual(JSON.parse(w.EV('JSON.stringify(Object.keys(STATE.presence))')).filter(k=>![ID.anna,ID.tina,ID.tom].includes(k)),[]);assert.ok(w.EV('STATE.presence')[ID.anna]);
  const other=await w.EV(`FB.db.collection('projects/pb/recs').get().then(function(){return 'read'},function(e){return e.code})`);assert.equal(other,'permission-denied');
 });
 await T('signing out clears the project copy from the device',async()=>{
  w.localStorage.setItem('drb.prj.pa','{"name":"Alpha","note":"ALPHA-SECRET"}');w.localStorage.setItem('drb.prjs','{"pa":{}}');w.localStorage.setItem('drb14.theme','dark');
  await w.EV(`idbSet('state',{recs:{x:{note:'ALPHA-SECRET'}}})`);
  const has=async()=>(await idb.databases()).filter(x=>/^darbeel-v14/.test(x.name)).length;assert.ok(await has());
  w.EV('signOut()');await until(async()=>!(await has()),6000,'local database removed');
  const dump=JSON.stringify(Object.entries(w.localStorage));assert.ok(!dump.includes('ALPHA'),dump.slice(0,300));assert.equal(w.localStorage.getItem('drb14.theme'),'dark');
  await wait(900);keep(w);
 });
 await T('another account on the same device: the previous copy is cleared before anything is shown',async()=>{
  store.clear();idb=new IDBFactory();store.set('drb.owner',ID.anna);store.set('drb.prj.pa','{"name":"Alpha","note":"ALPHA-SECRET"}');
  w=await open();await w.EV(`idbSet('state',{recs:{x:{note:'ALPHA-SECRET'}}})`);login(w,'bob').catch(()=>{});
  await until(()=>w.localStorage.getItem('drb.owner')===ID.bob,8000,'new owner marked');
  assert.ok(!JSON.stringify(Object.entries(w.localStorage)).includes('ALPHA'));assert.equal((await idb.databases()).filter(x=>/^darbeel-v14/.test(x.name)).length,0);
  keep(w);w=await open();await login(w,'bob');assert.deepEqual(await pull(w),['pb']);keep(w);
 });
 await T('a member removed from a project loses the copy at the next connection',async()=>{
  store.clear();idb=new IDBFactory();store.set('drb.owner',ID.anna);store.set('drb.pid','pa');store.set('drb.prj.pa','{"id":"pa","name":"Alpha","note":"ALPHA-SECRET","types":{},"zones":[],"items":[]}');
  w=await open();assert.equal(w.EV('PV.PID'),'pa');await login(w,'anna');await pull(w);assert.ok(w.localStorage.getItem('drb.prj.pa'));
  await put('projects/pa',{name:'Alpha',team:['someone-else'],closed:'',_at:2});
  w.EV('prjPull(true)');await until(()=>!w.localStorage.getItem('drb.prj.pa'),8000,'copy removed');assert.ok(!JSON.stringify(Object.entries(w.localStorage)).includes('ALPHA'));keep(w);
 });
 await T('inside a project: a technician saves a visit, a colleague cannot change it, the engineer can, and it stays theirs',async()=>{
  await put('projects/pa',{name:'Alpha',team:[ID.anna,ID.tina,ID.tom],closed:'',tpl:'blank',types:{},zones:[],items:[],_at:4});
  const get=async()=>{const r=await adm(`${FS}/v1/projects/${P}/databases/(default)/documents/projects/pa/recs/v1`);return r.fields};
  const save=async(u,note)=>{store.clear();idb=new IDBFactory();store.set('drb.owner',ID[u]);store.set('drb.pid','pa');store.set('drb.prj.pa','{"id":"pa","name":"Alpha","types":{},"zones":[],"items":[]}');w=await open();const s=await login(w,u);assert.equal(s.ok,true);assert.equal(w.EV('PV.PID'),'pa');
   const v=await w.EV(`DB.col('recs').doc('v1').get().then(function(d){return JSON.stringify(d.exists?d.data():{id:'v1',review:'pending'})},function(e){return '{}'})`);
   const r=await w.EV(`FB.push([{kind:'recs',id:'v1',v:Object.assign(${v},{note:${JSON.stringify(note)}})}]).then(function(){return 'saved'},function(e){return e.code})`);return r};
  assert.equal(await save('tina','one'),'saved');let f=await get();assert.equal(f._own.stringValue,ID.tina);
  w.EV('try{FB.pullStatic2()}catch(e){}');await until(()=>w.EV("ROLES.c_field&&ROLES.c_field.base"),8000,'custom role known inside the project');keep(w);
  assert.equal(await save('tom','two'),'permission-denied');keep(w);
  assert.equal(await save('anna','three'),'saved');keep(w);f=await get();assert.equal(f._own.stringValue,ID.tina);assert.equal(f._by.stringValue,ID.anna);
  assert.equal(await save('tina','four'),'saved');f=await get();assert.equal(f.note.stringValue,'four');
  await put('projects/pa/settings/perms',{m:{recs:{c_field:{w:false}}}});
  assert.equal(await w.EV(`FB.push([{kind:'recs',id:'v1',v:{note:'five'}}]).then(function(){return 'saved'},function(e){return e.code})`),'permission-denied');keep(w);
 });
 await T('offline: a failed list neither wipes the device nor shows another customer',async()=>{
  await put('projects/pa',{name:'Alpha',team:[ID.anna],closed:'',tpl:'blank',types:{},zones:[],items:[],_at:3});
  store.clear();idb=new IDBFactory();store.set('drb.owner',ID.anna);store.set('drb.pid','pa');store.set('drb.prj.pa','{"id":"pa","name":"Alpha","types":{},"zones":[],"items":[]}');
  w=await open();await login(w,'anna');await w.EV('FB.db.disableNetwork()');await w.EV('prjPull(true)');assert.ok(w.localStorage.getItem('drb.prj.pa'));assert.deepEqual(JSON.parse(w.EV('JSON.stringify(Object.keys(prjsMap()))')),[]);
  await w.EV('FB.db.enableNetwork()');assert.deepEqual(await pull(w),['pa']);keep(w);
 });
 console.log('# tests '+n+'\n# pass '+(n-bad)+'\n# fail '+bad);if(errs.length)console.log('page errors:',[...new Set(errs)].slice(0,6));process.exit(bad?1:0);
})().catch(e=>{console.log('not ok setup',e);process.exit(1)});
