import { describe, it, expect } from 'vitest';
import {
  ProjectSchema,
  parseOrRecover,
  exportBundle,
  ExportBundleSchema,
  HexColorSchema,
  BlockIdSchema,
  TransitionSchema,
  ComponentTypeSchema,
} from '@/schemas';
import { SEED_PROJECT, DEVICE_PROFILES, resolveViewport, GRID_BY_SIZE_CLASS } from '@/engine/device-profile-engine';
import { sizeClassOfWidth } from '@/schemas/device-profile';

describe('primitives', () => {
  it('accepts valid kebab ids, rejects bad ones', () => {
    expect(BlockIdSchema.safeParse('wa-chats').success).toBe(true);
    expect(BlockIdSchema.safeParse('WÄ!').success).toBe(false);
    expect(BlockIdSchema.safeParse('ab').success).toBe(false); // too short
  });
  it('hex color regex: 6-digit only', () => {
    expect(HexColorSchema.safeParse('#D0BCFF').success).toBe(true);
    expect(HexColorSchema.safeParse('#FFF').success).toBe(false);
    expect(HexColorSchema.safeParse('#FF88CCFF').success).toBe(false);
    expect(HexColorSchema.safeParse('red').success).toBe(false);
  });
});

describe('enums (locked lists)', () => {
  it('transitions: exactly the 4 RTL-aware M3 patterns', () => {
    expect(TransitionSchema.options).toEqual([
      'lateral',
      'shared_axis_x',
      'fade_through',
      'container_transform',
    ]);
  });
  it('component types: exactly the 12 Phase-4 blocks', () => {
    expect(ComponentTypeSchema.options).toHaveLength(12);
    for (const t of ['top_app_bar', 'search_bar', 'navigation_bar', 'filter_chips', 'list_item', 'card', 'section_divider', 'chat_stream', 'button', 'fab', 'switch_row', 'icon_tile'] as const)
      expect(ComponentTypeSchema.options).toContain(t);
  });
});

describe('seed dataset', () => {
  it('project validates against ProjectSchema', () => {
    const r = ProjectSchema.safeParse(SEED_PROJECT);
    expect(r.success).toBe(true);
  });
  it('has 5 device profiles with M3-consistent size classes', () => {
    expect(DEVICE_PROFILES).toHaveLength(5);
    for (const d of DEVICE_PROFILES) expect(d.sizeClass).toBe(sizeClassOfWidth(d.widthPx));
  });
  it('size class thresholds: <600 compact, 600–839 medium, ≥840 expanded', () => {
    expect(sizeClassOfWidth(599)).toBe('compact');
    expect(sizeClassOfWidth(600)).toBe('medium');
    expect(sizeClassOfWidth(839)).toBe('medium');
    expect(sizeClassOfWidth(840)).toBe('expanded');
  });
  it('grid tokens: 4/8/12 columns with 16/24/24 margins', () => {
    expect(GRID_BY_SIZE_CLASS.compact).toEqual({ columns: 4, margin: 16, gutter: 16 });
    expect(GRID_BY_SIZE_CLASS.medium).toEqual({ columns: 8, margin: 24, gutter: 24 });
    expect(GRID_BY_SIZE_CLASS.expanded).toEqual({ columns: 12, margin: 24, gutter: 24 });
  });
  it('demo screens: wa-chats ↔ wa-conversation via shared_axis_x', () => {
    const names = SEED_PROJECT.screens.map((s) => s.name);
    expect(names).toEqual(["WhatsApp — צ'אטים", 'WhatsApp — שיחה']);
    const json = JSON.stringify(SEED_PROJECT);
    expect(json).toContain('"transition":"shared_axis_x"');
    expect(json).toContain('"targetScreenId":"wa-conversation"');
    expect(json).toContain('"targetScreenId":"wa-chats"');
  });
  it('custom viewport recalculates size class live', () => {
    expect(resolveViewport('pixel-7', { widthPx: 900, heightPx: 1200 }).sizeClass).toBe('expanded');
    expect(resolveViewport('pixel-tablet', null).sizeClass).toBe('expanded');
    expect(resolveViewport('nonexistent', null).id).toBe('pixel-7'); // fallback
  });
});

describe('corrupt-JSON recovery', () => {
  it('unparseable JSON → ok:false, unparseable', () => {
    expect(parseOrRecover('{nope')).toEqual({ ok: false, error: 'unparseable', issues: ['JSON.parse failed'] });
  });
  it('future schema version → unsupported-version (no silent downgrade)', () => {
    const r = parseOrRecover(JSON.stringify({ ...SEED_PROJECT, schemaVersion: '9.9.9' }));
    expect(r.ok).toBe(false);
    if (r.ok === false) expect(r.error).toBe('unsupported-version');
  });
  it('salvages individually-valid screens (partial import)', () => {
    const bad = {
      ...SEED_PROJECT,
      screens: [SEED_PROJECT.screens[0], { id: 'x', name: '' }],
    };
    const r = parseOrRecover(JSON.stringify(bad));
    expect(r.ok).toBe('partial');
    if (r.ok === 'partial') {
      expect(r.imported).toBe(1);
      expect(r.rejected).toHaveLength(1);
    }
  });
  it('dangling navigate target → screens still salvage (cross-screen issue, dispatcher guards runtime)', () => {
    const bad = JSON.parse(JSON.stringify(SEED_PROJECT)) as typeof SEED_PROJECT;
    const visit = (n: { block?: { actions?: { type: string; targetScreenId?: string }[] }; children: unknown[] }) => {
      n.block?.actions?.forEach((a) => { if (a.type === 'navigate' && a.targetScreenId === 'wa-conversation') a.targetScreenId = 'ghost'; });
      (n.children as typeof n[]).forEach(visit);
    };
    visit(bad.screens[0].root as never);
    const r = parseOrRecover(JSON.stringify(bad));
    // whole-project validation fails, but both screens pass ScreenSchema individually → partial
    expect(r.ok).toBe('partial');
  });
});

describe('lossless round-trip', () => {
  it('export → import ≡ original (deep equal)', () => {
    const bundle = exportBundle(SEED_PROJECT);
    expect(ExportBundleSchema.safeParse(bundle).success).toBe(true);
    const back = parseOrRecover(JSON.stringify(bundle));
    expect(back.ok).toBe(true);
    if (back.ok === true) expect(back.project).toEqual(SEED_PROJECT);
  });
  it('bare project JSON is accepted (auto-wrapped)', () => {
    const back = parseOrRecover(JSON.stringify(SEED_PROJECT));
    expect(back.ok).toBe(true);
  });
});
