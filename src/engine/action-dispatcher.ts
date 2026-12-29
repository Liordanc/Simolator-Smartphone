import type { Action, Transition } from '@/schemas/action';
import type { Project } from '@/schemas/project';
import type { LayoutNode } from '@/schemas/layout-node';

/**
 * Pure effect-plan dispatcher (doc 01 §3): actions are evaluated against the
 * current project and returned as data; the caller (DeviceFrame preview mode)
 * executes them. This keeps the engine React-free and testable.
 */
export type Effect =
  | { kind: 'navigate'; screenId: string; transition: Transition }
  | { kind: 'toast'; message: string; duration: 'short2' | 'short4' | 'medium2' | 'medium4' }
  | { kind: 'toggle'; project: Project; blockId: string }
  | { kind: 'none' };

export function planActions(
  actions: readonly Action[],
  project: Project,
): Effect[] {
  const effects: Effect[] = [];
  const screenIds = new Set(project.screens.map((s) => s.id));
  for (const a of actions) {
    switch (a.type) {
      case 'navigate':
        if (screenIds.has(a.targetScreenId))
          effects.push({ kind: 'navigate', screenId: a.targetScreenId, transition: a.transition });
        break;
      case 'toast':
        effects.push({ kind: 'toast', message: a.message, duration: a.duration });
        break;
      case 'toggle': {
        const next = applyToggle(project, a.targetBlockId, a.property, a.value);
        if (next) effects.push({ kind: 'toggle', project: next, blockId: a.targetBlockId });
        break;
      }
    }
  }
  return effects.length ? effects : [{ kind: 'none' }];
}

function applyToggle(
  project: Project,
  blockId: string,
  property: 'visible' | 'disabled' | 'variant',
  value: boolean | string,
): Project | null {
  let changed = false;

  const toggleIn = (node: LayoutNode): LayoutNode => {
    const nextChildren = node.children.map(toggleIn);
    let nextBlock = node.block;
    if (node.block?.id === blockId) {
      changed = true;
      const props = { ...node.block.props };
      if (property === 'visible') props.visible = typeof value === 'boolean' ? value : !props.visible;
      else if (property === 'disabled') props.disabled = typeof value === 'boolean' ? value : !props.disabled;
      else props.variant = typeof value === 'string' ? value : String(value);
      nextBlock = { ...node.block, props };
    }
    return nextChildren === node.children && nextBlock === node.block
      ? node
      : { ...node, children: nextChildren, block: nextBlock };
  };

  const screens = project.screens.map((s) => ({ ...s, root: toggleIn(s.root) }));
  return changed ? { ...project, screens, updatedAt: new Date().toISOString() } : null;
}
