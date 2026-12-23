import { createRequire } from 'module';

let acorn = null;
try { acorn = createRequire(import.meta.url)('acorn'); } catch { acorn = null; }
export function stripJs(js){
  if (!acorn) return js;
  const cm = [];
  acorn.parse(js, { ecmaVersion:2020, sourceType:'script', onComment:cm });
  cm.sort((a, b) => a.start - b.start);
  let out = '', last = 0;
  for (const c of cm){ out += js.slice(last, c.start); last = c.end; }
  out += js.slice(last);
  return out.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n');
}

export function stripPage(html){
  const a = html.indexOf('<script>'), b = html.lastIndexOf('</script>');
  if (a < 0 || b < 0 || b < a) return html;
  return html.slice(0, a + 8) + stripJs(html.slice(a + 8, b)) + html.slice(b);
}
