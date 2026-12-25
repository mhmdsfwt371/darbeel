/* node scripts/site.mjs <folder of darbeel-site>: puts the built demo there. Only published files; the page asks search engines to stay away, and the version name follows what is in it. */
import { copyFileSync, mkdirSync, readFileSync, readdirSync, statSync, unlinkSync, writeFileSync, existsSync } from 'fs';
import { createHash } from 'crypto';
import path from 'path';

const to = process.argv[2]; if (!to || !existsSync(path.join(to, '.nojekyll'))) { console.log('Give the darbeel-site folder.'); process.exit(2); }
const ROOTS = ['app-office.js', 'fonts', 'i18n', 'icon-192.png', 'icon-512.png', 'index.html', 'layers', 'manifest.json', 'manifest.webmanifest', 'maps', 'poly.json', 'season2026.json', 'sw.js', 'templates', 'vendor'];
const walk = (r, b = '') => { const p = path.join(r, b); return statSync(p).isDirectory() ? readdirSync(p).flatMap(f => walk(r, b + '/' + f)) : [b]; };
const files = ROOTS.flatMap(r => walk('.', r));
const META = '<meta name="robots" content="noindex">', html = readFileSync('index.html', 'utf8'); if (html.split(META).length !== 2) throw Error('robots line not found once');
const page = html.replace(META, '<meta name="robots" content="noindex,nofollow,noarchive">'), sw0 = readFileSync('sw.js', 'utf8'), name = /const CACHE = '(darbeel-v[\d.]+)-[0-9a-f]{8}';/; if (!name.test(sw0)) throw Error('version line not found');
const h = createHash('sha256'); h.update(page); files.filter(f => f !== 'index.html' && f !== 'sw.js').sort().forEach(f => { h.update(f); h.update(readFileSync(f)); }); h.update(sw0.replace(name, ''));
const sw = sw0.replace(name, (_, v) => `const CACHE = '${v}-${h.digest('hex').slice(0, 8)}';`);
files.forEach(f => { mkdirSync(path.dirname(path.join(to, f)), { recursive: true }); if (f === 'index.html') writeFileSync(path.join(to, f), page); else if (f === 'sw.js') writeFileSync(path.join(to, f), sw); else copyFileSync(f, path.join(to, f)); });
const keep = new Set([...files, '.nojekyll']); walk(to).map(f => f.replace(/^\//, '')).filter(f => !f.startsWith('.git/') && !keep.has(f)).forEach(f => { unlinkSync(path.join(to, f)); console.log('removed', f); });
console.log(files.length, 'files,', name.exec(sw) ? /const CACHE = '([^']+)'/.exec(sw)[1] : '?');
