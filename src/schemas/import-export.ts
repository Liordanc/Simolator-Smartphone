import { z } from 'zod';
import { ProjectSchema, ProjectObjectSchema, type Project } from './project';
import { SchemaVersionSchema } from './primitives';

export const ExportBundleSchema = z.object({
  kind: z.literal('m3-studio-project'),
  schemaVersion: SchemaVersionSchema,
  exportedAt: z.string().datetime(),
  project: ProjectSchema,
});
export type ExportBundle = z.infer<typeof ExportBundleSchema>;

export type ImportResult =
  | { ok: true; project: Project }
  | { ok: 'partial'; project: Project; imported: number; rejected: string[] }
  | { ok: false; error: 'unparseable' | 'unsupported-version' | 'invalid'; issues: string[] };

/** Stable key order for byte-stable round-trips */
export function exportBundle(project: Project): ExportBundle {
  return {
    kind: 'm3-studio-project',
    schemaVersion: '1.0.0',
    exportedAt: new Date().toISOString(),
    project,
  };
}

/**
 * Corrupt-JSON recovery (doc 02 §3.1):
 * 1. unparseable  → keep current state
 * 2. bad version  → unsupported-version (never silent downgrade)
 * 3. parse fails  → salvage screens that validate individually
 */
export function parseOrRecover(raw: string): ImportResult {
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return { ok: false, error: 'unparseable', issues: ['JSON.parse failed'] };
  }

  const obj = json as Record<string, unknown>;
  const candidate = (obj?.kind === 'm3-studio-project' ? obj.project : obj) as Record<string, unknown>;

  if (candidate?.schemaVersion !== undefined && candidate.schemaVersion !== '1.0.0') {
    return {
      ok: false,
      error: 'unsupported-version',
      issues: [`schemaVersion ${String(candidate.schemaVersion)} ≠ 1.0.0`],
    };
  }

  const parsed = ProjectSchema.safeParse(candidate);
  if (parsed.success) return { ok: true, project: parsed.data };

  // field-level salvage: keep individually-valid screens over the fallback base
  const issues = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`);
  const screens = Array.isArray(candidate?.screens) ? candidate.screens : [];
  const base: Project = {
    schemaVersion: '1.0.0',
    id: typeof candidate?.id === 'string' ? candidate.id : 'recovered-project',
    name: typeof candidate?.name === 'string' ? candidate.name : 'פרויקט משוחזר',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    activeDeviceProfileId: 'pixel-7',
    screens: [],
  };
  const good: Project['screens'] = [];
  const rejected: string[] = [];
  for (const s of screens) {
    const sp = ScreenLikeSchema.safeParse(s);
    if (sp.success) good.push(sp.data as Project['screens'][number]);
    else rejected.push(sp.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; '));
  }
  if (good.length === 0) return { ok: false, error: 'invalid', issues };
  return {
    ok: 'partial',
    project: { ...base, screens: good },
    imported: good.length,
    rejected,
  };
}

const ScreenLikeSchema = z.lazy(() =>
  (ProjectObjectSchema.shape.screens as unknown as z.ZodArray<z.ZodTypeAny>).element,
);
