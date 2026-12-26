'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import {
  Circle,
  ChevronDown,
  Download,
  Frame,
  Film,
  Hand,
  Hexagon,
  Menu,
  PanelLeft,
  PanelLeftClose,
  MousePointer2,
  PenTool,
  Redo2,
  Save,
  Search,
  Square,
  Star,
  Triangle,
  Undo2,
  Type,
  Play,
  Settings,
  Keyboard,
  Check,
  CodeXml,
  Package,
  Bone,
  Paintbrush,
} from 'lucide-react';
import { ACTIONS, isEnabled, runAction } from './actions';
import { Tool, useEditor } from '@/lib/store/editor';
import { useCurrentUser } from '@/lib/client/session';
import { Avatar } from '../Avatar';
import { AppIcon } from '../AppHeader';
import { HelpMenuItems, UpdateMenuSection } from '../desktop';
import { usePrefs } from '@/lib/client/prefs';
import { useEditorLayout } from '@/lib/client/editorLayout';
import { useEditorToolbarLayout } from '@/lib/client/useEditorLayout';

const SHAPE_TOOLS: { tool: Tool; label: string; key: string; icon: React.ReactNode }[] = [
  { tool: 'rectangle', label: 'Rectangle', key: 'R', icon: <Square size={16} /> },
  { tool: 'ellipse', label: 'Ellipse', key: 'O', icon: <Circle size={16} /> },
  { tool: 'triangle', label: 'Triangle', key: '', icon: <Triangle size={16} /> },
  { tool: 'polygon', label: 'Polygon', key: '', icon: <Hexagon size={16} /> },
  { tool: 'star', label: 'Star', key: '', icon: <Star size={16} /> },
];

type ToolMenu = 'select' | 'shapes' | 'bones';

