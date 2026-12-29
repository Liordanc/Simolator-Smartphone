'use client';

import { useEffect } from 'react';
import { useStudio } from '@/store';

const DURATION_MS = { short2: 100, short4: 200, medium2: 300, medium4: 400 } as const;

/** M3 snackbar for studio-level feedback (auto-dismiss, reduced-motion aware) */
export default function StudioToast() {
  const toast = useStudio((s) => s.toast);
  const clearToast = useStudio((s) => s.clearToast);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(clearToast, Math.max(DURATION_MS[toast.duration] * 4, 2000));
    return () => window.clearTimeout(t);
  }, [toast, clearToast]);

  if (!toast) return null;
  return (
    <div
      role="status"
      dir="rtl"
      className="m3-motion-medium4 fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-m3-xs bg-inverse-surface px-4 py-3 text-body-md text-inverse-on-surface shadow-xl"
    >
      {toast.message}
    </div>
  );
}
