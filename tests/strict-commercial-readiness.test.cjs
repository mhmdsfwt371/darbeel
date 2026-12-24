'use strict';
const {test}=require('node:test');const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto');
const {assess,staticChecks,evidenceCheck,REQUIRED,PATHS,canonicalRead}=require('./strict-commercial-readiness.cjs');
const commit='a'.repeat(40), blank=Object.fromEntries(PATHS.map(p=>[p,'']));
function tmp(fn){const r=fs.mkdtempSync(path.join(os.tmpdir(),'darbeel-gate-'));try{return fn(r)}finally{fs.rmSync(r,{recursive:true,force:true})}}
const gate=REQUIRED[0];
function evidence(root,status='PASS'){
 fs.mkdirSync(path.join(root,'release-evidence'));
 const artifact='release-evidence/gate.json',doc={source_commit:commit,check_id:gate[0],producer:gate[1],status,test_case_ids:['synthetic-test-1'],summary:'Synthetic test receipt',verification:'independently_reviewed'};
 const bytes=Buffer.from(JSON.stringify(doc));fs.writeFileSync(path.join(root,artifact),bytes);
 return {source_commit:commit,check_id:gate[0],producer:gate[1],status,executed_at:'2026-12-24T00:00:00Z',artifact,sha256:crypto.createHash('sha256').update(bytes).digest('hex'),reviewed:true};
}
test('six legacy blockers detected',()=>{const s={[PATHS[0]]:'match /projects/{pid} { allow read: if ok(); }\nprjTeam(pid).size() == 0\nfunction inPrj(pid) { return myRank() >= 90; }',[PATHS[1]]:"DB.col('projects').get();\nfunction prjSees(P){return !P.team.length;}",[PATHS[2]]:"if (PV.PID === 'main') return x;"};assert.equal(staticChecks(s).filter(x=>x.status==='FAIL').length,6)});
test('missing source blocks',()=>assert.equal(staticChecks({}).filter(x=>x.status==='BLOCKED').length,6));
test('absent patterns never certify release without evidence',()=>tmp(root=>assert.equal(assess({root,commit,source:blank}).ready,false)));
test('snapshot can never qualify',()=>tmp(root=>assert.equal(assess({root,commit,source:blank,snapshot:true}).checks.find(x=>x.id==='SOURCE_CHECKOUT').status,'BLOCKED')));
test('missing receipt blocked',()=>tmp(root=>assert.equal(evidenceCheck(root,commit,gate,null).status,'BLOCKED')));
test('matching reviewed synthetic receipt validated',()=>tmp(root=>assert.equal(evidenceCheck(root,commit,gate,evidence(root)).status,'PASS')));
test('failed test receipt remains FAIL',()=>tmp(root=>assert.equal(evidenceCheck(root,commit,gate,evidence(root,'FAIL')).status,'FAIL')));
test('stale commit receipt blocked',()=>tmp(root=>{const r=evidence(root);r.source_commit='b'.repeat(40);assert.equal(evidenceCheck(root,commit,gate,r).status,'BLOCKED')}));
test('tampered evidence blocked',()=>tmp(root=>{const r=evidence(root);fs.appendFileSync(path.join(root,r.artifact),'x');assert.equal(evidenceCheck(root,commit,gate,r).status,'BLOCKED')}));
test('unreviewed receipt blocked',()=>tmp(root=>{const r=evidence(root);r.reviewed=false;assert.equal(evidenceCheck(root,commit,gate,r).status,'BLOCKED')}));
test('path traversal rejected',()=>tmp(root=>assert.throws(()=>canonicalRead(root,'../secret.json'))));
test('unknown and duplicate evidence fail closed',()=>tmp(root=>{const r=evidence(root);const res=assess({root,commit,source:blank,receipts:[r,r]});assert.equal(res.ready,false);assert.equal(res.checks.find(x=>x.id==='EVIDENCE_MANIFEST').status,'BLOCKED')}));
