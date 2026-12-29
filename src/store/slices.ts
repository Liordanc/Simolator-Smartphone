import type { StateCreator } from 'zustand';
import type { StudioState, ProjectSliceState, DeviceSliceState, HistorySliceState, UiSliceState } from './types';
import type { StudioStore } from './index';
import { SEED_PROJECT, GRID_BY_SIZE_CLASS, resolveViewport } from '@/engine/device-profile-engine';
import { ProjectSchema, type Project } from '@/schemas/project';
import { sizeClassOfWidth } from '@/schemas/device-profile';
import type { ThemePack, Screen } from '@/schemas/screen';
import type { ComponentBlock, ComponentType, BlockProps } from '@/schemas/component-block';
import type { Action, Transition } from '@/schemas/action';
import type { LayoutNode } from '@/schemas/layout-node';
import {
  findNode,
  findParent,
  findNodeByBlockId,
  removeNode,
  replaceNode,
  insertNode,
  moveNode,
  presetRoot,
  PRESET_LABELS,
  type LayoutPreset,
} from '@/engine/layout-engine';
import { REGISTRY, parseProps } from '@/engine/component-registry';
import { clampZoom, fitZoom, zoomAtCenter, ARROW_PAN_STEP, type Pan } from '@/engine/canvas-engine';

/* ------------------------------------------------------------------ */
/* project slice                                                       */
/* ------------------------------------------------------------------ */

export const createProjectSlice: StateCreator<
  StudioStore,
  [],
  [],
  ProjectSliceState & ProjectActions
