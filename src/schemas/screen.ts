import { z } from 'zod';
import { BlockIdSchema, LocalizedTextSchema } from './primitives';
import { LayoutNodeSchema } from './layout-node';

export const AppAccentPresetSchema = z.enum([
  'whatsapp',
  'gmail',
  'oneui',
  'googlemaps',
  'm3neutral',
]);
export type AppAccentPreset = z.infer<typeof AppAccentPresetSchema>;

export const ThemePackSchema = z.enum(['oneui7', 'm3_stock']);
export type ThemePack = z.infer<typeof ThemePackSchema>;

export const ScreenSchema = z.object({
  id: BlockIdSchema,
  name: z.string().min(1).max(60),
  appAccent: AppAccentPresetSchema,
  themePack: ThemePackSchema,
  root: LayoutNodeSchema,
});
export type Screen = z.infer<typeof ScreenSchema>;
