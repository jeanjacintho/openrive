import { ArtboardDoc } from '@openrive/rive/document';
import { findObj, parentIdOf } from '@openrive/rive/ops';
import { isA } from '@openrive/rive/schema';

/** Ancestors of an object, outermost first, ending with the object itself. */
export function ancestorChain(ab: ArtboardDoc, id: string): string[] {
  const chain: string[] = [];
  let cur: string | null = id;
  while (cur && cur !== ab.artboard.id) {
    chain.unshift(cur);
    const o = findObj(ab, cur);
    cur = o ? parentIdOf(ab, o) : null;
  }
  return chain;
}

export interface SelectOptions {
  selection: string[];
  /** double click: go one level deeper */
  drill: boolean;
  /** 'group' picks the outermost group, 'object' picks what is under the cursor */
  mode: 'group' | 'object';
  /** group the user entered: selection starts one level inside it */
  context: string | null;
}

/**
 * Decides what a click selects. In group mode a click picks the outermost group,
 * and double-clicking enters it so the next click picks inside. In object mode a
 * click picks the shape itself, whatever it is nested in.
 */
export function resolveSelectable(ab: ArtboardDoc, hitId: string, o: SelectOptions): string {
  const chain = ancestorChain(ab, hitId);
  if (!chain.length) return hitId;
  if (o.mode === 'object') return hitId;

  // inside an entered group, treat its children as the top level
  const contextIndex = o.context ? chain.indexOf(o.context) : -1;
  const floor = contextIndex >= 0 ? contextIndex + 1 : 0;

  for (let i = chain.length - 1; i >= floor; i--) {
    if (o.selection.includes(chain[i]!)) {
      // clicking inside a selected group: keep it, or drill one level deeper on double click
      return o.drill && i + 1 < chain.length ? chain[i + 1]! : chain[i]!;
    }
  }
  // if a sibling inside a group is selected, stay at that depth
  for (const sel of o.selection) {
    const selected = findObj(ab, sel);
    const parent = selected ? parentIdOf(ab, selected) : null;
    const idx = parent ? chain.indexOf(parent) : -1;
    if (idx >= Math.max(0, floor - 1) && idx + 1 < chain.length) return chain[idx + 1]!;
  }
  const pick = chain[Math.min(floor, chain.length - 1)]!;
  return o.drill && floor + 1 < chain.length ? chain[floor + 1]! : pick;
}

/** True when the object can be entered (a group with children). */
export function isEnterable(ab: ArtboardDoc, id: string): boolean {
  const o = findObj(ab, id);
  if (!o || !isA(o.type, 'Node') || o.type === 'Shape' || o.type === 'Text') return false;
  return ab.objects.some((c) => parentIdOf(ab, c) === id);
}

