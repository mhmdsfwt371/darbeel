'use strict';
// Money and registers in the real built demo (index.html + app-office.js, simulated browser, invented figures).
// Run: node --test tests/finance.test.cjs     Another copy: APP=<folder> node --test tests/finance.test.cjs
const {IDBFactory,IDBKeyRange}=require('fake-indexeddb'),{JSDOM,VirtualConsole}=require('jsdom'),fs=require('fs'),path=require('path'),{test}=require('node:test'),assert=require('node:assert/strict');
const W=path.resolve(process.env.APP||path.join(__dirname,'..')),wait=ms=>new Promise(r=>setTimeout(r,ms));
const until=async(f,why)=>{for(let i=0;i<200;i++){try{const v=await f();if(v)return v}catch(e){}await wait(100)}throw Error('timed out: '+why)};
const html=fs.readFileSync(W+'/index.html','utf8').replace(/<script defer src="app-office\.js[^"]*"><\/script>/,()=>'<script>'+fs.readFileSync(W+'/app-office.js','utf8')+'</script>');
const DICT=fs.readFileSync(W+'/i18n/'+fs.readdirSync(W+'/i18n')[0],'utf8');
const idb=new IDBFactory(),store=new Map();let w;
const J=s=>JSON.parse(w.eval('JSON.stringify('+s+')'));
async function open(){
 const vc=new VirtualConsole();
 w=new JSDOM(html,{url:'http://127.0.0.1:5055/',runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:vc,beforeParse(x){x.__DRB_DICT_SRC=DICT;x.indexedDB=idb;x.IDBKeyRange=IDBKeyRange;x.matchMedia=()=>({matches:false,addListener(){},addEventListener(){}});x.scrollTo=()=>{};x.confirm=()=>true;x.prompt=()=>'test';for(const[k,v]of store)x.localStorage.setItem(k,v)}}).window;
 await until(()=>w.document.querySelector('#lgRoles button,.lg-roles button')||w.eval('ROLE!=="tech"'),'demo entry');
 const b=w.document.querySelector('#lgRoles button,.lg-roles button');if(b)b.click();
 await until(()=>w.eval('ROLE==="admin"&&IPCS.length>0&&CHANGES.length>0&&NCRS.length>0&&HSE.incidents.length>0'),'registers loaded');
}
async function reopen(){await wait(1500);for(let i=0;i<w.localStorage.length;i++){const k=w.localStorage.key(i);store.set(k,w.localStorage.getItem(k))}w.close();await open()}
const docs=k=>w.eval(`DB.col('${k}').get().then(function(s){var o={};s.forEach(function(d){o[d.id]=d.data()});return JSON.stringify(o)})`).then(JSON.parse);
const page=tab=>w.eval(`(function(){var c=tabCur;tabCur=function(p){return p==='ipc'?'${tab}':c(p)};try{return PAGE.ipc.body()}finally{tabCur=c}})()`);
const num=x=>Number(x.replace(/[٠-٩]/g,c=>c.charCodeAt(0)-0x660).replace(/[^\d-]/g,''));
const stat=(h,label)=>{const d=new JSDOM(h).window.document,e=[...d.querySelectorAll('.stat')].find(x=>[...x.children].some(c=>c.textContent.trim()===label));assert.ok(e,'no figure named '+label);const v=[...e.children].find(c=>c.textContent.trim()!==label&&/[\d٠-٩]/.test(c.textContent));assert.ok(v,label+' has no value');return num(v.textContent)};
const sum=(L,f)=>L.reduce((a,x)=>a+f(x),0);

