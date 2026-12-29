import { z } from 'zod';
import { BlockIdSchema } from './primitives';

/** M3 motion patterns — RTL-aware, locked to the 4 Phase-4 transitions */
export const TransitionSchema = z.enum([
  'lateral',
  'shared_axis_x',
  'fade_through',
  'container_transform',
]);
export type Transition = z.infer<typeof TransitionSchema>;

/** M3 duration tokens (map 1:1 to --m3-duration-* in tokens.css) */
export const DurationTokenSchema = z.enum(['short2', 'short4', 'medium2', 'medium4']);
export type DurationToken = z.infer<typeof DurationTokenSchema>;

export const ActionSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('navigate'),
    targetScreenId: BlockIdSchema,
    transition: TransitionSchema,
  }),
  z.object({
    type: z.literal('toast'),
    message: z.string().min(1).max(120),
    duration: DurationTokenSchema,
  }),
  z.object({
    type: z.literal('toggle'),
    targetBlockId: BlockIdSchema,
    property: z.enum(['visible', 'disabled', 'variant']),
    value: z.union([z.boolean(), z.string()]),
  }),
]);
export type Action = z.infer<typeof ActionSchema>;
