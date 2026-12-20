'use client';
// A floating panel anchored to a trigger element.
//
// Panels in the editor scroll and clip their contents, so popovers render in a
// portal on document.body. The position is measured after mount instead of
// guessed, which keeps a tall popover (the color picker, for example) on screen
// in every panel: it flips above the trigger when there is more room there, is
// clamped to the viewport, and scrolls internally when it still does not fit.
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { computePopoverPosition } from './popover-position';

export interface PopoverProps {
  /** the element the popover is attached to */
  anchorRef: RefObject<HTMLElement | null>;
  onClose: () => void;
  /** horizontal alignment against the anchor */
  align?: 'start' | 'end';
  className?: string;
  children: ReactNode;
}

export function Popover({ anchorRef, onClose, align = 'end', className = '', children }: PopoverProps) {
  const ref = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const [style, setStyle] = useState<{ left: number; top: number; maxHeight: number } | null>(null);

  useLayoutEffect(() => {
    const place = () => {
      const anchor = anchorRef.current?.getBoundingClientRect();
      const box = ref.current?.getBoundingClientRect();
      if (!anchor || !box) return;
      const next = computePopoverPosition({ anchor, box, viewport: { width: window.innerWidth, height: window.innerHeight }, align });
      const { left, top, maxHeight } = next;
      setStyle((prev) =>
        prev && prev.left === left && prev.top === top && prev.maxHeight === maxHeight ? prev : { left, top, maxHeight },
      );
    };
    place();
    // follow the anchor while panels scroll or the window changes size
    window.addEventListener('scroll', place, true);
    window.addEventListener('resize', place);
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(place);
    if (ref.current) observer?.observe(ref.current);
    return () => {
      window.removeEventListener('scroll', place, true);
      window.removeEventListener('resize', place);
      observer?.disconnect();
    };
  }, [anchorRef, align]);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (!ref.current?.contains(target) && !anchorRef.current?.contains(target)) onCloseRef.current();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        const t = e.target as HTMLElement | null;
        if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT') && ref.current?.contains(t)) return;
        e.stopPropagation();
        onCloseRef.current();
      }
    };
    window.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey, true);
    return () => {
      window.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey, true);
    };
  }, [anchorRef]);

  return createPortal(
    <div
      ref={ref}
      className={`menu fixed z-[300] overflow-auto ${className}`}
      style={{
        left: style?.left ?? -9999,
        top: style?.top ?? -9999,
        maxHeight: style?.maxHeight,
        // hidden until measured, so it never flashes in the wrong place
        visibility: style ? 'visible' : 'hidden',
      }}
      onKeyDown={(e) => e.stopPropagation()}
    >
      {children}
    </div>,
    document.body,
  );
}
