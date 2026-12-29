# M3 Modular Mobile Studio (MVP v1.0)

מעבדה מודולרית לסימולציה של ממשקי מובייל (Screen Builder) בעברית עם RTL מלא.

- **Framework**: Next.js (App Router) + React + TypeScript (strict)
- **Styling & Tokens**: Tailwind CSS v4, `tokens.css` ממופה דרך `@theme inline`
- **State**: Zustand (single store + slices + LocalStorage persistence)
- **Schema & Validation**: Zod (Project / DeviceProfile / Screen / LayoutNode / ComponentBlock / Action / Import-Export)
- **Testing**: Vitest (unit/schema/boundary/round-trip) + Playwright (E2E)
- **Icons**: lucide-react / Material Symbols + One UI 7 asset registry

## Layer Separation

- **Studio Workspace Shell** — 100% Material Design 3 רשמי (App Router shell/layout)
- **Device Viewport** — `DeviceProfile` נשלף + `ThemePack` (`oneui7` | `m3_stock`) + `appAccent` לפי מסך

## Conventions

- `dir="rtl" lang="he"` תמיד על `<html>`, CSS logical properties בלבד (אסור `flex-row-reverse`)
- Layout-First: אין גרירה חופשית בפיקסלים ואין עורך CSS חופשי ב-MVP
- אפס המצאות: tokens, heights, grids (4/8/12) ו-motion curves רק לפי m3.material.io

## Scripts

```bash
npm run dev        # פיתוח
npm run build      # build
npx tsc --noEmit   # בדיקת טיפוסים
npx vitest run     # unit tests
```

## Docs

ראו `docs/01-system-architecture.md`, `docs/02-data-model-and-db.md`, `docs/03-design-system-tokens.md`, `docs/sop-state.md`, `docs/audit-log.md`.
