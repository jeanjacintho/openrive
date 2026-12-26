'use client';
import { create } from 'zustand';
import { produce, enableMapSet, setAutoFreeze } from 'immer';
import { ArtboardDoc, CoreObj, RiveDoc } from '@openrive/rive/document';
import { EASE_PRESETS, findArtboard, findObj, isAnimatable, isKeyed, setInterpolation, upsertKeyframe } from '@openrive/rive/ops';
import { isA } from '@openrive/rive/schema';
import { bindColor } from '@openrive/rive/theme';
import { getPrefs } from '../client/prefs';
import { prop } from '@openrive/rive/scene';

enableMapSet();
setAutoFreeze(false);

export type Mode = 'design' | 'animate';
export type Tool =
  | 'select'
  | 'artboard'
  | 'rectangle'
  | 'ellipse'
  | 'triangle'
  | 'polygon'
  | 'star'
  | 'text'
  | 'pen'
  | 'bone'
  | 'weight'
  | 'hand'
  | 'group';

export interface View {
  zoom: number;
  panX: number;
  panY: number;
}

export type SmSelection =
  | { kind: 'state'; id: string }
  | { kind: 'transition'; id: string }
  | { kind: 'input'; id: string }
  | { kind: 'listener'; id: string }
  | null;

/** Ruler guides per artboard, in artboard pixels: `x` are vertical lines, `y` horizontal ones. */
export type Guides = Record<string, { x: number[]; y: number[] }>;

const guidesKey = (projectId: string) => `openrive:guides:${projectId}`;
function loadGuides(projectId: string): Guides {
  try {
    return JSON.parse(localStorage.getItem(guidesKey(projectId)) ?? '{}') as Guides;
  } catch {
    return {};
  }
}

interface EditorState {
  projectId: string | null;
  projectName: string;
  readOnly: boolean;
  doc: RiveDoc | null;
  past: RiveDoc[];
  future: RiveDoc[];
  version: number;
  savedVersion: number;
  gestureStart: RiveDoc | null;

  mode: Mode;
  tool: Tool;
  activeArtboardId: string | null;
  selection: string[];
  hoverId: string | null;
  animationId: string | null;
  stateMachineId: string | null;
  layerId: string | null;
  frame: number;
  playing: boolean;
  /** state machine preview running on the stage */
  previewing: boolean;
  selectedKeyframes: string[];
  smSelection: SmSelection;
  view: View;
  editPathId: string | null;
  weightPaint: { pathId: string | null; boneId: string | null; radius: number; strength: number; mode: 'add' | 'subtract'; channel: 'point' | 'in' | 'out' | 'all' };
  timelineHeight: number;
  /** ping-pong playback direction */
  playDir: 1 | -1;
  /** text object being edited inline on the stage */
  editTextId: string | null;
  /** group the user entered by double-clicking: clicks select inside it */
  selectionContext: string | null;
  /** guide lines dragged from the rulers; editor-only, saved per file in this browser */
  guides: Guides;
  leftTab: 'layers' | 'theme' | 'assets';
  /** the Code panel (scripts + embed snippets) is open */
  codeOpen: boolean;
  /** Replaces one artboard's guides (null removes them all); pass nothing for abId to clear every artboard. */
  setGuides(abId: string | null, g: { x: number[]; y: number[] } | null): void;

  load(projectId: string, name: string, doc: RiveDoc, readOnly: boolean): void;
  /** Applies a mutation. Transient updates (during drags) don't create history entries. */
  commit(recipe: (doc: RiveDoc) => void, transient?: boolean): void;
  beginGesture(): void;
  endGesture(): void;
  undo(): void;
  redo(): void;
  markSaved(version: number): void;
  /** Replaces the document with a newer version from disk, keeping view state. */
  replaceDoc(doc: RiveDoc, name?: string): void;
  setProjectName(name: string): void;

  set<K extends keyof EditorState>(key: K, value: EditorState[K]): void;
  setMode(mode: Mode): void;
  select(ids: string[], additive?: boolean): void;
  setActiveArtboard(id: string): void;
  setAnimation(id: string | null): void;
  setStateMachine(id: string | null): void;
  setFrame(frame: number): void;

  /** Sets a property; in animate mode animatable properties are keyed at the playhead. */
  setProps(objId: string, values: Record<string, unknown>, transient?: boolean): void;
  /** Like setProps for several objects at once: one document update (and one render) instead of one per object. */
  setPropsMany(changes: Record<string, Record<string, unknown>>, transient?: boolean): void;
  /** Sets a color and binds it to a theme swatch (or unbinds with null). */
  setColor(objId: string, prop: string, value: number, swatchId: string | null, transient?: boolean): void;
}

