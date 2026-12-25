'use strict';
// An order file opens as a project and gives its result back under the same number. Built demo, simulated browser, invented sites.
// Run: node --test tests/order-files.test.cjs
const {IDBFactory,IDBKeyRange}=require('fake-indexeddb'),{JSDOM,VirtualConsole}=require('jsdom'),fs=require('fs'),path=require('path'),{test}=require('node:test'),assert=require('node:assert/strict');
const W=path.resolve(process.env.APP||path.join(__dirname,'..')),wait=ms=>new Promise(r=>setTimeout(r,ms)),until=async(f,why)=>{for(let i=0;i<200;i++){try{if(await f())return}catch(e){}await wait(100)}throw Error('timed out: '+why)};
const html=fs.readFileSync(W+'/index.html','utf8').replace(/<script defer src="app-office\.js[^"]*"><\/script>/,()=>'<script>'+fs.readFileSync(W+'/app-office.js','utf8')+'</script>');
const ORDER=process.env.ORDER?JSON.parse(fs.readFileSync(process.env.ORDER,'utf8')):{schema:'safwoot-order/1',ref:'GS-000001',for:'darbeel',request:'طلب وهمي <b>للتجربة</b>',service:'iot',model:'RaaS'};
test('order files',{timeout:110000},async t=>{
 const olds=[];let w,go='';const idb=new IDBFactory(),store=new Map();
 const start=async()=>{w=new JSDOM(html,{url:'http://127.0.0.1:5055/',runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:new VirtualConsole(),beforeParse(x){x.__DRB_DICT_SRC=fs.readFileSync(W+'/i18n/'+fs.readdirSync(W+'/i18n')[0],'utf8');x.indexedDB=idb;x.IDBKeyRange=IDBKeyRange;x.matchMedia=()=>({matches:false,addListener(){},addEventListener(){}});x.scrollTo=()=>{};store.forEach((v,k)=>x.localStorage.setItem(k,v))}}).window;
  await until(()=>w.document.querySelector('#lgRoles button,.lg-roles button')||w.eval('ROLE!=="tech"'),'entry');const b=w.document.querySelector('#lgRoles button,.lg-roles button');if(b)b.click();await until(()=>w.eval('ROLE==="admin"&&(STATE.sites||[]).length>0'),'loaded');w.__go=p=>{go=p};w.eval('PV.PRJ_GO=function(p){__go(p)}')};
 const reload=async()=>{await wait(800);for(let i=0;i<w.localStorage.length;i++){const k=w.localStorage.key(i);store.set(k,w.localStorage.getItem(k))}olds.push(w);await start()};
 await start();
 const J=s=>JSON.parse(w.eval('JSON.stringify('+s+')')),count=()=>J('Object.keys(prjsMap()).length'),open=o=>w.ordOpen(typeof o==='string'?o:JSON.stringify(o)),q=s=>w.document.querySelector(s);
 await w.eval('prjPull(true)');await until(()=>count()>1,'projects listed');const n0=count();
 await t.test('wrong files are refused and open nothing',()=>{
  const d=x=>({...ORDER,...x});for(const o of ['x','[]','null','5',d({schema:'z'}),d({ref:'1'}),d({ref:'../../GS-000001'}),d({ref:7}),d({for:'sales-radar'}),d({request:null}),d({request:'x'.repeat(4001)})])assert.equal(open(o),false,JSON.stringify(o).slice(0,80));assert.equal(w.eval('PV.NP'),null);});
 await t.test('the project list shows the button',()=>{w.prjSheet();assert.ok(q('[data-ordfile]'));});
 await t.test('a good order opens the form with its words as text, and makes nothing by itself',()=>{assert.equal(open(ORDER),true);assert.ok(w.document.body.textContent.includes(ORDER.request));assert.equal(count(),n0);});
 await t.test('creating it keeps the number',async()=>{
  q('[data-nptpl="blank"]').click();assert.equal(q('#np_name').value,'طلب '+ORDER.ref);const e=q('[data-npn]');e.value='3';q('[data-prj="make"]').click();
  await until(()=>go,'switch');await reload();
  await until(()=>J('PV.PRJ').order===ORDER.ref&&J('(STATE.sites||[]).length')>0,'project open');assert.equal(count(),n0+1);});
 await t.test('the same order twice is one project',()=>{assert.equal(open(ORDER),false);assert.equal(count(),n0+1);});
 await t.test('the result carries the number, and is done only when every point is handed over',()=>{
  let r=J('ordResult()');assert.deepEqual([r.schema,r.ref,r.for,r.status,r.demo],['safwoot-result/1',ORDER.ref,'darbeel','needs_info',true]);
  w.eval("STATE.sites.forEach(function(s){STATE.recs[s.id]={id:s.id,by:'x',at:Date.now(),access:'تم الوصول',q:{},review:'approved'};STATE.inss[s.id]={id:s.id,status:'مُركّب',by:'x',at:Date.now(),approved:true,hand:{no:'HO-1',at:Date.now()}}})");
  r=J('ordResult()');assert.equal(r.status,'done');assert.match(r.summary,/^بيانات تجريبية/);if(process.env.RESULT)fs.writeFileSync(process.env.RESULT,JSON.stringify(r));
  w.prjSheet();assert.ok(q('[data-prj="ordres"]'));});
 await t.test('another project has no result to give, and a copy does not inherit the number',()=>{assert.equal(w.eval('prjReuse().order'),undefined);w.eval("delete PV.PRJ.order");assert.equal(w.ordResult(),null);});
 await t.test('a field worker can open no order',()=>{w.eval("ROLE='tech'");assert.equal(open({...ORDER,ref:'GS-000009'}),false);assert.equal(w.ordButtons(),'');});
 await wait(3000);olds.concat(w).forEach(x=>x.close());
});
