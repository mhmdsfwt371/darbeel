import { readdirSync, statSync, readFileSync } from 'fs';
import { join, relative } from 'path';
import { createHash } from 'crypto';
function walk(d){ return readdirSync(d).sort().flatMap(f => { const p = join(d, f).split('\\').join('/'); return statSync(p).isDirectory() ? walk(p) : [p]; }); }
export function srcFiles(root = 'src'){
  const out = [];
  (function walk(d){ for (const f of readdirSync(d).sort()){ const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else if (/\.(html|js)$/.test(f)) out.push(relative(root, p).split('\\').join('/')); } })(root);
  return out.sort();
}
export function srcPaths(root = 'src'){ return srcFiles(root).map(f => root + '/' + f); }
export function srcJs(root = 'src'){ return srcPaths(root).filter(f => f.endsWith('.js')); }
export function srcConcat(root = 'src'){ return srcPaths(root).map(f => readFileSync(f, 'utf8')).join(''); }
export function srcFind(re, root = 'src'){ return srcPaths(root).find(f => re.test(readFileSync(f, 'utf8'))); }

export const CHUNK_DIRS = ['03zz-late', '04-office', '06-oversight', '07-reports'];
export const CHUNK_FILE = 'app-office.js';
export function isChunkFile(rel){ return CHUNK_DIRS.some(d => rel.startsWith(d + '/')); }
export function coreFiles(root = 'src'){ return srcFiles(root).filter(f => !isChunkFile(f)); }
export function chunkFiles(root = 'src'){ return srcFiles(root).filter(isChunkFile); }
export function appVersion(root = 'src'){ const m = readFileSync(root + '/00-shell/00-head.html', 'utf8').match(/نسخة (V\d+\.\d+)/); return m ? m[1] : 'V0'; }
export const CHUNK_TRAILER = "\n/* end of app-office.js */\nif (typeof drbChunkReady === 'function') drbChunkReady();\n";

async function minJs(js){
  let terser;
  try { terser = await import('terser'); } catch { return js; }
  const r = await terser.minify(js, { compress: false, mangle: false, format: { comments: false, ascii_only: false, inline_script: true, keep_quoted_props: true, quote_style: 3 }    });
  if (!r || typeof r.code !== 'string' || !r.code.length) throw new Error('تعذّر تصغيرُ الشيفرة');
  return r.code;
}
export async function buildParts(root = 'src', opt = {}){
  const { stripJs } = await import('./strip.mjs');
  const read = f => readFileSync(root + '/' + f, 'utf8');
  const head = read('00-shell/00-head.html'), tail = read('99-shell/99-tail.html');
  const core = coreFiles(root).filter(f => f.endsWith('.js')).map(read).join('');
  const chunk = chunkFiles(root).map(read).join('');
  const ver = appVersion(root);
  let coreJs = stripJs(core), chunkJs = stripJs(chunk) + CHUNK_TRAILER;
  const full = head + coreJs + '\n' + chunkJs + tail;
  if (opt.ship){ coreJs = await minJs(regAsJsonParse(coreJs)); chunkJs = (await minJs(chunkJs)) + '\n'; }
  /* The second file and the offline copy are named by their content, so a returning visitor always gets the pair that belongs together. */
  const hash = (...a) => { const h = createHash('sha256'); a.forEach(x => h.update(x)); return h.digest('hex').slice(0, 8); };
  const ref = CHUNK_FILE + '?v=' + ver.replace(/^V/, '') + '-' + hash(chunkJs);
  const tag = '</script>\n<script defer src="' + ref + '"></script>';
  const index = head + coreJs + tag + tail.slice('</script>'.length);
  const swSrc = readFileSync('sw.js', 'utf8').replace(/^const CACHE = '[^']*';$/m, "const CACHE = '';").replace(/'\.\/app-office\.js\?v=[^']*'/, "'./" + ref + "'");
  const assets = ['manifest.webmanifest', 'icon-192.png', 'icon-512.png'].concat(readdirSync('i18n').sort().map(f => 'i18n/' + f), walk('layers'), walk('maps'), walk('templates')).map(f => readFileSync(f));
  const sw = swSrc.replace("const CACHE = '';", "const CACHE = 'darbeel-" + ver.toLowerCase() + '-' + hash(index, chunkJs, swSrc, ...assets) + "';");
  return { index, chunk:chunkJs, full, ver, sw };
}

let _full = null;
export async function appHtml(root = 'src'){ if (!_full) _full = (await buildParts(root)).full; return _full; }

export function regAsJsonParse(js){
  const m = /var SITES_RAW\s*=\s*\{/.exec(js); if (!m) return js;
  const at = m.index + m[0].length - 1;
  let depth = 0, str = false, esc = false, end = -1;
  for (let i = at; i < js.length; i++){
    const c = js[i];
    if (str){ if (esc) esc = false; else if (c === '\\') esc = true; else if (c === '"') str = false; continue; }
    if (c === '"') str = true; else if (c === '{') depth++; else if (c === '}' && --depth === 0){ end = i + 1; break; }
  }
  if (end < 0) return js;
  const json = js.slice(at, end); JSON.parse(json);
  const lit = "'" + json.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029').replace(/<\/script/gi, '<\\/script') + "'";
  return js.slice(0, at) + 'JSON.parse(' + lit + ')' + js.slice(end);
}
