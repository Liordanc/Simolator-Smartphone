'use client';

import { Copy, Plus, Trash2, Check } from 'lucide-react';
import { useStudio } from '@/store';
import { LAYOUT_PRESETS, PRESET_LABELS, type LayoutPreset } from '@/engine/layout-engine';
import { AppAccentPresetSchema, ThemePackSchema } from '@/schemas/screen';

const ACCENT_LABELS: Record<string, string> = {
  whatsapp: 'WhatsApp',
  gmail: 'Gmail',
  oneui: 'One UI',
  googlemaps: 'Google Maps',
  m3neutral: 'M3 ניטרלי',
};

export default function ScreensTab() {
  const project = useStudio((s) => s.project);
  const selectedScreenId = useStudio((s) => s.selectedScreenId);
  const selectScreen = useStudio((s) => s.selectScreen);
  const duplicateScreen = useStudio((s) => s.duplicateScreen);
  const deleteScreen = useStudio((s) => s.deleteScreen);
  const renameScreen = useStudio((s) => s.renameScreen);
  const setScreenAccent = useStudio((s) => s.setScreenAccent);
  const setScreenThemePack = useStudio((s) => s.setScreenThemePack);
  const addScreen = useStudio((s) => s.addScreen);
  const newScreenPreset = useStudio((s) => s.newScreenPreset);

  const screen = project.screens.find((s) => s.id === selectedScreenId) ?? project.screens[0];

  return (
    <div className="flex-1 overflow-y-auto">
      <section className="border-b border-outline-variant px-4 py-3">
        <h3 className="mb-2 text-title-sm text-on-surface">מסכים ({project.screens.length})</h3>
        <ul className="space-y-1">
          {project.screens.map((s) => (
            <li key={s.id} className="group flex items-center gap-1">
              <button
                onClick={() => selectScreen(s.id)}
                className={`flex-1 truncate rounded-m3-md px-3 py-2 text-start text-body-md transition-colors ${
                  s.id === selectedScreenId
                    ? 'bg-secondary-container text-on-secondary-container'
                    : 'text-on-surface hover:bg-surface-container-high'
                }`}
              >
                {s.name}
              </button>
              <button
                onClick={() => duplicateScreen(s.id)}
                aria-label={`שכפל ${s.name}`}
                className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-on-surface-variant opacity-0 transition-opacity hover:bg-surface-container-high group-hover:opacity-100"
              >
                <Copy size={15} />
              </button>
              <button
                onClick={() => deleteScreen(s.id)}
                disabled={project.screens.length <= 1}
                aria-label={`מחק ${s.name}`}
                className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-on-surface-variant opacity-0 transition-opacity hover:bg-surface-container-high disabled:opacity-0 group-hover:opacity-100"
              >
                <Trash2 size={15} />
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section className="border-b border-outline-variant px-4 py-3">
        <h3 className="mb-2 text-title-sm text-on-surface">מסך חדש — בחר פריסה</h3>
        <div className="space-y-1">
          {LAYOUT_PRESETS.map((p: LayoutPreset) => (
            <button
              key={p}
              onClick={() => useStudio.setState({ newScreenPreset: p })}
              className={`flex w-full items-center justify-between rounded-m3-md border px-3 py-2 text-body-md transition-colors ${
                newScreenPreset === p
                  ? 'border-primary bg-primary-container text-on-primary-container'
                  : 'border-outline-variant text-on-surface hover:bg-surface-container-high'
              }`}
            >
              <span>{PRESET_LABELS[p].he}</span>
              <span className="font-mono text-label-sm opacity-70" dir="ltr">{p}</span>
            </button>
          ))}
        </div>
        <button
          onClick={() => addScreen(newScreenPreset ?? 'flex_column')}
          disabled={!newScreenPreset}
          className="mt-3 flex h-10 w-full items-center justify-center gap-2 rounded-full bg-primary text-label-lg text-on-primary disabled:opacity-40"
        >
          <Plus size={18} />
          צור מסך
        </button>
      </section>

      <section className="px-4 py-3">
        <h3 className="mb-2 text-title-sm text-on-surface">מאפייני מסך נבחר</h3>
        <label className="mb-2 block text-label-md text-on-surface-variant">
          שם
          <input
            value={screen.name}
            onChange={(e) => renameScreen(screen.id, e.target.value)}
            className="mt-1 h-10 w-full rounded-m3-sm border border-outline bg-surface-container-high px-3 text-body-md text-on-surface"
          />
        </label>
        <label className="mb-2 block text-label-md text-on-surface-variant">
          צבע הדגשה (App Accent)
          <select
            value={screen.appAccent}
            onChange={(e) => setScreenAccent(screen.id, e.target.value as typeof screen.appAccent)}
            className="mt-1 h-10 w-full rounded-m3-sm border border-outline bg-surface-container-high px-2 text-body-md text-on-surface"
          >
            {AppAccentPresetSchema.options.map((a) => (
              <option key={a} value={a}>{ACCENT_LABELS[a]}</option>
            ))}
          </select>
        </label>
        <label className="block text-label-md text-on-surface-variant">
          ערכת עיצוב (Theme Pack)
          <select
            value={screen.themePack}
            onChange={(e) => setScreenThemePack(screen.id, e.target.value as typeof screen.themePack)}
            className="mt-1 h-10 w-full rounded-m3-sm border border-outline bg-surface-container-high px-2 text-body-md text-on-surface"
          >
            {ThemePackSchema.options.map((t) => (
              <option key={t} value={t}>{t === 'oneui7' ? 'One UI 7' : 'M3 Stock'}</option>
            ))}
          </select>
        </label>
        <p className="mt-2 flex items-center gap-1 text-label-sm text-outline">
          <Check size={13} />
          שינוי ההדגשה מתעדכן מיד ב־FAB, סרגל הניווט, הכפתורים ובועות יוצאות
        </p>
      </section>
    </div>
  );
}
