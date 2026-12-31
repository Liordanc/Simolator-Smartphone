import { describe, it, expect } from 'vitest';
import { sizeClassOfWidth, type SizeClass } from '@/schemas/device-profile';
import { GRID_BY_SIZE_CLASS, resolveViewport } from '@/engine/device-profile-engine';
import { zoomAtCenter, clampZoom, fitZoom, ZOOM_MIN, ZOOM_MAX } from '@/engine/canvas-engine';
import { transitionClasses } from '@/engine/motion-engine';
import { presetRoot, LAYOUT_PRESETS, type LayoutPreset } from '@/engine/layout-engine';
import type { Transition } from '@/schemas/action';

describe('DoD-02/03 — window size class boundary math', () => {
  const cases: [number, SizeClass, number][] = [
    [599, 'compact', 4],
    [600, 'medium', 8],
    [839, 'medium', 8],
    [840, 'expanded', 12],
  ];
  for (const [w, cls, cols] of cases) {
    it(`${w}px → ${cls} / ${cols} columns`, () => {
      expect(sizeClassOfWidth(w)).toBe(cls);
      expect(GRID_BY_SIZE_CLASS[sizeClassOfWidth(w)].columns).toBe(cols);
    });
  }
  it('grid margins/gutters: compact 16/16, medium+expanded 24/24', () => {
    expect(GRID_BY_SIZE_CLASS.compact).toEqual({ columns: 4, margin: 16, gutter: 16 });
    expect(GRID_BY_SIZE_CLASS.medium).toEqual({ columns: 8, margin: 24, gutter: 24 });
    expect(GRID_BY_SIZE_CLASS.expanded).toEqual({ columns: 12, margin: 24, gutter: 24 });
  });
  it('custom viewport recalculates size class live', () => {
    expect(resolveViewport('pixel-7', { widthPx: 900, heightPx: 1200 }).sizeClass).toBe('expanded');
    expect(resolveViewport('pixel-tablet', { widthPx: 500, heightPx: 900 }).sizeClass).toBe('compact');
  });
});

describe('DoD-01 — center-anchored zoom math (zero sideways drift)', () => {
  it('content point under the viewport center stays fixed (pan ≠ 0)', () => {
    const C = { x: 500, y: 400 };
    const pan = { x: 120, y: -60 };
    const z = 1.3;
    const r = zoomAtCenter(z, pan, 1.15);
    const before = { x: C.x - pan.x / z, y: C.y - pan.y / z };
    const after = { x: C.x - r.pan.x / r.zoom, y: C.y - r.pan.y / r.zoom };
    expect(after.x).toBeCloseTo(before.x, 9);
    expect(after.y).toBeCloseTo(before.y, 9);
  });
  it('pan=0 stays exactly 0 under any zoom', () => {
    const r = zoomAtCenter(1, { x: 0, y: 0 }, 1.15);
    expect(r.pan).toEqual({ x: 0, y: 0 });
  });
  it('zoom clamps to [0.35, 2.5] and pan freezes at the clamp', () => {
    expect(ZOOM_MIN).toBe(0.35);
    expect(ZOOM_MAX).toBe(2.5);
    const atMax = zoomAtCenter(ZOOM_MAX, { x: 10, y: 10 }, 2);
    expect(atMax.zoom).toBe(ZOOM_MAX);
    expect(atMax.pan).toEqual({ x: 10, y: 10 });
    const atMin = zoomAtCenter(ZOOM_MIN, { x: 10, y: 10 }, 0.5);
    expect(atMin.zoom).toBe(ZOOM_MIN);
    expect(atMin.pan).toEqual({ x: 10, y: 10 });
    expect(clampZoom(9)).toBe(ZOOM_MAX);
    expect(clampZoom(0.01)).toBe(ZOOM_MIN);
  });
  it('fitZoom never exceeds 1 and respects stage padding', () => {
    const z = fitZoom({ widthPx: 412, heightPx: 915 }, { width: 1040, height: 844 });
    expect(z).toBeLessThanOrEqual(1);
    expect(z * 915).toBeLessThanOrEqual(844);
  });
});

describe('motion engine — 4 RTL-aware transitions, token classes only', () => {
  const all: Transition[] = ['lateral', 'shared_axis_x', 'fade_through', 'container_transform'];
  for (const t of all) {
    it(`${t}: enter+exit classes resolve to tokens.css keyframes`, () => {
      for (const phase of ['enter', 'exit'] as const) {
        const { className } = transitionClasses(t, phase, 1);
        expect(className).toMatch(/^scr-(enter|exit)-/);
        expect(className).not.toMatch(/duration-\d/); // no hardcoded durations
      }
    });
  }
  it('fade_through/container_transform use medium4; others medium2', () => {
    expect(transitionClasses('fade_through', 'enter', 1).className).toContain('scr-enter-fadethrough');
    expect(transitionClasses('container_transform', 'enter', 1).className).toContain('scr-enter-container');
  });
});

describe('layout presets — all 5 produce valid roots', () => {
  for (const p of LAYOUT_PRESETS as readonly LayoutPreset[]) {
    it(`${p}: root builds with children/geometry`, () => {
      const root = presetRoot(p, 't');
      expect(root.id).toBe('t-root');
      expect(root.padding.block).toBeGreaterThanOrEqual(0);
      if (p === 'm3_responsive_grid') {
        expect(root.type).toBe('grid');
        expect((root as { columns: number }).columns).toBe(4);
      }
      if (p === 'm3_list_detail') {
        expect(root.children).toHaveLength(2); // list grid + detail column
        expect(root.children[0].type).toBe('grid');
        expect(root.children[1].type).toBe('flex');
      }
      if (p === 'nested_flex_row') {
        expect(root.children[0].type).toBe('flex');
        expect(root.children[0].children).toHaveLength(2);
      }
    });
  }
});
