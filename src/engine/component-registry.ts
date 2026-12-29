import { z } from 'zod';
import {
  ComponentTypeSchema,
  ChatMessageSchema,
  type ComponentType,
  type BlockProps,
} from '@/schemas/component-block';
import { LocalizedTextSchema } from '@/schemas/primitives';

/* Per-type prop schemas + defaults. Renderers parse props through these,
   so every block receives fully-typed, validated props. */

const LT = LocalizedTextSchema;
const lt = (he: string) => ({ he });

interface RegistryEntry<P> {
  label: string; // Hebrew label for the inspector / add menu
  schema: z.ZodType<P>;
  defaults: P;
}

const topAppBar = z.object({
  title: LT,
  subtitle: LT.optional(),
  showBack: z.boolean().default(false),
  tabs: z.array(LT).default([]),
  activeTab: z.number().int().min(0).default(0),
});
const searchBar = z.object({ placeholder: LT });
const navigationBar = z.object({
  labels: z.array(LT).min(1),
  icons: z.array(z.string()).default([]),
  activeIndex: z.number().int().min(0).default(0),
});
const filterChips = z.object({
  chips: z.array(LT).min(1),
  selected: z.number().int().min(0).default(0),
});
const listItem = z.object({
  title: LT,
  subtitle: LT.optional(),
  timestamp: z.string().optional(),
  avatarInitials: z.string().optional(),
  unread: z.number().int().min(0).default(0),
});
const card = z.object({
  title: LT,
  message: LT.optional(),
  visible: z.boolean().default(true),
});
const sectionDivider = z.object({ label: LT.optional() });
const chatStream = z.object({
  messages: z.array(ChatMessageSchema).default([]),
  placeholder: LT.default(lt('הודעה')),
});
const button = z.object({
  label: LT,
  variant: z.enum(['filled', 'tonal', 'outlined', 'text']).default('filled'),
  icon: z.string().optional(),
});
const fab = z.object({
  icon: z.string().default('plus'),
  label: LT.optional(),
});
const switchRow = z.object({
  label: LT,
  description: LT.optional(),
  checked: z.boolean().default(false),
});
const iconTile = z.object({
  icon: z.string().default('star'),
  label: LT,
  badge: z.number().int().min(0).default(0),
});

export const REGISTRY = {
  top_app_bar: { label: 'סרגל עליון', schema: topAppBar, defaults: topAppBar.parse({ title: lt('כותרת') }) },
  search_bar: { label: 'חיפוש', schema: searchBar, defaults: searchBar.parse({ placeholder: lt('חיפוש') }) },
  navigation_bar: { label: 'סרגל ניווט תחתון', schema: navigationBar, defaults: navigationBar.parse({ labels: [lt('עמוד 1'), lt('עמוד 2'), lt('עמוד 3')] }) },
  filter_chips: { label: "צ'יפיות סינון", schema: filterChips, defaults: filterChips.parse({ chips: [lt('הכל'), lt('אחרים')] }) },
  list_item: { label: 'פריט רשימה', schema: listItem, defaults: listItem.parse({ title: lt('פריט') }) },
  card: { label: 'כרטיס', schema: card, defaults: card.parse({ title: lt('כותרת כרטיס'), message: lt('תוכן הכרטיס') }) },
  section_divider: { label: 'מפריד', schema: sectionDivider, defaults: sectionDivider.parse({}) },
  chat_stream: { label: 'שיחה', schema: chatStream, defaults: chatStream.parse({ messages: [{ text: lt('הודעה'), variant: 'incoming', time: '12:00' }] }) },
  button: { label: 'כפתור', schema: button, defaults: button.parse({ label: lt('כפתור') }) },
  fab: { label: 'FAB', schema: fab, defaults: fab.parse({}) },
  switch_row: { label: 'מתג', schema: switchRow, defaults: switchRow.parse({ label: lt('הגדרה') }) },
  icon_tile: { label: 'אריח אייקון', schema: iconTile, defaults: iconTile.parse({ label: lt('אריח') }) },
} satisfies Record<ComponentType, RegistryEntry<never> | { label: string; schema: z.ZodTypeAny; defaults: unknown }>;

export type Registry = typeof REGISTRY;

export function parseProps<T extends ComponentType>(type: T, props: BlockProps): Registry[T]['defaults'] {
  const entry = REGISTRY[type] as { schema: z.ZodTypeAny; defaults: unknown };
  const merged = { ...(entry.defaults as object), ...stripUndefined(props) };
  return entry.schema.parse(merged) as Registry[T]['defaults'];
}

function stripUndefined(props: BlockProps): BlockProps {
  const out: BlockProps = {};
  for (const [k, v] of Object.entries(props)) if (v !== undefined) out[k] = v;
  return out;
}

export const ALL_COMPONENT_TYPES = ComponentTypeSchema.options;