> = (set, get) => ({
  project: SEED_PROJECT,
  selectedScreenId: SEED_PROJECT.screens[0].id,
  selectedBlockId: null,
  navStack: [],

  commit: () =>
    set((s) => ({
      past: [...s.past.slice(-49), s.project],
      future: [],
    })),

  setProject: (project: Project, note?: string) => {
    get().commit();
    set({
      project,
      selectedScreenId: project.screens.some((sc) => sc.id === get().selectedScreenId)
        ? get().selectedScreenId
        : project.screens[0].id,
      selectedBlockId: null,
    });
    if (note) get().pushToast(note, 'short4');
  },

  addScreen: (preset: LayoutPreset) => {
    const s = get();
    s.commit();
    const uid = `scr-${Date.now().toString(36)}`;
    let root = presetRoot(preset, uid);
    // responsive grid preset follows the CURRENT device size class (4/8/12)
    if (preset === 'm3_responsive_grid' && root.type === 'grid') {
      const vp = resolveViewport(s.deviceProfileId, s.customViewport);
      root = { ...root, columns: GRID_BY_SIZE_CLASS[vp.sizeClass].columns };
    }
    const screen: Screen = {
      id: uid,
      name: `מסך חדש — ${PRESET_LABELS[preset].he}`,
      appAccent: 'm3neutral',
      themePack: s.themePack,
      root,
    };
    set({
      project: { ...s.project, screens: [...s.project.screens, screen], updatedAt: new Date().toISOString() },
      selectedScreenId: uid,
      selectedBlockId: null,
      newScreenPreset: null,
      sheetTab: 'components',
    });
  },

  duplicateScreen: (screenId: string) => {
    const s = get();
    const src = s.project.screens.find((x) => x.id === screenId);
    if (!src) return;
    s.commit();
    const uid = `${screenId}-copy-${Date.now().toString(36)}`;
    const clone = JSON.parse(JSON.stringify({ ...src, id: uid, name: `${src.name} (עותק)` })) as Screen;
    set({
      project: { ...s.project, screens: [...s.project.screens, clone], updatedAt: new Date().toISOString() },
      selectedScreenId: uid,
    });
  },

  deleteScreen: (screenId: string) => {
    const s = get();
    if (s.project.screens.length <= 1) return; // ≥1 screen invariant
    s.commit();
    const screens = s.project.screens.filter((x) => x.id !== screenId);
    set({
      project: { ...s.project, screens, updatedAt: new Date().toISOString() },
      selectedScreenId: s.selectedScreenId === screenId ? screens[0].id : s.selectedScreenId,
      selectedBlockId: null,
    });
  },

  renameScreen: (screenId: string, name: string) => {
    const s = get();
    set({
      project: {
        ...s.project,
        screens: s.project.screens.map((x) => (x.id === screenId ? { ...x, name } : x)),
        updatedAt: new Date().toISOString(),
      },
    });
  },

  setScreenAccent: (screenId: string, accent: Screen['appAccent']) => {
    const s = get();
    set({
      project: {
        ...s.project,
        screens: s.project.screens.map((x) => (x.id === screenId ? { ...x, appAccent: accent } : x)),
        updatedAt: new Date().toISOString(),
      },
    });
  },

  setScreenThemePack: (screenId: string, pack: ThemePack) => {
    const s = get();
    set({
      project: {
        ...s.project,
        screens: s.project.screens.map((x) => (x.id === screenId ? { ...x, themePack: pack } : x)),
        updatedAt: new Date().toISOString(),
      },
    });
  },

  selectScreen: (screenId: string) => set({ selectedScreenId: screenId, selectedBlockId: null }),

  navigatePreview: (screenId: string, transition: Transition, direction: 1 | -1) => {
    const s = get();
    set({
      selectedScreenId: screenId,
      selectedBlockId: null,
      navStack: [...s.navStack, { screenId: s.selectedScreenId, transition, direction }],
    });
  },

  navigateBackPreview: () => {
    const s = get();
    const last = s.navStack[s.navStack.length - 1];
    if (!last) return;
    set({ selectedScreenId: last.screenId, selectedBlockId: null, navStack: s.navStack.slice(0, -1) });
  },

  selectBlock: (blockId: string | null) => set({ selectedBlockId: blockId }),

  updateBlockProps: (blockId: string, patch: Partial<BlockProps>) => {
    const s = get();
    set({ project: updateProject(s.project, s.selectedScreenId, (root) =>
      mapTreeBlocks(root, (b) => {
        if (b.id !== blockId) return b;
        const props = { ...b.props };
        for (const [k, v] of Object.entries(patch)) if (v !== undefined) props[k] = v;
        return { ...b, props };
      }),
    ) });
  },

  addBlock: (type: ComponentType, parentId: string) => {
    const s = get();
    s.commit();
    const defaults = REGISTRY[type].defaults as BlockProps;
    const n = Date.now().toString(36);
    // component types are snake_case; BlockIdSchema is kebab-case — sanitize
    const t = type.replace(/_/g, '-');
    const block: ComponentBlock = {
      id: `${t}-${n}`,
      type,
      props: JSON.parse(JSON.stringify(defaults)),
      actions: [],
    };
    const leaf: LayoutNode = {
      id: `node-${t}-${n}`,
      type: 'flex',
      direction: 'column',
      justifyContent: 'start',
      alignItems: 'stretch',
      wrap: false,
      padding: { block: 4, inline: 4 },
      gap: 0,
      children: [],
      block,
    };
    set({ project: updateProject(s.project, s.selectedScreenId, (root) => insertNode(root, parentId, leaf)) });
    set({ selectedBlockId: block.id });
  },

  deleteBlock: (blockId: string) => {
    const s = get();
    s.commit();
    const node = findNodeByBlockId(selectedRoot(s), blockId);
    if (!node) return;
    set({
      project: updateProject(s.project, s.selectedScreenId, (root) => removeNode(root, node.id)),
      selectedBlockId: null,
    });
  },

  moveBlock: (blockId: string, delta: number) => {
    const s = get();
    s.commit();
    const node = findNodeByBlockId(selectedRoot(s), blockId);
    if (!node) return;
    set({ project: updateProject(s.project, s.selectedScreenId, (root) => moveNode(root, node.id, delta)) });
  },

  setNodeLayout: (nodeId: string, patch: Partial<LayoutNode>) => {
    const s = get();
    set({
      project: updateProject(s.project, s.selectedScreenId, (root) =>
        replaceNode(root, nodeId, { ...mustFind(root, nodeId), ...patch } as LayoutNode),
      ),
    });
  },

  setSelectedNodeLayout: (patch: Partial<LayoutNode>) => {
    const s = get();
    const node = selectedNode(s);
    if (!node) return;
    s.commit();
    get().setNodeLayout(node.id, patch);
  },

  bindAction: (blockId: string, index: number, action: Action | null) => {
    const s = get();
    s.commit();
    set({ project: updateProject(s.project, s.selectedScreenId, (root) =>
      mapTreeBlocks(root, (b) => {
        if (b.id !== blockId) return b;
        const actions = [...b.actions];
        if (action === null) actions.splice(index, 1);
        else actions[index] = action;
        return { ...b, actions };
      }),
    ) });
  },

  addAction: (blockId: string) => {
    const s = get();
    const node = findNodeByBlockId(selectedRoot(s), blockId);
    if (!node || !node.block) return;
    if (node.block.actions.length >= 8) return;
    s.commit();
    set({ project: updateProject(s.project, s.selectedScreenId, (root) =>
      mapTreeBlocks(root, (b) =>
        b.id === blockId
          ? { ...b, actions: [...b.actions, { type: 'toast', message: 'הודעה', duration: 'short4' }] }
          : b,
      ),
    ) });
  },
});

