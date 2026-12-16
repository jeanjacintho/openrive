// Round-trips every .riv in a folder through import -> export: unmodified files must come back byte-identical.
// Usage: bun scripts/corpus.test.ts [folder]   (defaults to apps/web/public/examples)
import { readdirSync, readFileSync, statSync } from 'fs';
import { join } from 'path';
import { exportRiv, importRiv } from '@openrive/rive/document';

const dir = (process.argv[2] ?? 'apps/web/public/examples').replace(/\/+$/, '');
let identical = 0, total = 0;
const failures: string[] = [];
const walk = (d: string): string[] =>
  readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : f.endsWith('.riv') ? [join(d, f)] : []));
for (const path of walk(dir)) {
  const f = path.slice(dir.length + 1);
  total++;
  const bytes = new Uint8Array(readFileSync(path));
  try {
    const doc = importRiv(bytes);
    const out = exportRiv(doc);
    if (Buffer.from(out).equals(Buffer.from(bytes))) identical++;
    else failures.push(`${f}: not byte-identical (${bytes.length} -> ${out.length} bytes)`);
    // every parent / keyed object reference should resolve to an object id
    let dangling = 0;
    for (const ab of doc.artboards) {
      for (const o of ab.objects) if (typeof o.props.parentId === 'number') dangling++;
      for (const a of ab.animations) for (const ko of a.children ?? []) if (typeof ko.props.objectId === 'number') dangling++;
    }
    if (dangling) failures.push(`${f}: ${dangling} unresolved references`);
  } catch (e) {
    failures.push(`${f}: ${(e as Error).message}`);
  }
}
console.log({ total, identical });
if (failures.length) console.log(failures.slice(0, 40).join('\n'));
// any difference means an unmodified file would change on save
if (failures.length || total === 0) process.exitCode = 1;
