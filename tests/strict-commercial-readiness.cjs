'use strict';
/** Fail-closed commercial gate. No provider/network/deployment calls. */
const fs=require('node:fs'), path=require('node:path'), crypto=require('node:crypto'), cp=require('node:child_process');
const PATHS=['firestore.rules','src/04-office/04-tasks-office-38-projects.js','src/01-core/01-core-registry-01b-project.js'];
const STATIC=[
 ['PROJECT_METADATA_OPEN',0,/match\s+\/projects\/\{pid\}\s*\{\s*allow\s+read\s*:\s*if\s+ok\(\)\s*;/],
 ['EMPTY_TEAM_BYPASS',0,/prjTeam\(pid\)\.size\(\)\s*==\s*0/],
 ['RANK_BYPASS',0,/function\s+inPrj\(pid\)[^\n]*myRank\(\)\s*>=\s*90/],
 ['UNFILTERED_PROJECT_QUERY',1,/DB\.col\(['"]projects['"]\)\.get\(\)/],
 ['LOCAL_EMPTY_TEAM_BYPASS',1,/function\s+prjSees\(P\)[^\n]*!P\.team\.length/],
 ['LEGACY_MAIN_GLOBAL_PATH',2,/PV\.PID\s*===\s*['"]main['"]/]
];
const REQUIRED=[
 ['TENANT_MODEL_AND_RIGHTS','approved-tenant-and-rights-review','Owner-approved dedicated/shared tenant boundaries, rights, migration/rollback; no client data'],
 ['EMULATOR_AUTH_AND_MEMBERSHIP','tenant-isolation-emulator','Unauthenticated/inactive deny; member A allowed A; member B denied A and vice versa'],
 ['EMULATOR_EMPTY_TEAM_AND_LIST','tenant-isolation-emulator','Empty team and unfiltered list denied; constrained membership query succeeds'],
 ['EMULATOR_ROLE_AND_MEMBERSHIP_WRITE','tenant-isolation-emulator','No self-role escalation, cross-tenant membership write or broad rank bypass; trusted admin provisioning independently verified'],
 ['EMULATOR_LEGACY_GLOBAL_DENY','tenant-isolation-emulator','Legacy global path not readable/writable by other customers'],
 ['EMULATOR_FINANCE_LOG_CLOSED','finance-log-closed-emulator','Finance scope, append-only logs and closed-project protections verified by positive and negative tests'],
 ['ATOMIC_PROJECT_CREATION','atomic-project-create-emulator','Explicit creator membership and valid same-batch child creation pass; empty/spoofed membership fails atomically'],
 ['CACHE_REVOCATION_AND_RECONNECT','device-tenant-cache-test','Offline/reconnect, sign-out/account switch/revocation isolate or clear prior-user cached data; no stale display'],
 ['CANONICAL_BUILD_CHECK','canonical-build-check','Canonical build/check pass from approved dependency environment; no live deploy'],
 ['ARTIFACT_PARITY','release-artifact-checksum','Canonical release matches generated mirror by hash and manifest; exact tested source commit'],
 ['PWA_E2E_AND_ACCEPTANCE','synthetic-pwa-lifecycle-device-test','Plan/survey/install/handover/evaluation, approved export and device/mobile synthetic fixtures'],
 ['SECURITY_PRIVACY_SUPPORT_RELEASE','commercial-release-review','Independent privacy/security review, data retention/support/incident plan, deployment boundaries, owner approval before commercial launch']
];
const HEX=/^[a-f0-9]{64}$/i, SHA=/^[a-f0-9]{40}$/i;
const digest=b=>crypto.createHash('sha256').update(b).digest('hex');
const gitBlob=b=>crypto.createHash('sha1').update(Buffer.concat([Buffer.from('blob '+b.length+'\0'),b])).digest('hex');
function canonicalRead(root,relative,max=2_000_000) {
 if(typeof relative!=='string'||relative.includes('\\')||relative.includes(':')||path.posix.isAbsolute(relative)||relative.split('/').some(v=>v==='..'||v===''||v==='.' )) throw Error('path rejected');
 const base=fs.realpathSync(root), resolved=path.resolve(base,relative);
 if(!resolved.startsWith(base+path.sep)||fs.realpathSync(resolved)!==resolved) throw Error('path/links rejected');
 const st=fs.lstatSync(resolved);
 if(!st.isFile()||st.isSymbolicLink()||st.size>max) throw Error('file type/size rejected');
 return fs.readFileSync(resolved);
}
function staticChecks(source) {
 return STATIC.map(([id,i,re])=> {
   const b=source[PATHS[i]];
   if(typeof b!=='string')return {id,status:'BLOCKED',category:'static',reason:'Required source unavailable'};
   return {id,status:re.test(b)?'FAIL':'PASS',category:'static',reason:re.test(b)?'Known legacy pattern present':'Known literal pattern absent; not proof of security'};
 });
}
function exact(o,keys){return o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).sort().join('|')===keys.slice().sort().join('|')}
function evidenceCheck(root,commit,gate,receipt) {
 const [id,expectedProducer,requirement]=gate;
 const blocked=reason=>({id,status:'BLOCKED',category:'mandatory',requirement,reason});
 if(!receipt)return blocked('No verified evidence receipt');
 if(!exact(receipt,['source_commit','check_id','producer','status','executed_at','artifact','sha256','reviewed'])||
 receipt.source_commit!==commit||receipt.check_id!==id||receipt.producer!==expectedProducer||!['PASS','FAIL'].includes(receipt.status)||
 typeof receipt.executed_at!=='string'||!Number.isFinite(Date.parse(receipt.executed_at))||receipt.reviewed!==true||
 !HEX.test(receipt.sha256)||typeof receipt.artifact!=='string'||!receipt.artifact.startsWith('release-evidence/'))return blocked('Stale, unreviewed or malformed receipt');
 try{
   const data=canonicalRead(root,receipt.artifact,512_000);
   if(digest(data)!==receipt.sha256.toLowerCase())return blocked('Evidence checksum mismatch');
   const result=JSON.parse(data.toString('utf8'));
   if(!exact(result,['source_commit','check_id','producer','status','test_case_ids','summary','verification'])||
      result.source_commit!==commit||result.check_id!==id||result.producer!==expectedProducer||result.status!==receipt.status||
      !Array.isArray(result.test_case_ids)||!result.test_case_ids.length||
      result.test_case_ids.some(x=>typeof x!=='string'||!x.trim())||typeof result.summary!=='string'||!result.summary.trim()||
      result.verification!=='independently_reviewed')return blocked('Artifact lacks matching test-case evidence and review');
   return {id,status:receipt.status,category:'mandatory',requirement,evidence:{producer:expectedProducer,artifact_sha256:receipt.sha256}};
 }catch{return blocked('Evidence unavailable or invalid')}
}
function assess({root,commit,source,receipts=[],snapshot=false}) {
 if(!SHA.test(commit)||!Array.isArray(receipts))throw Error('Invalid source commit or evidence list');
 const ids=receipts.map(x=>x&&x.check_id);
 const bad=ids.some(id=>!REQUIRED.some(g=>g[0]===id))||new Set(ids).size!==ids.length;
 const checks=[...staticChecks(source),...REQUIRED.map(g=>evidenceCheck(root,commit,g,bad?null:receipts.find(x=>x.check_id===g[0])))];
 if(snapshot)checks.push({id:'SOURCE_CHECKOUT',status:'BLOCKED',category:'mandatory',reason:'Only pinned connector source snapshot, not full clean Git checkout'});
 else checks.push({id:'SOURCE_CHECKOUT',status:'PASS',category:'mandatory',reason:'Full clean Git checkout verified'});
 if(bad)checks.push({id:'EVIDENCE_MANIFEST',status:'BLOCKED',category:'mandatory',reason:'Unknown or duplicate receipt IDs'});
 const counts={PASS:0,FAIL:0,BLOCKED:0};for(const c of checks)counts[c.status]++;
 return {schema_version:'1.0',source_commit:commit,source_scope:snapshot?'pinned_connector_snapshot':'clean_git_checkout',ready:counts.FAIL===0&&counts.BLOCKED===0,counts,checks,
   warning:'PASS means gate evidence recorded and structurally checked, not security certification, revenue, customer acceptance or deployment authority. Independent reviewer must verify provenance; no automated release.'};
}
function readRepo(root,snapshotFile) {
 let commit,snapshot=false,meta;
 if(snapshotFile){
   meta=JSON.parse(canonicalRead(root,snapshotFile,32768));commit=meta.source_commit;snapshot=true;
   if(!exact(meta,['source_commit','blobs'])||!SHA.test(commit)||!exact(meta.blobs,PATHS))throw Error('Invalid pinned snapshot metadata');
 }else{
   commit=cp.execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim();
   if(cp.execFileSync('git',['status','--porcelain','--untracked-files=no'],{cwd:root,encoding:'utf8'}).trim())throw Error('Tracked source changed; commit and rerun');
 }
 const source={};
 for(const p of PATHS){try{const b=canonicalRead(root,p);if(snapshot&&gitBlob(b)!==meta.blobs[p])throw Error('Snapshot blob hash mismatch');source[p]=b.toString('utf8')}catch(e){if(snapshot)throw e}}
 return {commit,source,snapshot};
}
function main(){
 const args=process.argv.slice(2),get=k=>{const i=args.indexOf(k);return i>=0?args[i+1]:undefined};
 const root=path.resolve(get('--root')||path.join(__dirname,'..'));
 try{
   const checked=readRepo(root,get('--snapshot-manifest'));
   const receiptFile=get('--receipts');
   const receipts=receiptFile?JSON.parse(canonicalRead(root,receiptFile,128000)):[];
   const result=assess({root,receipts,...checked});
   console.log(JSON.stringify(result,null,2));
   process.exitCode=result.ready?0:1;
 }catch(e){console.log(JSON.stringify({schema_version:'1.0',ready:false,error:'BLOCKED: '+e.message}));process.exitCode=2}
}
if(require.main===module)main();
module.exports={assess,staticChecks,canonicalRead,gitBlob,evidenceCheck,REQUIRED,PATHS};