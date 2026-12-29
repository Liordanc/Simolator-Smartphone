import { z } from 'zod';
import { BlockIdSchema, LocalizedTextSchema } from './primitives';
import { ThemePackSchema } from './screen';

export const SizeClassSchema = z.enum(['compact', 'medium', 'expanded']);
export type SizeClass = z.infer<typeof SizeClassSchema>;

/** M3 window size classes by CSS width (m3.material.io) */
export function sizeClassOfWidth(widthPx: number): SizeClass {
  return widthPx < 600 ? 'compact' : widthPx < 840 ? 'medium' : 'expanded';
}

export const DeviceProfileSchema = z.object({
  id: BlockIdSchema,
  label: LocalizedTextSchema,
  widthPx: z.number().int().min(280).max(1280),
  heightPx: z.number().int().min(480).max(2400),
  devicePixelRatio: z.number().min(1).max(4),
  sizeClass: SizeClassSchema,
  cornerRadiusPx: z.number().int().min(0).max(60),
  safeArea: z.object({ top: z.number().int().min(0), bottom: z.number().int().min(0) }),
  defaultThemePack: ThemePackSchema,
});
export type DeviceProfile = z.infer<typeof DeviceProfileSchema>;
