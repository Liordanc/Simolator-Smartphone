import { z } from 'zod';
import { BlockIdSchema, LocalizedTextSchema } from './primitives';
import { ActionSchema } from './action';

/** The 12 MVP component types (Phase-4 locked list) */
export const ComponentTypeSchema = z.enum([
  'top_app_bar',
  'search_bar',
  'navigation_bar',
  'filter_chips',
  'list_item',
  'card',
  'section_divider',
  'chat_stream',
  'button',
  'fab',
  'switch_row',
  'icon_tile',
]);
export type ComponentType = z.infer<typeof ComponentTypeSchema>;

/** chat_stream message (RTL incoming/outgoing bubble) */
export const ChatMessageSchema = z.object({
  text: LocalizedTextSchema,
  variant: z.enum(['incoming', 'outgoing']),
  time: z.string().max(10),
  status: z.enum(['sent', 'read']).optional(),
});
export type ChatMessage = z.infer<typeof ChatMessageSchema>;

const PropValueSchema = z.union([
  z.string(),
  z.number(),
  z.boolean(),
  LocalizedTextSchema,
  z.array(z.string()),
  z.array(LocalizedTextSchema),
  z.array(ChatMessageSchema),
]);

export const ComponentBlockSchema = z.object({
  id: BlockIdSchema,
  type: ComponentTypeSchema,
  props: z.record(z.string(), PropValueSchema),
  actions: z.array(ActionSchema).max(8),
});
export type ComponentBlock = z.infer<typeof ComponentBlockSchema>;
export type BlockProps = ComponentBlock['props'];
export type PropValue = BlockProps[string];
