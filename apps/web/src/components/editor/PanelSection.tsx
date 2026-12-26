'use client';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { type LeftPanel, useEditorLayout } from '@/lib/client/editorLayout';

/** One panel of the left column: a header that folds it, and a body that scrolls. Open panels share the height. */
export function PanelSection({ id, title, actions, children }: { id: LeftPanel; title: string; actions?: React.ReactNode; children: React.ReactNode }) {
  const open = useEditorLayout((s) => s.leftPanels[id]);
  const toggle = useEditorLayout((s) => s.toggleLeftPanel);
  return (
    <section className={`flex flex-col min-h-0 border-b border-line ${open ? `basis-0 ${id === 'layers' ? 'flex-2' : 'flex-1'}` : 'shrink-0'}`}>
      <div className="editor-panel-header">
        <button className="flex items-center gap-1 flex-1 min-w-0 h-full panel-title" aria-expanded={open} onClick={() => toggle(id)}>
          {open ? <ChevronDown size={12} className="text-t2" /> : <ChevronRight size={12} className="text-t2" />}
          <span className="truncate">{title}</span>
        </button>
        {open && actions}
      </div>
      {open && children}
    </section>
  );
}
