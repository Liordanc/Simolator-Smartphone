import rawSeed from '@/data/seed.json';
import { z } from 'zod';
import {
  DeviceProfileSchema,
  sizeClassOfWidth,
  type DeviceProfile,
  type SizeClass,
} from '@/schemas/device-profile';
import type { ThemePack } from '@/schemas/screen';
import { ProjectSchema, type Project } from '@/schemas/project';

const SeedFileSchema = z.object({
  kind: z.literal('m3-studio-seed'),
  schemaVersion: z.literal('1.0.0'),
  deviceProfiles: z.array(DeviceProfileSchema),
  project: ProjectSchema,
});

const seed = SeedFileSchema.parse(rawSeed);

/** 5 built-in DeviceProfiles (doc 02 §7) — app-built-in, never exported */
export const DEVICE_PROFILES: readonly DeviceProfile[] = seed.deviceProfiles;
export const SEED_PROJECT: Project = seed.project;

export function getProfile(id: string): DeviceProfile {
  return DEVICE_PROFILES.find((d) => d.id === id) ?? DEVICE_PROFILES[0];
}

export interface CustomViewport {
  widthPx: number;
  heightPx: number;
}

/** resolve the effective profile (built-in or custom W×H with live sizeClass recalc) */
export function resolveViewport(
  profileId: string,
  custom: CustomViewport | null,
): DeviceProfile {
  const base = getProfile(profileId);
  if (!custom) return base;
  return {
    ...base,
    id: 'custom',
    label: { he: `מותאם ${custom.widthPx}×${custom.heightPx}` },
    widthPx: custom.widthPx,
    heightPx: custom.heightPx,
    sizeClass: sizeClassOfWidth(custom.widthPx),
  };
}

/** M3 responsive grid columns/margin/gutter per window size class (tokens.css §1) */
export const GRID_BY_SIZE_CLASS: Record<SizeClass, { columns: number; margin: number; gutter: number }> = {
  compact: { columns: 4, margin: 16, gutter: 16 },
  medium: { columns: 8, margin: 24, gutter: 24 },
  expanded: { columns: 12, margin: 24, gutter: 24 },
};

export function themePackLabel(pack: ThemePack): string {
  return pack === 'oneui7' ? 'One UI 7' : 'M3 Stock';
}
