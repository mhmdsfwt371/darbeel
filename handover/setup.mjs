/* The buyer's own tool. Needs Node 20 or later and nothing else.
   key.json is the service key downloaded from your own Firebase project. Keep it off the site and out of messages.
     node setup.mjs owner you@company.com "Your name"    makes the owner's account and prints a first password once
     node setup.mjs backup <new folder>                  copies every record to files on this computer
     node setup.mjs restore <folder>                     puts those records back (it adds and replaces, it never deletes) */
import { createSign, randomBytes } from 'crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'fs';
import path from 'path';
const E = process.env, emu = !!E.FIRESTORE_EMULATOR_HOST;
const key = emu ? { project_id:E.PROJECT } : JSON.parse(readFileSync('key.json', 'utf8')), P = key.project_id;
const AUTH = (emu ? 'http://' + E.FIREBASE_AUTH_EMULATOR_HOST + '/' : 'https://') + 'identitytoolkit.googleapis.com/v1/projects/' + P, FS = (emu ? 'http://' + E.FIRESTORE_EMULATOR_HOST : 'https://firestore.googleapis.com') + '/v1/projects/' + P + '/databases/(default)/documents';
const b64 = x => Buffer.from(typeof x === 'string' ? x : JSON.stringify(x)).toString('base64url');
async function token() {
  if (emu) return 'owner';
  const now = Math.floor(Date.now() / 1000), head = b64({ alg:'RS256', typ:'JWT' }) + '.' + b64({ iss:key.client_email, scope:'https://www.googleapis.com/auth/cloud-platform https://www.googleapis.com/auth/identitytoolkit', aud:'https://oauth2.googleapis.com/token', iat:now, exp:now + 3600 });
  const r = await fetch('https://oauth2.googleapis.com/token', { method:'POST', headers:{ 'Content-Type':'application/x-www-form-urlencoded' }, body:new URLSearchParams({ grant_type:'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion:head + '.' + createSign('RSA-SHA256').update(head).sign(key.private_key, 'base64url') }) });
  const j = await r.json(); if (!j.access_token) throw Error('Google refused the key: ' + (j.error_description || j.error)); return j.access_token;
}
const T = await token();
async function api(url, method = 'GET', body) { const r = await fetch(url, { method, headers:{ Authorization:'Bearer ' + T, 'Content-Type':'application/json' }, body:body && JSON.stringify(body) }), t = await r.text(); if (!r.ok) throw Error(r.status + ' ' + t.slice(0, 300)); return t ? JSON.parse(t) : {}; }
const [cmd, a, b] = process.argv.slice(2);

async function owner(email, name) {
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email || '') || !name) throw Error('Write the e-mail, then the name between quotes.');
  let u = (await api(AUTH + '/accounts:lookup', 'POST', { email:[email] })).users?.[0], pass = '';
  if (!u) { pass = randomBytes(12).toString('base64url'); u = await api(AUTH + '/accounts', 'POST', { email, password:pass, displayName:name }); }
  await api(AUTH + '/accounts:update', 'POST', { localId:u.localId, customAttributes:JSON.stringify({ project_admin:true }) });
  const s = v => ({ stringValue:v }), y = v => ({ booleanValue:v }), fields = { name:s(name), user:s(email), role:s('admin'), org:s('main'), active:y(true), _at:{ integerValue:String(Date.now()) } }; if (pass) fields.mustChange = y(true);
  await api(FS + '/users/' + u.localId + '?' + Object.keys(fields).map(k => 'updateMask.fieldPaths=' + k).join('&'), 'PATCH', { fields });
  console.log(pass ? 'Owner made. First password, shown once: ' + pass : 'This account is the owner now. Its password did not change.');
}
async function* docs(at = '') {
  let page = '';
  const cols = []; do { const r = await api(FS + at + ':listCollectionIds', 'POST', { pageSize:300, pageToken:page }); cols.push(...(r.collectionIds || [])); page = r.nextPageToken || ''; } while (page);
  for (const c of cols) { let p = ''; do { const r = await api(FS + at + '/' + encodeURIComponent(c) + '?pageSize=300&showMissing=true' + (p ? '&pageToken=' + p : '')); for (const d of r.documents || []) { const rel = d.name.split('/documents')[1]; if (d.fields) yield { path:rel, fields:d.fields }; yield* docs(rel); } p = r.nextPageToken || ''; } while (p); }
}
async function backup(dir) {
  if (!dir || existsSync(dir)) throw Error('Give a folder that does not exist yet.'); mkdirSync(dir, { recursive:true });
  let n = 0, part = 0, buf = []; const put = () => { if (buf.length) writeFileSync(path.join(dir, 'records-' + String(++part).padStart(4, '0') + '.jsonl'), buf.join('\n')); buf = []; };
  for await (const d of docs()) { buf.push(JSON.stringify(d)); if (++n % 500 === 0) put(); } put();
  writeFileSync(path.join(dir, 'backup.json'), JSON.stringify({ project:P, at:new Date().toISOString(), records:n })); console.log(n, 'records copied. Passwords stay with Google and are not in the copy.');
}
async function restore(dir) {
  const m = JSON.parse(readFileSync(path.join(dir, 'backup.json'), 'utf8')); let n = 0;
  for (const f of readdirSync(dir).filter(x => /^records-\d+\.jsonl$/.test(x)).sort()) for (const l of readFileSync(path.join(dir, f), 'utf8').split('\n')) { const d = JSON.parse(l); await api(FS + d.path.split('/').map(encodeURIComponent).join('/'), 'PATCH', { fields:d.fields }); n++; }
  if (n !== m.records) throw Error('Expected ' + m.records + ' records, put back ' + n); console.log(n, 'records put back.');
}
await ({ owner:() => owner(a, b), backup:() => backup(a), restore:() => restore(a) }[cmd] || (() => { console.log(readFileSync(new URL(import.meta.url), 'utf8').split('*/')[0].slice(3)); }))();
