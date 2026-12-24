// Runs the real sw.js of two builds against an in-memory browser: old visitor -> new build -> rollback. User storage is outside the caches.
const vm=require('vm'),fs=require('fs'),path=require('path'),assert=require('assert/strict'),{test}=require('node:test');
const [OLD,NEW]=[process.env.OLD,process.env.NEW];const O='https://x.test/site/';let live=OLD,online=true;
const caches=(()=>{const m=new Map();const key=(r,ig)=>{const u=new URL(typeof r==='string'?r:r.url,O);if(ig)u.search='';return u.href};const mk=n=>{const s=m.get(n)||m.set(n,new Map()).get(n);return{match:async(r,o={})=>{for(const[k,v]of s)if(key(k,o.ignoreSearch)===key(r,o.ignoreSearch))return v.clone()},put:async(r,v)=>{s.set(key(r),v)},add:async r=>{const v=await net(r);if(!v.ok)throw Error('404');s.set(key(r),v)},keys:async()=>[...s.keys()].map(url=>({url})),delete:async r=>s.delete(key(r))}};
return{open:async n=>mk(n),keys:async()=>[...m.keys()],delete:async n=>m.delete(n),match:async(r,o)=>{for(const n of m.keys()){const h=await mk(n).match(r,o);if(h)return h}}}})();
const net=async r=>{if(!online)throw TypeError('offline');const u=new URL(typeof r==='string'?r:r.url,O);let f=u.pathname.replace('/site/','')||'index.html';const p=path.join(live,f);return fs.existsSync(p)?new Response(fs.readFileSync(p),{status:200}):new Response('',{status:404})};
class Rq{constructor(u){this.url=new URL(u,O).href;this.method='GET';this.mode='cors'}}
const load=dir=>{const L={};const self={addEventListener:(t,f)=>L[t]=f,skipWaiting:async()=>{},clients:{claim:async()=>{}},registration:{scope:O}};vm.runInNewContext(fs.readFileSync(dir+'/sw.js','utf8'),{self,caches,fetch:net,Request:Rq,Response,URL,Promise,setTimeout,clearTimeout,console});
 const fire=async t=>{let p;L[t]({waitUntil:x=>p=x});await p};return{install:()=>fire('install'),activate:()=>fire('activate'),get:async(u,nav)=>{const q=new Rq(u);if(nav)q.mode='navigate';let p;L.fetch({request:q,respondWith:x=>p=x});return (await(p||net(q))).text()}}};
const R=(d,f)=>fs.readFileSync(d+'/'+f,'utf8'),ref=d=>R(d,'index.html').match(/app-office\.js\?v=[^"]*/)[0];
const visit=async sw=>{const i=await sw.get('./',true),j=await sw.get('./'+i.match(/app-office\.js\?v=[^"]*/)[0]);return[i,j]};
test('update, matching pair, offline, rollback',async()=>{
 let a=load(OLD);await a.install();await a.activate();assert.equal((await visit(a))[0],R(OLD,'index.html'));
 live=NEW;assert.notEqual(R(OLD,'sw.js'),R(NEW,'sw.js'));
 assert.equal((await visit(a))[0],R(OLD,'index.html'),'until the new worker is ready the old pair is served');
 let b=load(NEW);await b.install();await b.activate();let[i,j]=await visit(b);assert.equal(i,R(NEW,'index.html'));assert.equal(j,R(NEW,'app-office.js'));
 online=false;[i,j]=await visit(b);assert.equal(i,R(NEW,'index.html'));assert.equal(j,R(NEW,'app-office.js'));online=true;
 assert.equal((await caches.keys()).filter(k=>/^darbeel-v/.test(k)).length,1);
 live=OLD;let c=load(OLD);await c.install();await c.activate();[i,j]=await visit(c);assert.equal(i,R(OLD,'index.html'));assert.equal(j,R(OLD,'app-office.js'));
});
