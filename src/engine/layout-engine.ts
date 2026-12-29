import type { CSSProperties } from 'react';
import type { LayoutNode } from '@/schemas/layout-node';

/* ---------- pure tree operations ---------- */

export function walkNodes(node: LayoutNode, fn: (n: LayoutNode, parent: LayoutNode | null) => void): void {
  fn(node, null);
  const rec = (n: LayoutNode, parent: LayoutNode) => {
    for (const c of n.children) {
      fn(c, parent);
      rec(c, n);
    }
  };
  rec(node, node);
}

export function findNode(root: LayoutNode, id: string): LayoutNode | null {
  if (root.id === id) return root;
  for (const c of root.children) {
    const hit = findNode(c, id);
    if (hit) return hit;
  }
  return null;
}

export function findParent(root: LayoutNode, id: string): LayoutNode | null {
  for (const c of root.children) {
    if (c.id === id) return root;
    const hit = findParent(c, id);
    if (hit) return hit;
  }
  return null;
}

export function findNodeByBlockId(root: LayoutNode, blockId: string): LayoutNode | null {
  let found: LayoutNode | null = null;
  walkNodes(root, (n) => {
    if (n.block?.id === blockId) found = n;
  });
  return found;
}

/** immutable map over the tree */
export function mapTree(node: LayoutNode, fn: (n: LayoutNode) => LayoutNode): LayoutNode {
  const next = fn(node);
  return { ...next, children: next.children.map((c) => mapTree(c, fn)) };
}

export function removeNode(root: LayoutNode, id: string): LayoutNode {
  return mapTree(root, (n) => ({ ...n, children: n.children.filter((c) => c.id !== id) }));
}

export function replaceNode(root: LayoutNode, id: string, next: LayoutNode): LayoutNode {
  return mapTree(root, (n) => (n.id === id ? next : n));
}

export function insertNode(root: LayoutNode, parentId: string, node: LayoutNode, index?: number): LayoutNode {
  return mapTree(root, (n) => {
    if (n.id !== parentId) return n;
    const children = [...n.children];
    children.splice(index ?? children.length, 0, node);
    return { ...n, children };
  });
}

export function moveNode(root: LayoutNode, id: string, delta: number): LayoutNode {
  const parent = findParent(root, id);
  if (!parent) return root;
  const idx = parent.children.findIndex((c) => c.id === id);
  const next = idx + delta;
  if (next < 0 || next >= parent.children.length) return root;
  return mapTree(root, (n) => {
    if (n.id !== parent.id) return n;
    const children = [...n.children];
    const [moved] = children.splice(idx, 1);
    children.splice(next, 0, moved);
    return { ...n, children };
  });
}

export function countBlocks(node: LayoutNode): number {
  return (node.block ? 1 : 0) + node.children.reduce((acc, c) => acc + countBlocks(c), 0);
}

export function nextId(prefix: string, root: LayoutNode): string {
  const used = new Set<string>();
  walkNodes(root, (n) => used.add(n.id));
  let i = 1;
  while (used.has(`${prefix}-${i}`)) i++;
  return `${prefix}-${i}`;
}

/* ---------- node → CSS (logical properties ONLY) ---------- */

export function nodeStyle(node: LayoutNode, inGridParent: boolean): CSSProperties {
  const base: CSSProperties = {
    paddingBlock: node.padding.block,
    paddingInline: node.padding.inline,
    gap: node.gap,
  };
  if (node.type === 'grid') {
    return {
      ...base,
      display: 'grid',
      gridTemplateColumns: `repeat(${node.columns}, minmax(0, 1fr))`,
      justifyItems: node.justifyItems,
    };
  }
  return {
    ...base,
    display: 'flex',
    flexDirection: node.direction === 'row' ? 'row' : 'column',
    justifyContent:
      node.justifyContent === 'space-between' ? 'space-between' : node.justifyContent,
    alignItems: node.alignItems,
    flexWrap: node.wrap ? 'wrap' : 'nowrap',
    ...(inGridParent && node.type === 'flex' ? { gridColumn: `span ${node.columnSpan ?? 1}` } : {}),
  };
}

/** leaf wrapper span inside a grid parent */
export function leafSpanStyle(node: LayoutNode, inGridParent: boolean): CSSProperties {
  if (!inGridParent) return {};
  const span = node.type === 'grid' ? node.columnSpan : 1;
  return { gridColumn: `span ${span}` };
}

/* ---------- 5 layout presets (+ מסך חדש flow) ---------- */

export const LAYOUT_PRESETS = [
  'm3_responsive_grid',
  'feed_icon_grid',
  'flex_column',
  'm3_list_detail',
  'nested_flex_row',
] as const;
export type LayoutPreset = (typeof LAYOUT_PRESETS)[number];

const flexCol = (id: string, extra: Partial<Extract<LayoutNode, { type: 'flex' }>> = {}): LayoutNode => ({
  id,
  type: 'flex',
  direction: 'column',
  justifyContent: 'start',
  alignItems: 'stretch',
  wrap: false,
  padding: { block: 0, inline: 0 },
  gap: 0,
  children: [],
  ...extra,
});

const gridNode = (id: string, columns: number, extra: Partial<Extract<LayoutNode, { type: 'grid' }>> = {}): LayoutNode => ({
  id,
  type: 'grid',
  columns,
  columnSpan: 1,
  justifyItems: 'stretch',
  padding: { block: 0, inline: 0 },
  gap: 16,
  children: [],
  ...extra,
});

/** seed root layout per preset (blocks added by caller as needed) */
export function presetRoot(preset: LayoutPreset, uid: string): LayoutNode {
  switch (preset) {
    case 'm3_responsive_grid':
      return gridNode(`${uid}-root`, 4, { padding: { block: 16, inline: 16 }, gap: 16 });
    case 'feed_icon_grid':
      return flexCol(`${uid}-root`, {
        children: [
          gridNode(`${uid}-grid`, 4, { gap: 12, padding: { block: 8, inline: 16 } }),
          flexCol(`${uid}-feed`, { gap: 8, padding: { block: 8, inline: 16 } }),
        ],
      });
    case 'flex_column':
      return flexCol(`${uid}-root`, { gap: 8, padding: { block: 12, inline: 12 } });
    case 'm3_list_detail':
      return flexCol(`${uid}-root`, {
        children: [
          gridNode(`${uid}-list`, 1, { gap: 2 }),
          flexCol(`${uid}-detail`, { gap: 8, padding: { block: 16, inline: 16 } }),
        ],
      });
    case 'nested_flex_row':
      return flexCol(`${uid}-root`, {
        children: [
          {
            id: `${uid}-row`,
            type: 'flex',
            direction: 'row',
            justifyContent: 'start',
            alignItems: 'center',
            wrap: true,
            padding: { block: 8, inline: 12 },
            gap: 12,
            children: [
              flexCol(`${uid}-row-a`, { gap: 8 }),
              flexCol(`${uid}-row-b`, { gap: 8 }),
            ],
          } satisfies LayoutNode,
        ],
      });
  }
}

export const PRESET_LABELS: Record<LayoutPreset, { he: string; en: string }> = {
  m3_responsive_grid: { he: 'רשת M3 מגיבה', en: 'M3 responsive grid' },
  feed_icon_grid: { he: 'רשת אייקונים + פיד', en: 'Icon grid + feed' },
  flex_column: { he: 'עמודת flex', en: 'Flex column' },
  m3_list_detail: { he: 'רשימה־פירוט', en: 'List–detail' },
  nested_flex_row: { he: 'שורות flex מקוננות', en: 'Nested flex rows' },
};
