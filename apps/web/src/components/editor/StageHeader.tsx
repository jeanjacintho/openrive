'use client';
import { ChevronDown, Frame, Maximize2, Square, X } from 'lucide-react';
import { useActiveArtboard, useEditor } from '@/lib/store/editor';
import { runAction } from './actions';
import { act, openContextMenu, sep } from './ContextMenu';

/** The strip above the canvas. It turns blue while a state machine plays, because clicks then go to the artwork. */
export function StageHeader() {
  const ab = useActiveArtboard();
  const zoom = useEditor((s) => s.view.zoom);
  const previewing = useEditor((s) => s.previewing);
  const stateMachineId = useEditor((s) => s.stateMachineId);

  if (previewing) {
    const name = ab?.stateMachines.find((m) => m.id === stateMachineId)?.props.name;
    return (
      <div className="editor-strip bg-editor-accent-strong text-white">
        <button className="flex items-center gap-2 h-full px-3 font-medium min-w-0" title="Stop preview" onClick={() => useEditor.getState().set('previewing', false)}>
          <Square size={12} className="shrink-0" fill="currentColor" />
          <span className="truncate">Playing {String(name || 'state machine')}</span>
        </button>
        <span className="flex-1 min-w-0 truncate text-right">Interact with the artboard</span>
      </div>
    );
  }
  return (
    <div className="editor-strip">
      <span className="editor-tab">
        <Frame size={12} className="text-t2" /> Stage
      </span>
      <div className="flex-1" />
      <button
        className="flex items-center gap-1 h-6 px-2 rounded-md text-t1 hover:bg-bg3 tabular-nums"
        title="Zoom"
        onClick={(e) =>
          openContextMenu(e, [act('view.zoomIn'), act('view.zoomOut'), act('view.zoom100'), sep, act('view.zoomFit'), act('view.zoomSelection'), act('view.zoomAll')])
        }
      >
        {Math.round(zoom * 100)}% <ChevronDown size={12} />
      </button>
      <button className="icon-btn" title="Zoom to fit (Shift+1)" onClick={() => runAction('view.zoomFit')}>
        <Maximize2 size={12} />
      </button>
    </div>
  );
}

/** The close button of a tab, for panels that can be put away. */
export function TabClose({ title, onClick }: { title: string; onClick: () => void }) {
  return (
    <button className="text-t2 hover:text-t0" title={title} aria-label={title} onClick={onClick}>
      <X size={12} />
    </button>
  );
}
