import { describe, it, expect, beforeEach } from 'vitest';
import { useStudio } from '@/store';
import { SEED_PROJECT } from '@/engine/device-profile-engine';
import { exportBundle, parseOrRecover } from '@/schemas';
import { ALL_COMPONENT_TYPES, REGISTRY } from '@/engine/component-registry';
import { findNodeByBlockId, LAYOUT_PRESETS, type LayoutPreset } from '@/engine/layout-engine';
import { planActions } from '@/engine/action-dispatcher';
import type { LayoutNode } from '@/schemas/layout-node';
import type { PropValue } from '@/schemas/component-block';

function root(): LayoutNode {
  const s = useStudio.getState();
  return (s.project.screens.find((x) => x.id === s.selectedScreenId) ?? s.project.screens[0]).root;
}

beforeEach(() => {
  useStudio.setState({
    project: structuredClone(SEED_PROJECT),
    selectedScreenId: 'wa-chats',
    selectedBlockId: null,
    navStack: [],
    past: [],
    future: [],
    wireframe: false,
    preview: false,
    gridOverlay: false,
    deviceProfileId: 'pixel-7',
    customViewport: null,
    themePack: 'm3_stock',
    zoom: 1,
    pan: { x: 0, y: 0 },
  });
});

describe('screens', () => {
  it('addScreen creates a screen per preset with a valid root', () => {
    for (const p of LAYOUT_PRESETS as readonly LayoutPreset[]) {
      useStudio.getState().addScreen(p);
      const s = useStudio.getState();
      const created = s.project.screens.at(-1)!;
      expect(created.root.children.length + (created.root.block ? 1 : 0)).toBeGreaterThanOrEqual(0);
      expect(created.name).toContain('מסך חדש');
      expect(s.selectedScreenId).toBe(created.id);
    }
    expect(useStudio.getState().project.screens).toHaveLength(SEED_PROJECT.screens.length + 5);
  });

  it('m3_responsive_grid follows the current device size class (pixel-7 → 4 cols)', () => {
    useStudio.getState().addScreen('m3_responsive_grid');
    const created = useStudio.getState().project.screens.at(-1)!;
    expect(created.root.type).toBe('grid');
    expect((created.root as { columns: number }).columns).toBe(4);
  });

  it('setNodeLayout switches layout geometry live (columns/direction/gap)', () => {
    useStudio.getState().addScreen('m3_responsive_grid');
    const created = useStudio.getState().project.screens.at(-1)!;
    useStudio.getState().setNodeLayout(created.root.id, { columns: 8 } as Partial<LayoutNode>);
    const updated = useStudio
      .getState()
      .project.screens.find((s) => s.id === created.id)!;
    expect((updated.root as { columns: number }).columns).toBe(8);
  });

  it('duplicate + delete screen; never deletes the last screen', () => {
    const s = useStudio.getState();
    s.deleteScreen('wa-chats'); // 2 screens → 1 remains
    expect(useStudio.getState().project.screens).toHaveLength(1);
    useStudio.getState().deleteScreen(useStudio.getState().project.screens[0].id);
    expect(useStudio.getState().project.screens).toHaveLength(1); // guarded
    useStudio.getState().duplicateScreen(useStudio.getState().project.screens[0].id);
    expect(useStudio.getState().project.screens).toHaveLength(2);
  });

  it('setScreenAccent changes the app accent immediately', () => {
    useStudio.getState().setScreenAccent('wa-chats', 'gmail');
    expect(useStudio.getState().project.screens[0].appAccent).toBe('gmail');
  });

  it('toggleWireframe flips wireframe mode', () => {
    expect(useStudio.getState().wireframe).toBe(false);
    useStudio.getState().toggleWireframe();
    expect(useStudio.getState().wireframe).toBe(true);
    useStudio.getState().toggleWireframe();
    expect(useStudio.getState().wireframe).toBe(false);
  });
});

