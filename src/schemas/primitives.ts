import { z } from 'zod';

/** kebab/snake-case safe id — DOM keys, filenames, selectors */
export const BlockIdSchema = z.string().regex(/^[a-z0-9][a-z0-9-]{2,63}$/);
export type BlockId = z.infer<typeof BlockIdSchema>;

/** #RRGGBB only — rejects 3/8-digit and named colors */
export const HexColorSchema = z.string().regex(/^#(?:[0-9a-fA-F]{6})$/);

/** Hebrew is primary and required; optional English transliteration */
export const LocalizedTextSchema = z.object({
  he: z.string().min(1).max(200),
  en: z.string().max(200).optional(),
});
export type LocalizedText = z.infer<typeof LocalizedTextSchema>;

export const SchemaVersionSchema = z.literal('1.0.0');
export const ISODateTimeSchema = z.string().datetime();
