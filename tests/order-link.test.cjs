'use strict';
// An order that comes in the address Safwoot opens. Built demo, simulated browser, invented words.
// Run: node --test tests/order-link.test.cjs
const {IDBFactory,IDBKeyRange}=require('fake-indexeddb'),{JSDOM,VirtualConsole}=require('jsdom'),fs=require('fs'),path=require('path'),{test}=require('node:test'),assert=require('node:assert/strict');
const W=path.resolve(process.env.APP||path.join(__dirname,'..')),wait=ms=>new Promise(r=>setTimeout(r,ms)),until=async(f,why)=>{for(let i=0;i<200;i++){try{if(await f())return}catch(e){}await wait(100)}throw Error('timed out: '+why)};
const html=fs.readFileSync(W+'/index.html','utf8').replace(/<script defer src="app-office\.js[^"]*"><\/script>/,()=>'<script>'+fs.readFileSync(W+'/app-office.js','utf8')+'</script>'),DICT=fs.readFileSync(W+'/i18n/'+fs.readdirSync(W+'/i18n')[0],'utf8');
const ORDER={schema:'safwoot-order/1',ref:'GS-000001',for:'darbeel',request:'طلب وهمي <img src=x onerror=alert(1)> للتجربة',service:'iot',model:'RaaS'},code=o=>'#order='+Buffer.from(typeof o==='string'?o:JSON.stringify(o)).toString('base64url');
const open=(hash,role)=>{const w=new JSDOM(html,{url:'http://127.0.0.1:5055/'+hash,runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:new VirtualConsole(),beforeParse(x){x.TextDecoder=TextDecoder;x.__DRB_DICT_SRC=DICT;x.indexedDB=new IDBFactory();x.IDBKeyRange=IDBKeyRange;x.matchMedia=()=>({matches:false,addListener(){},addEventListener(){}});x.scrollTo=()=>{};x.fetch=()=>Promise.reject(Error('offline'))}}).window;return w};
const enter=async(w,i)=>{await until(()=>w.document.querySelectorAll('#login [data-as]').length>4,'entry');w.document.querySelectorAll('#login [data-as]')[i].click();await until(()=>w.eval('(STATE.sites||[]).length>0')&&!w.document.getElementById('lgGo'),'entered')};
test('an order in the address',{timeout:110000},async t=>{
 await t.test('waits for someone to enter, leaves the address clean, opens the form with the words as text, and makes nothing',async()=>{
  const w=open(code(ORDER));await until(()=>w.document.getElementById('lgGo'),'login');assert.equal(w.location.hash,'');assert.equal(w.eval('PV.NP')||null,null);await enter(w,0);
  await until(()=>w.document.querySelector('[data-nptpl="blank"]'),'form');w.document.querySelector('[data-nptpl="blank"]').click();assert.equal(w.document.getElementById('np_name').value,'طلب GS-000001');assert.ok(w.document.body.textContent.includes(ORDER.request));assert.equal(w.document.querySelector('img[src=x]'),null);
  assert.equal(w.eval("Object.keys(prjsMap()).filter(function(k){return prjsMap()[k].order}).length"),0);assert.equal(w.sessionStorage.getItem('drb.ordlink'),null);w.close()});
 await t.test('a field worker gets no form',async()=>{const w=open(code(ORDER));await enter(w,3);await until(()=>w.sessionStorage.getItem('drb.ordlink')===null,'taken');await wait(800);assert.equal(w.document.querySelector('[data-nptpl]'),null);w.close()});
 await t.test('anything else opens nothing',async()=>{const w=open(code({...ORDER,for:'sales-radar'}));await enter(w,0);await until(()=>w.sessionStorage.getItem('drb.ordlink')===null,'taken');await wait(800);assert.equal(w.document.querySelector('[data-nptpl]'),null);
  for(const h of ['','#order=','#order=<script>','#x='+'a'.repeat(30),'#order='+'a'.repeat(12001)])assert.equal(w.ordLinkRead(h),'',h.slice(0,20));assert.equal(w.ordLinkRead('#order='+'_'.repeat(24)),'{}');w.close()});
});
