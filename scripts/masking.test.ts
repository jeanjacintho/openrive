// Mask planning: front-most source, type/ancestor validation, hiding the mask shape.
import { newDoc, newParametricShape } from '@openrive/rive/factory';
import { groupObjects } from '@openrive/rive/ops';
import { removeClip } from '@openrive/rive/api';
import { maskPlan } from '../apps/web/src/lib/masking';

const check = (label: string, got: unknown, want: unknown) => {
  if (got !== want) throw new Error(`${label}: expected ${String(want)}, got ${String(got)}`);
};

const doc = newDoc('Masking');
const ab = doc.artboards[0];
const front = newParametricShape('rectangle', ab.id, 100, 100, 80, 80, 0xff000000);
const back = newParametricShape('ellipse', ab.id, 120, 120, 80, 80, 0xffff0000);
const inner = newParametricShape('rectangle', ab.id, 200, 200, 40, 40, 0xff00ff00);
ab.objects.push(...front, ...back, ...inner);
const group = groupObjects(ab, [inner[0].id])!;

const shapePlan = maskPlan(ab, [front[0].id, back[0].id])!;
check('front-most is the mask', shapePlan.source.id, front[0].id);
check('targets are the other selected objects', shapePlan.targets.join(','), back[0].id);
check('shape mask hides itself', shapePlan.hideIds.join(','), front[0].id);

const under = newParametricShape('rectangle', ab.id, 300, 300, 60, 60, 0xff0000ff);
ab.objects.push(...under);
const groupPlan = maskPlan(ab, [group, under[0].id])!;
check('group can be a mask', groupPlan.source.id, group);
check('group mask targets other selections', groupPlan.targets.join(','), under[0].id);
check('group mask hides its drawable children', groupPlan.hideIds.join(','), inner[0].id);

check('group plus its child is rejected', maskPlan(ab, [group, inner[0].id]), null);
check('single selection is rejected', maskPlan(ab, [front[0].id]), null);
check('removeClip tolerates objects with no masks', removeClip(doc, { object: front[0].id }), 0);
console.log('masking helpers: OK');
