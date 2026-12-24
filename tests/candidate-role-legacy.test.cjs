'use strict';
const {test,before,after,beforeEach}=require('node:test');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
if(!['127.0.0.1:8080','localhost:8080'].includes(process.env.FIRESTORE_EMULATOR_HOST))throw Error('Loopback demo emulator required; refusing external/cloud endpoint.');
const {initializeTestEnvironment,assertFails,assertSucceeds}=require('@firebase/rules-unit-testing');
const {doc,setDoc,updateDoc,getDoc,deleteDoc}=require('firebase/firestore');
let env;
const d=(db,...p)=>doc(db,...p);
const auth=(uid,claims={})=>env.authenticatedContext(uid,{email:uid+'@example.invalid',...claims}).firestore();
before(async()=>{env=await initializeTestEnvironment({projectId:'demo-darbeel-release-gate',firestore:{host:'127.0.0.1',port:8080,rules:fs.readFileSync(path.resolve(__dirname,'../firestore.rules'),'utf8')}})});
after(async()=>{if(env)await env.cleanup()});
beforeEach(async()=>{await env.clearFirestore();await env.withSecurityRulesDisabled(async ctx=>{
 const db=ctx.firestore();
 for(const [uid,role,active] of [['normal-user','tech',true],['engineer-user','engineer',true],['claim-admin','admin',true],['claim-inactive','admin',false]])await setDoc(d(db,'users',uid),{name:uid,role,active,mustChange:true});
 await setDoc(d(db,'recs','legacy-synthetic'),{value:'unchanged synthetic legacy record'});
 await setDoc(d(db,'settings','roles'),{r:{}});
 await setDoc(d(db,'settings','perms'),{m:{}});
})});
test('limited self-password flag edit preserved; self-role and active escalation denied',async()=>{
 const db=auth('normal-user');
 await assertSucceeds(updateDoc(d(db,'users','normal-user'),{mustChange:false,pwAt:'synthetic-date'}));
 await assertFails(updateDoc(d(db,'users','normal-user'),{role:'admin'}));
 await assertFails(updateDoc(d(db,'users','normal-user'),{active:false}));
});
test('role writes require trusted active custom claim rather than rank',async()=>{
 const engineer=auth('engineer-user'),claim=auth('claim-admin',{project_admin:true});
 await assertFails(updateDoc(d(engineer,'users','normal-user'),{role:'admin'}));
 await assertSucceeds(updateDoc(d(claim,'users','normal-user'),{role:'supervisor'}));
});
test('inactive low-privilege signup preserved; self-elevated or active signup denied',async()=>{
 const low=auth('new-low'),bad=auth('new-privileged'),active=auth('new-active');
 await assertSucceeds(setDoc(d(low,'users','new-low'),{role:'tech',active:false}));
 await assertFails(setDoc(d(bad,'users','new-privileged'),{role:'admin',active:false}));
 await assertFails(setDoc(d(active,'users','new-active'),{role:'tech',active:true}));
});
test('role/perms settings and provisioning writes reject unrelated engineer, allow active claim',async()=>{
 const engineer=auth('engineer-user'),claim=auth('claim-admin',{project_admin:true});
 for(const [col,id,value] of [['settings','roles',{r:{}}],['settings','perms',{m:{}}],['pending','synthetic-pending',{role:'admin'}],['pcode','synthetic-code',{code:'synthetic-only'}],['provision','synthetic-provision',{role:'admin',by:'synthetic'}]]){
  await assertFails(setDoc(d(engineer,col,id),value));
  await assertSucceeds(setDoc(d(claim,col,id),value));
 }
});
test('legacy global record private to trusted migration reader and remains unchanged; writes/deletes blocked',async()=>{
 const normal=auth('normal-user'),claim=auth('claim-admin',{project_admin:true});
 await assertFails(getDoc(d(normal,'recs','legacy-synthetic')));
 const before=await assertSucceeds(getDoc(d(claim,'recs','legacy-synthetic')));
 assert.equal(before.data().value,'unchanged synthetic legacy record');
 await assertFails(updateDoc(d(normal,'recs','legacy-synthetic'),{value:'tamper'}));
 await assertFails(updateDoc(d(claim,'recs','legacy-synthetic'),{value:'tamper'}));
 await assertFails(deleteDoc(d(claim,'recs','legacy-synthetic')));
 const after=await assertSucceeds(getDoc(d(claim,'recs','legacy-synthetic')));
 assert.deepEqual(after.data(),before.data());
});
test('inactive trusted claim cannot mutate role or access quarantined legacy record',async()=>{
 const db=auth('claim-inactive',{project_admin:true});
 await assertFails(updateDoc(d(db,'users','normal-user'),{role:'admin'}));
 await assertFails(getDoc(d(db,'recs','legacy-synthetic')));
});
