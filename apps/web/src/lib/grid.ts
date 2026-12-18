/** Rounds a value to the nearest multiple of the grid spacing. */
export function snapToGrid(value: number, grid: number): number {
  return grid > 0 ? Math.round(value / grid) * grid : value;
}
