import { newDoc, newParametricShape } from '@openrive/rive/factory';
import { exportRiv, importRiv } from '@openrive/rive/document';
import { writeFileSync } from 'fs';
const doc = newDoc('Main');
const ab = doc.artboards[0];
ab.objects.push(...newParametricShape('rectangle', ab.id, 250, 250, 200, 120, 0xff57a5e0));
ab.objects.push(...newParametricShape('star', ab.id, 120, 120, 100, 100, 0xffffcc00));
const bytes = exportRiv(doc);
writeFileSync('scripts/test-out.riv', bytes);
const back = importRiv(bytes);
const bytes2 = exportRiv(back);
const identical = Buffer.from(bytes).equals(Buffer.from(bytes2));
console.log('bytes', bytes.length, bytes2.length, identical ? 'IDENTICAL' : 'DIFF');
if (!identical) process.exitCode = 1;
console.log(back.artboards[0].objects.map(o => o.type + ' ' + JSON.stringify(o.props)).join('\n'));
console.log(JSON.stringify(back.artboards[0].stateMachines[0], null, 0));

// every starter template must export, re-import and re-export identically
import { readFileSync as readFont } from 'fs';
import { TEMPLATES } from '@openrive/rive/templates';
const font = { name: 'Inter', bytes: new Uint8Array(readFont('apps/web/public/fonts/Inter-Regular.ttf')) };
for (const t of TEMPLATES) {
  const a = exportRiv(t.build(font));
  const b = exportRiv(importRiv(a));
  const same = Buffer.from(a).equals(Buffer.from(b));
  console.log(`template ${t.id}: ${a.length} bytes ${same ? 'IDENTICAL' : 'DIFF'}`);
  if (!same) process.exitCode = 1;
}

// clipping helpers: dedupe, placement validation, removal and error handling
import { addClip, clipsOf, removeClip } from '@openrive/rive/api';
const clipDoc = newDoc('Clips');
const clipAb = clipDoc.artboards[0];
const rectObjs = newParametricShape('rectangle', clipAb.id, 100, 100, 100, 100, 0xff000000);
const ellipseObjs = newParametricShape('ellipse', clipAb.id, 150, 150, 100, 100, 0xffff0000);
clipAb.objects.push(...rectObjs, ...ellipseObjs);
const [rect, ellipse] = [rectObjs[0], ellipseObjs[0]];
const clip = addClip(clipDoc, { object: rect.id, source: ellipse.id });
if (addClip(clipDoc, { object: rect.id, source: ellipse.id }) !== clip) throw new Error('addClip should reuse an existing mask');
if (clipsOf(clipAb, rect.id).length !== 1) throw new Error('clipsOf should find the mask');
const expectThrow = (label: string, fn: () => unknown) => {
  try {
    fn();
    throw new Error(`expected ${label} to throw`);
  } catch (e) {
    if (e instanceof Error && e.message.startsWith('expected ')) throw e;
  }
};
expectThrow('self mask', () => addClip(clipDoc, { object: rect.id, source: rect.id }));
ellipse.props.parentId = rect.id;
expectThrow('mask inside clipped object', () => addClip(clipDoc, { object: rect.id, source: ellipse.id }));
ellipse.props.parentId = clipAb.id;
expectThrow('unknown clip id', () => removeClip(clipDoc, { object: rect.id, clipId: 'missing' }));
if (removeClip(clipDoc, { object: rect.id }) !== 1) throw new Error('removeClip should remove one mask');
if (clipsOf(clipAb, rect.id).length !== 0) throw new Error('clipsOf should be empty after removal');
console.log('clip helpers: OK');