export function TopBar({ onSave, onExport, onExportSource, onExportAnimation, onDiagnose, saveState }: { onSave: () => void; onExport: () => void; onExportSource: () => void; onExportAnimation: () => void; onDiagnose: () => void; saveState: string }) {
  const tool = useEditor((s) => s.tool);
  const mode = useEditor((s) => s.mode);
  const codeOpen = useEditor((s) => s.codeOpen);
  const selectMode = usePrefs((p) => p.prefs.selectMode);
  const updatePrefs = usePrefs((p) => p.update);
  const readOnly = useEditor((s) => s.readOnly);
  const canUndo = useEditor((s) => s.past.length > 0);
  const canRedo = useEditor((s) => s.future.length > 0);
  const weightAction = ACTIONS.find((action) => action.id === 'tool.weight')!;
  const weightEnabled = useEditor((state) => !!state.doc && isEnabled(weightAction));
  const user = useCurrentUser();
  const [menu, setMenu] = useState<ToolMenu | 'file' | null>(null);
  const [menuPosition, setMenuPosition] = useState({ left: 0, top: 0 });
  const [pickedShape, setLastShape] = useState(SHAPE_TOOLS[0]);
  const lastShape = SHAPE_TOOLS.find((t) => t.tool === tool) ?? pickedShape;
  const ref = useRef<HTMLDivElement>(null);
  const s = useEditor.getState();
  const { leftOpen, toggleLeftSidebar } = useEditorToolbarLayout();
  const inspectorWidth = useEditorLayout((l) => (l.compact || l.rightInspectorCollapsed ? null : l.rightInspectorWidth));

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setMenu(null);
    };
    const dismiss = () => setMenu(null);
    window.addEventListener('mousedown', close);
    window.addEventListener('resize', dismiss);
    return () => {
      window.removeEventListener('mousedown', close);
      window.removeEventListener('resize', dismiss);
    };
  }, []);

  const toolBtn = (t: Tool, icon: React.ReactNode, title: string) => (
    <button className={`icon-btn icon-btn-lg ${tool === t ? 'active' : ''}`} aria-pressed={tool === t} disabled={readOnly && t !== 'select' && t !== 'hand'} onClick={() => s.set('tool', t)} title={title}>
      {icon}
    </button>
  );

  /** The arrow beside a tool, and the related choices it opens. */
  const toolMenu = (id: ToolMenu, label: string, items: React.ReactNode) => (
    <>
      <button
        className="flex items-center justify-center w-4 h-8 rounded-md text-t2 hover:text-t0"
        disabled={readOnly && id !== 'select'}
        title={label}
        aria-label={label}
        aria-expanded={menu === id}
        onClick={(e) => {
          const rect = e.currentTarget.parentElement!.getBoundingClientRect();
          setMenuPosition({ left: rect.left, top: rect.bottom + 4 });
          setMenu(menu === id ? null : id);
        }}
        type="button"
      >
        <ChevronDown size={12} />
      </button>
      {menu === id && (
        <div className="menu editor-tool-menu" style={menuPosition} onClick={() => setMenu(null)}>
          {items}
        </div>
      )}
    </>
  );
  const setSelectMode = (selectMode: 'group' | 'object') => {
    updatePrefs({ selectMode });
    s.set('selectionContext', null);
  };

  return (
    <div ref={ref} className="window-drag editor-topbar h-11 flex items-center gap-1 px-2 border-b border-line bg-bg1 shrink-0 relative z-30">
      <div className="relative">
        <button className="flex items-center gap-1 h-8 px-1 rounded-md hover:bg-bg3" onClick={() => setMenu(menu === 'file' ? null : 'file')} title="OpenRive menu">
          <AppIcon size={24} />
          <Menu size={16} className="text-t2" />
        </button>
        {menu === 'file' && (
          <div className="menu editor-file-menu absolute left-0 top-10 w-72">
            <Link href="/" className="menu-item">
              Back to files
            </Link>
            <div className="menu-sep" />
            <button className="menu-item" disabled={readOnly} onClick={() => (onSave(), setMenu(null))}>
              <Save size={16} /> Save <span className="shortcut">Ctrl S</span>
            </button>
            <button className="menu-item" onClick={() => (onExport(), setMenu(null))}>
              <Download size={16} /> Export .riv <span className="shortcut">Ctrl E</span>
            </button>
            <button className="menu-item" onClick={() => (onExportSource(), setMenu(null))}>
              <Package size={16} /> Export editable source <span className="shortcut">.oriv</span>
            </button>
            <button className="menu-item" onClick={() => (onExportAnimation(), setMenu(null))}>
              <Film size={16} /> Export GIF or sprite sheet
            </button>
            <button
              className="menu-item whitespace-nowrap"
              onClick={() => (runAction('file.exportBundle'), setMenu(null))}
              title="A zip with index.html, index.js and the runtime that plays this file anywhere"
            >
              <Package size={16} /> Export preview bundle <span className="shortcut">Ctrl Shift E</span>
            </button>
            <div className="menu-sep" />
            <button className="menu-item" onClick={() => (onDiagnose(), setMenu(null))}>
              <Search size={16} /> Check this file
            </button>
            <div className="menu-sep" />
            <button className="menu-item" disabled={!canUndo} onClick={() => (s.undo(), setMenu(null))}>
              <Undo2 size={16} /> Undo <span className="shortcut">Ctrl Z</span>
            </button>
            <button className="menu-item" disabled={!canRedo} onClick={() => (s.redo(), setMenu(null))}>
              <Redo2 size={16} /> Redo <span className="shortcut">Ctrl Shift Z</span>
            </button>
            <div className="menu-sep" />
            <button className="menu-item" onClick={() => (window.dispatchEvent(new Event('editor:fit')), setMenu(null))}>
              Zoom to fit <span className="shortcut">Shift 1</span>
            </button>
            <button className="menu-item" onClick={() => (runAction('file.preview'), setMenu(null))}>
              <Play size={16} /> Open preview <span className="shortcut">Ctrl P</span>
            </button>
            <div className="menu-sep" />
            <button className="menu-item" onClick={() => (runAction('file.prefs'), setMenu(null))}>
              <Settings size={16} /> Preferences <span className="shortcut">Ctrl ,</span>
            </button>
            <button className="menu-item" onClick={() => (runAction('file.shortcuts'), setMenu(null))}>
              <Keyboard size={16} /> Keyboard shortcuts <span className="shortcut">?</span>
            </button>
            <HelpMenuItems onDone={() => setMenu(null)} />
            <UpdateMenuSection />
          </div>
        )}
      </div>
      <button
        className="icon-btn icon-btn-lg"
        onClick={toggleLeftSidebar}
        title={leftOpen ? 'Collapse left sidebar' : 'Expand left sidebar'}
        aria-label={leftOpen ? 'Collapse left sidebar' : 'Expand left sidebar'}
        aria-expanded={leftOpen}
        type="button"
      >
        {leftOpen ? <PanelLeftClose size={16} /> : <PanelLeft size={16} />}
      </button>
      <div className="w-px h-5 bg-line2 mx-1" />
      <div className="relative flex">
        {tool === 'hand' ? toolBtn('hand', <Hand size={16} />, 'Hand (H, or hold Space)') : toolBtn('select', <MousePointer2 size={16} />, 'Select (V)')}
        {toolMenu(
          'select',
          'Selection options',
          <>
            <button className="menu-item" onClick={() => s.set('tool', 'select')}>
              <MousePointer2 size={16} /> Select <span className="shortcut">V</span>
            </button>
            <button className="menu-item" onClick={() => s.set('tool', 'hand')}>
              <Hand size={16} /> Hand <span className="shortcut">H</span>
            </button>
            <div className="menu-sep" />
            <button className="menu-item" onClick={() => setSelectMode('group')} title="Clicking selects whole groups. Double-click a group to select inside it. (Alt G)">
              <Check size={16} className={selectMode === 'group' ? '' : 'invisible'} /> Click selects groups
            </button>
            <button className="menu-item" onClick={() => setSelectMode('object')} title="Clicking selects the object under the cursor, even inside groups. (Alt G)">
              <Check size={16} className={selectMode === 'object' ? '' : 'invisible'} /> Click selects objects
            </button>
          </>,
        )}
      </div>
      {toolBtn('artboard', <Frame size={16} />, 'Artboard (A)')}
      <div className="relative flex">
        {toolBtn(lastShape.tool, lastShape.icon, `${lastShape.label}${lastShape.key ? ` (${lastShape.key})` : ''}`)}
        {toolMenu(
          'shapes',
          'Open shape menu',
          SHAPE_TOOLS.map((t) => (
            <button
              key={t.tool}
              className="menu-item"
              onClick={() => {
                s.set('tool', t.tool);
                setLastShape(t);
              }}
            >
              {t.icon} {t.label} {t.key && <span className="shortcut">{t.key}</span>}
            </button>
          )),
        )}
      </div>
      {toolBtn('pen', <PenTool size={16} />, 'Pen (P)')}
      {toolBtn('text', <Type size={16} />, 'Text (T)')}
      <div className="relative flex">
        {toolBtn('bone', <Bone size={16} />, 'Bone (B)')}
        {toolMenu(
          'bones',
          'Open bone menu',
          <>
            <button className="menu-item" onClick={() => s.set('tool', 'bone')}>
              <Bone size={16} /> Bone <span className="shortcut">B</span>
            </button>
            <button className="menu-item" disabled={!weightEnabled} title="Select a bound path to paint bone weights" onClick={() => runAction('tool.weight')}>
              <Paintbrush size={16} /> Paint bone weights <span className="shortcut">Shift B</span>
            </button>
          </>,
        )}
      </div>
      <button className={`icon-btn icon-btn-lg ${codeOpen ? 'active' : ''}`} aria-pressed={codeOpen} onClick={() => s.set('codeOpen', !codeOpen)} title="Code: automation scripts and embed snippets (Alt+C)">
        <CodeXml size={16} />
      </button>
      <div className="w-px h-5 bg-line2 mx-1" />
      <button className="icon-btn icon-btn-lg editor-history" disabled={!canUndo || readOnly} onClick={() => s.undo()} title="Undo">
        <Undo2 size={16} />
      </button>
      <button className="icon-btn icon-btn-lg editor-history" disabled={!canRedo || readOnly} onClick={() => s.redo()} title="Redo">
        <Redo2 size={16} />
      </button>

      <div className="flex-1 flex items-center justify-center gap-2 min-w-24 overflow-hidden">
        <NameField />
        <span className="editor-save-state text-t3 text-xs whitespace-nowrap">{readOnly ? 'Read only' : saveState}</span>
      </div>

      {user && <Avatar user={user} size={24} />}
      <button className="btn ml-1" onClick={() => runAction('file.preview')} title="Open a live preview in a new tab (Ctrl+P)">
        <Play size={16} /> <span className="editor-action-label">Preview</span>
      </button>
      <button className="btn btn-primary" onClick={onExport} title="Export .riv file" aria-label="Export .riv file" type="button">
        <Download size={16} /> <span className="editor-action-label">Export</span>
      </button>
      {/* as wide as the inspector below it */}
      <div className="segments ml-1" style={inspectorWidth ? { width: inspectorWidth - 16 } : undefined}>
        {(['design', 'animate'] as const).map((m) => (
          <button key={m} aria-pressed={mode === m} className="flex-1 px-3 h-7 capitalize" onClick={() => s.setMode(m)} title={`${m === 'design' ? 'Design' : 'Animate'} mode (Tab)`}>
            {m}
          </button>
        ))}
      </div>
    </div>
  );
}

function NameField() {
  const name = useEditor((s) => s.projectName);
  const readOnly = useEditor((s) => s.readOnly);
  const [editing, setEditing] = useState(false);
  if (editing && !readOnly) {
    return (
      <input
        autoFocus
        className="field w-56 text-center"
        defaultValue={name}
        onBlur={(e) => {
          setEditing(false);
          const v = e.target.value.trim();
          if (v && v !== name) useEditor.getState().setProjectName(v);
        }}
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
          if (e.key === 'Escape') setEditing(false);
        }}
      />
    );
  }
  return (
    <button className="font-medium truncate min-w-0 max-w-75 px-2 h-7 rounded-md hover:bg-bg3" onClick={() => setEditing(true)}>
      {name}
    </button>
  );
}