test('money and registers',{timeout:110000},async t=>{
 await open();
 await t.test('approved, pending and remaining add up, on both money pages',()=>{
  const B=Object.values(J('STATE.buys')),ok=sum(B.filter(b=>b.st==='معتمد'),b=>+b.amt),pend=sum(B.filter(b=>b.st!=='معتمد'),b=>+b.amt),cap=J("cfgGet('budCap')");
  assert.ok(B.length>5&&pend>0,'the demo needs pending purchases for this check');
  const p=page('buys');assert.equal(stat(p,'إجمالي المنصرف'),ok);assert.equal(stat(p,'بانتظار الاعتماد'),pend);assert.equal(stat(p,'المتبقي'),cap-ok);
  assert.equal(stat(page('budget'),'بانتظار الاعتماد'),pend);
 });
 await t.test('a purchase above the limit waits; at the limit it is approved; zero is refused',()=>{
  w.eval("cfgSet('budApp',null,5000)");
  const add=amt=>{const n=J('Object.keys(STATE.buys)');w.eval(`(function(){var h=document.createElement('div');h.id='fx';h.innerHTML='<input id="byItem" value="قطعة اختبار"><select id="byCat"><option>'+catList()[0]+'</option></select><select id="bySup"><option>'+supList()[0]+'</option></select><input id="byAmt" value="${amt}"><input id="byZone" value="—"><input id="byTrial" value="">';document.body.prepend(h);try{buyAdd()}finally{var x=document.getElementById('fx');if(x)x.remove()}})()`);const k=J('Object.keys(STATE.buys)').filter(x=>!n.includes(x));return k.length?J(`STATE.buys['${k[0]}']`):null};
  assert.equal(add(5000).st,'معتمد');assert.equal(add(5001).st,'بانتظار الاعتماد');assert.equal(add(0),null);assert.equal(add(-5),null);
 });
 await t.test('earned value follows its definitions',()=>{
  const v=J('evm()');assert.ok(v&&v.BAC>0);assert.equal(v.SV,v.EV-v.PV);assert.equal(v.CV,v.EV-v.AC);assert.equal(v.VAC,v.BAC-v.EAC);assert.equal(v.ETC,Math.max(0,v.EAC-v.AC));if(v.AC)assert.equal(v.EAC,Math.round(v.BAC/(v.EV/v.AC)));if(v.PV)assert.ok(Math.abs(v.SPI-v.EV/v.PV)<0.006);
 });
 await t.test('approving a certificate changes that certificate and no other',async()=>{
  const before=await docs('ipc'),i=J("IPCS.findIndex(function(x){return x.st==='مقدَّم'})"),per=J(`IPCS[${i}].period`);
  w.eval(`ipcStep(${i},'معتمد')`);await wait(2500);const after=await docs('ipc');
  assert.deepEqual(Object.keys(after).sort(),Object.keys(before).sort(),'no new document');
  const changed=Object.keys(after).filter(k=>after[k].st!==before[k].st||after[k].amt!==before[k].amt||after[k].period!==before[k].period);
  assert.equal(changed.length,1);assert.equal(before[changed[0]].period,per);assert.equal(after[changed[0]].st,'معتمد');
 });
 await t.test('a cancelled certificate leaves every total',async()=>{
  w.eval(`IPCS.unshift(typeof recNew==='function'?recNew('IPC-',IPCS,{period:'ملغاة',amt:777000,retPct:10,st:'ملغى',at:Date.now()}):{period:'ملغاة',amt:777000,retPct:10,st:'ملغى',at:Date.now()})`);
  const L=J('IPCS').filter(x=>x.st!=='ملغى'),p=page('ipc');assert.equal(stat(p,'لم يُصرف بعد'),sum(L.filter(x=>x.st!=='مصروف'),x=>x.amt));assert.equal(stat(p,'قُدّم في مستخلصات'),sum(L,x=>x.amt));w.eval('IPCS.shift()');
 });
 await t.test('a role without money rights can neither submit, approve nor pay',()=>{
  const n=J('IPCS.length'),st=J('IPCS.map(function(x){return x.st})');
  w.eval(`(function(){var r=ROLE;ROLE='tech';var h=document.createElement('div');h.id='fx';h.innerHTML='<input id="ipcPer" value="x"><input id="ipcAmt" value="9"><input id="ipcRet" value="5">';document.body.prepend(h);try{ipcAdd();IPCS.forEach(function(x,i){ipcStep(i,'مصروف')})}finally{ROLE=r;var x=document.getElementById('fx');if(x)x.remove()}})()`);
  assert.equal(J('IPCS.length'),n);assert.deepEqual(J('IPCS.map(function(x){return x.st})'),st);
 });
 await t.test('retention above 20% is refused, and paying before approval is refused',()=>{
  const n=J('IPCS.length');const add=ret=>w.eval(`(function(){var h=document.createElement('div');h.id='fx';h.innerHTML='<input id="ipcPer" value="ف"><input id="ipcAmt" value="1000"><input id="ipcRet" value="${ret}">';document.body.prepend(h);try{ipcAdd()}finally{var x=document.getElementById('fx');if(x)x.remove()}})()`);
  add(150);assert.equal(J('IPCS.length'),n);add(5);assert.equal(J('IPCS.length'),n+1);
  w.eval("FB.FEEDS.ipc.apply({size:0,forEach:function(){}},true)");assert.deepEqual(J('IPCS.map(function(x){return x.period})'),['ف'],'a certificate waiting to upload stays in the list');w.eval("CORE.saveSoon()");
  const i=J("IPCS.findIndex(function(x){return x.period==='ف'})");w.eval(`ipcStep(${i},'مصروف')`);assert.equal(J(`IPCS[${i}].st`),'مقدَّم');
 });
 await t.test('deciding a change or closing a non-conformity touches only that record, also after reopening',async()=>{
  await reopen();
  for(const[k,list,open_,act]of[['changes','CHANGES','مقدَّم',i=>`chgDecide(${i},0)`],['ncr','NCRS','مفتوح',i=>`ncrClose(${i})`]]){
   const b=await docs(k),i=J(`${list}.findIndex(function(x){return x.st==='${open_}'})`);assert.ok(i>=0,k);const at=J(`${list}[${i}].at`);w.eval(act(i));await wait(2500);const a=await docs(k);
   assert.deepEqual(Object.keys(a).sort(),Object.keys(b).sort(),k+': no new document');const ch=Object.keys(a).filter(x=>a[x].st!==b[x].st||a[x].at!==b[x].at);assert.equal(ch.length,1,k);assert.equal(b[ch[0]].at,at,k);
  }
 });
 await t.test('the certificate added before reopening is still there, with its own number',()=>{
  const L=J('IPCS').filter(x=>x.period==='ف');assert.equal(L.length,1);assert.equal(new Set(J('IPCS.map(function(x){return x.no})')).size,J('IPCS.length'));
 });
 w.close();
});
