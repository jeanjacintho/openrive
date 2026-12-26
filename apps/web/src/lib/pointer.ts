/** Follows a drag on the window until the pointer is released or cancelled. */
export function trackPointer(move: (event: PointerEvent) => void, end?: (event: PointerEvent) => void) {
  const stop = (event: PointerEvent) => {
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', stop);
    window.removeEventListener('pointercancel', stop);
    end?.(event);
  };
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', stop);
  window.addEventListener('pointercancel', stop);
}