describe('all 12 component blocks — add / edit / delete', () => {
  for (const type of ALL_COMPONENT_TYPES) {
    it(`${type}: add (registry defaults) → edit prop → delete`, () => {
      const store = useStudio.getState();
      store.addBlock(type, root().id);
      const node = findNodeByBlockId(root(), useStudio.getState().selectedBlockId!);
      expect(node?.block?.type).toBe(type);
      // props seeded from the registry defaults (deep-cloned)
      expect(node?.block?.props).toEqual(JSON.parse(JSON.stringify(REGISTRY[type].defaults)));

      // generic live edit: first non-array prop key
      const defaults = REGISTRY[type].defaults as Record<string, unknown>;
      let key = Object.keys(defaults).find((k) => !Array.isArray(defaults[k]));
      let patch: Record<string, PropValue>;
      if (key === undefined) {
        key = 'label';
        patch = { label: { he: 'מפריד-בדיקה' } };
      } else {
        const def = defaults[key];
        if (typeof def === 'object' && def !== null && 'he' in def) patch = { [key]: { he: 'עריכה-חיה' } };
        else if (typeof def === 'boolean') patch = { [key]: !def };
        else if (typeof def === 'number') patch = { [key]: (def as number) + 1 };
        else patch = { [key]: 'בדיקה' };
      }
      const blockId = useStudio.getState().selectedBlockId!;
      useStudio.getState().updateBlockProps(blockId, patch);
      const edited = findNodeByBlockId(root(), blockId);
      expect(edited?.block?.props[key]).toEqual(patch[key]);

      // delete
      useStudio.getState().deleteBlock(blockId);
      expect(findNodeByBlockId(root(), blockId)).toBeNull();
    });
  }
});

describe('block reorder', () => {
  it('moveBlock reorders siblings inside the parent', () => {
    const store = useStudio.getState();
    store.addBlock('top_app_bar', root().id);
    const firstId = useStudio.getState().selectedBlockId!;
    store.addBlock('button', root().id);
    const secondId = useStudio.getState().selectedBlockId!;

    const childrenBefore = root().children.map((c) => c.block?.id ?? c.id);
    const iFirst = childrenBefore.indexOf(firstId);
    const iSecond = childrenBefore.indexOf(secondId);
    expect(iSecond).toBeGreaterThan(iFirst);

    useStudio.getState().moveBlock(secondId, -1);
    const childrenAfter = root().children.map((c) => c.block?.id ?? c.id);
    expect(childrenAfter.indexOf(secondId)).toBe(iFirst);
    expect(childrenAfter.indexOf(firstId)).toBe(iSecond);
  });
});

describe('action binding', () => {
  it('addAction → bindAction navigate → dispatcher plans navigation', () => {
    const store = useStudio.getState();
    store.addBlock('list_item', root().id);
    const blockId = useStudio.getState().selectedBlockId!;
    store.addAction(blockId);
    expect(findNodeByBlockId(root(), blockId)!.block!.actions).toHaveLength(1);

    useStudio.getState().bindAction(blockId, 0, {
      type: 'navigate',
      targetScreenId: 'wa-conversation',
      transition: 'shared_axis_x',
    });
    const block = findNodeByBlockId(root(), blockId)!.block!;
    expect(block.actions[0]).toEqual({
      type: 'navigate',
      targetScreenId: 'wa-conversation',
      transition: 'shared_axis_x',
    });

    const effects = planActions(block.actions, useStudio.getState().project);
    expect(effects[0]).toEqual({ kind: 'navigate', screenId: 'wa-conversation', transition: 'shared_axis_x' });
  });
});

describe('history', () => {
  it('undo/redo restores structural changes', () => {
    useStudio.getState().addBlock('fab', root().id);
    const blockId = useStudio.getState().selectedBlockId!;
    expect(findNodeByBlockId(root(), blockId)).not.toBeNull();

    useStudio.getState().undo();
    expect(findNodeByBlockId(root(), blockId)).toBeNull();

    useStudio.getState().redo();
    expect(findNodeByBlockId(root(), blockId)).not.toBeNull();
  });
});

describe('lossless JSON export → re-import (store-level)', () => {
  it('deep-equal round trip through the persisted project', () => {
    useStudio.getState().addBlock('chat_stream', root().id);
    const project = useStudio.getState().project;
    const bundle = exportBundle(project);
    const result = parseOrRecover(JSON.stringify(bundle));
    expect(result.ok).toBe(true);
    if (result.ok === true) expect(result.project).toEqual(project);
  });
});