export interface ProjectActions {
  commit: () => void;
  setProject: (project: Project, note?: string) => void;
  addScreen: (preset: LayoutPreset) => void;
  duplicateScreen: (screenId: string) => void;
  deleteScreen: (screenId: string) => void;
  renameScreen: (screenId: string, name: string) => void;
  setScreenAccent: (screenId: string, accent: Screen['appAccent']) => void;
  setScreenThemePack: (screenId: string, pack: ThemePack) => void;
  selectScreen: (screenId: string) => void;
  navigatePreview: (screenId: string, transition: Transition, direction: 1 | -1) => void;
  navigateBackPreview: () => void;
  selectBlock: (blockId: string | null) => void;
  updateBlockProps: (blockId: string, patch: Partial<BlockProps>) => void;
  addBlock: (type: ComponentType, parentId: string) => void;
  deleteBlock: (blockId: string) => void;
  moveBlock: (blockId: string, delta: number) => void;
  setNodeLayout: (nodeId: string, patch: Partial<LayoutNode>) => void;
  setSelectedNodeLayout: (patch: Partial<LayoutNode>) => void;
  bindAction: (blockId: string, index: number, action: Action | null) => void;
  addAction: (blockId: string) => void;
}

/* ------------------------------------------------------------------ */
/* device slice                                                        */
/* ------------------------------------------------------------------ */

export const createDeviceSlice: StateCreator<StudioStore, [], [], DeviceSliceState & DeviceActions> = (set, get) => ({
  deviceProfileId: SEED_PROJECT.activeDeviceProfileId,
  customViewport: null,
  themePack: 'm3_stock',
  zoom: 1,
  pan: { x: 0, y: 0 },
  wireframe: false,
  gridOverlay: false,
  preview: false,

  setDeviceProfile: (id) => {
    const s = get();
    const vp = resolveViewport(id, null);
    // responsive grid roots follow the new size class
    const screens = s.project.screens.map((sc) =>
      sc.root.type === 'grid' && sc.root.id.startsWith('scr-')
        ? { ...sc, root: { ...sc.root, columns: GRID_BY_SIZE_CLASS[vp.sizeClass].columns } }
        : sc,
    );
    set({ deviceProfileId: id, customViewport: null, project: { ...s.project, screens } });
  },

  setCustomViewport: (widthPx, heightPx) => {
    const s = get();
    const sc = sizeClassOfWidth(widthPx);
    const screens = s.project.screens.map((x) =>
      x.root.type === 'grid' && x.root.id.startsWith('scr-')
        ? { ...x, root: { ...x.root, columns: GRID_BY_SIZE_CLASS[sc].columns } }
        : x,
    );
    set({ customViewport: { widthPx, heightPx }, project: { ...s.project, screens } });
  },

  setThemePack: (pack) => set({ themePack: pack }),
  zoomBy: (factor) => {
    const s = get();
    const r = zoomAtCenter(s.zoom, s.pan, factor);
    set({ zoom: r.zoom, pan: r.pan });
  },
  zoomStep: (dir) => set((s) => ({ zoom: clampZoom(dir > 0 ? s.zoom * 1.15 : s.zoom / 1.15) })),
  zoomFit: (stageSize) => {
    const s = get();
    const vp = resolveViewport(s.deviceProfileId, s.customViewport);
    set({ zoom: fitZoom(vp, stageSize), pan: { x: 0, y: 0 } });
  },
  zoomReset: () => set({ zoom: 1, pan: { x: 0, y: 0 } }),
  panBy: (dx, dy) => set((s) => ({ pan: { x: s.pan.x + dx, y: s.pan.y + dy } })),
  setPan: (pan: Pan) => set({ pan }),
  toggleWireframe: () => set((s) => ({ wireframe: !s.wireframe })),
  toggleGridOverlay: () => set((s) => ({ gridOverlay: !s.gridOverlay })),
  togglePreview: () => set((s) => ({ preview: !s.preview, selectedBlockId: null })),
});

