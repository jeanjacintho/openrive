// Grid snapping helper: nearest multiple, with fallback when grid is off.
import { snapToGrid } from '../apps/web/src/lib/grid';

const check = (label: string, got: number, want: number) => {
  if (got !== want) throw new Error(`${label}: expected ${want}, got ${got}`);
};
check('rounds to nearest grid line', snapToGrid(24, 20), 20);
check('rounds up at the midpoint', snapToGrid(30, 20), 40);
check('handles negative values', snapToGrid(-24, 20), -20);
check('non-positive grid leaves value unchanged', snapToGrid(24.5, 0), 24.5);
console.log('grid helpers: OK');
