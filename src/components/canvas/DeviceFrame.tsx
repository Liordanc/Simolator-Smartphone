'use client';

import { memo, useCallback, useRef, type CSSProperties } from 'react';
import type { DeviceProfile } from '@/schemas/device-profile';
import type { Screen } from '@/schemas/screen';
import type { Project } from '@/schemas/project';
import ScreenRenderer from './ScreenRenderer';
import type { BlockContext } from '@/components/blocks';
import '@/components/blocks/registry'; // registers all 12 block renderers
import { planActions } from '@/engine/action-dispatcher';
import { useStudio } from '@/store';
import { GRID_BY_SIZE_CLASS } from '@/engine/device-profile-engine';

interface Props {
  profile: DeviceProfile;
  screen: Screen;
  project: Project;
  transitionClass?: string;
  transitionStyle?: CSSProperties;
}

/**
 * Device Viewport — the ONLY subtree that reads --app-* tokens. Attributes
 * scope the accent/theme/wireframe layers from tokens.css §3–5.
 * Event isolation (doc 01 §4): capture-phase pointerdown/wheel stopPropagation
 * so in-phone gestures never trigger stage pan/zoom.
 */
function DeviceFrame({ profile, screen, project, transitionClass, transitionStyle }: Props) {
  const frameRef = useRef<HTMLDivElement>(null);
  const preview = useStudio((s) => s.preview);
  const wireframe = useStudio((s) => s.wireframe);
  const gridOverlay = useStudio((s) => s.gridOverlay);
  const selectedBlockId = useStudio((s) => s.selectedBlockId);
  const selectBlock = useStudio((s) => s.selectBlock);
  const navigatePreview = useStudio((s) => s.navigatePreview);
  const setProject = useStudio((s) => s.setProject);
  const pushToast = useStudio((s) => s.pushToast);

  const onAction = useCallback(
    (blockId: string) => {
      if (!preview) return;
      // locate the block's actions anywhere in the project
      const block = findBlock(project, blockId);
      if (!block) return;
      const effects = planActions(block.actions, project);
      for (const e of effects) {
        if (e.kind === 'navigate') {
          navigatePreview(e.screenId, e.transition, 1);
        } else if (e.kind === 'toast') {
          pushToast(e.message, e.duration);
        } else if (e.kind === 'toggle') {
          setProject(e.project);
        }
      }
    },
    [preview, project, navigatePreview, pushToast, setProject],
  );

  const ctx: BlockContext = {
    accent: screen.appAccent,
    themePack: screen.themePack,
    preview,
    wireframe,
    selectedBlockId,
    onAction: (b) => onAction(b.id),
    onSelect: (id) => {
      if (!preview) selectBlock(id);
    },
  };

  const grid = GRID_BY_SIZE_CLASS[profile.sizeClass];

  return (
    <div
      ref={frameRef}
      dir="rtl"
      data-app-accent={screen.appAccent}
      data-theme-pack={screen.themePack}
      data-wireframe={wireframe ? 'true' : undefined}
      onPointerDownCapture={(e) => e.stopPropagation()}
      onWheelCapture={(e) => e.stopPropagation()}
      className="device-frame pointer-events-auto relative shrink-0 overflow-hidden bg-[var(--app-surface)] text-[var(--app-on-surface)] select-none"
      style={{
        width: profile.widthPx,
        height: profile.heightPx,
        borderRadius: profile.cornerRadiusPx,
        boxShadow: '0 12px 48px rgba(0,0,0,0.55), 0 0 0 1px var(--m3-outline-variant)',
      }}
      data-selected-block={selectedBlockId ?? undefined}
    >
      {/* status bar safe-area */}
      <div style={{ height: profile.safeArea.top }} aria-hidden />

      <div
        className={`h-full w-full overflow-y-auto ${transitionClass ?? ''}`}
        style={{ ...transitionStyle, height: profile.heightPx - profile.safeArea.top - profile.safeArea.bottom }}
        key={`${screen.id}-${transitionClass ?? ''}`}
      >
        <ScreenRenderer root={screen.root} ctx={ctx} />
        <div style={{ height: 8 }} />
      </div>

      {/* live M3 grid overlay (compact 4 / medium 8 / expanded 12) */}
      {gridOverlay && <GridOverlay columns={grid.columns} margin={grid.margin} gutter={grid.gutter} />}

      {/* device chrome: home indicator */}
      <div
        className="pointer-events-none absolute inset-inline-0 bottom-0 flex justify-center"
        style={{ height: profile.safeArea.bottom }}
      >
        <div className="h-1 w-24 rounded-full bg-[var(--app-on-surface)] opacity-40" />
      </div>
    </div>
  );
}

function GridOverlay({ columns, margin, gutter }: { columns: number; margin: number; gutter: number }) {
  return (
    <div data-testid="grid-overlay" className="pointer-events-none absolute inset-0 z-20" aria-hidden>
      <div
        className="grid h-full w-full"
        style={{
          gridTemplateColumns: `repeat(${columns}, 1fr)`,
          paddingInline: margin,
          gap: gutter,
          background: 'rgba(208, 188, 255, 0.04)',
        }}
      >
        {Array.from({ length: columns }, (_, i) => (
          <div key={i} style={{ background: 'rgba(208, 188, 255, 0.10)' }} />
        ))}
      </div>
    </div>
  );
}

function findBlock(project: Project, blockId: string) {
  for (const s of project.screens) {
    const hit = findIn(s.root);
    if (hit) return hit;
  }
  return null;
  function findIn(node: { block?: { id: string; actions: import('@/schemas/action').Action[] }; children: unknown[] }): { id: string; actions: import('@/schemas/action').Action[] } | null {
    if (node.block?.id === blockId) return node.block;
    for (const c of node.children as typeof node[]) {
      const r = findIn(c as never);
      if (r) return r;
    }
    return null;
  }
}

export default memo(DeviceFrame);
