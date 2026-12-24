'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const projectFile=path.join(__dirname,'../src/04-office/04-tasks-office-38-projects.js');
const authFile=path.join(__dirname,'../src/05-map/05-lifecycle-map-09-role-switch-login-install.js');
const src=fs.readFileSync(projectFile,'utf8');
const core=src.slice(0,src.indexOf('/* Which project this is, always in sight. */'));
const authSource=fs.readFileSync(authFile,'utf8');
const signOut=authSource.slice(authSource.indexOf('function signOut(){'),authSource.indexOf('var INSTALL_EVT'));
const plain=x=>JSON.parse(JSON.stringify(x));
const currentUser=(uid,admin=false,error=false)=>({uid,getIdTokenResult:()=>error?Promise.reject(Error('token unavailable')):Promise.resolve({claims:{project_admin:admin}})});
function harness({cloud=true,uid='uid-A',admin=false,role='tech',localSdk=false}={}){
 const rows=[{id:'a',team:['uid-A'],name:'A',_at:1},{id:'b',team:['uid-B'],name:'B',_at:1},
 {id:'empty',team:[],name:'Empty'},{id:'name-only',team:['same-name'],name:'Name only'},
 {id:'main',team:['uid-A'],name:'Legacy main'}];
 const calls=[],writes=[],reads=[],errors=[],removed=[],listNode={textContent:'initial stale list'};
 const state={meta:{uid,online:true,name:'same-name'}};
 const FB={ready:true,db:{},auth:{currentUser:uid?currentUser(uid,admin):null,signOut(){this.currentUser=null;return Promise.resolve()}}};
 let queue=[],flushes=0,closed=0,revoked=0,wiped=0;
 const makeQuery=filters=>({where(...args){return makeQuery([...filters,args])},get(opts){calls.push({filters,opts});const result=()=>({forEach(fn){rows.forEach(x=>fn({id:x.id,data:()=>({...x})}))}});const next=queue.shift();return next?next():Promise.resolve(result())}});
 const localCached={previous:{id:'previous',name:'previous',team:[]}};
 const ctx={PV:{FB_CFG:{apiKey:cloud?'synthetic-configured':''},PRJ:{id:'previous',name:'previous',team:['uid-B'],_at:99},PID:'previous'},
   STATE:state,FB,DB:{col(n){assert.equal(n,'projects');return makeQuery([])}},window:{firebase:{local:localSdk}},
   document:{getElementById:()=>listNode},ROLE:role,rankOf:r=>r==='engineer'?90:r==='admin'?100:30,
   lsGet:k=>{reads.push(k);return JSON.stringify(localCached)},lsSet:(k,v)=>writes.push([k,v]),
   softErr:(...a)=>errors.push(a),prjTouch(){},render(){},prjChip(){},prjSheet(){},prjGen:()=>false,
   prjClose(){closed++},toast(){},t:x=>x,logEvent(){},liveStop(){},setTimeout(){},
   CORE:{pending:()=>0,flush(){flushes++}},LSP:{removeItem(k){removed.push(k)}},LS_ERR:null,
   prjRevoked(){revoked++},prjWipeLocal(){wiped++;return Promise.resolve(true)},
   PHOTO_Q:[],LDB:{flush(){}},localStorage:{setItem(){}},location:{reload(){}},nm:x=>String(x),confirm:()=>true,
   Promise,Object,Array,Date,JSON,Math,console};
 vm.createContext(ctx);vm.runInContext(core,ctx,{filename:'actual-candidate-project-prefix.js'});vm.runInContext(signOut,ctx,{filename:'actual-candidate-signOut.js'});
 return {ctx,rows,calls,writes,reads,errors,removed,listNode,queue,change(uid,admin=false){state.meta.uid=uid;FB.auth.currentUser=uid?currentUser(uid,admin):null},get flushes(){return flushes},get closed(){return closed},get revoked(){return revoked},get wiped(){return wiped}};
}
const ids=h=>plain(h.ctx.prjAll()).map(x=>x.id).sort();
test('member listing uses actual UID-constrained server query; wrong tenant/name/empty/main excluded',async()=>{
 const h=harness({role:'engineer'});await h.ctx.prjPull(true);
 assert.deepEqual(plain(h.calls),[{filters:[['team','array-contains','uid-A']],opts:{source:'server'}}]);
 assert.deepEqual(ids(h),['a']);assert.deepEqual(h.reads,[]);assert.deepEqual(h.writes,[]);
});
test('trusted server claim may use server-only unfiltered listing; role name alone never elevates',async()=>{
 const active=harness({admin:true,role:'tech'});await active.ctx.prjPull(true);
 assert.equal(active.calls[0].filters.length,0);assert.equal(active.calls[0].opts.source,'server');
 assert.deepEqual(ids(active),['a','b','empty','name-only']);
 const roleOnly=harness({role:'admin'});await roleOnly.ctx.prjPull(true);
 assert.deepEqual(plain(roleOnly.calls[0].filters),[['team','array-contains','uid-A']]);assert.deepEqual(ids(roleOnly),['a']);
});
test('token retrieval error falls back only to UID membership',async()=>{
 const h=harness({role:'admin'});h.ctx.FB.auth.currentUser=currentUser('uid-A',true,true);
 await h.ctx.prjPull(true);assert.deepEqual(plain(h.calls[0].filters),[['team','array-contains','uid-A']]);assert.deepEqual(ids(h),['a']);
});
test('no auth or mismatched editable state performs no query and no legacy cache access',async()=>{
 const h=harness({uid:''});await h.ctx.prjPull(true);assert.deepEqual(h.calls,[]);assert.deepEqual(ids(h),[]);
 h.ctx.STATE.meta.uid='uid-A';await h.ctx.prjPull(true);assert.deepEqual(h.calls,[]);assert.deepEqual(h.reads,[]);
});
test('identity change immediately invalidates list, no active-profile fallback or old result race',async()=>{
 const h=harness();let resolve;
 h.queue.push(()=>new Promise(r=>{resolve=r}));
 const pending=h.ctx.prjPull(true);
 while(!resolve)await new Promise(r=>setImmediate(r));
 h.change('uid-B');assert.deepEqual(ids(h),[]);
 await h.ctx.prjPull(true);assert.deepEqual(ids(h),['b']);
 resolve({forEach(fn){fn({id:'a',data:()=>({id:'a',team:['uid-A']})})}});
 await pending;assert.deepEqual(ids(h),['b']);
});
test('actual signOut hook clears memory/list metadata and ignores in-flight project response without deleting project data',async()=>{
 const h=harness();await h.ctx.prjPull(true);assert.deepEqual(ids(h),['a']);
 let resolve;h.queue.push(()=>new Promise(r=>{resolve=r}));const p=h.ctx.prjPull(true);
 while(!resolve)await new Promise(r=>setImmediate(r));
 h.ctx.signOut();assert.deepEqual(ids(h),[]);assert.equal(h.listNode.textContent,'');assert.deepEqual(h.removed,['drb14.session']);
 resolve({forEach(fn){fn({id:'a',data:()=>({id:'a',team:['uid-A']})})}});await p;assert.deepEqual(ids(h),[]);
});
test('server-only query error clears prior listing, never loads legacy persistent index',async()=>{
 const h=harness();await h.ctx.prjPull(true);assert.deepEqual(ids(h),['a']);
 h.queue.push(()=>Promise.reject(Error('synthetic offline/revoked')));await h.ctx.prjPull(true);
 assert.deepEqual(ids(h),[]);assert.equal(h.errors.length,1);assert.deepEqual(h.reads,[]);
});
test('cloud configuration rejects local SDK fallback and cannot list fake local data',async()=>{
 const h=harness({localSdk:true});await h.ctx.prjPull(true);assert.deepEqual(h.calls,[]);assert.deepEqual(ids(h),[]);assert.deepEqual(h.reads,[]);
});
test('standalone local demo previous index behavior preserved; no cloud-security claims for it',async()=>{
 const h=harness({cloud:false,localSdk:true});assert.deepEqual(ids(h),['previous']);assert.deepEqual(h.reads,['drb.prjs']);
 await h.ctx.prjPull(true);assert.deepEqual(plain(h.calls[0].filters),[]);assert.ok(h.writes.length);
});
test('project index mutation cloud never persists shared drb.prjs',()=>{
 const h=harness();h.ctx.prjsMap().a={id:'a',team:['uid-A']};h.ctx.prjRememberIndex();assert.deepEqual(h.writes,[]);
});
test('unauthorized project switch does not flush or route a stale scope',()=>{
 const h=harness();h.ctx.prjsMap().b={id:'b',team:['uid-B']};h.ctx.prjSwitch('b');assert.equal(h.flushes,0);
});
test('finance and atomic creation untouched by this listing-only patch',()=>{
 assert.match(src,/function prjCreate\(P, sites\)/);assert.match(src,/return b\.commit\(\)/);
 assert.match(src,/function prjSave\(patch, say\)/);assert.match(src,/CORE\.set\('projects', PV\.PID, doc\)/);
 // Their behavior is not verified by the mocked listing tests.
});
