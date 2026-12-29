'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, Minus, Maximize } from 'lucide-react';
import { useStudio } from '@/store';
import { resolveViewport } from '@/engine/device-profile-engine';
import {
  dotGridStyle,
  isStagePanTrigger,
  ARROW_PAN_STEP,
  type Pan,
} from '@/engine/canvas-engine';
import DeviceFrame from './DeviceFrame';
import { transitionClasses } from '@/engine/motion-engine';

export default function CanvasStage() {
  const stageRef = useRef<HTMLDivElement>(null);
  const [spaceHeld, setSpaceHeld] = useState(false);
  const [panning, setPanning] = useState(false);
  const panStart = useRef<{ x: number; y: number; pan: Pan } | null>(null);
  const [transition, setTransition] = useState<{ cls: string; style: React.CSSProperties } | null>(null);

  const project = useStudio((s) => s.project);
  const selectedScreenId = useStudio((s) => s.selectedScreenId);
  const navStack = useStudio((s) => s.navStack);
  const deviceProfileId = useStudio((s) => s.deviceProfileId);
  const customViewport = useStudio((s) => s.customViewport);
  const zoom = useStudio((s) => s.zoom);
  const pan = useStudio((s) => s.pan);
  const setPan = useStudio((s) => s.setPan);
  const panBy = useStudio((s) => s.panBy);
  const zoomBy = useStudio((s) => s.zoomBy);
  const zoomStep = useStudio((s) => s.zoomStep);
  const zoomFit = useStudio((s) => s.zoomFit);
  const zoomReset = useStudio((s) => s.zoomReset);
  const undo = useStudio((s) => s.undo);
  const redo = useStudio((s) => s.redo);

  const profile = resolveViewport(deviceProfileId, customViewport);
  const screen = project.screens.find((s) => s.id === selectedScreenId) ?? project.screens[0];
  const stageSize = () => {
    const el = stageRef.current;
    return { width: el?.clientWidth ?? 1200, height: el?.clientHeight ?? 800 };
  };

  /* ---- keyboard: Space pan modifier, zoom keys, arrows, undo/redo ---- */
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.code === 'Space') {
        e.preventDefault();
        setSpaceHeld(true);
      } else if (e.key === '+' || e.key === '=') zoomStep(1);
      else if (e.key === '-') zoomStep(-1);
      else if (e.key === '0') zoomFit(stageSize());
      else if (e.key === '1') zoomReset();
      else if (e.key === 'ArrowLeft') panBy(ARROW_PAN_STEP, 0);
      else if (e.key === 'ArrowRight') panBy(-ARROW_PAN_STEP, 0);
      else if (e.key === 'ArrowUp') panBy(0, ARROW_PAN_STEP);
      else if (e.key === 'ArrowDown') panBy(0, -ARROW_PAN_STEP);
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        e.shiftKey ? redo() : undo();
      }
    };
    const up = (e: KeyboardEvent) => {
      if (e.code === 'Space') setSpaceHeld(false);
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [undo, redo, zoomStep, zoomFit, zoomReset, panBy]);

  /* ---- auto-fit the device once on first mount ---- */
  useEffect(() => {
    zoomFit(stageSize());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ---- wheel: native listener (passive:false) so preventDefault works ---- */
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      // in-phone scrolling stops at DeviceFrame (capture stopPropagation);
      // anything reaching the stage is a studio gesture:
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault(); // browser pinch-zoom suppression
        zoomBy(e.deltaY < 0 ? 1.07 : 1 / 1.07);
      } else if (e.shiftKey) {
        e.preventDefault();
        panBy(-e.deltaY, 0);
      } else {
        e.preventDefault();
        panBy(-e.deltaX, -e.deltaY);
      }
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zoomBy, panBy]);

  /* ---- screen transition playback (navigate in preview mode) ---- */
  const lastNav = navStack[navStack.length - 1];
  useEffect(() => {
    if (!lastNav) {
      setTransition(null);
      return;
    }
    const t = transitionClasses(lastNav.transition, 'enter', 1);
    setTransition({ cls: t.className, style: t.style });
    const ms = 450;
    const timer = window.setTimeout(() => setTransition(null), ms);
    return () => window.clearTimeout(timer);
  }, [lastNav]);

  /* ---- pointer pan: bare stage surface OR Space/middle-button anywhere ---- */
  const onPointerDown = useCallback(
    (e: React.PointerEvent) => {
      const stage = stageRef.current;
      if (!stage) return;
      const middle = e.button === 1;
      if (!isStagePanTrigger(e.target, stage, spaceHeld) && !middle) return;
      e.preventDefault();
      setPanning(true);
      panStart.current = { x: e.clientX, y: e.clientY, pan: { ...pan } };
      (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    },
    [spaceHeld, pan],
  );

  const onPointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (!panning || !panStart.current) return;
      setPan({
        x: panStart.current.pan.x + (e.clientX - panStart.current.x),
        y: panStart.current.pan.y + (e.clientY - panStart.current.y),
      });
    },
    [panning, setPan],
  );

  const endPan = useCallback(() => {
    setPanning(false);
    panStart.current = null;
  }, []);

  return (
    <div
      ref={stageRef}
      role="application"
      aria-label="קנבס הסטודיו"
      tabIndex={0}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endPan}
      onPointerCancel={endPan}
      className={`studio-dot-grid relative flex-1 overflow-hidden outline-none ${
        panning ? 'cursor-grabbing' : spaceHeld ? 'cursor-grab' : 'cursor-default'
      }`}
      style={dotGridStyle(zoom)}
    >
      {/* transformed viewport (centered pan/zoom anchor).
          pointer-events-none lets empty-canvas drags hit the stage itself
          (pan trigger = target === stage); the device re-enables them. */}
      <div
        className="pointer-events-none absolute inset-0 flex items-center justify-center"
        style={{
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
          transformOrigin: 'center center',
        }}
      >
        <DeviceFrame
          profile={profile}
          screen={screen}
          project={project}
          transitionClass={transition?.cls}
          transitionStyle={transition?.style}
        />
      </div>

      {/* desktop side arrows (pan nudge) */}
      <button
        aria-label="הזז שמאלה"
        onClick={() => panBy(-ARROW_PAN_STEP, 0)}
        className="absolute start-2 top-1/2 z-10 -translate-y-1/2 rounded-full bg-surface-container-high p-2 text-on-surface opacity-70 transition-opacity hover:opacity-100"
      >
        <ChevronLeft size={20} />
      </button>
      <button
        aria-label="הזז ימינה"
        onClick={() => panBy(ARROW_PAN_STEP, 0)}
        className="absolute end-2 top-1/2 z-10 -translate-y-1/2 rounded-full bg-surface-container-high p-2 text-on-surface opacity-70 transition-opacity hover:opacity-100"
      >
        <ChevronRight size={20} />
      </button>

      {/* floating M3 zoom pill (bottom-left in RTL = inline-end) */}
      <div className="absolute bottom-4 end-4 z-10 flex items-center gap-1 rounded-full bg-surface-container-high py-1 pe-1 ps-2 shadow-lg">
        <span className="min-w-12 text-center text-label-md text-on-surface-variant tabular-nums" dir="ltr">
          {Math.round(zoom * 100)}%
        </span>
        <button
          aria-label="הקטן"
          onClick={() => zoomStep(-1)}
          className="grid h-8 w-8 place-items-center rounded-full text-on-surface hover:bg-surface-container-highest"
        >
          <Minus size={16} />
        </button>
        <button
          aria-label="הגדל"
          onClick={() => zoomStep(1)}
          className="grid h-8 w-8 place-items-center rounded-full text-on-surface hover:bg-surface-container-highest"
        >
          <Plus size={16} />
        </button>
        <button
          aria-label="התאם למסך"
          onClick={() => zoomFit(stageSize())}
          className="grid h-8 w-8 place-items-center rounded-full text-on-surface hover:bg-surface-container-highest"
        >
          <Maximize size={16} />
        </button>
      </div>
    </div>
  );
}
