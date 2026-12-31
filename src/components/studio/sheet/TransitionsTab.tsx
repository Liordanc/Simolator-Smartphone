'use client';

import { Plus, Trash2 } from 'lucide-react';
import { useStudio } from '@/store';
import { selectedRoot } from '@/store/slices';
import { TransitionSchema, type Action } from '@/schemas/action';
import { walkNodes } from '@/engine/layout-engine';

const TRANSITION_LABELS: Record<string, string> = {
  lateral: 'החלקה צידית (lateral)',
  shared_axis_x: 'ציר משותף X (shared_axis_x)',
  fade_through: 'דהייה דרך (fade_through)',
  container_transform: 'טרנספורמציית מכולה (container_transform)',
};

/** מעברים tab — screen action binding: targetScreenId + M3 transition */
export default function TransitionsTab() {
  const state = useStudio();
  const root = selectedRoot(state);
  const bindAction = useStudio((s) => s.bindAction);
  const addAction = useStudio((s) => s.addAction);
  const project = state.project;

  const nodes: { blockId: string; type: string }[] = [];
  walkNodes(root, (n) => {
    if (n.block) nodes.push({ blockId: n.block.id, type: n.block.type });
  });

  const selectedNode = state.selectedBlockId
    ? nodes.find((n) => n.blockId === state.selectedBlockId)
    : null;
  const node = selectedNode
    ? walkFind(root, selectedNode.blockId)
    : null;
  const actions = node?.block?.actions ?? [];

  return (
    <div className="flex-1 overflow-y-auto">
      {!selectedNode ? (
        <div className="p-4 text-body-md text-on-surface-variant">
          בחר רכיב כדי לקשר אליו פעולות: ניווט בין מסכים עם מעבר M3, הודעות toast, או מיתוג (toggle).
        </div>
      ) : (
        <>
          <section className="border-b border-outline-variant px-4 py-3">
            <h3 className="mb-1 text-title-sm text-on-surface" dir="ltr">{selectedNode.blockId}</h3>
            <p className="mb-3 text-label-sm text-outline">פעולות ({actions.length}/8)</p>

            {actions.map((a, i) => (
              <div key={i} className="mb-3 rounded-m3-md border border-outline-variant p-2">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-label-lg text-on-surface">{actionLabel(a)}</span>
                  <button
                    onClick={() => bindAction(selectedNode.blockId, i, null)}
                    aria-label="מחק פעולה"
                    className="grid h-7 w-7 place-items-center rounded-full text-on-surface-variant hover:bg-surface-container-high"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>

                {/* action type switcher (rebinds with a type-safe default) */}
                <select
                  aria-label="סוג פעולה"
                  value={a.type}
                  onChange={(e) => {
                    const t = e.target.value;
                    const replacement: Action =
                      t === 'navigate'
                        ? { type: 'navigate', targetScreenId: project.screens[0].id, transition: 'shared_axis_x' }
                        : t === 'toast'
                          ? { type: 'toast', message: 'הודעה', duration: 'short4' }
                          : { type: 'toggle', targetBlockId: nodes[0]?.blockId ?? selectedNode.blockId, property: 'visible', value: true };
                    bindAction(selectedNode.blockId, i, replacement);
                  }}
                  className="mb-1 h-9 w-full rounded-m3-sm border border-outline bg-surface-container-high px-2 text-body-md text-on-surface"
                >
                  <option value="navigate">ניווט למסך</option>
                  <option value="toast">הודעה (toast)</option>
                  <option value="toggle">מיתוג רכיב (toggle)</option>
                </select>

                {a.type === 'navigate' && (
                  <>
                    <select
                      value={a.targetScreenId}
                      onChange={(e) =>
                        bindAction(selectedNode.blockId, i, { ...a, targetScreenId: e.target.value, transition: a.transition })
                      }
                      className="mb-1 h-9 w-full rounded-m3-sm border border-outline bg-surface-container-high px-2 text-body-md text-on-surface"
                    >
                      {project.screens.map((s) => (
                        <option key={s.id} value={s.id}>{s.name}</option>
                      ))}
                    </select>
                    <select
                      value={a.transition}
                      onChange={(e) =>
                        bindAction(selectedNode.blockId, i, {
                          ...a,
                          transition: e.target.value as Action extends { type: 'navigate' } ? never : (typeof a)['transition'],
                        })
                      }
                      className="h-9 w-full rounded-m3-sm border border-outline bg-surface-container-high px-2 text-body-md text-on-surface"
                    >
                      {TransitionSchema.options.map((t) => (
                        <option key={t} value={t}>{TRANSITION_LABELS[t]}</option>
                      ))}
                    </select>
                  </>
                )}

                {a.type === 'toast' && (
                  <>
                    <input
                      value={a.message}
                      onChange={(e) => bindAction(selectedNode.blockId, i, { ...a, message: e.target.value })}
                      className="mb-1 h-9 w-full rounded-m3-sm border border-outline bg-surface-container-high px-2 text-body-md text-on-surface"
                      placeholder="הודעה"
                    />
                    <select
                      value={a.duration}
                      onChange={(e) =>
                        bindAction(selectedNode.blockId, i, {
                          ...a,
                          duration: e.target.value as (typeof a)['duration'],
                        })
                      }
                      className="h-9 w-full rounded-m3-sm border border-outline bg-surface-container-high px-2 text-body-md text-on-surface"
                    >
                      {(['short2', 'short4', 'medium2', 'medium4'] as const).map((d) => (
                        <option key={d} value={d}>{d}</option>
                      ))}
                    </select>
                  </>
                )}

                {a.type === 'toggle' && (
                  <>
                    <select
                      value={a.targetBlockId}
                      onChange={(e) => bindAction(selectedNode.blockId, i, { ...a, targetBlockId: e.target.value })}
                      className="mb-1 h-9 w-full rounded-m3-sm border border-outline bg-surface-container-high px-2 text-body-md text-on-surface"
                    >
                      {nodes.map((n) => (
                        <option key={n.blockId} value={n.blockId}>{n.type}</option>
                      ))}
                    </select>
                    <select
                      value={a.property}
                      onChange={(e) =>
                        bindAction(selectedNode.blockId, i, { ...a, property: e.target.value as (typeof a)['property'] })
                      }
                      className="h-9 w-full rounded-m3-sm border border-outline bg-surface-container-high px-2 text-body-md text-on-surface"
                    >
                      <option value="visible">visible</option>
                      <option value="disabled">disabled</option>
                      <option value="variant">variant</option>
                    </select>
                  </>
                )}
              </div>
            ))}

            <button
              onClick={() => addAction(selectedNode.blockId)}
              disabled={actions.length >= 8}
              className="flex h-10 w-full items-center justify-center gap-2 rounded-full bg-primary text-label-lg text-on-primary disabled:opacity-40"
            >
              <Plus size={16} />
              הוסף פעולה
            </button>
          </section>

          <section className="px-4 py-3 text-label-sm text-outline">
            מעברי M3 זמינים: {TransitionSchema.options.length} (lateral, shared_axis_x, fade_through,
            container_transform) — כולם RTL-aware ומכבדים prefers-reduced-motion.
          </section>
        </>
      )}
    </div>
  );
}

function actionLabel(a: Action): string {
  if (a.type === 'navigate') return 'ניווט למסך';
  if (a.type === 'toast') return 'הודעה (toast)';
  return 'מיתוג רכיב (toggle)';
}

function walkFind(root: Parameters<typeof walkNodes>[0], blockId: string) {
  let found: { block?: { id: string; actions: Action[] } } | null = null;
  walkNodes(root, (n) => {
    if (n.block?.id === blockId) found = n as never;
  });
  return found as { block?: { id: string; actions: Action[] } } | null;
}
