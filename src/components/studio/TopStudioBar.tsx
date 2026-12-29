'use client';

import { useRef, useState } from 'react';
import {
  Plus, Grid3x3, Eye, Pencil, Download, Upload, Undo2, Redo2, PanelRightClose, PanelRightOpen,
} from 'lucide-react';
import { useStudio } from '@/store';
import { DEVICE_PROFILES, resolveViewport, themePackLabel } from '@/engine/device-profile-engine';
import { exportBundle, parseOrRecover } from '@/schemas';
import { ProjectSchema } from '@/schemas';

/** M3 top studio bar — 56px: device selector, toggles, + מסך חדש, JSON I/O, undo/redo */
export default function TopStudioBar() {
  const fileRef = useRef<HTMLInputElement>(null);
  const [customW, setCustomW] = useState('');
  const [customH, setCustomH] = useState('');

  const deviceProfileId = useStudio((s) => s.deviceProfileId);
  const customViewport = useStudio((s) => s.customViewport);
  const setDeviceProfile = useStudio((s) => s.setDeviceProfile);
  const setCustomViewport = useStudio((s) => s.setCustomViewport);
  const themePack = useStudio((s) => s.themePack);
  const setThemePack = useStudio((s) => s.setThemePack);
  const wireframe = useStudio((s) => s.wireframe);
  const toggleWireframe = useStudio((s) => s.toggleWireframe);
  const gridOverlay = useStudio((s) => s.gridOverlay);
  const toggleGridOverlay = useStudio((s) => s.toggleGridOverlay);
  const preview = useStudio((s) => s.preview);
  const togglePreview = useStudio((s) => s.togglePreview);
  const openNewScreen = useStudio((s) => s.openNewScreen);
  const project = useStudio((s) => s.project);
  const setProject = useStudio((s) => s.setProject);
  const pushToast = useStudio((s) => s.pushToast);
  const setImportIssues = useStudio((s) => s.setImportIssues);
  const undo = useStudio((s) => s.undo);
  const redo = useStudio((s) => s.redo);
  const canUndo = useStudio((s) => s.past.length > 0);
  const canRedo = useStudio((s) => s.future.length > 0);
  const sheetOpen = useStudio((s) => s.sheetOpen);
  const toggleSheet = useStudio((s) => s.toggleSheet);

  const vp = resolveViewport(deviceProfileId, customViewport);

  const onExport = () => {
    const bundle = exportBundle(project);
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${project.id}.m3studio.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast('הפרויקט יוצא ל־JSON', 'short4');
  };

  const onImportFile = async (file: File) => {
    const raw = await file.text();
    const result = parseOrRecover(raw);
    if (result.ok === true) {
      const validated = ProjectSchema.safeParse(result.project);
      if (validated.success) {
        setProject(validated.data, `יובאו ${validated.data.screens.length} מסכים`);
        setImportIssues(null);
        return;
      }
    }
    if (result.ok === 'partial') {
      setProject(result.project, `שוחזרו ${result.imported} מסכים (${result.rejected.length} נדחו)`);
      setImportIssues(result.rejected);
      return;
    }
    const issues =
      result.ok === false ? result.issues : ['פרויקט לא תקין לאחר השחזור'];
    setImportIssues(issues);
    pushToast('הייבוא נכשל — פרטים בסרגל הצד', 'medium4');
  };

  return (
    <header
      className="flex h-14 min-w-0 shrink-0 items-center gap-2 overflow-x-auto border-b border-outline-variant bg-surface-container px-3"
      style={{ borderInlineEndWidth: 0 }}
    >
      {/* sheet collapse (end side) */}
      <button
        onClick={toggleSheet}
        aria-label={sheetOpen ? 'סגור סרגל צד' : 'פתח סרגל צד'}
        className="grid h-10 w-10 place-items-center rounded-full text-on-surface-variant hover:bg-surface-container-high"
      >
        {sheetOpen ? <PanelRightClose size={20} /> : <PanelRightOpen size={20} />}
      </button>

      {/* device selector */}
      <label className="flex items-center gap-2 text-label-lg text-on-surface-variant">
        <span className="hidden md:inline">מכשיר</span>
        <select
          value={deviceProfileId}
          onChange={(e) => setDeviceProfile(e.target.value)}
          className="h-10 rounded-m3-sm border border-outline bg-surface-container-high px-2 text-body-md text-on-surface"
        >
          {DEVICE_PROFILES.map((d) => (
            <option key={d.id} value={d.id}>
              {d.label.he} · {d.widthPx}×{d.heightPx}
            </option>
          ))}
        </select>
      </label>

      {/* custom W×H with live size-class recalc */}
      <div className="hidden items-center gap-1 2xl:flex" dir="ltr">
        <input
          value={customW}
          onChange={(e) => setCustomW(e.target.value)}
          onBlur={() => applyCustom()}
          onKeyDown={(e) => e.key === 'Enter' && applyCustom()}
          placeholder="W"
          inputMode="numeric"
          className="h-10 w-16 rounded-m3-sm border border-outline bg-surface-container-high px-2 text-body-md text-on-surface"
          aria-label="רוחב מותאם"
        />
        <span className="text-on-surface-variant">×</span>
        <input
          value={customH}
          onChange={(e) => setCustomH(e.target.value)}
          onBlur={() => applyCustom()}
          onKeyDown={(e) => e.key === 'Enter' && applyCustom()}
          placeholder="H"
          inputMode="numeric"
          className="h-10 w-16 rounded-m3-sm border border-outline bg-surface-container-high px-2 text-body-md text-on-surface"
          aria-label="גובה מותאם"
        />
      </div>
      <span className="hidden rounded-full bg-secondary-container px-3 py-1 text-label-md text-on-secondary-container 2xl:inline">
        {vp.sizeClass === 'compact' ? 'Compact · 4 עמודות' : vp.sizeClass === 'medium' ? 'Medium · 8 עמודות' : 'Expanded · 12 עמודות'}
      </span>

      {/* theme pack */}
      <select
        value={themePack}
        onChange={(e) => setThemePack(e.target.value as 'oneui7' | 'm3_stock')}
        className="h-10 rounded-m3-sm border border-outline bg-surface-container-high px-2 text-body-md text-on-surface"
        aria-label="ערכת עיצוב למכשיר"
      >
        <option value="m3_stock">{themePackLabel('m3_stock')}</option>
        <option value="oneui7">{themePackLabel('oneui7')}</option>
      </select>

      <div className="mx-1 h-8 w-px bg-outline-variant" />

      {/* toggles */}
      <ToggleBtn active={wireframe} onClick={toggleWireframe} label="Wireframe" icon={Pencil} />
      <ToggleBtn active={preview} onClick={togglePreview} label={preview ? 'עריכה' : 'תצוגה חיה'} icon={Eye} />
      <ToggleBtn active={gridOverlay} onClick={toggleGridOverlay} label="רשת" icon={Grid3x3} />

      <div className="mx-1 h-8 w-px bg-outline-variant" />

      <button
        onClick={undo}
        disabled={!canUndo}
        aria-label="בטל"
        className="grid h-10 w-10 place-items-center rounded-full text-on-surface-variant hover:bg-surface-container-high disabled:opacity-30"
      >
        <Undo2 size={20} />
      </button>
      <button
        onClick={redo}
        disabled={!canRedo}
        aria-label="בצע שוב"
        className="grid h-10 w-10 place-items-center rounded-full text-on-surface-variant hover:bg-surface-container-high disabled:opacity-30"
      >
        <Redo2 size={20} />
      </button>

      <div className="flex-1" />

      <button
        onClick={openNewScreen}
        className="flex h-10 items-center gap-2 rounded-full bg-primary px-4 text-label-lg text-on-primary hover:opacity-95"
      >
        <Plus size={18} />
        מסך חדש
      </button>
      <button
        onClick={() => fileRef.current?.click()}
        aria-label="ייבוא JSON"
        className="grid h-10 w-10 place-items-center rounded-full text-on-surface-variant hover:bg-surface-container-high"
      >
        <Upload size={20} />
      </button>
      <button
        onClick={onExport}
        aria-label="ייצוא JSON"
        className="grid h-10 w-10 place-items-center rounded-full text-on-surface-variant hover:bg-surface-container-high"
      >
        <Download size={20} />
      </button>
      <input
        ref={fileRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void onImportFile(f);
          e.target.value = '';
        }}
      />
    </header>
  );

  function applyCustom() {
    const w = parseInt(customW, 10);
    const h = parseInt(customH, 10);
    if (!Number.isNaN(w) && !Number.isNaN(h) && w >= 280 && w <= 1280 && h >= 480 && h <= 2400) {
      setCustomViewport(w, h);
      pushToast(`מסך מותאם ${w}×${h}`, 'short2');
    } else if (customW || customH) {
      pushToast('ממדים לא תקפים (280–1280 × 480–2400)', 'short4');
    }
  }
}

function ToggleBtn({
  active, onClick, label, icon: Icon,
}: { active: boolean; onClick: () => void; label: string; icon: typeof Eye }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      aria-label={label}
      className={`flex h-10 items-center gap-1.5 rounded-full px-3 text-label-lg transition-colors m3-motion-short4 ${
        active ? 'bg-secondary-container text-on-secondary-container' : 'text-on-surface-variant hover:bg-surface-container-high'
      }`}
    >
      <Icon size={18} />
      <span className="hidden xl:inline">{label}</span>
    </button>
  );
}
