'use strict';
const {test,before,after,beforeEach}=require('node:test');
const fs=require('node:fs'),path=require('node:path');
if(!['127.0.0.1:8080','localhost:8080'].includes(process.env.FIRESTORE_EMULATOR_HOST))throw Error('Loopback demo emulator required; refusing external/cloud endpoint.');
const {initializeTestEnvironment,assertFails,assertSucceeds}=require('@firebase/rules-unit-testing');
const {doc,setDoc,updateDoc,getDoc,arrayUnion}=require('firebase/firestore');
let env;
const d=(db,...p)=>doc(db,...p);
const auth=(uid,claims={})=>env.authenticatedContext(uid,{email:uid+'@example.invalid',...claims}).firestore();
before(async()=>{env=await initializeTestEnvironment({projectId:'demo-darbeel-release-gate',firestore:{host:'127.0.0.1',port:8080,rules:fs.readFileSync(path.resolve(__dirname,'../firestore.rules'),'utf8')}})});
after(async()=>{if(env)await env.cleanup()});
beforeEach(async()=>{await env.clearFirestore();await env.withSecurityRulesDisabled(async ctx=>{
 const db=ctx.firestore();
 for(const [uid,role,active] of [['member-manager','engineer',true],['other-admin-role','admin',true],['claim-admin','admin',true],['claim-inactive','admin',false],['other-member','tech',true]])await setDoc(d(db,'users',uid),{name:uid,role,active});
 await setDoc(d(db,'projects','project-a'),{team:['member-manager'],closed:'',title:'Synthetic A'});
 await setDoc(d(db,'projects','project-b'),{team:['other-member'],closed:'',title:'Synthetic B'});
})});
test('member engineer can edit non-membership metadata but cannot add UID',async()=>{
 const db=auth('member-manager');
 await assertSucceeds(updateDoc(d(db,'projects','project-a'),{title:'Synthetic revised A'}));
 await assertFails(updateDoc(d(db,'projects','project-a'),{team:arrayUnion('other-admin-role')}));
});
test('trusted active project-admin claim can manage membership; admin role alone cannot',async()=>{
 const roleOnly=auth('other-admin-role'),claim=auth('claim-admin',{project_admin:true});
 await assertFails(updateDoc(d(roleOnly,'projects','project-b'),{team:arrayUnion('other-admin-role')}));
 await assertSucceeds(updateDoc(d(claim,'projects','project-b'),{team:arrayUnion('claim-admin')}));
});
test('project creation requires trusted active claim and explicit creator membership',async()=>{
 const roleOnly=auth('other-admin-role'),claim=auth('claim-admin',{project_admin:true});
 await assertFails(setDoc(d(roleOnly,'projects','role-created'),{team:['other-admin-role']}));
 await assertFails(setDoc(d(claim,'projects','missing-membership'),{team:['other-member']}));
 await assertFails(setDoc(d(claim,'projects','main'),{team:['claim-admin']}));
 await assertSucceeds(setDoc(d(claim,'projects','explicit-membership'),{team:['claim-admin']}));
});
test('inactive user cannot use project-admin claim',async()=>{
 const db=auth('claim-inactive',{project_admin:true});
 await assertFails(getDoc(d(db,'projects','project-b')));
 await assertFails(updateDoc(d(db,'projects','project-b'),{team:arrayUnion('claim-inactive')}));
});
