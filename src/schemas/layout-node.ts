import { z } from 'zod';
import { BlockIdSchema } from './primitives';
import { ComponentBlockSchema } from './component-block';

const BaseNode = {
  id: BlockIdSchema,
  /** CSS LOGICAL units only — RTL-safe by construction */
  padding: z.object({
    block: z.number().int().min(0).max(64),
    inline: z.number().int().min(0).max(64),
  }),
  gap: z.number().int().min(0).max(32),
  /** present ⇒ leaf (renders a ComponentBlock); absent ⇒ container */
  block: z.lazy(() => ComponentBlockSchema).optional(),
};

export const GridNodeSchema = z.object({
  ...BaseNode,
  type: z.literal('grid'),
  columns: z.number().int().min(1).max(12),
  columnSpan: z.number().int().min(1).max(12),
  justifyItems: z.enum(['start', 'center', 'end', 'stretch']),
});

export const FlexNodeSchema = z.object({
  ...BaseNode,
  type: z.literal('flex'),
  direction: z.enum(['row', 'column']),
  justifyContent: z.enum(['start', 'center', 'end', 'space-between']),
  alignItems: z.enum(['start', 'center', 'end', 'stretch']),
  wrap: z.boolean(),
  /** span inside a grid parent (used when this flex node is a grid child) */
  columnSpan: z.number().int().min(1).max(12).optional(),
});

export const LayoutNodeSchema: z.ZodType<LayoutNode> = z.lazy(() =>
  z.union([GridNodeSchema, FlexNodeSchema]).and(
    z.object({ children: z.array(LayoutNodeSchema).max(24) }),
  ),
);
export type LayoutNode = {
  id: string;
  padding: { block: number; inline: number };
  gap: number;
  block?: import('./component-block').ComponentBlock;
  children: LayoutNode[];
} & (
  | { type: 'grid'; columns: number; columnSpan: number; justifyItems: 'start' | 'center' | 'end' | 'stretch' }
  | { type: 'flex'; direction: 'row' | 'column'; justifyContent: 'start' | 'center' | 'end' | 'space-between'; alignItems: 'start' | 'center' | 'end' | 'stretch'; wrap: boolean; columnSpan?: number }
);
