'use strict';
/* Real Firestore emulator, invented people only. The per-role table and custom roles inside project records,
 * a field role's own records, approvals, and who may change whose role. */
const {test,before,after,beforeEach}=require('node:test'),fs=require('node:fs'),path=require('node:path');
if(!['127.0.0.1:8080','localhost:8080'].includes(process.env.FIRESTORE_EMULATOR_HOST))throw Error('Loopback demo emulator required.');
const {initializeTestEnvironment,assertFails:no,assertSucceeds:yes}=require('@firebase/rules-unit-testing');
const {doc,collection,getDoc,getDocs,setDoc,updateDoc,deleteDoc,deleteField}=require('firebase/firestore');
let env;const as=(u,c={})=>env.authenticatedContext(u,{email:u+'@example.invalid',...c}).firestore(),own=()=>as('own',{project_admin:true});
const P=(u,...p)=>doc(typeof u==='string'?as(u):u,'projects','pa',...p),raw=f=>env.withSecurityRulesDisabled(c=>f(c.firestore()));
const OK='معتمد';
before(async()=>{env=await initializeTestEnvironment({projectId:'demo-darbeel-perms',firestore:{host:'127.0.0.1',port:8080,rules:fs.readFileSync(path.resolve(__dirname,'../firestore.rules'),'utf8')}})});
after(()=>env&&env.cleanup());
const R={own:'admin',adm:'admin',eng:'engineer',eng2:'engineer',sup:'supervisor',t1:'tech',t2:'tech',buy:'buyer',store:'store',exe:'exec',view:'viewer',disp:'dispatch',lead:'c_lead',low:'c_low'};
beforeEach(async()=>{await env.clearFirestore();await raw(async db=>{
 const team=Object.keys(R);for(const u of team)await setDoc(doc(db,'users',u),{name:'N-'+u,role:R[u],active:true,org:'A'});
 for(const u of ['zt','ze'])await setDoc(doc(db,'users',u),{name:'N-'+u,role:u==='zt'?'tech':'engineer',active:true,org:'B'});
 await setDoc(doc(db,'users','same'),{name:'N-same',role:'engineer',active:true,org:'A'}); // same company, not on the project
 await setDoc(doc(db,'settings','roles'),{r:{c_lead:{base:'supervisor',rank:75},c_low:{base:'admin',rank:20}}});
 await setDoc(doc(db,'projects','pa'),{team,closed:''});await setDoc(doc(db,'projects','pb'),{team:['zt','ze'],closed:''});
 const S={'recs/s1':{_by:'t1',_own:'t1',review:'pending'},'recs/s2':{_by:'t1',_own:'t1',review:'approved'},'recs/s3':{_by:'eng',_own:'t1',review:'revisit'},'inss/s1':{_by:'t1',_own:'t1',approved:false,solution:{status:OK,k:1}},'inss/s2':{_by:'t1',_own:'t1',approved:true},
  'tasks/TK-visit-s1':{to:'N-t1',_by:'sup',status:'x'},'tasks/TK-visit-s9':{to:'N-t2',_by:'sup',status:'x'},'recs/s9':{_by:'t1',_own:'t1',review:'revisit'},'photos/p1':{_by:'t1',_own:'t1'},'photoblobs/p1':{_by:'t1'},'maints/s1':{list:[{at:1,by:'N-t1'}],_by:'t1'},
  'purchases/b1':{amt:1,st:OK,_by:'buy'},'ipc/i1':{amt:1,st:'مقدَّم',_by:'buy'},'events/e1':{t:1,_by:'t1'},'steps/e1':{t:1,_by:'t1'},'msgs/m1':{t:'x',_by:'t1',_own:'t1'},'att/t1_d1':{uid:'t1',day:'d1'},'bugs/g1':{uid:'t1'},'changes/c1':{st:'مقدَّم',_by:'t1'},'ncr/n1':{st:'مفتوح',_by:'t1'},
  'settings/contacts':{a:1},'settings/risks':{a:1},'settings/pmo':{a:1},'settings/extApi':{a:1},'settings/points':{budApp:5000},'settings/bridge':{ok:1},'settings/perms':{m:{}},'settings/wtask':{a:1},'settings/camappr':{m:{},at:1},'risks/r1':{a:1},'users/x':{a:1},'integ/x':{a:1}};
 for(const k in S)await setDoc(doc(db,'projects','pa',...k.split('/')),S[k]);
})});
const table=m=>raw(db=>setDoc(doc(db,'projects','pa','settings','perms'),{m}));