const HISTORY_LIMIT = 200;

export const useEditor = create<EditorState>((set, get) => ({
  projectId: null,
  projectName: '',
  readOnly: false,
  doc: null,
  past: [],
  future: [],
  version: 0,
  savedVersion: 0,
  gestureStart: null,
  mode: 'design',
  tool: 'select',
  activeArtboardId: null,
  selection: [],
  hoverId: null,
  animationId: null,
  stateMachineId: null,
  layerId: null,
  frame: 0,
  playing: false,
  previewing: false,
  selectedKeyframes: [],
  smSelection: null,
  view: { zoom: 1, panX: 0, panY: 0 },
  editPathId: null,
  weightPaint: { pathId: null, boneId: null, radius: 50, strength: 0.25, mode: 'add', channel: 'all' },
  timelineHeight: 280,
  playDir: 1,
  editTextId: null,
  selectionContext: null,
  guides: {},
  leftTab: 'layers',
  codeOpen: false,

  load(projectId, name, doc, readOnly) {
    const ab = doc.artboards[0];
    set({
      projectId,
      projectName: name,
      readOnly,
      doc,
      past: [],
      future: [],
      version: 1,
      savedVersion: 1,
      mode: 'design',
      tool: 'select',
      weightPaint: { pathId: null, boneId: null, radius: 50, strength: 0.25, mode: 'add', channel: 'all' },
      activeArtboardId: ab?.id ?? null,
      selection: [],
      animationId: ab?.animations[0]?.id ?? null,
      stateMachineId: null,
      layerId: null,
      frame: 0,
      playing: false,
      previewing: false,
      selectedKeyframes: [],
      smSelection: null,
      editPathId: null,
      editTextId: null,
      hoverId: null,
      selectionContext: null,
      gestureStart: null,
      guides: loadGuides(projectId),
    });
  },

  setGuides(abId, g) {
    const { projectId, guides } = get();
    const next: Guides = abId ? { ...guides } : {};
    if (abId) {
      if (g && (g.x.length || g.y.length)) next[abId] = g;
      else delete next[abId];
    }
    set({ guides: next });
    if (projectId) {
      try {
        localStorage.setItem(guidesKey(projectId), JSON.stringify(next));
      } catch {
        /* storage unavailable: guides last for this session */
      }
    }
  },

  commit(recipe, transient = false) {
    const { doc, readOnly, gestureStart } = get();
    if (!doc || readOnly) return;
    const next = produce(doc, recipe);
    if (next === doc) return;
    if (transient || gestureStart) {
      set({ doc: next, version: get().version + 1 });
    } else {
      set({
        doc: next,
        past: [...get().past, doc].slice(-HISTORY_LIMIT),
        future: [],
        version: get().version + 1,
      });
    }
  },
  beginGesture() {
    const { doc, gestureStart } = get();
    if (!gestureStart && doc) set({ gestureStart: doc });
  },
  endGesture() {
    const { gestureStart, doc } = get();
    if (!gestureStart) return;
    if (doc && doc !== gestureStart) {
      set({ past: [...get().past, gestureStart].slice(-HISTORY_LIMIT), future: [], gestureStart: null });
    } else {
      set({ gestureStart: null });
    }
  },
  undo() {
    const { past, doc, future } = get();
    if (!past.length || !doc) return;
    const prev = past[past.length - 1];
    set({
      doc: prev,
      past: past.slice(0, -1),
      future: [doc, ...future],
      version: get().version + 1,
      ...reconcile(prev, get()),
    });
  },
  redo() {
    const { past, doc, future } = get();
    if (!future.length || !doc) return;
    const next = future[0];
    set({
      doc: next,
      past: [...past, doc],
      future: future.slice(1),
      version: get().version + 1,
      ...reconcile(next, get()),
    });
  },
  markSaved(version) {
    set({ savedVersion: version });
  },
  replaceDoc(doc, name) {
    const st = get();
    const v = st.version + 1;
    set({
      doc,
      projectName: name ?? st.projectName,
      past: [],
      future: [],
      version: v,
      savedVersion: v,
      gestureStart: null,
      ...reconcile(doc, st),
    });
  },
  setProjectName(name) {
    set({ projectName: name, version: get().version + 1 });
  },

  set(key, value) {
    set({ [key]: value } as Partial<EditorState>);
  },
  setMode(mode) {
    const { doc, activeArtboardId, animationId } = get();
    const ab = doc ? findArtboard(doc, activeArtboardId) : undefined;
    set({
      mode,
      playing: false,
      previewing: false,
      tool: 'select',
      animationId: mode === 'animate' ? animationId ?? ab?.animations[0]?.id ?? null : animationId,
      stateMachineId: null,
      frame: mode === 'animate' ? get().frame : 0,
      selectedKeyframes: [],
    });
  },
  select(ids, additive = false) {
    const cur = get().selection;
    if (additive) {
      const s = new Set(cur);
      for (const id of ids) {
        if (s.has(id)) s.delete(id);
        else s.add(id);
      }
      set({ selection: [...s], smSelection: null });
    } else {
      set({ selection: ids, smSelection: null });
    }
    const { doc, editPathId, selection } = get();
    if (doc && editPathId && !selection.some((id) => {
      const object = findInDoc(doc, id);
      const path = findInDoc(doc, editPathId);
      return id === editPathId || object?.props.parentId === editPathId || path?.props.parentId === id;
    })) set({ editPathId: null });
  },
  setActiveArtboard(id) {
    const { doc, activeArtboardId } = get();
    if (id === activeArtboardId) return;
    const ab = doc ? findArtboard(doc, id) : undefined;
    set({
      activeArtboardId: id,
      animationId: ab?.animations[0]?.id ?? null,
      stateMachineId: null,
      layerId: null,
      frame: 0,
      playing: false,
      previewing: false,
      selectedKeyframes: [],
      smSelection: null,
      editPathId: null,
      editTextId: null,
      hoverId: null,
      selectionContext: null,
      gestureStart: null,
    });
  },
  setAnimation(id) {
    set({ animationId: id, stateMachineId: null, frame: 0, playing: false, previewing: false, selectedKeyframes: [] });
  },
  setStateMachine(id) {
    const { doc, activeArtboardId } = get();
    const ab = doc ? findArtboard(doc, activeArtboardId) : undefined;
    const sm = ab?.stateMachines.find((s) => s.id === id);
    const layer = sm?.children?.find((c) => c.type === 'StateMachineLayer');
    set({ stateMachineId: id, layerId: layer?.id ?? null, playing: false, smSelection: null });
  },
  setFrame(frame) {
    set({ frame: Math.max(0, Math.round(frame)) });
  },

  setProps(objId, values, transient = false) {
    get().setPropsMany({ [objId]: values }, transient);
  },

  setPropsMany(changes, transient = false) {
    const { mode, animationId, frame, activeArtboardId } = get();
    get().commit((doc) => {
      const ab = findArtboard(doc, activeArtboardId);
      if (!ab) return;
      const anim = mode === 'animate' && animationId ? ab.animations.find((a) => a.id === animationId) : undefined;
      for (const [objId, values] of Object.entries(changes)) {
        const o = findObj(ab, objId);
        if (!o) continue;
        for (const [k, v] of Object.entries(values)) {
          if (anim && isAnimatable(o.type, k)) keyProperty(ab, anim, o, k, v, frame);
          else o.props[k] = v;
        }
      }
    }, transient);
  },

  setColor(objId, propName, value, swatchId, transient = false) {
    const { mode, animationId, frame, activeArtboardId } = get();
    get().commit((doc) => {
      const ab = findArtboard(doc, activeArtboardId);
      const o = ab && findObj(ab, objId);
      if (!ab || !o) return;
      const anim = mode === 'animate' && animationId ? ab.animations.find((a) => a.id === animationId) : undefined;
      if (anim && isAnimatable(o.type, propName)) {
        const kf = keyProperty(ab, anim, o, propName, value >>> 0, frame);
        if (kf) bindColor(kf, 'value', swatchId);
      } else {
        o.props[propName] = value >>> 0;
        bindColor(o, propName, swatchId);
      }
    }, transient);
  },
}));

