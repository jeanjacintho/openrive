// SVG importer and high-level API checks with inline fixtures.
// Exits non-zero when any assertion fails.
import { deleteObjectsByRef, addPath, addShape, parseColor } from '@openrive/rive/api';
import { exportRiv, importRiv } from '@openrive/rive/document';
import { newDoc } from '@openrive/rive/factory';
import { importSvg, inspectSvg, parsePathData } from '@openrive/rive/svg';

let failures = 0;
function check(name: string, ok: boolean, detail = '') {
  if (!ok) {
    failures++;
    console.error(`FAIL ${name}${detail ? `: ${detail}` : ''}`);
  } else {
    console.log(`ok   ${name}`);
  }
}
const close = (a: number, b: number, eps = 1e-3) => Math.abs(a - b) < eps;

// compact arc flags
{
  const subs = parsePathData('M0 0a5 5 0 0110 0');
  const verts = subs[0]?.verts ?? [];
  check('compact arc flags produce vertices', verts.length > 1);
  check('compact arc endpoints are finite', verts.every((v) => Number.isFinite(v.x) && Number.isFinite(v.y)));
  check('compact arc ends at 10,0', close(verts[verts.length - 1].x, 10) && close(verts[verts.length - 1].y, 0));
}

// stray number after Z must terminate and be skipped
{
  const subs = parsePathData('M0 0L1 1Z 5');
  check('number after Z is ignored', subs.length === 1 && subs[0].closed && subs[0].verts.length === 2);
}

// currentColor and CSS named colors
{
  const doc = newDoc('colors');
  const ab = doc.artboards[0];
  const svg =
    '<svg viewBox="0 0 24 24" color="#ff0000">' +
    '<path d="M0 0L10 0" fill="none" stroke="currentColor" stroke-width="2"/>' +
    '<rect x="0" y="0" width="4" height="4" fill="orange"/>' +
    '</svg>';
  const { shapes } = importSvg(svg, { artboard: ab });
  const path = shapes.find((s) => s.type === 'Shape' && s.props.name === 'Path 1')!;
  const rect = shapes.find((s) => s.props.name === 'Rectangle 2')!;
  const stroke = ab.objects.find((o) => o.type === 'Stroke' && o.props.parentId === path.id);
  const strokeColor = ab.objects.find((o) => o.type === 'SolidColor' && o.props.parentId === stroke?.id);
  const fill = ab.objects.find((o) => o.type === 'Fill' && o.props.parentId === rect.id);
  const fillColor = ab.objects.find((o) => o.type === 'SolidColor' && o.props.parentId === fill?.id);
  check('currentColor resolves inherited color', strokeColor?.props.colorValue === 0xffff0000, String(strokeColor?.props.colorValue));
  check('currentColor path has no fill', !ab.objects.some((o) => o.type === 'Fill' && o.props.parentId === path.id));
  check('named color orange resolves', fillColor?.props.colorValue === 0xffffa500, String(fillColor?.props.colorValue));
}

// currentColor resolves named colors from attributes and inline styles; inherit uses parent style
{
  const doc = newDoc('colors2');
  const ab = doc.artboards[0];
  const svg =
    '<svg viewBox="0 0 24 24">' +
    '<g fill="red" style="color: orange">' +
    '<path d="M0 0L10 0" stroke="currentColor" stroke-width="2"/>' +
    '<path d="M0 5L10 5" fill="inherit" stroke="none"/>' +
    '</g>' +
    '<svg color="red"><path d="M0 10L10 10" stroke="currentColor"/></svg>' +
    '</svg>';
  const { shapes } = importSvg(svg, { artboard: ab });
  const colorOfShape = (shapeId: string, kind: 'Fill' | 'Stroke') => {
    const paint = ab.objects.find((o) => o.type === kind && o.props.parentId === shapeId);
    return ab.objects.find((o) => o.type === 'SolidColor' && o.props.parentId === paint?.id)?.props.colorValue;
  };
  const p1 = shapes.find((s) => s.props.name === 'Path 1')!;
  const p2 = shapes.find((s) => s.props.name === 'Path 2')!;
  const p3 = shapes.find((s) => s.props.name === 'Path 3')!;
  check('currentColor resolves style color named value', colorOfShape(p1.id, 'Stroke') === 0xffffa500, String(colorOfShape(p1.id, 'Stroke')));
  check('fill="inherit" keeps parent fill', colorOfShape(p2.id, 'Fill') === 0xffff0000, String(colorOfShape(p2.id, 'Fill')));
  check('currentColor resolves nested svg color attribute', colorOfShape(p3.id, 'Stroke') === 0xffff0000, String(colorOfShape(p3.id, 'Stroke')));
}

