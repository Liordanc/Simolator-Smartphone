import type { Transition } from '@/schemas/action';

/**
 * M3 motion engine — RTL-aware screen transitions using ONLY the 7 locked tokens.
 * Direction: 1 = forward (push), -1 = back (pop).
 * RTL logical mapping: inline-start = physical right, so "incoming from start"
 * resolves to a positive translateX; the engine computes the physical shift so
 * components never hardcode left/right.
 */
export type TransitionPhase = 'enter' | 'exit';

export function transitionClasses(
  transition: Transition,
  phase: TransitionPhase,
  direction: 1 | -1,
): { className: string; style: React.CSSProperties } {
  const d = direction; // +1 forward, -1 back
  switch (transition) {
    case 'shared_axis_x': {
      // shared axis X: both screens move along the same horizontal axis
      // enter: from inline-start (RTL: +X·d·40 → 0) · exit: toward inline-end + fade
      return {
        className: `scr-${phase}-sax m3-fade-${phase}`,
        style: {
          ...(phase === 'enter'
            ? { '--tw-enter-x': `${40 * d}px` }
            : { '--tw-exit-x': `${-40 * d}px` }),
        } as unknown as React.CSSProperties,
      };
    }
    case 'lateral': {
      // lateral slide (drawer-style): content shifts toward inline-end by 30%
      const shift = d * 30;
      return {
        className: phase === 'enter' ? 'scr-enter-lateral' : 'scr-exit-lateral',
        style: { '--lateral-shift': `${shift}%` } as React.CSSProperties,
      };
    }
    case 'fade_through': {
      // M3 fade through: outgoing fades out quickly, incoming fades in + scales 0.92→1
      return {
        className:
          phase === 'enter'
            ? 'scr-enter-fadethrough'
            : 'scr-exit-fadethrough',
        style: {},
      };
    }
    case 'container_transform': {
      // container transform: enter scales 0.85→1 (emphasized-decelerate), exit 1→0.92 + fade
      return {
        className:
          phase === 'enter' ? 'scr-enter-container' : 'scr-exit-container',
        style: {},
      };
    }
  }
}

/** animation duration token per transition (entering element) */
export function transitionDuration(transition: Transition): 'medium2' | 'medium4' {
  return transition === 'fade_through' || transition === 'container_transform' ? 'medium4' : 'medium2';
}
