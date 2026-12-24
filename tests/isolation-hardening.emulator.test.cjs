'use strict';
/* Real Firestore emulator, fictional data only. Covers owner access, organisations, the general settings rule,
 * finance, append-only logs, closed projects and one-batch project creation. */
const {test,before,after,beforeEach}=require('node:test');
const fs=require('node:fs'),path=require('node:path');
if(!['127.0.0.1:8080','localhost:8080'].includes(process.env.FIRESTORE_EMULATOR_HOST))throw Error('Loopback demo emulator required; refusing external/cloud endpoint.');
const {initializeTestEnvironment,assertFails,assertSucceeds}=require('@firebase/rules-unit-testing');
const {doc,collection,getDoc,getDocs,setDoc,updateDoc,deleteDoc,query,where,writeBatch}=require('firebase/firestore');
let env;
const d=(db,...p)=>doc(db,...p);
const as=(uid,claims={})=>env.authenticatedContext(uid,{email:uid+'@example.invalid',...claims}).firestore();
const owner=()=>as('owner',{project_admin:true});
before(async()=>{env=await initializeTestEnvironment({projectId:'demo-darbeel-release-gate',firestore:{host:'127.0.0.1',port:8080,rules:fs.readFileSync(path.resolve(__dirname,'../firestore.rules'),'utf8')}})});
after(async()=>{if(env)await env.cleanup()});
beforeEach(async()=>{await env.clearFirestore();await env.withSecurityRulesDisabled(async ctx=>{
 const db=ctx.firestore();
 const U=[['owner','admin','main'],['main-eng','engineer','main'],['main-tech','tech','main'],['a-eng','engineer','org-a'],['a-tech','tech','org-a'],['a-buyer','buyer','org-a'],['a-exec','exec','org-a'],['a-view','viewer','org-a'],['b-eng','engineer','org-b'],['b-tech','tech','org-b'],['no-org','engineer',null]];
 for(const [uid,role,org] of U){await setDoc(d(db,'users',uid),{name:uid,role,active:true,...(org?{org}:{})});await setDoc(d(db,'presence',uid),{uid,name:uid,...(org?{org}:{})});}
 const A=['a-eng','a-tech','a-buyer','a-exec','a-view'];
 await setDoc(d(db,'projects','pa'),{team:A,closed:'',title:'A'});
 await setDoc(d(db,'projects','pclosed'),{team:A,closed:'2026-12-01',title:'Closed'});
 await setDoc(d(db,'projects','pb'),{team:['b-eng','b-tech'],closed:'',title:'B'});
 for(const p of ['pa','pclosed','pb'])for(const c of ['recs','purchases','ipc','accounts','bonus','events','hbev','settings','sites'])await setDoc(d(db,'projects',p,c,'x'),{v:1});
 for(const c of ['sites','inss','tasks','photos','purchases','events','msgs','inventory','teams'])await setDoc(d(db,c,'x'),{v:1});
 for(const s of ['bridge','contacts','cotel','roles','perms','general','cost','tafappr'])await setDoc(d(db,'settings',s),s==='roles'?{r:{}}:s==='perms'?{m:{}}:{v:1});
})});
const each=async(list,fn)=>{for(const x of list)await fn(x)};

