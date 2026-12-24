'use strict';
/*
 * Synthetic Firebase emulator regression targets, NOT yet run.
 * Fails closed unless FIRESTORE_EMULATOR_HOST is loopback:8080. Never deploy.
 */
const {test,before,after,beforeEach}=require('node:test');
const fs=require('node:fs'),path=require('node:path');
const host=process.env.FIRESTORE_EMULATOR_HOST;
if(!['127.0.0.1:8080','localhost:8080'].includes(host))throw Error('A dedicated loopback Firestore emulator is required; refusing any external/cloud endpoint.');
const {initializeTestEnvironment,assertFails,assertSucceeds}=require('@firebase/rules-unit-testing');
const {doc,collection,getDoc,getDocs,setDoc,updateDoc,query,where,arrayUnion}=require('firebase/firestore');
const PROJECT='demo-darbeel-release-gate';
let env;
const d=(db,...p)=>doc(db,...p);
before(async()=>{
 env=await initializeTestEnvironment({projectId:PROJECT,firestore:{host:'127.0.0.1',port:8080,rules:fs.readFileSync(path.resolve(__dirname,'../firestore.rules'),'utf8')}});
});
after(async()=>{if(env)await env.cleanup()});
beforeEach(async()=>{
 await env.clearFirestore();
 await env.withSecurityRulesDisabled(async ctx=>{
  const db=ctx.firestore();
  for(const [uid,role,active] of [['synthetic-a','tech',true],['synthetic-b','tech',true],['synthetic-manager','engineer',true],['synthetic-inactive','tech',false]])
   await setDoc(d(db,'users',uid),{name:uid,role,active});
  await setDoc(d(db,'projects','project-a'),{team:['synthetic-a'],closed:''});
  await setDoc(d(db,'projects','project-b'),{team:['synthetic-b'],closed:''});
  await setDoc(d(db,'projects','empty-project'),{team:[],closed:''});
  await setDoc(d(db,'projects','project-a','recs','site-a'),{value:'synthetic'});
  await setDoc(d(db,'projects','project-b','recs','site-b'),{value:'synthetic'});
  await setDoc(d(db,'projects','empty-project','recs','site-empty'),{value:'synthetic'});
  await setDoc(d(db,'recs','legacy-synthetic'),{value:'synthetic'});
 });
});
const auth=uid=>env.authenticatedContext(uid,{email:uid+'@example.invalid'}).firestore();
test('unauthenticated and inactive project metadata denied',async()=>{
 await assertFails(getDoc(d(env.unauthenticatedContext().firestore(),'projects','project-a')));
 await assertFails(getDoc(d(auth('synthetic-inactive'),'projects','project-a')));
});
test('member can read own project and own record',async()=>{
 const db=auth('synthetic-a');
 await assertSucceeds(getDoc(d(db,'projects','project-a')));
 await assertSucceeds(getDoc(d(db,'projects','project-a','recs','site-a')));
});
test('cross-tenant metadata and records denied',async()=>{
 const a=auth('synthetic-a'),b=auth('synthetic-b');
 await assertFails(getDoc(d(a,'projects','project-b')));
 await assertFails(getDoc(d(a,'projects','project-b','recs','site-b')));
 await assertFails(getDoc(d(b,'projects','project-a')));
});
test('empty-team metadata and records denied',async()=>{
 const a=auth('synthetic-a');
 await assertFails(getDoc(d(a,'projects','empty-project')));
 await assertFails(getDoc(d(a,'projects','empty-project','recs','site-empty')));
});
test('unfiltered project listing denied, membership-constrained listing succeeds',async()=>{
 const a=auth('synthetic-a');
 await assertFails(getDocs(collection(a,'projects')));
 await assertSucceeds(getDocs(query(collection(a,'projects'),where('team','array-contains','synthetic-a'))));
});
test('engineer rank alone cannot read another tenant',async()=>{
 const db=auth('synthetic-manager');
 await assertFails(getDoc(d(db,'projects','project-b','recs','site-b')));
});
test('ordinary user and unrelated engineer cannot self-grant membership',async()=>{
 await assertFails(updateDoc(d(auth('synthetic-a'),'projects','project-b'),{team:arrayUnion('synthetic-a')}));
 await assertFails(updateDoc(d(auth('synthetic-manager'),'projects','project-b'),{team:arrayUnion('synthetic-manager')}));
});
test('unprivileged user cannot edit its own role; unrelated engineer cannot edit another role',async()=>{
 await assertFails(updateDoc(d(auth('synthetic-a'),'users','synthetic-a'),{role:'admin'}));
 await assertFails(updateDoc(d(auth('synthetic-manager'),'users','synthetic-b'),{role:'admin'}));
});
test('legacy global record not readable by arbitrary active customer',async()=>{
 await assertFails(getDoc(d(auth('synthetic-a'),'recs','legacy-synthetic')));
});