export interface DeviceActions {
  setDeviceProfile: (id: string) => void;
  setCustomViewport: (widthPx: number, heightPx: number) => void;
  setThemePack: (pack: ThemePack) => void;
  zoomBy: (factor: number) => void;
  zoomStep: (dir: 1 | -1) => void;
  zoomFit: (stageSize: { width: number; height: number }) => void;
  zoomReset: () => void;
  panBy: (dx: number, dy: number) => void;
  setPan: (pan: Pan) => void;
  toggleWireframe: () => void;
  toggleGridOverlay: () => void;
  togglePreview: () => void;
}

/* ------------------------------------------------------------------ */
/* history + ui slices                                                 */
/* ------------------------------------------------------------------ */

export const createHistorySlice: StateCreator<StudioStore, [], [], HistorySliceState & HistoryActions> = (set, get) => ({
  past: [],
  future: [],
  undo: () => {
    const s = get();
    const prev = s.past[s.past.length - 1];
    if (!prev) return;
    set({
      past: s.past.slice(0, -1),
      future: [s.project, ...s.future].slice(0, 50),
      project: ProjectSchema.parse(prev),
    });
  },
  redo: () => {
    const s = get();
    const next = s.future[0];
    if (!next) return;
    set({ past: [...s.past, s.project], future: s.future.slice(1), project: next });
  },
});

export interface HistoryActions {
  undo: () => void;
  redo: () => void;
}

export const createUiSlice: StateCreator<StudioStore, [], [], UiSliceState & UiActions> = (set) => ({
  sheetOpen: true,
  sheetTab: 'screens',
  toast: null,
  newScreenPreset: null,
  importIssues: null,
  setSheetTab: (tab) => set({ sheetTab: tab, sheetOpen: true }),
  toggleSheet: () => set((s) => ({ sheetOpen: !s.sheetOpen })),
  pushToast: (message, duration = 'short4') => set({ toast: { message, duration } }),
  clearToast: () => set({ toast: null }),
  openNewScreen: () => set({ sheetOpen: true, sheetTab: 'screens', newScreenPreset: 'flex_column' }),
  setImportIssues: (issues) => set({ importIssues: issues }),
});

export interface UiActions {
  setSheetTab: (tab: UiSliceState['sheetTab']) => void;
  toggleSheet: () => void;
  pushToast: (message: string, duration?: 'short2' | 'short4' | 'medium2' | 'medium4') => void;
  clearToast: () => void;
  openNewScreen: () => void;
  setImportIssues: (issues: string[] | null) => void;
}

/* ------------------------------------------------------------------ */
/* helpers                                                             */
/* ------------------------------------------------------------------ */

function selectedRoot(s: Pick<StudioState, 'project' | 'selectedScreenId'>): LayoutNode {
  const screen = s.project.screens.find((x) => x.id === s.selectedScreenId) ?? s.project.screens[0];
  return screen.root;
}

function selectedNode(s: Pick<StudioState, 'project' | 'selectedScreenId' | 'selectedBlockId'>): LayoutNode | null {
  if (!s.selectedBlockId) return null;
  return findNodeByBlockId(selectedRoot(s), s.selectedBlockId);
}

function mustFind(root: LayoutNode, id: string): LayoutNode {
  const hit = findNode(root, id);
  if (!hit) throw new Error(`node ${id} not found`);
  return hit;
}

function updateProject(project: Project, screenId: string, fn: (root: LayoutNode) => LayoutNode): Project {
  return {
    ...project,
    updatedAt: new Date().toISOString(),
    screens: project.screens.map((s) => (s.id === screenId ? { ...s, root: fn(s.root) } : s)),
  };
}

function mapTreeBlocks(node: LayoutNode, fn: (b: ComponentBlock) => ComponentBlock): LayoutNode {
  const block = node.block ? fn(node.block) : undefined;
  return {
    ...node,
    block,
    children: node.children.map((c) => mapTreeBlocks(c, fn)),
  };
}

export { selectedRoot, selectedNode, parseProps };
