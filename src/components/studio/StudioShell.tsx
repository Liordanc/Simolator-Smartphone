'use client';

/**
 * Studio Workspace Shell — 100% official M3 dark chrome (doc 01 §5).
 * Grid: [NavigationRail 80px | canvas+topbar | SideSheet 320px] — RTL row
 * puts the rail on the physical right (inline-start) automatically.
 */
import NavigationRail from './NavigationRail';
import TopStudioBar from './TopStudioBar';
import SideSheet from './SideSheet';
import StudioToast from './StudioToast';
import CanvasStage from '@/components/canvas/CanvasStage';

export default function StudioShell() {
  return (
    <div dir="rtl" className="flex h-screen w-screen overflow-hidden bg-surface text-on-surface">
      <NavigationRail />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopStudioBar />
        <CanvasStage />
      </div>
      <SideSheet />
      <StudioToast />
    </div>
  );
}