test('only the project team gets in: another company, or a colleague who is not on the project, does not',async()=>{
 for(const u of ['zt','ze','same'])for(const k of ['recs/s1','purchases/b1','settings/contacts','att/t1_d1']){await no(getDoc(P(u,...k.split('/'))));await no(setDoc(P(u,k.split('/')[0],'new'),{_by:u}))}
 await no(getDocs(collection(as('same'),'projects','pa','recs')));await yes(getDocs(collection(as('t2'),'projects','pa','recs')));
});
test('a technician changes own and assigned records, not a colleague\'s',async()=>{
 await yes(updateDoc(P('t1','recs','s1'),{note:'a',_by:'t1'}));await no(updateDoc(P('t2','recs','s1'),{note:'b',_by:'t2'}));
 await yes(updateDoc(P('t1','recs','s3'),{note:'after return',_by:'t1'}));          // returned by the engineer, still theirs
 await yes(updateDoc(P('t2','recs','s9'),{note:'assigned to me',_by:'t2'}));        // the visit was assigned to t2
 await no(updateDoc(P('t2','recs','s1'),{_own:'t2',_by:'t2'}));await no(updateDoc(P('t1','recs','s1'),{_own:'t2',_by:'t1'}));
 await no(updateDoc(P('t1','recs','s1'),{note:'in another name',_by:'eng'}));await no(setDoc(P('t1','recs','n1'),{_by:'eng'}));await yes(setDoc(P('t1','recs','n1'),{_by:'t1',_own:'t1'}));
 await yes(updateDoc(P('t1','photos','p1'),{link:'x',_by:'t1'}));await no(updateDoc(P('t2','photos','p1'),{link:'x',_by:'t2'}));
 await yes(updateDoc(P('t1','tasks','TK-visit-s1'),{status:'done',_by:'t1'}));await no(updateDoc(P('t2','tasks','TK-visit-s1'),{status:'done',_by:'t2'}));await no(updateDoc(P('t1','tasks','TK-visit-s1'),{to:'N-t2',_by:'t1'}));
 await yes(updateDoc(P('t2','maints','s1'),{list:[{at:1,by:'N-t1'},{at:2,by:'N-t2'}],_by:'t2'}));await no(updateDoc(P('t2','maints','s1'),{list:[{at:3}],_by:'t2'}));
 await yes(updateDoc(P('sup','recs','s1'),{note:'supervisor',_by:'sup'}));
});
test('approval is separate from writing, and approved work is closed to the field',async()=>{
 for(const u of ['t1','sup'])await no(updateDoc(P(u,'recs','s1'),{review:'approved',_by:u}));await yes(updateDoc(P('eng','recs','s1'),{review:'approved',_by:'eng'}));
 await no(updateDoc(P('t1','recs','s2'),{note:'late',_by:'t1'}));await no(updateDoc(P('t1','inss','s2'),{x:1,_by:'t1'}));await no(updateDoc(P('t1','inss','s1'),{approved:true,_by:'t1'}));
 await yes(updateDoc(P('t1','inss','s1'),{status:'done',_by:'t1'}));await no(updateDoc(P('t1','inss','s1'),{solution:{status:OK,k:2},_by:'t1'}));
 await no(updateDoc(P('sup','ncr','n1'),{st:'مغلق'}));await yes(updateDoc(P('eng','ncr','n1'),{st:'مغلق'}));await no(updateDoc(P('sup','changes','c1'),{st:OK}));
 await no(updateDoc(P('t1','recs','s1'),{deleted:true,_by:'t1'}));await no(deleteDoc(P('t1','recs','s1')));await yes(deleteDoc(P('eng','recs','s1')));
});
test('money: a buyer cannot approve above the project limit, nor approve or pay a certificate',async()=>{
 await yes(setDoc(P('buy','purchases','a'),{amt:5000,st:OK}));await no(setDoc(P('buy','purchases','b'),{amt:5001,st:OK}));await yes(setDoc(P('buy','purchases','c'),{amt:5001,st:'بانتظار الاعتماد'}));
 await no(updateDoc(P('buy','purchases','c'),{st:OK}));await yes(updateDoc(P('eng','purchases','c'),{st:OK}));
 await yes(setDoc(P('buy','ipc','i2'),{amt:1,st:'مقدَّم'}));await no(setDoc(P('buy','ipc','i3'),{amt:1,st:OK}));await no(updateDoc(P('buy','ipc','i1'),{st:OK}));await yes(updateDoc(P('eng','ipc','i1'),{st:OK}));await no(deleteDoc(P('eng','ipc','i1')));
});
test('the client sees the work, not phones, chat, attendance, money or internal registers, and can only answer',async()=>{
 await yes(getDoc(P('view','recs','s1')));for(const k of ['settings/contacts','settings/risks','settings/pmo','settings/extApi','msgs/m1','att/t1_d1','purchases/b1','risks/r1'])await no(getDoc(P('view',...k.split('/'))));
 await yes(updateDoc(P('view','recs','s1'),{brief:'ok',bst:'تمام',_by:'view'}));await no(updateDoc(P('view','recs','s1'),{note:'x'}));await yes(updateDoc(P('view','recs','s2'),{minReview:'approved'}));await no(updateDoc(P('view','recs','s1'),{minReview:'approved'}));
 await yes(setDoc(P('view','newsites','n'),{origin:'authority',approved:false}));await no(setDoc(P('view','newsites','m'),{origin:'office',approved:false}));await no(setDoc(P('view','recs','z'),{_by:'view'}));
 await no(updateDoc(P('exe','recs','s1'),{note:'x'}));await yes(getDoc(P('exe','settings','risks')));
});
test('the project table opens and closes a right for one role only, and takes effect at once',async()=>{
 await no(getDoc(P('store','purchases','b1')));await table({purchases:{store:{r:true}}});await yes(getDoc(P('store','purchases','b1')));await no(getDoc(P('t1','purchases','b1')));await no(setDoc(P('store','purchases','n'),{amt:1}));
 await table({recs:{tech:{r:false},supervisor:{a:true}}});await no(getDoc(P('t1','recs','s1')));await yes(getDoc(P('store','recs','s1')));await yes(updateDoc(P('sup','recs','s1'),{review:'approved'}));
 await table({recs:{c_lead:{a:true}}});await yes(updateDoc(P('lead','recs','s3'),{review:'approved'}));await no(updateDoc(P('sup','recs','s9'),{review:'approved'}));
});
test('the table cannot open what is fixed',async()=>{
 const all={r:true,w:true,a:true,d:true},roles={};for(const r of ['tech','viewer','exec','engineer'])roles[r]=all;await table({events:roles,steps:roles,phones:roles,users:roles,integ:roles,recs:roles,settings:roles,msgs:roles,ipc:roles});
 await no(updateDoc(P('eng','events','e1'),{t:2}));await no(deleteDoc(P('eng','steps','e1')));await no(getDoc(P('view','settings','contacts')));await no(getDoc(P('eng','users','x')));await no(getDoc(P('eng','integ','x')));await no(setDoc(P('eng','users','eng'),{role:'admin'}));
 await no(updateDoc(P('t2','recs','s1'),{note:'x',_by:'t2'}));await no(setDoc(P('t1','settings','perms'),{m:{}}));await no(setDoc(P('eng','settings','perms'),{m:{}}));await no(setDoc(P('adm','settings','bridge'),{ok:0}));await no(deleteDoc(P('eng','ipc','i1')));await no(deleteDoc(P('eng','msgs','m1')));
 await no(getDoc(P('same','recs','s1')));await no(getDoc(P('zt','recs','s1')));await yes(setDoc(P('adm','settings','perms'),{m:{}}));
});
test('nobody raises their own role, touches someone at or above their level, or hands out more than they have',async()=>{
 const u=(who,t)=>doc(as(who),'users',t);
 for(const w of ['t1','sup','eng','adm','exe'])await no(updateDoc(u(w,w),{role:w==='adm'?'exec':'admin'}));
 await yes(updateDoc(u('eng','t1'),{role:'supervisor'}));await yes(updateDoc(u('eng','sup'),{active:false}));await yes(updateDoc(u('eng','t2'),{role:'engineer'}));
 await no(updateDoc(u('eng','store'),{role:'admin'}));await no(updateDoc(u('eng','store'),{role:'exec'}));await no(updateDoc(u('eng','eng2'),{role:'tech'}));await no(updateDoc(u('eng','adm'),{active:false}));await no(updateDoc(u('adm','exe'),{role:'tech'}));
 await no(updateDoc(u('eng','store'),{role:'c_low'}));await no(updateDoc(u('eng','store'),{role:'c_unknown'}));await yes(updateDoc(u('adm','store'),{role:'c_low'}));   // c_low is built on admin, whatever its rank says
 await no(updateDoc(u('eng','zt'),{role:'supervisor'}));await no(updateDoc(u('eng','store'),{org:'B'}));await no(updateDoc(u('sup','store'),{role:'viewer'}));await no(setDoc(doc(as('eng'),'users','fresh'),{role:'tech',org:'A'}));await no(setDoc(doc(as('eng'),'settings','roles'),{r:{}}));await no(updateDoc(doc(as('eng'),'projects','pa'),{team:['eng']}));
 await yes(updateDoc(doc(own(),'users','eng'),{role:'admin'}));
});
test('attendance and fault reports: your own, or your supervisor',async()=>{
 await yes(getDoc(P('t1','att','t1_d1')));await no(getDoc(P('t2','att','t1_d1')));await yes(getDoc(P('sup','att','t1_d1')));await no(setDoc(P('t2','att','t1_d2'),{uid:'t1',day:'d2'}));await yes(setDoc(P('t2','att','t2_d2'),{uid:'t2',day:'d2'}));
 await no(getDoc(P('t2','bugs','g1')));await yes(getDoc(P('t1','bugs','g1')));await no(getDocs(collection(as('t1'),'projects','pa','photoblobs')));await yes(getDoc(P('t2','photoblobs','p1')));
});