/** Creates/updates a key; a brand-new property track uses the preferred interpolation. */
function findInDoc(doc: RiveDoc, id: string): CoreObj | undefined {
  for (const ab of doc.artboards) {
    if (ab.artboard.id === id) return ab.artboard;
    const object = findObj(ab, id);
    if (object) return object;
  }
  return undefined;
}

function keyProperty(ab: ArtboardDoc, anim: CoreObj, o: CoreObj, propName: string, value: unknown, frame: number) {
  const prefs = getPrefs();
  const isNewTrack = !isKeyed(anim, o.id, o.type, propName);
  const kf = upsertKeyframe(anim, o, propName, value, frame);
  if (kf && isNewTrack && prefs.keyInterpolation !== 'linear') {
    setInterpolation(ab, [kf], prefs.keyInterpolation, EASE_PRESETS[prefs.keyEase] ?? EASE_PRESETS['Ease In Out']);
  }
  return kf;
}

function findInTree(root: CoreObj, id: string): CoreObj | undefined {
  if (root.id === id) return root;
  for (const c of root.children ?? []) {
    const found = findInTree(c, id);
    if (found) return found;
  }
  return undefined;
}

function collectIds(root: CoreObj, out: Set<string>) {
  out.add(root.id);
  for (const c of root.children ?? []) collectIds(c, out);
}

