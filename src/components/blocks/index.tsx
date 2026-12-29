'use client';

import type { ComponentBlock } from '@/schemas/component-block';
import type { AppAccentPreset, ThemePack } from '@/schemas/screen';

export interface BlockContext {
  accent: AppAccentPreset;
  themePack: ThemePack;
  preview: boolean; // live interaction mode
  wireframe: boolean;
  selectedBlockId: string | null;
  onAction: (block: ComponentBlock) => void; // dispatch bound actions (preview)
  onSelect: (blockId: string | null) => void; // select for editing (edit mode)
}

export type BlockRenderer = (block: ComponentBlock, ctx: BlockContext) => React.ReactNode;

export interface BlockEntry {
  render: BlockRenderer;
}

export const BLOCK_RENDERERS: Partial<Record<ComponentBlock['type'], BlockEntry>> = {};

export function renderBlock(block: ComponentBlock, ctx: BlockContext): React.ReactNode {
  const entry = BLOCK_RENDERERS[block.type];
  if (!entry) return null;
  return entry.render(block, ctx);
}
