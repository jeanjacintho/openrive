import { ArtboardDoc, CoreObj } from '@openrive/rive/document';
import { childrenOf, findObj, isAncestor } from '@openrive/rive/ops';
import { isA } from '@openrive/rive/schema';

export interface MaskPlan {
  source: CoreObj;
  targets: string[];
  /** Drawables to hide so the mask shape itself does not paint. */
  hideIds: string[];
}

/**
 * Plans "use front shape as mask": objects earlier in the array draw on top,
 * so the front-most selected shape/group becomes the mask for the others.
 */
export function maskPlan(ab: ArtboardDoc, selection: string[]): MaskPlan | null {
  if (selection.length < 2) return null;
  const ordered = ab.objects.filter((o) => selection.includes(o.id)).map((o) => o.id);
  const [sourceId, ...rest] = ordered;
  if (!sourceId) return null;
  const source = findObj(ab, sourceId);
  if (!source) return null;
  const isGroup = source.type === 'Node' && childrenOf(ab, source.id).length > 0;
  if (source.type !== 'Shape' && !isGroup) return null;
  const targets = rest.filter((id) => !!findObj(ab, id) && !isAncestor(ab, sourceId, id) && !isAncestor(ab, id, sourceId));
  if (!targets.length) return null;
  const hideIds = isA(source.type, 'Drawable')
    ? [source.id]
    : ab.objects.filter((o) => isA(o.type, 'Drawable') && isAncestor(ab, source.id, o.id)).map((o) => o.id);
  return { source, targets, hideIds };
}
