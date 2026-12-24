#!/usr/bin/env node
/*
 * Heuristic release guard for known legacy project-membership patterns.
 * This is NOT a Firestore emulator, penetration test, or security certification.
 * It cannot prove a cloud deployment safe; emulator and device QA remain mandatory.
 */
const fs = require('node:fs');
const path = require('node:path');
const ROOT = process.argv[2] ? path.resolve(process.argv[2]) : path.resolve(__dirname, '..');
const read = relative => fs.readFileSync(path.join(ROOT,relative),'utf8');
function assess(rules, projects, registry) {
  const checks = [
    ['PROJECT_METADATA_OPEN', /match\s+\/projects\/\{pid\}\s*\{\s*allow\s+read\s*:\s*if\s+ok\(\)\s*;/.test(rules), 'Project metadata must be scoped to explicit authorized membership.'],
    ['EMPTY_TEAM_BYPASS', /prjTeam\(pid\)\.size\(\)\s*==\s*0/.test(rules), 'Empty membership must deny non-admin access.'],
    ['RANK_BYPASS', /function\s+inPrj\(pid\)[^\n]*myRank\(\)\s*>=\s*90/.test(rules), 'Project authorization cannot inherit a broad rank bypass.'],
    ['UNFILTERED_PROJECT_QUERY', /DB\.col\(['"]projects['"]\)\.get\(\)/.test(projects), 'Cloud query must match explicit UID-membership rules; verify authorized admin path separately.'],
    ['LOCAL_EMPTY_TEAM_BYPASS', /function\s+prjSees\(P\)[^\n]*!P\.team\.length/.test(projects), 'Configured cloud UI must not treat an empty team as public.'],
    ['LEGACY_MAIN_GLOBAL_PATH', /PV\.PID\s*===\s*['"]main['"]/.test(registry), 'Review and migrate or isolate legacy main/global path before shared deployment; do not blindly delete it.']
  ];
  return checks.map(([id,blocked,explanation])=>({id,blocked,explanation}));
}
if(require.main===module){
  let checks;
  try{
    checks=assess(read('firestore.rules'), read('src/04-office/04-tasks-office-38-projects.js'),read('src/01-core/01-core-registry-01b-project.js'));
  }catch(e){
    console.error('BLOCKED: required source file missing or unreadable. No release asserted.');
    process.exitCode=2; return;
  }
  const blockers=checks.filter(x=>x.blocked);
  for(const c of checks) console.log((c.blocked?'BLOCKED':'pattern absent; manual verification required')+' '+c.id+' — '+c.explanation);
  console.log('Known-pattern gate: '+blockers.length+'/' +checks.length+' blocked. This does not certify safety.');
  console.log('MANDATORY separate gates: emulator cross-project tests, explicit trusted admin provisioning, cache and revocation tests, verified source/artifact build, privacy and customer approval.');
  if(blockers.length) process.exitCode=1;
}
module.exports={assess};
