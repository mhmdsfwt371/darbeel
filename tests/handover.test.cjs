'use strict';
// Handover: the warranty's last day and the list of what is really there. Built demo, simulated browser.
// Run: node --test tests/handover.test.cjs
const {IDBFactory,IDBKeyRange}=require('fake-indexeddb'),{JSDOM,VirtualConsole}=require('jsdom'),fs=require('fs'),path=require('path'),{test}=require('node:test'),assert=require('node:assert/strict');
const W=path.resolve(process.env.APP||path.join(__dirname,'..')),wait=ms=>new Promise(r=>setTimeout(r,ms)),until=async(f,why)=>{for(let i=0;i<200;i++){try{if(await f())return}catch(e){}await wait(100)}throw Error('timed out: '+why)};
const html=fs.readFileSync(W+'/index.html','utf8').replace(/<script defer src="app-office\.js[^"]*"><\/script>/,()=>'<script>'+fs.readFileSync(W+'/app-office.js','utf8')+'</script>'),DICT=fs.readFileSync(W+'/i18n/'+fs.readdirSync(W+'/i18n')[0],'utf8');
test('handover',{timeout:110000},async t=>{
 const w=new JSDOM(html,{url:'http://127.0.0.1:5055/',runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:new VirtualConsole(),beforeParse(x){x.TextDecoder=TextDecoder;x.__DRB_DICT_SRC=DICT;x.indexedDB=new IDBFactory();x.IDBKeyRange=IDBKeyRange;x.matchMedia=()=>({matches:false,addListener(){},addEventListener(){}});x.scrollTo=()=>{};x.fetch=()=>Promise.reject(Error('offline'))}}).window;
 await until(()=>w.document.querySelectorAll('#login [data-as]').length>4,'entry');w.document.querySelector('#login [data-as]').click();await until(()=>w.eval('(STATE.sites||[]).length>0')&&!w.document.getElementById('lgGo'),'entered');
 const end=(day,m)=>new Date(+w.hoEnd({at:Date.parse(day+'T01:30:00+03:00'),warranty:m})+108e5).toISOString().slice(0,10);
 await t.test('warranty ends on the same day, months later',()=>{assert.equal(end('2026-12-26',12),'2027-12-26');assert.equal(end('2026-12-26',24),'2028-12-26');assert.equal(end('2026-08-31',6),'2027-02-28');assert.equal(end('2027-08-31',6),'2028-02-29');assert.equal(end('2026-01-01',1),'2026-02-01')});
 await t.test('the list says how many points really have it',()=>{const id=w.eval('STATE.sites.slice(0,2).map(function(x){return x.id})');w.eval('STATE.inss')[id[0]]={photos:['before','after'],parts:{},serials:{}};w.eval('STATE.inss')[id[1]]={photos:['before'],parts:{},serials:{}};const L=w.eval('STATE.sites.slice(0,2)');
  assert.match(w.hoMet(L,w.hoPhotos),/warn.*١|1/);assert.match(w.hoMet(L.slice(0,1),w.hoPhotos),/ok/);assert.doesNotMatch(w.hoMet([],w.hoPhotos),/ok/)});
 w.close();
});
