'use client';

import { memo, type CSSProperties } from 'react';
import type { LayoutNode } from '@/schemas/layout-node';
import { nodeStyle, leafSpanStyle } from '@/engine/layout-engine';
import { renderBlock, type BlockContext } from '@/components/blocks';

interface Props {
  node: LayoutNode;
  ctx: BlockContext;
  parentIsGrid?: boolean;
}

/**
 * LayoutNode tree → DOM. Layout math is 100% CSS logical properties
 * (padding-block/inline, justify/align start/end) — RTL-safe by construction.
 * Wireframe mode adds dashed zone outlines + column/gap/span badges.
 */
function NodeView({ node, ctx, parentIsGrid = false }: Props) {
  const style: CSSProperties = nodeStyle(node, parentIsGrid);
  const spanStyle = node.block ? leafSpanStyle(node, parentIsGrid) : {};

  if (node.block) {
    const visible = node.block.props.visible !== false;
    return (
      <div
        data-node-id={node.id}
        style={{ ...style, ...spanStyle, ...(visible ? {} : { display: 'none' }) }}
        className={ctx.wireframe ? 'wireframe-zone' : undefined}
        data-wf-badge={ctx.wireframe ? nodeBadge(node) : undefined}
      >
        {renderBlock(node.block, ctx)}
      </div>
    );
  }

  return (
    <div
      data-node-id={node.id}
      style={style}
      className={ctx.wireframe ? 'wireframe-zone' : undefined}
      data-wf-badge={ctx.wireframe ? nodeBadge(node) : undefined}
    >
      {node.children.map((c) => (
        <NodeView key={c.id} node={c} ctx={ctx} parentIsGrid={node.type === 'grid'} />
      ))}
    </div>
  );
}

function nodeBadge(node: LayoutNode): string {
  if (node.type === 'grid') return `grid · ${node.columns}c · g${node.gap} · span${node.columnSpan}`;
  return `flex · ${node.direction === 'row' ? 'שורה' : 'עמודה'} · g${node.gap}`;
}

export default memo(ScreenRenderer);
function ScreenRenderer({ root, ctx }: { root: LayoutNode; ctx: BlockContext }) {
  return <NodeView node={root} ctx={ctx} />;
}