// stroke width scales with path transform, but not double-scaled for rects
{
  const doc = newDoc('scale');
  const ab = doc.artboards[0];
  const svg =
    '<svg viewBox="0 0 100 100">' +
    '<g transform="scale(10)">' +
    '<path d="M0 0L1 1" fill="none" stroke="#000000" stroke-width="1"/>' +
    '<rect x="0" y="0" width="1" height="1" fill="none" stroke="#000000" stroke-width="1"/>' +
    '</g></svg>';
  const { shapes } = importSvg(svg, { artboard: ab });
  const path = shapes.find((s) => s.props.name === 'Path 1')!;
  const rect = shapes.find((s) => s.props.name === 'Rectangle 2')!;
  const pathStroke = ab.objects.find((o) => o.type === 'Stroke' && o.props.parentId === path.id);
  const rectStroke = ab.objects.find((o) => o.type === 'Stroke' && o.props.parentId === rect.id);
  check('path stroke scales with transform', pathStroke?.props.thickness === 10, String(pathStroke?.props.thickness));
  check('rect keeps scale on shape and stroke at 1', rect.props.scaleX === 10 && rectStroke?.props.thickness === 1);
}

// rgb() with space separators and percentages
{
  check('rgb space-separated', parseColor('rgb(255 0 0)') === 0xffff0000);
  check('rgb percentages', parseColor('rgb(100%,0%,0%)') === 0xffff0000);
  check('rgb slash alpha', parseColor('rgb(255 0 0 / 50%)') === 0x80ff0000);
  let threw = false;
  try {
    parseColor('rgb(nope, 0, 0)');
  } catch {
    threw = true;
  }
  check('rgb rejects non-finite channels', threw);
}

// deleteObjectsByRef rejects deleting the only artboard and cleans up like deleteObjects
{
  const doc = newDoc('delete');
  const ab = doc.artboards[0];
  const shape = addShape(doc, { kind: 'rectangle', x: 0, y: 0, width: 10, height: 10, name: 'Box' });
  let artboardError = false;
  try {
    deleteObjectsByRef(doc, [ab.artboard.id]);
  } catch {
    artboardError = true;
  }
  check('deleting the only artboard is rejected', artboardError);
  check('rejected artboard delete keeps components', ab.objects.some((o) => o.id === shape.id));
  deleteObjectsByRef(doc, ['Box']);
  check('deleting shape ref removes component', !ab.objects.some((o) => o.id === shape.id));
}

// addPath without fill/stroke keeps the factory default paint
{
  const doc = newDoc('path');
  const ab = doc.artboards[0];
  const open = addPath(doc, { points: [{ x: 0, y: 0 }, { x: 10, y: 10 }], closed: false });
  const closed = addPath(doc, { points: [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 0, y: 10 }] });
  const hasPaint = (id: string) => ab.objects.some((o) => (o.type === 'Fill' || o.type === 'Stroke') && o.props.parentId === id);
  check('open path keeps default stroke', hasPaint(open.id));
  check('closed path keeps default fill', hasPaint(closed.id));
}

// inline SVG round-trip through .riv is byte-identical
{
  const svg = '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="40" fill="#00ff00"/></svg>';
  const doc = newDoc('SVG test');
  importSvg(svg, { artboard: doc.artboards[0], x: 50, y: 50 });
  const a = exportRiv(doc);
  const b = exportRiv(importRiv(a));
  check('riv round-trip identical', Buffer.from(a).equals(Buffer.from(b)));
}

if (failures) {
  console.error(`${failures} check(s) failed`);
  process.exitCode = 1;
}
