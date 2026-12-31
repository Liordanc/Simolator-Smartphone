'use client';

import { Plus } from 'lucide-react';
import { useStudio } from '@/store';
import { selectedRoot } from '@/store/slices';
import { REGISTRY, ALL_COMPONENT_TYPES } from '@/engine/component-registry';
import { parseProps } from '@/engine/component-registry';
import type { LayoutNode } from '@/schemas/layout-node';
import type { LocalizedText } from '@/schemas/primitives';

/** רכיבים tab — component library + live tree + per-type property editor */
export default function ComponentsTab() {
  const state = useStudio();
  const root = selectedRoot(state);
  const addBlock = useStudio((s) => s.addBlock);
  const selectedBlockId = state.selectedBlockId;

  return (
    <div className="flex-1 overflow-y-auto">
      <section className="border-b border-outline-variant px-4 py-3">
        <h3 className="mb-2 text-title-sm text-on-surface">ספריית רכיבים (12)</h3>
        <div className="grid grid-cols-2 gap-1">
          {ALL_COMPONENT_TYPES.map((t) => (
            <button
              key={t}
              onClick={() => addBlock(t, root.id)}
              className="flex items-center justify-between gap-1 rounded-m3-md bg-surface-container-high px-2 py-2 text-start text-label-lg text-on-surface hover:bg-surface-container-highest"
            >
              <span className="truncate">{REGISTRY[t].label}</span>
              <Plus size={14} className="shrink-0 opacity-60" />
            </button>
          ))}
        </div>
        <p className="mt-2 text-label-sm text-outline">הוספה לשורש המסך הנוכחי</p>
      </section>

      <section className="border-b border-outline-variant px-4 py-3">
        <h3 className="mb-2 text-title-sm text-on-surface">עץ המסך</h3>
        <Tree node={root} depth={0} />
      </section>

      {selectedBlockId && <PropsEditor key={selectedBlockId} />}
    </div>
  );
}

function Tree({ node, depth }: { node: LayoutNode; depth: number }) {
  const selectBlock = useStudio((s) => s.selectBlock);
  const selectedBlockId = useStudio((s) => s.selectedBlockId);
  const isSel = node.block?.id === selectedBlockId;
  return (
    <div>
      <button
        disabled={!node.block}
        onClick={() => node.block && selectBlock(node.block.id)}
        className={`block w-full truncate rounded-m3-sm px-2 py-1 text-start text-body-md ${
          isSel ? 'bg-primary-container text-on-primary-container' : 'text-on-surface hover:bg-surface-container-high'
        } ${!node.block ? 'cursor-default text-on-surface-variant' : ''}`}
        style={{ paddingInlineStart: 8 + depth * 14 }}
        dir="ltr"
      >
        {node.block
          ? `▣ ${node.block.type}`
          : `${node.type === 'grid' ? `⊞ grid(${node.type === 'grid' ? node.columns : ''})` : `▤ ${node.type === 'flex' ? node.direction : ''}`}`}
      </button>
      {node.children.map((c) => (
        <Tree key={c.id} node={c} depth={depth + 1} />
      ))}
    </div>
  );
}

/** per-type live property editor (text inputs for LocalizedText, toggles, selects) */
function PropsEditor() {
  const state = useStudio();
  const node = state.selectedBlockId
    ? findBlockNode(selectedRoot(state), state.selectedBlockId)
    : null;
  const updateBlockProps = useStudio((s) => s.updateBlockProps);

  if (!node?.block) return null;
  const type = node.block.type;
  const defaults = REGISTRY[type].defaults as Record<string, unknown>;
  const props = parseProps(type, node.block.props) as Record<string, unknown>;

  return (
    <section className="px-4 py-3">
      <h3 className="mb-2 text-title-sm text-on-surface">מאפיינים — {REGISTRY[type].label}</h3>
      {Object.keys(defaults).map((key) => {
        const val = props[key];
        const def = defaults[key];
        if (typeof def === 'boolean') {
          return (
            <label key={key} className="mb-2 flex items-center gap-2 text-label-lg text-on-surface">
              <input
                type="checkbox"
                checked={Boolean(val)}
                onChange={(e) => updateBlockProps(node.block!.id, { [key]: e.target.checked })}
                className="h-5 w-5 accent-[var(--m3-primary)]"
              />
              {key}
            </label>
          );
        }
        if (typeof def === 'number') {
          return (
            <label key={key} className="mb-2 block text-label-md text-on-surface-variant">
              {key}
              <input
                type="number"
                value={Number(val ?? 0)}
                onChange={(e) =>
                  updateBlockProps(node.block!.id, { [key]: parseInt(e.target.value, 10) || 0 })
                }
                className="mt-1 h-10 w-full rounded-m3-sm border border-outline bg-surface-container-high px-3 text-body-md text-on-surface"
              />
            </label>
          );
        }
        if (isLocalizedText(def)) {
          return (
            <label key={key} className="mb-2 block text-label-md text-on-surface-variant">
              {key} (עברית)
              <input
                value={typeof val === 'object' && val !== null && 'he' in val ? (val as LocalizedText).he : ''}
                onChange={(e) =>
                  updateBlockProps(node.block!.id, {
                    [key]: { he: e.target.value || '·' },
                  })
                }
                className="mt-1 h-10 w-full rounded-m3-sm border border-outline bg-surface-container-high px-3 text-body-md text-on-surface"
              />
            </label>
          );
        }
        if (typeof def === 'string') {
          return (
            <label key={key} className="mb-2 block text-label-md text-on-surface-variant">
              {key}
              <input
                value={String(val ?? '')}
                onChange={(e) => updateBlockProps(node.block!.id, { [key]: e.target.value })}
                className="mt-1 h-10 w-full rounded-m3-sm border border-outline bg-surface-container-high px-3 text-body-md text-on-surface"
              />
            </label>
          );
        }
        return null;
      })}
      <p className="mt-1 text-label-sm text-outline" dir="ltr">
        lists ({Object.keys(defaults).filter((k) => Array.isArray(defaults[k])).join(', ')}) נערכים ב־JSON או בהוספה חוזרת
      </p>
    </section>
  );
}

function isLocalizedText(v: unknown): v is LocalizedText {
  return typeof v === 'object' && v !== null && 'he' in (v as object);
}

function findBlockNode(root: LayoutNode, blockId: string): LayoutNode | null {
  if (root.block?.id === blockId) return root;
  for (const c of root.children) {
    const hit = findBlockNode(c, blockId);
    if (hit) return hit;
  }
  return null;
}
