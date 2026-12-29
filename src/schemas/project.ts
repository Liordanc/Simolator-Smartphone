import { z } from 'zod';
import { BlockIdSchema, SchemaVersionSchema, ISODateTimeSchema } from './primitives';
import { ScreenSchema, type Screen } from './screen';
import type { Action } from './action';

export const ProjectObjectSchema = z.object({
  schemaVersion: SchemaVersionSchema,
  id: BlockIdSchema,
  name: z.string().min(1).max(60),
  createdAt: ISODateTimeSchema,
  updatedAt: ISODateTimeSchema,
  activeDeviceProfileId: BlockIdSchema,
  screens: z.array(ScreenSchema).min(1).max(50),
});

export const ProjectSchema = ProjectObjectSchema
  .refine((p) => new Set(p.screens.map((s) => s.id)).size === p.screens.length, {
    message: 'screen ids must be unique',
  })
  .superRefine((p, ctx) => {
    const ids = new Set(p.screens.map((s) => s.id));
    const visit = (node: unknown, fn: (a: Action) => void): void => {
      const n = node as { block?: { actions?: Action[] }; children?: unknown[] };
      n.block?.actions?.forEach(fn);
      n.children?.forEach((c) => visit(c, fn));
    };
    for (const s of p.screens as Screen[]) {
      visit(s.root, (a) => {
        if (a.type === 'navigate' && !ids.has(a.targetScreenId)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `dangling navigate → ${a.targetScreenId}`,
          });
        }
      });
    }
  });
export type Project = z.infer<typeof ProjectSchema>;
