'use client';

import { FileImage, Film, GripVertical, Layers, Palette, PanelLeftClose, PanelRightClose, PanelRightOpen } from 'lucide-react';
import { type LeftPanel, useEditorLayout } from '@/lib/client/editorLayout';
import { useEditorLayoutController } from '@/lib/client/useEditorLayout';
import { AssetsPanel } from './AssetsPanel';
import { CodePanel } from './CodePanel';
import { Hierarchy } from './Hierarchy';
import { Inspector, InspectorTitle } from './Inspector';
import { Stage } from './Stage';
import { StageHeader } from './StageHeader';
import { ThemePanel } from './ThemePanel';
import { AnimatePanel, AnimationsPanel, KeyframePanel } from './Timeline';

const leftPanels: { id: LeftPanel; label: string; icon: React.ReactNode }[] = [
  { id: 'layers', label: 'Hierarchy', icon: <Layers size={16} /> },
  { id: 'theme', label: 'Theme', icon: <Palette size={16} /> },
  { id: 'assets', label: 'Assets', icon: <FileImage size={16} /> },
  { id: 'animations', label: 'Animations', icon: <Film size={16} /> },
];

interface EditorWorkspaceProps {
  mode: 'design' | 'animate';
  codeOpen: boolean;
}

export function EditorWorkspace({ mode, codeOpen }: EditorWorkspaceProps) {
  const {
    rootRef,
    mode: layoutMode,
    loaded,
    leftWidth,
    rightWidth,
    leftOpen,
    rightOpen,
    leftDrawerOpen,
    rightDrawerOpen,
    startResize,
    onSplitterKeyDown,
    resetSize,
    toggleLeftSidebar,
    toggleRightInspector,
    openLeftDrawer,
    closeLeftDrawer,
    openRightDrawer,
    closeRightDrawer,
  } = useEditorLayoutController();

  const openPanel = (id: LeftPanel) => {
    if (id !== 'animations') useEditorLayout.getState().showLeftPanel(id);
    else if (!useEditorLayout.getState().leftPanels.animations) useEditorLayout.getState().toggleLeftPanel(id);
    if (layoutMode === 'compact') openLeftDrawer();
    else if (!leftOpen) toggleLeftSidebar();
  };

  return (
    <div ref={rootRef} className={`editor-workspace editor-layout-${layoutMode} relative flex-1 flex min-h-0 min-w-0`} data-layout-loaded={loaded}>
      {layoutMode === 'compact' && (leftDrawerOpen || rightDrawerOpen) && (
        <button className="editor-drawer-backdrop" aria-label="Close open panel" onClick={() => (closeLeftDrawer(), closeRightDrawer())} />
      )}

      <aside
        className={`editor-sidebar editor-sidebar-left shrink-0 border-r border-line bg-bg1 flex flex-col ${leftOpen ? 'editor-panel-open' : 'editor-panel-collapsed'} ${layoutMode === 'compact' && leftDrawerOpen ? 'editor-drawer-open' : ''}`}
        style={{ width: layoutMode === 'wide' ? (leftOpen ? leftWidth : 48) : 48 }}
        aria-label="Layers, theme, and assets"
      >
        {leftOpen ? (
          <>
            {layoutMode === 'compact' && (
              <div className="editor-panel-header justify-end">
                <button className="icon-btn" title="Close left panel" aria-label="Close left panel" onClick={closeLeftDrawer}>
                  <PanelLeftClose size={16} />
                </button>
              </div>
            )}
            <Hierarchy />
            <ThemePanel />
            <AssetsPanel />
            {mode === 'animate' && <AnimationsPanel />}
          </>
        ) : (
          <div className="editor-panel-rail">
            {leftPanels
              .filter((panel) => mode === 'animate' || panel.id !== 'animations')
              .map((panel) => (
                <button key={panel.id} className="icon-btn icon-btn-lg" title={`${panel.label} panel`} aria-label={`Open ${panel.label} panel`} onClick={() => openPanel(panel.id)}>
                  {panel.icon}
                </button>
              ))}
          </div>
        )}
        {layoutMode === 'wide' && leftOpen && (
          <Splitter
            label="Resize left sidebar"
            value={leftWidth}
            min={180}
            max={360}
            onPointerDown={(event) => startResize('left', event)}
            onKeyDown={(event) => onSplitterKeyDown('left', event)}
            onDoubleClick={() => resetSize('left')}
          />
        )}
      </aside>

      <div className="editor-canvas-column flex-1 flex flex-col min-w-0 min-h-0">
        <div className="@container flex-1 flex min-h-0">
          <div className="flex-1 flex min-w-0 min-h-0 @max-3xl:flex-col">
            <div className="flex-1 flex flex-col min-w-0 min-h-0">
              <StageHeader />
              <Stage />
            </div>
            {codeOpen && <CodePanel />}
          </div>
        </div>
        {mode === 'animate' && <AnimatePanel />}
      </div>

      <aside
        className={`editor-inspector shrink-0 border-l border-line bg-bg1 flex flex-col ${rightOpen ? 'editor-panel-open' : 'editor-panel-collapsed'} ${layoutMode === 'compact' && rightDrawerOpen ? 'editor-drawer-open' : ''}`}
        style={{ width: layoutMode === 'wide' ? (rightOpen ? rightWidth : 48) : 48 }}
        aria-label="Inspector"
      >
        {rightOpen ? (
          <>
            <div className="editor-panel-header">
              <InspectorTitle />
              <button className="icon-btn" title="Collapse inspector" aria-label="Collapse inspector" onClick={layoutMode === 'compact' ? closeRightDrawer : toggleRightInspector}>
                <PanelRightClose size={16} />
              </button>
            </div>
            <Inspector />
            {mode === 'animate' && <KeyframePanel />}
          </>
        ) : (
          <div className="editor-panel-rail editor-panel-rail-right">
            <button className="icon-btn" title="Expand inspector" aria-label="Expand inspector" onClick={() => (layoutMode === 'compact' ? openRightDrawer() : toggleRightInspector())}>
              <PanelRightOpen size={16} />
            </button>
          </div>
        )}
        {layoutMode === 'wide' && rightOpen && (
          <Splitter
            label="Resize inspector"
            value={rightWidth}
            min={240}
            max={420}
            onPointerDown={(event) => startResize('right', event)}
            onKeyDown={(event) => onSplitterKeyDown('right', event)}
            onDoubleClick={() => resetSize('right')}
            side="left"
          />
        )}
      </aside>
    </div>
  );
}

function Splitter({
  label,
  value,
  min,
  max,
  side = 'right',
  onPointerDown,
  onKeyDown,
  onDoubleClick,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  side?: 'left' | 'right';
  onPointerDown: (event: React.PointerEvent<HTMLButtonElement>) => void;
  onKeyDown: (event: React.KeyboardEvent<HTMLButtonElement>) => void;
  onDoubleClick: () => void;
}) {
  return (
    <button
      type="button"
      className={`editor-splitter editor-splitter-${side}`}
      role="separator"
      aria-label={label}
      aria-orientation="vertical"
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={value}
      title={`${label}. Use arrow keys to resize.`}
      onPointerDown={onPointerDown}
      onKeyDown={onKeyDown}
      onDoubleClick={onDoubleClick}
    >
      <GripVertical size={12} />
    </button>
  );
}
