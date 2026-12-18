// Popover placement: below by default, flip above near the bottom, clamp to viewport.
import { computePopoverPosition } from '../packages/ui/src/popover-position';

const check = (label: string, got: unknown, want: unknown) => {
  if (got !== want) throw new Error(`${label}: expected ${JSON.stringify(want)}, got ${JSON.stringify(got)}`);
};
const viewport = { width: 1000, height: 800 };

const below = computePopoverPosition({ anchor: { left: 100, right: 140, top: 100, bottom: 130 }, box: { width: 240, height: 300 }, viewport, align: 'start' });
check('opens below anchor', below.top, 136);
check('aligns start to anchor left', below.left, 100);
check('below does not flip', below.flip, false);

const flipped = computePopoverPosition({ anchor: { left: 900, right: 940, top: 650, bottom: 680 }, box: { width: 240, height: 300 }, viewport, align: 'end' });
check('flips above near bottom', flipped.flip, true);
check('aligns end to anchor right', flipped.left, 700);
check('flipped top fits viewport', flipped.top, 344);

const clamped = computePopoverPosition({ anchor: { left: 10, right: 50, top: 100, bottom: 130 }, box: { width: 240, height: 300 }, viewport, align: 'end' });
check('clamps left to viewport margin', clamped.left, 8);
console.log('popover placement: OK');
