'use client';

import { ArrowUp, ArrowDown, Trash2 } from 'lucide-react';
import { useStudio } from '@/store';
import { selectedNode, selectedRoot } from '@/store/slices';
import { findParent } from '@/engine/layout-engine';
import type { LayoutNode } from '@/schemas/layout-node';

/** פריסה tab — live layout editing of the selected node (no modals) */
export default function LayoutTab() {
  const state = useStudio();
  const root = selectedRoot(state);
  const node = selectedNode(state);
  const setSelectedNodeLayout = useStudio((s) => s.setSelectedNodeLayout);
  const moveBlock = useStudio((s) => s.moveBlock);
  const deleteBlock = useStudio((s) => s.deleteBlock);
  const selectBlock = useStudio((s) => s.selectBlock);

  if (!node) {
    return (
      <div className="p-4 text-body-md text-on-surface-variant">
        בחר רכיב בקנבס (או בטאב «רכיבים») כדי לערוך את הפריסה שלו.
      </div>
    );
  }

  const parent = findParent(root, node.id);
  const inGrid = parent?.type === 'grid';
  const patch = (p: Partial<LayoutNode>) => setSelectedNodeLayout(p);

  return (
    <div className="flex-1 overflow-y-auto">
      <section className="border-b border-outline-variant px-4 py-3">
        <h3 className="mb-1 truncate text-title-sm text-on-surface" dir="ltr">{node.id}</h3>
        <p className="mb-3 text-label-sm text-outline">
          {node.block ? `רכיב: ${node.block.type}` : `מכולה: ${node.type}`}
        </p>
        <div className="mb-3 flex gap-1">
          <button
            onClick={() => moveBlock(state.selectedBlockId!, 1)}
            className="flex h-9 flex-1 items-center justify-center gap-1 rounded-m3-sm bg-surface-container-high text-label-lg text-on-surface hover:bg-surface-container-highest"
          >
            <ArrowDown size={15} /> למטה
          </button>
          <button
            onClick={() => moveBlock(state.selectedBlockId!, -1)}
            className="flex h-9 flex-1 items-center justify-center gap-1 rounded-m3-sm bg-surface-container-high text-label-lg text-on-surface hover:bg-surface-container-highest"
          >
            <ArrowUp size={15} /> למעלה
          </button>
          <button
            onClick={() => deleteBlock(state.selectedBlockId!)}
            aria-label="מחק רכיב"
            className="grid h-9 w-9 place-items-center rounded-m3-sm bg-error-container text-on-error-container hover:opacity-90"
          >
            <Trash2 size={15} />
          </button>
        </div>

        <NumField label="ריווח בין ילדים (gap)" value={node.gap} min={0} max={32} onChange={(gap) => patch({ gap })} />
        <div className="grid grid-cols-2 gap-2">
          <NumField label="ריפוד אנכי" value={node.padding.block} min={0} max={64} onChange={(block) => patch({ padding: { ...node.padding, block } })} />
          <NumField label="ריפוד אופקי" value={node.padding.inline} min={0} max={64} onChange={(inline) => patch({ padding: { ...node.padding, inline } })} />
        </div>
      </section>

      {node.type === 'flex' && (
        <section className="border-b border-outline-variant px-4 py-3">
          <h3 className="mb-2 text-title-sm text-on-surface">Flex</h3>
          <SelField
            label="כיוון"
            value={node.direction}
            options={{ row: 'שורה (row)', column: 'עמודה (column)' }}
            onChange={(v) => patch({ direction: v as 'row' | 'column' })}
          />
          <SelField
            label="יישור ראשי"
            value={node.justifyContent}
            options={{ start: 'התחלה', center: 'מרכז', end: 'סוף', 'space-between': 'ריווח בין' }}
            onChange={(v) => patch({ justifyContent: v as LayoutNode extends never ? never : (typeof node)['justifyContent'] })}
          />
          <SelField
            label="יישור משני"
            value={node.alignItems}
            options={{ start: 'התחלה', center: 'מרכז', end: 'סוף', stretch: 'מתיחה' }}
            onChange={(v) => patch({ alignItems: v as 'start' | 'center' | 'end' | 'stretch' })}
          />
          <label className="mt-2 flex items-center gap-2 text-label-lg text-on-surface">
            <input
              type="checkbox"
              checked={node.wrap}
              onChange={(e) => patch({ wrap: e.target.checked })}
              className="h-5 w-5 accent-[var(--m3-primary)]"
            />
            גלישה לשורה הבאה (wrap)
          </label>
        </section>
      )}

      {node.type === 'grid' && (
        <section className="px-4 py-3">
          <h3 className="mb-2 text-title-sm text-on-surface">Grid</h3>
          <NumField label="מספר עמודות (4/8/12)" value={node.columns} min={1} max={12} onChange={(columns) => patch({ columns } as Partial<LayoutNode>)} />
          <NumField label="פריסת עמודות (span)" value={node.columnSpan} min={1} max={12} onChange={(columnSpan) => patch({ columnSpan } as Partial<LayoutNode>)} />
          <p className="mt-2 text-label-sm text-outline">
            span קובע על כמה עמודות הרכיב נפרש בתוך רשת ההורה.
          </p>
        </section>
      )}

      {inGrid && node.type === 'flex' && (
        <section className="px-4 py-3">
          <h3 className="mb-2 text-title-sm text-on-surface">Span ברשת ההורה</h3>
          <NumField
            label="colSpan (בתוך רשת ההורה)"
            value={parent && parent.type === 'grid' ? gridSpanOf(node) : 1}
            min={1}
            max={12}
            onChange={(span) => patch({ columnSpan: span } as Partial<LayoutNode>)}
          />
        </section>
      )}

      <div className="px-4 pb-6">
        <button
          onClick={() => selectBlock(null)}
          className="text-label-lg text-primary underline"
        >
          בטל בחירה
        </button>
      </div>
    </div>
  );
}

function gridSpanOf(node: LayoutNode): number {
  return node.type === 'grid' ? node.columnSpan : 1;
}

function NumField({
  label, value, min, max, onChange,
}: { label: string; value: number; min: number; max: number; onChange: (v: number) => void }) {
  return (
    <label className="mb-2 block text-label-md text-on-surface-variant">
      {label}
      <input
        type="number"
        value={value}
        min={min}
        max={max}
        onChange={(e) => {
          const v = parseInt(e.target.value, 10);
          if (!Number.isNaN(v) && v >= min && v <= max) onChange(v);
        }}
        className="mt-1 h-10 w-full rounded-m3-sm border border-outline bg-surface-container-high px-3 text-body-md text-on-surface"
      />
    </label>
  );
}

function SelField({
  label, value, options, onChange,
}: { label: string; value: string; options: Record<string, string>; onChange: (v: string) => void }) {
  return (
    <label className="mb-2 block text-label-md text-on-surface-variant">
      {label}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 h-10 w-full rounded-m3-sm border border-outline bg-surface-container-high px-2 text-body-md text-on-surface"
      >
        {Object.entries(options).map(([v, l]) => (
          <option key={v} value={v}>{l}</option>
        ))}
      </select>
    </label>
  );
}
