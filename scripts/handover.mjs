/* node scripts/handover.mjs <new folder> <config.json>: a whole copy for one buyer, on the buyer's own cloud.
   config: { "company":"...", "firebase":{ apiKey, authDomain, projectId, storageBucket, messagingSenderId, appId } }
   No sample project, no sample people, no sample map, no address of ours, no imagery we have no licence to pass on. */
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync, copyFileSync } from 'fs';
import { createHash } from 'crypto';
import { execFileSync } from 'child_process';
import os from 'os';
import path from 'path';

const [out, cfgFile] = process.argv.slice(2);
if (!out || !cfgFile || existsSync(out)) { console.log('Give a folder that does not exist yet, and the config file.'); process.exit(2); }
const cfg = JSON.parse(readFileSync(cfgFile, 'utf8')), F = cfg.firebase || {};
for (const k of ['apiKey', 'authDomain', 'projectId', 'appId']) if (!/^[\w.:-]+$/.test(F[k] || '')) throw Error('config: firebase.' + k + ' is missing or odd');
if (!cfg.company || /[<>"'\\]/.test(cfg.company)) throw Error('config: company is missing or odd');

const W = mkdtempSync(path.join(os.tmpdir(), 'handover-'));
for (const f of ['src', 'scripts', 'i18n', 'vendor', 'fonts', 'icon-192.png', 'icon-512.png', 'manifest.json', 'manifest.webmanifest', 'sw.js', 'templates', 'firestore.rules', 'firestore.indexes.json', 'package.json']) cpSync(f, path.join(W, f), { recursive:true });
for (const d of ['layers', 'maps']) { mkdirSync(path.join(W, d)); writeFileSync(path.join(W, d, '.keep'), ''); }
const edit = (f, ...pairs) => { let s = readFileSync(path.join(W, f), 'utf8'); for (const [a, b] of pairs) { const n = typeof a === 'string' ? s.split(a).length - 1 : (s.match(a) || []).length; if (n !== 1) throw Error(f + ': found ' + n + ' times: ' + String(a).slice(0, 60)); s = s.replace(a, () => b); } writeFileSync(path.join(W, f), s); };
const HOSTS = ['identitytoolkit.googleapis.com', 'securetoken.googleapis.com', 'firestore.googleapis.com'];

edit('src/01-core/01-core-registry-04-engine-storage.js', [/PV\.FB_CFG = \{[^}]*\};/, 'PV.FB_CFG = ' + JSON.stringify(F) + ';'], ['PV.NET_ALLOW = [];', 'PV.NET_ALLOW = ' + JSON.stringify(HOSTS) + ';']);
const EMPTY = '{"z":[],"t":[],"w":[],"co":[],"dm":[],"g":[],"p":[]}';
edit('src/01-core/01-core-registry-07-blackbox-registry.js', [/^var SITES_RAW = \{.*$/m, 'var SITES_RAW = ' + EMPTY + ';']);
edit('src/01-core/01-core-registry-01b-project.js', ["name:'مشروع دربيل'", "name:'اختر مشروعًا'"]);
edit('src/05-map/05-lifecycle-map-00-drawn-base.js', ['PV.MAP_DRAWN = true;', 'PV.MAP_DRAWN = false;']);
/* The satellite pictures belong to their owner and need the buyer's own account; until then both buttons show the street map. */
edit('src/03z-shared/03z-shared-14-from-tasks-office-14-pull-scope-listen-map.js', ["esri: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'", "esri: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'"]);
writeFileSync(path.join(W, 'src/01-core/01-core-registry-04c-demo-seed.js'), '/* No sample data in this copy. */\nPV.DEMO_PASS = \'\'; PV.DEMO_USERS = null; PV.DEMO_ENTRY = []; PV.DEMO_PLAN = [];\nfunction demoSeed(){}\n');
writeFileSync(path.join(W, 'src/01-core/01-core-registry-04e-demo-projects.js'), 'function demoProjects(){}\n');
{ const f = 'src/05-map/05-lifecycle-map-09-role-switch-login-install.js'; edit(f, [/https:\/\/safwat-solutions-studio[^"]*/, '#']); }
{ const f = 'src/00-shell/00-head.html'; let s = readFileSync(path.join(W, f), 'utf8'); s = s.replace(/ https:\/\/server\.arcgisonline\.com/g, '').replace("connect-src 'self'", "connect-src 'self' " + HOSTS.map(h => 'https://' + h).join(' ')); writeFileSync(path.join(W, f), s); }
/* Hints that show what a point's number looks like. */
{ const go = d => readdirSync(d).forEach(f => { const p = path.join(d, f); if (statSync(p).isDirectory()) return go(p); if (!/\.js$/.test(f)) return; const s = readFileSync(p, 'utf8'), r = s.replace(/DRB-(BSN|TLL)-CMP-\d+/g, 'P01-T1-0001'); if (r !== s) writeFileSync(p, r); }); go(path.join(W, 'src')); go(path.join(W, 'i18n')); }
execFileSync(process.execPath, ['scripts/build.mjs'], { cwd:W, stdio:'pipe' });

const site = path.join(out, 'site'); mkdirSync(site, { recursive:true });
for (const f of ['index.html', 'app-office.js', 'sw.js', 'manifest.json', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'i18n', 'vendor', 'fonts', 'templates']) cpSync(path.join(W, f), path.join(site, f), { recursive:true });
for (const f of ['firestore.rules', 'firestore.indexes.json']) copyFileSync(f, path.join(out, f));
for (const f of ['src', 'scripts', 'i18n', 'layers', 'maps', 'templates', 'icon-192.png', 'icon-512.png', 'manifest.webmanifest', 'sw.js', 'index.html', 'app-office.js', 'package.json']) cpSync(path.join(W, f), path.join(out, 'source', f), { recursive:true });
for (const f of ['handover.mjs', 'site.mjs']) rmSync(path.join(out, 'source/scripts', f));
execFileSync(process.execPath, ['scripts/build.mjs', '--check'], { cwd:path.join(out, 'source'), stdio:'pipe' });
for (const f of readdirSync('handover')) copyFileSync(path.join('handover', f), path.join(out, f));
copyFileSync('vendor/README.md', path.join(out, 'THIRD-PARTY.md'));
writeFileSync(path.join(out, 'firebase.json'), JSON.stringify({ firestore:{ rules:'firestore.rules', indexes:'firestore.indexes.json' }, hosting:{ public:'site', headers:[{ source:'/@(index.html|sw.js)', headers:[{ key:'Cache-Control', value:'no-cache' }] }] } }, null, 1));
writeFileSync(path.join(out, '.firebaserc'), JSON.stringify({ projects:{ default:F.projectId } }));
rmSync(W, { recursive:true });

/* Nothing of ours, of the sample, or of anyone else may be left. */
const walk = d => readdirSync(d).flatMap(f => { const p = path.join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; }), files = walk(out);
const BAD = [/moistwasp|safwat|Safwat/, /Darbeel@2027/, /مزدلف|نُ?سك\b/, /AFAQY|afaqy|أفاقي|آفاقي/, /server\.arcgisonline/, /DRB-(BSN|TLL)-CMP-\d/, /-----BEGIN [A-Z ]*PRIVATE KEY/];
const hit = files.filter(f => /\.(html|js|json|mjs|md|cjs|rules|webmanifest)$/.test(f) && !/[\\/]vendor[\\/]/.test(f)).flatMap(f => { const s = readFileSync(f, 'utf8'); return BAD.filter(b => b.test(s)).map(b => path.relative(out, f) + ' ' + b); });
if (hit.length) { console.log('left over:\n' + hit.join('\n')); process.exit(1); }
writeFileSync(path.join(out, 'FILES.sha256'), files.map(f => createHash('sha256').update(readFileSync(f)).digest('hex') + '  ' + path.relative(out, f).split('\\').join('/')).sort().join('\n') + '\n');
console.log(files.length, 'files for', cfg.company, '- nothing left over');
