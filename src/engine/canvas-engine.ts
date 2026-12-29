import type { SizeClass } from '@/schemas/device-profile';

/* ---------- zoom / pan (doc 01 §4.5 — center-anchored, zero drift) ---------- */

export const ZOOM_MIN = 0.35;
export const ZOOM_MAX = 2.5;
export const ZOOM_STEP = 1.15; // 15% steps

export interface Pan {
  x: number;
  y: number;
}

export function clampZoom(z: number): number {
  return Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, z));
}

/**
 * Center-anchored zoom: keeps the content point under the viewport center fixed.
 * With the stage transform `translate(pan) scale(z)` at transform-origin = stage
 * center C, a content point maps to S(p) = C + pan + z·(p − C). The point under
 * the viewport center is p* = C − pan/z; keeping it at C after z→z′ requires
 * pan′ = pan·k (k = z′/z) — the pan vector scales with zoom about the anchor.
 * (Equivalent to doc 01 §4.5's pan′ = C − (C−pan)·(s′/s), which assumes the
 * origin-zero convention S(p) = pan + z·p; both express "center stays fixed".)
 */
export function zoomAtCenter(
  zoom: number,
  pan: Pan,
  factor: number,
): { zoom: number; pan: Pan } {
  const next = clampZoom(zoom * factor);
  if (next === zoom) return { zoom, pan };
  const k = next / zoom;
  return { zoom: next, pan: { x: pan.x * k, y: pan.y * k } };
}

/** fit zoom for a device of given size in a stage (keeps ≥ ZOOM_MIN) */
export function fitZoom(
  device: { widthPx: number; heightPx: number },
  stageSize: { width: number; height: number },
): number {
  const padding = 96;
  const z = Math.min(
    (stageSize.width - padding) / device.widthPx,
    (stageSize.height - padding) / device.heightPx,
  );
  return clampZoom(Math.min(z, 1));
}

/** snap to the nearest 15% step */
export function stepZoom(zoom: number, dir: 1 | -1): number {
  return clampZoom(dir > 0 ? zoom * ZOOM_STEP : zoom / ZOOM_STEP);
}

/* ---------- gesture arbitration (doc 01 §4.1–4.4) ---------- */

export const TOUCH_SLOP = 8; // px before axis lock

export type GestureIntent = 'undecided' | 'horizontal' | 'vertical';

export function resolveGestureIntent(
  dx: number,
  dy: number,
  current: GestureIntent,
): GestureIntent {
  if (current !== 'undecided') return current;
  if (Math.abs(dx) < TOUCH_SLOP && Math.abs(dy) < TOUCH_SLOP) return 'undecided';
  return Math.abs(dx) > Math.abs(dy) ? 'horizontal' : 'vertical';
}

/** pan activation is ONLY allowed on the bare stage surface or with modifiers */
export function isStagePanTrigger(target: EventTarget | null, stageEl: HTMLElement, spaceHeld: boolean): boolean {
  if (spaceHeld) return true;
  return target === stageEl; // dot-grid backdrop itself, not the device subtree
}

export const ARROW_PAN_STEP = 120;

/* ---------- dot grid (synced with zoom for consistent visual pitch) ---------- */

export function dotGridStyle(zoom: number): React.CSSProperties {
  const pitch = 24 / zoom; // keep on-screen dot pitch ≈ --studio-dot-size
  return {
    backgroundSize: `${pitch}px ${pitch}px`,
    backgroundPosition: 'center',
  };
}

/* ---------- size-class helpers reused by overlays ---------- */

export function sizeClassBadge(c: SizeClass): string {
  return c === 'compact' ? 'Compact · 4 עמודות' : c === 'medium' ? 'Medium · 8 עמודות' : 'Expanded · 12 עמודות';
}