/** Keeps active ids and selections valid after the document is replaced or swapped by undo/redo. */
function reconcile(doc: RiveDoc, st: EditorState) {
  const ab = doc.artboards.find((a) => a.id === st.activeArtboardId) ?? doc.artboards[0];
  const animationId =
    ab?.animations.find((a) => a.id === st.animationId)?.id ?? ab?.animations[0]?.id ?? null;
  const sm = ab?.stateMachines.find((s) => s.id === st.stateMachineId);
  const layers = sm?.children?.filter((c) => c.type === 'StateMachineLayer') ?? [];
  const layerId = sm ? (layers.find((l) => l.id === st.layerId)?.id ?? layers[0]?.id ?? null) : null;
  const objIds = new Set<string>(ab ? [ab.artboard.id, ...ab.objects.map((o) => o.id)] : []);
  const kfIds = new Set<string>();
  if (ab) for (const a of ab.animations) collectIds(a, kfIds);
  let smSelection: SmSelection = null;
  if (sm && st.smSelection) {
    const o = findInTree(sm, st.smSelection.id);
    const kind = st.smSelection.kind;
    if (
      o &&
      ((kind === 'state' && isA(o.type, 'LayerState')) ||
        (kind === 'transition' && isA(o.type, 'StateTransition')) ||
        (kind === 'input' && isA(o.type, 'StateMachineInput')) ||
        (kind === 'listener' && isA(o.type, 'StateMachineListener')))
    ) {
      smSelection = st.smSelection;
    }
  }
  return {
    activeArtboardId: ab?.id ?? null,
    animationId,
    stateMachineId: sm?.id ?? null,
    layerId,
    selection: st.selection.filter((id) => objIds.has(id)),
    selectedKeyframes: st.selectedKeyframes.filter((id) => kfIds.has(id)),
    smSelection,
    editPathId: st.editPathId && objIds.has(st.editPathId) ? st.editPathId : null,
    editTextId: st.editTextId && objIds.has(st.editTextId) ? st.editTextId : null,
  };
}

// Convenience selectors ------------------------------------------------------

export function useActiveArtboard(): ArtboardDoc | undefined {
  return useEditor((s) => (s.doc ? findArtboard(s.doc, s.activeArtboardId) : undefined));
}

/** Commits a change to one animation, if it still exists. */
export function editAnimation(artboardId: string, animationId: string, fn: (anim: CoreObj, ab: ArtboardDoc) => void, transient = false) {
  useEditor.getState().commit((d) => {
    const ab = findArtboard(d, artboardId);
    const anim = ab?.animations.find((a) => a.id === animationId);
    if (ab && anim) fn(anim, ab);
  }, transient);
}

export function getActive() {
  const s = useEditor.getState();
  const ab = s.doc ? findArtboard(s.doc, s.activeArtboardId) : undefined;
  const anim = ab?.animations.find((a) => a.id === s.animationId);
  return { s, ab, anim };
}

export function animationFrames(anim: CoreObj) {
  return {
    fps: prop(anim, 'fps') || 60,
    duration: prop(anim, 'duration') || 60,
    loop: prop(anim, 'loopValue'),
    speed: prop(anim, 'speed') || 1,
    workStart: prop(anim, 'workStart'),
    workEnd: prop(anim, 'workEnd'),
    enableWorkArea: prop<boolean>(anim, 'enableWorkArea'),
  };
}

// handy for debugging in development: window.__riveEditor.getState()
if (typeof window !== 'undefined' && process.env.NODE_ENV !== 'production') {
  (window as unknown as { __riveEditor: typeof useEditor }).__riveEditor = useEditor;
}
