'use client';

import { FileJson } from 'lucide-react';
import { useStudio } from '@/store';
import ScreensTab from './sheet/ScreensTab';
import LayoutTab from './sheet/LayoutTab';
import ComponentsTab from './sheet/ComponentsTab';
import TransitionsTab from './sheet/TransitionsTab';

/**
 * M3 Standard Side Sheet — 320px, inline-end side (left in RTL).
 * Live editing, zero blocking modals: every flow (new screen, inspector,
 * action binding) happens inline here.
 */
export default function SideSheet() {
  const sheetOpen = useStudio((s) => s.sheetOpen);
  const sheetTab = useStudio((s) => s.sheetTab);
  const importIssues = useStudio((s) => s.importIssues);
  const setImportIssues = useStudio((s) => s.setImportIssues);

  if (!sheetOpen) return null;

  return (
    <aside
      dir="rtl"
      className="flex w-80 shrink-0 flex-col overflow-hidden border-outline-variant bg-surface-container"
      style={{ borderInlineStartWidth: 1 }}
      aria-label="עריכה חיה"
    >
      {importIssues && (
        <div className="m-3 rounded-m3-md bg-error-container p-3 text-body-sm text-on-error-container">
          <div className="mb-1 flex items-center gap-2 font-medium">
            <FileJson size={16} />
            שגיאות ייבוא / ולידציה (Zod)
          </div>
          <ul className="list-inside list-disc space-y-0.5" dir="ltr">
            {importIssues.slice(0, 8).map((iss, i) => (
              <li key={i} className="truncate" title={iss}>{iss}</li>
            ))}
          </ul>
          <button onClick={() => setImportIssues(null)} className="mt-2 text-label-lg underline">
            סגור
          </button>
        </div>
      )}

      {sheetTab === 'screens' && <ScreensTab />}
      {sheetTab === 'layout' && <LayoutTab />}
      {sheetTab === 'components' && <ComponentsTab />}
      {sheetTab === 'transitions' && <TransitionsTab />}
    </aside>
  );
}
