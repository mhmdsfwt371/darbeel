import { readFileSync, writeFileSync } from 'fs';
import { srcFiles } from './lib/src.mjs';

const FILES = srcFiles();

const { buildParts, CHUNK_FILE } = await import('./lib/src.mjs');
const parts = await buildParts('src', { ship: true });
const out = parts.index;
if (process.argv.includes('--check')){
  const cur = readFileSync('index.html', 'utf8'), curChunk = (() => { try { return readFileSync(CHUNK_FILE, 'utf8'); } catch (e){ return ''; } })();
  if (cur !== out || curChunk !== parts.chunk || readFileSync('sw.js', 'utf8') !== parts.sw){ console.log('✗ index.html / ' + CHUNK_FILE + ' ليسا ناتجَ src/ — عدِّل src/ ثم node scripts/build.mjs'); process.exit(1); }
  console.log('✓ index.html + ' + CHUNK_FILE + ' = build(src/) —', FILES.length, 'ملفات'); process.exit(0);
}
writeFileSync('index.html', out); writeFileSync(CHUNK_FILE, parts.chunk); writeFileSync('sw.js', parts.sw);
console.log('built index.html (' + Math.round(out.length / 1024) + ' KB) + ' + CHUNK_FILE + ' (' + Math.round(parts.chunk.length / 1024) + ' KB) from', FILES.length, 'files');
