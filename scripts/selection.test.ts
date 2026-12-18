// Selection rules: group vs object click modes, entered context, sibling depth and drill.
import { newDoc, newParametricShape } from '@openrive/rive/factory';
import { groupObjects } from '@openrive/rive/ops';
import { ancestorChain, isEnterable, resolveSelectable } from '../apps/web/src/lib/selection';

const check = (label: string, got: unknown, want: unknown) => {
  if (got !== want) throw new Error(`${label}: expected ${String(want)}, got ${String(got)}`);
};

const doc = newDoc('Selection');
const ab = doc.artboards[0];
const a = newParametricShape('rectangle', ab.id, 100, 100, 50, 50, 0xff000000);
const b = newParametricShape('rectangle', ab.id, 200, 100, 50, 50, 0xffff0000);
ab.objects.push(...a, ...b);
const inner = groupObjects(ab, [a[0].id])!;
const outer = groupObjects(ab, [inner, b[0].id])!;
const leaf = a[0].id;

check('ancestor chain', ancestorChain(ab, leaf).join(','), [outer, inner, leaf].join(','));
check('group click picks outer group', resolveSelectable(ab, leaf, { selection: [], drill: false, mode: 'group', context: null }), outer);
check('object click picks leaf', resolveSelectable(ab, leaf, { selection: [], drill: false, mode: 'object', context: null }), leaf);
check('context picks child', resolveSelectable(ab, leaf, { selection: [], drill: false, mode: 'group', context: inner }), leaf);
check('selected sibling keeps depth', resolveSelectable(ab, leaf, { selection: [b[0].id], drill: false, mode: 'group', context: null }), inner);
check('selected group stays selected', resolveSelectable(ab, leaf, { selection: [inner], drill: false, mode: 'group', context: null }), inner);
check('selected sibling inside context keeps depth', resolveSelectable(ab, leaf, { selection: [b[0].id], drill: false, mode: 'group', context: outer }), inner);
check('drill enters inner group', resolveSelectable(ab, leaf, { selection: [outer], drill: true, mode: 'group', context: null }), inner);
check('drill at leaf stays on leaf', resolveSelectable(ab, leaf, { selection: [leaf], drill: true, mode: 'group', context: inner }), leaf);
check('inner group is enterable', isEnterable(ab, inner), true);
check('leaf is not enterable', isEnterable(ab, leaf), false);
console.log('selection helpers: OK');
