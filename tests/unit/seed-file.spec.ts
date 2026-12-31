import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { ProjectSchema, DeviceProfileSchema, parseOrRecover } from '@/schemas';
import { HexColorSchema, BlockIdSchema } from '@/schemas/primitives';

/** The seed file ON DISK (docs/seed-dataset.json) is the shipped artifact —
    validate it directly, not through the app's bundled copy. */
const seedPath = fileURLToPath(new URL('../../docs/seed-dataset.json', import.meta.url));
const rawSeed = JSON.parse(readFileSync(seedPath, 'utf8'));

describe('docs/seed-dataset.json — shipped artifact validation', () => {
  it('project passes ProjectSchema', () => {
    expect(ProjectSchema.safeParse(rawSeed.project).success).toBe(true);
  });
  it('all 5 device profiles pass DeviceProfileSchema', () => {
    expect(rawSeed.deviceProfiles).toHaveLength(5);
    for (const d of rawSeed.deviceProfiles) {
      expect(DeviceProfileSchema.safeParse(d).success).toBe(true);
    }
  });
  it('seed contains the full demo contract (2 screens, shared_axis_x both ways)', () => {
    expect(rawSeed.project.screens.map((s: { id: string }) => s.id)).toEqual(['wa-chats', 'wa-conversation']);
    const json = JSON.stringify(rawSeed.project);
    expect((json.match(/"transition":"shared_axis_x"/g) ?? []).length).toBeGreaterThanOrEqual(6);
    expect(json).toContain('"message":"ההודעה נשלחה"');
  });
});

describe('strict rejection of malformed payloads', () => {
  it('rejects 3-digit and 8-digit hex colors', () => {
    for (const bad of ['#FFF', '#FF88CCFF', 'red', '##FF88CC']) {
      expect(HexColorSchema.safeParse(bad).success).toBe(false);
    }
  });
  it('rejects invalid block ids (unicode, slashes, too short, too long)', () => {
    for (const bad of ['בדיקה', 'a/b', 'ab', 'UPPER', 'x'.repeat(65), 'node-chat_stream-1']) {
      expect(BlockIdSchema.safeParse(bad).success).toBe(false);
    }
    expect(BlockIdSchema.safeParse('x'.repeat(64)).success).toBe(true); // 64 = legal max
  });
  it('rejects unknown component types and transitions', () => {
    const badBlock = JSON.parse(JSON.stringify(rawSeed.project));
    badBlock.screens[0].root.children[0].block.type = 'hologram';
    expect(ProjectSchema.safeParse(badBlock).success).toBe(false);

    const badTransition = JSON.parse(JSON.stringify(rawSeed.project));
    const visit = (n: { block?: { actions?: { type: string; transition?: string }[] }; children: unknown[] }) => {
      n.block?.actions?.forEach((a) => { if (a.type === 'navigate') a.transition = 'sharedAxisX'; });
      (n.children as typeof n[]).forEach(visit);
    };
    visit(badTransition.screens[0].root);
    expect(ProjectSchema.safeParse(badTransition).success).toBe(false);
  });
  it('rejects duplicate screen ids and empty screen arrays', () => {
    const dup = JSON.parse(JSON.stringify(rawSeed.project));
    dup.screens[1].id = dup.screens[0].id;
    expect(ProjectSchema.safeParse(dup).success).toBe(false);

    const none = { ...rawSeed.project, screens: [] };
    expect(ProjectSchema.safeParse(none).success).toBe(false);
  });
  it('corrupt-JSON recovery ladder: unparseable / bad version / salvage', () => {
    expect(parseOrRecover('not json at all').ok).toBe(false);
    expect(parseOrRecover('{"schemaVersion":"2.0.0"}').ok).toBe(false);
    const truncated = JSON.stringify(rawSeed.project).slice(0, 200);
    expect(parseOrRecover(truncated).ok).toBe(false);
  });
  it('z.record rejects non-object props (prototype-pollution style payloads)', () => {
    const Weird = z.object({ props: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])) });
    expect(Weird.safeParse({ props: { a: { nested: 'object' } } }).success).toBe(false);
    expect(Weird.safeParse({ props: null }).success).toBe(false);
  });
});