test('the old owner email opens nothing, verified or not',async()=>{
 for(const email_verified of [false,true]){
  const db=as('impostor',{email:'admin@darbeel.local',email_verified});
  await assertFails(getDoc(d(db,'projects','pa')));
  await assertFails(getDoc(d(db,'sites','x')));
  await assertFails(setDoc(d(db,'users','impostor'),{role:'admin',active:true}));
  await assertFails(updateDoc(d(db,'users','a-tech'),{role:'admin'}));
 }
 const t=as('a-tech',{email:'admin@darbeel.local',email_verified:true});
 await assertFails(getDoc(d(t,'projects','pb')));
});
test('a claim that is not exactly true gives no owner access',async()=>{
 await each(['true',1,false],async v=>{await assertFails(getDoc(d(as('b-eng',{project_admin:v}),'projects','pa')))});
 await assertFails(getDoc(d(as('ghost',{project_admin:true}),'projects','pa')));
});
test('owner claim reaches every project',async()=>{
 await assertSucceeds(getDoc(d(owner(),'projects','pa')));await assertSucceeds(getDocs(collection(owner(),'projects')));
});
test('a customer cannot reach the first project top-level records, whatever the role',async()=>{
 for(const u of ['a-eng','b-tech','no-org'])for(const c of ['sites','inss','tasks','photos','purchases','events','msgs','inventory','teams']){
  await assertFails(getDoc(d(as(u),c,'x')));await assertFails(setDoc(d(as(u),c,'new'),{v:2}));
 }
});
test('a member of the first project still works there',async()=>{
 await assertSucceeds(getDoc(d(as('main-tech'),'sites','x')));
 await assertSucceeds(setDoc(d(as('main-tech'),'tasks','n'),{v:1}));
 await assertFails(getDoc(d(as('main-tech'),'purchases','x')));
 await assertSucceeds(getDoc(d(as('main-eng'),'purchases','x')));
 await assertFails(getDoc(d(as('main-eng'),'projects','pa')));
});
test('people of one organisation cannot see the people of another',async()=>{
 const a=as('a-eng');
 for(const c of ['users','presence']){
  await assertSucceeds(getDoc(d(a,c,'a-tech')));await assertFails(getDoc(d(a,c,'b-tech')));await assertFails(getDoc(d(a,c,'main-tech')));
  await assertFails(getDocs(collection(a,c)));
  await assertFails(getDocs(query(collection(a,c),where('org','==','org-b'))));
  const own=await assertSucceeds(getDocs(query(collection(a,c),where('org','==','org-a'))));
  if(own.size!==5)throw Error('expected 5 people, got '+own.size);
 }
 await assertSucceeds(getDoc(d(as('no-org'),'users','no-org')));await assertFails(getDoc(d(as('no-org'),'users','a-tech')));
});
test('nobody moves to another organisation, signs up into one, or fakes presence there',async()=>{
 await assertFails(updateDoc(d(as('a-eng'),'users','a-eng'),{org:'org-b'}));
 await assertFails(setDoc(d(as('fresh'),'users','fresh'),{role:'tech',active:false,org:'org-a'}));
 await assertSucceeds(setDoc(d(as('fresh'),'users','fresh'),{role:'tech',active:false}));
 await assertFails(setDoc(d(as('a-tech'),'presence','a-tech'),{uid:'a-tech',org:'org-b'}));
 await assertSucceeds(setDoc(d(as('a-tech'),'presence','a-tech'),{uid:'a-tech',org:'org-a'}));
});
test('the general settings rule cannot override a named one',async()=>{
 const e=as('main-eng');
 await each(['bridge','roles','perms','cost','sysreport'],async s=>{await assertFails(setDoc(d(e,'settings',s),{v:2}))});
 await assertFails(updateDoc(d(e,'settings','tafappr'),{other:1}));
 await assertSucceeds(setDoc(d(e,'settings','general'),{v:2}));
 await assertSucceeds(setDoc(d(e,'settings','contacts'),{v:2}));
 await env.withSecurityRulesDisabled(c=>setDoc(d(c.firestore(),'settings','perms'),{m:{phones:{engineer:{w:false}}}}));
 await assertFails(setDoc(d(e,'settings','contacts'),{v:3}));
});
test('finance: field staff and viewers see nothing, buyers add, only a manager changes',async()=>{
 for(const c of ['purchases','ipc','accounts','bonus']){
  for(const u of ['a-tech','a-view'])await assertFails(getDoc(d(as(u),'projects','pa',c,'x')));
  for(const u of ['a-eng','a-buyer','a-exec'])await assertSucceeds(getDoc(d(as(u),'projects','pa',c,'x')));
  await assertFails(getDoc(d(as('b-eng'),'projects','pa',c,'x')));
  await assertFails(setDoc(d(as('a-tech'),'projects','pa',c,'n'),{v:1}));await assertFails(setDoc(d(as('a-exec'),'projects','pa',c,'n'),{v:1}));
  await assertSucceeds(setDoc(d(as('a-buyer'),'projects','pa',c,'n'),{v:1}));
  await assertFails(updateDoc(d(as('a-buyer'),'projects','pa',c,'n'),{v:9}));await assertFails(deleteDoc(d(as('a-buyer'),'projects','pa',c,'n')));
  await assertSucceeds(updateDoc(d(as('a-eng'),'projects','pa',c,'n'),{v:2}));
 }
});
test('logs only grow: no edit or delete, even by a manager or the owner',async()=>{
 for(const c of ['events','hbev']){
  await assertFails(setDoc(d(as('a-tech'),'projects','pa',c,'n0'),{v:1}));await assertSucceeds(setDoc(d(as('a-tech'),'projects','pa',c,'n'),{v:1,_by:'a-tech'}));
  for(const db of [as('a-tech'),as('a-eng'),owner()]){await assertFails(updateDoc(d(db,'projects','pa',c,'x'),{v:2}));await assertFails(deleteDoc(d(db,'projects','pa',c,'x')))}
  await assertFails(setDoc(d(as('b-eng'),'projects','pa',c,'n2'),{v:1}));
 }
});
test('a closed project is read-only until it is reopened',async()=>{
 const e=as('a-eng');
 for(const c of ['recs','purchases','settings','sites','events']){
  await assertSucceeds(getDoc(d(e,'projects','pclosed',c,'x')));
  for(const db of [e,owner()]){await assertFails(setDoc(d(db,'projects','pclosed',c,'n'),{v:1}));await assertFails(updateDoc(d(db,'projects','pclosed',c,'x'),{v:2}));await assertFails(deleteDoc(d(db,'projects','pclosed',c,'x')))}
 }
 await assertFails(updateDoc(d(as('a-tech'),'projects','pclosed'),{closed:''}));
 await assertSucceeds(updateDoc(d(e,'projects','pclosed'),{closed:''}));
 await assertSucceeds(updateDoc(d(e,'projects','pclosed','recs','x'),{v:2}));
});
const create=(db,id,team,n=40,extra={})=>{const b=writeBatch(db);for(let i=0;i<n;i++)b.set(d(db,'projects',id,'sites','s'+i),{v:i});b.set(d(db,'projects',id,'settings','registry'),{v:1});b.set(d(db,'projects',id),{team,closed:'',title:id,...extra});return b.commit()};
test('a project and its first records are created together, or not at all',async()=>{
 await assertSucceeds(create(owner(),'fresh',['owner']));
 await assertSucceeds(getDoc(d(owner(),'projects','fresh','sites','s39')));
 for(const [db,id,team] of [[owner(),'empty',[]],[owner(),'spoofed',['a-eng']],[as('a-eng'),'by-eng',['a-eng']],[as('b-tech'),'by-tech',['b-tech']]]){
  await assertFails(create(db,id,team,3));
  await env.withSecurityRulesDisabled(async c=>{for(const p of [['projects',id],['projects',id,'sites','s0']])if((await getDoc(d(c.firestore(),...p))).exists())throw Error('partial project left behind: '+id)});
 }
});
test('records cannot be planted under a project that does not exist or in another one',async()=>{
 await assertFails(setDoc(d(as('a-eng'),'projects','nowhere','recs','n'),{v:1}));
 await assertFails(setDoc(d(as('a-eng'),'projects','pb','recs','n'),{v:1}));
 await assertFails(deleteDoc(d(as('a-eng'),'projects','pb','recs','x')));
});
test('a supervisor-level custom role cannot be self-granted to reach another customer',async()=>{
 await assertFails(setDoc(d(as('a-eng'),'settings','roles'),{r:{boss:{base:'admin',rank:200}}}));
 await assertFails(updateDoc(d(as('a-eng'),'projects','pa'),{team:['a-eng','b-eng']}));
});
