export interface PopoverPositionInput {
  anchor: { left: number; top: number; bottom: number; right: number };
  box: { width: number; height: number };
  viewport: { width: number; height: number };
  align: 'start' | 'end';
}

export interface PopoverPosition {
  left: number;
  top: number;
  maxHeight: number;
  flip: boolean;
}

const MARGIN = 8;
const GAP = 6;

/** Computes a clamped position for an anchored popover, flipping above when needed. */
export function computePopoverPosition({ anchor, box, viewport, align }: PopoverPositionInput): PopoverPosition {
  const below = viewport.height - anchor.bottom - GAP - MARGIN;
  const above = anchor.top - GAP - MARGIN;
  // prefer below, unless it does not fit there and there is more room above
  const flip = box.height > below && above > below;
  const maxHeight = Math.max(120, flip ? above : below);
  const height = Math.min(box.height, maxHeight);
  const top = flip
    ? Math.max(MARGIN, anchor.top - GAP - height)
    : Math.min(anchor.bottom + GAP, viewport.height - MARGIN - height);
  const wanted = align === 'end' ? anchor.right - box.width : anchor.left;
  const left = Math.min(Math.max(MARGIN, wanted), Math.max(MARGIN, viewport.width - MARGIN - box.width));
  return { left, top, maxHeight, flip };
}
