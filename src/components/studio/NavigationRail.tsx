'use client';

import { LayoutGrid, Component, ArrowLeftRight, Smartphone } from 'lucide-react';
import { useStudio } from '@/store';
import type { UiSliceState } from '@/store/types';

const ITEMS: { tab: UiSliceState['sheetTab']; label: string; icon: typeof Smartphone }[] = [
  { tab: 'screens', label: 'מסכים', icon: Smartphone },
  { tab: 'layout', label: 'פריסה', icon: LayoutGrid },
  { tab: 'components', label: 'רכיבים', icon: Component },
  { tab: 'transitions', label: 'מעברים', icon: ArrowLeftRight },
];

/** M3 Navigation Rail — 80px, inline-start side (right in RTL) */
export default function NavigationRail() {
  const sheetTab = useStudio((s) => s.sheetTab);
  const setSheetTab = useStudio((s) => s.setSheetTab);
  const project = useStudio((s) => s.project);

  return (
    <nav
      aria-label="ניווט סטודיו"
      className="flex w-20 shrink-0 flex-col items-center gap-3 border-b border-inline border-outline-variant bg-surface-container py-4"
      style={{ borderInlineEndWidth: 1 }}
    >
      {ITEMS.map(({ tab, label, icon: Icon }) => {
        const active = sheetTab === tab;
        return (
          <button
            key={tab}
            onClick={() => setSheetTab(tab)}
            aria-current={active ? 'page' : undefined}
            className="group flex w-16 flex-col items-center gap-1 rounded-m3-lg py-2 transition-colors hover:bg-surface-container-high"
          >
            <span
              className={`grid h-10 w-16 place-items-center rounded-full transition-colors ${
                active ? 'bg-secondary-container text-on-secondary-container' : 'text-on-surface-variant'
              }`}
            >
              <Icon size={22} />
            </span>
            <span className={`text-label-md ${active ? 'text-on-surface' : 'text-on-surface-variant'}`}>
              {label}
            </span>
          </button>
        );
      })}
      <div className="mt-auto text-center text-label-sm text-outline" dir="ltr">
        {project.screens.length} screens
      </div>
    </nav>
  );
}
