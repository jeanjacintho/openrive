'use client';
import type { ReactNode } from 'react';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from './components/dialog';
import { cn } from './lib/utils';

export interface ModalProps {
  title?: ReactNode;
  /** panel width in pixels (default 460) */
  width?: number;
  /** extra layout classes for the panel */
  className?: string;
  /** rendered on the right of the header, before the close button */
  headerRight?: ReactNode;
  /** hides the × button (dialogs that only close through their own buttons) */
  hideClose?: boolean;
  /** footer row, right aligned */
  footer?: ReactNode;
  children: ReactNode;
  onClose: () => void;
}

export function Modal({ title, width = 460, className = '', headerRight, hideClose, footer, children, onClose }: ModalProps) {
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        showCloseButton={!hideClose}
        className={cn('max-h-[calc(100dvh-2rem)] gap-0 overflow-y-auto p-0 text-xs sm:max-w-none', className)}
        style={{ width, maxWidth: 'calc(100vw - 2rem)' }}
      >
        {(title || headerRight) && (
          <DialogHeader className="min-h-12 flex-row items-center gap-3 border-b border-border px-4 py-2 pe-12">
            {title ? <DialogTitle className="min-w-0 flex-1">{title}</DialogTitle> : <DialogTitle className="sr-only">OpenRive dialog</DialogTitle>}
            {headerRight}
          </DialogHeader>
        )}
        {!title && !headerRight && <DialogTitle className="sr-only">OpenRive dialog</DialogTitle>}
        {children}
        {footer && <DialogFooter className="border-t border-border p-4">{footer}</DialogFooter>}
      </DialogContent>
    </Dialog>
  );
}
