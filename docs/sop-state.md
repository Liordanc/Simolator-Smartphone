# SOP State — M3 Modular Mobile Studio (MVP v1.0)

> Single live state file. Read this FIRST before acting in any session.
> Append-only history lives in `docs/audit-log.md`.

## Current Phase
**MVP v1.0 RELEASE-READY + PACKAGED — Visual Inspection & Packaging pass COMPLETE.
STOPPED for user visual review before Phase 2 upgrade.**
Live preview: dev server running in this sandbox session → http://localhost:3000
(restart with `npm run dev`). Release archive: `m3-modular-mobile-studio-mvp-v1.0.zip`
(workspace root, 548 KB, 83 files — node_modules/.next/test-results excluded).

## Gate Status Board (final)

| Gate | Scope | Status | Evidence |
|---|---|---|---|
| 0 | Workspace triage & state init | **PASS** | audit-log §Phase 0 (SPEC-FILE-MISSING **CLOSED** — user confirmed prompt+docs as SSOT) |
| 1 | System architecture locked | **PASS** | doc 01; `check-deps.mjs` PASS |
| 2 | Data model & persistence locked | **PASS** | doc 02 (Phase-4 enums); `check-seed.mjs` PASS 0 violations |
| 3 | Design system & tokens locked | **PASS** | tokens.css; `check-contrast.mjs` 28/28 |
| 4 | Full modular MVP implementation | **PASS** | tsc 0 · vitest 16/16 (Phase-4 scope) · build 0 · SSR smoke clean |
| 5 | Automated testing, regression audit & release gate | **PASS** | **DoD-01…12 all PASS** — tsc exit 0 · vitest **67/67** · playwright **6/6** (exit 0) · build exit 0 · verifiers 3/3 · static greps 0 · evidence table in audit-log §Phase 5 |
| VP | Visual inspection & packaging | **PASS** | 4 gated screenshots in `docs/screenshots/` · PNG stats verified · regression re-run green after ScreenRenderer fix (empty wireframe zones were invisible — caught here, masked by count-only E2E asserts) · ZIP 548 KB / 83 files, integrity + content checks OK · audit-log §Visual Inspection & Packaging |

## Final release-gate numbers (Phase 5, real command outputs)
- `npx tsc --noEmit` → **exit 0**
- `npx vitest run` → **4 files, 67/67 tests passed** (schemas 16 · engine 20 · store 23 · seed-file 8+… see audit-log)
- `npx playwright test` → **6/6 passed, exit 0** (DoD-01a/01b, 02/03, 04–08, 09, 10/11)
- `npm run build` → **exit 0** (✓ Compiled, 4/4 static pages)
- `npm run lint` → **N/A — not configured** (no eslint dep / script; static coverage via tsc strict + 3 verifiers + grep sweeps)
- Static sweeps: motion curves outside tokens.css in app code **0** · `duration-<N>` utilities **0** · `flex-row-reverse` **0** · RTL physical props **0** · hardcoded hex outside tokens.css **0**

## Phase-4 contract changes (user-mandated, applied to docs + schemas + seed)
1. `ComponentType` enum → the 12 Phase-4 blocks (top_app_bar … icon_tile); doc 02 §2.5 + seed updated.
2. `Transition` enum → `lateral | shared_axis_x | fade_through | container_transform`; doc 02 §2.6 + seed updated.
3. `props` union extended with `string[]`, `LocalizedText[]`, `ChatMessage[]` arms (doc 02 §2.5).
4. `LayoutNode` flex variant gained optional `columnSpan` (span inside a grid parent).
5. tokens.css additions (all token-driven, audit-logged): next/font vars in font stacks; 4
   transition keyframe classes; `.wireframe-zone` dashed-zone + badge CSS; breakpoints as
   literals (var() is invalid inside @media); `--md-sys-motion-*` aliases + Tailwind
   default-transition tokenization (Phase 5).
6. Deviation from doc 01 file map: the 12 block renderers live in one
   `src/components/blocks/registry.tsx` (module boundary preserved).

## Phase-5 pre-test source fixes (self-audit + test-caught; details in audit-log §Phase 5)
zoomAtCenter origin-center math (pan′ = pan·k) · canvas pan hit-target isolation
(pointer-events) · mount auto-fit · TopStudioBar RTL overflow under SideSheet (real bug, E2E-caught)
· addBlock id sanitization (kebab-case) · TransitionsTab action-type switcher.

## Locked Stack (verified installed)
next@15.5.31 · react@19 · zustand@5 · zod@3.25 · tailwindcss@4.1 · lucide-react ·
typescript@5.9 · vitest@3.2 · @playwright/test@1.57.0 (pinned to match chromium-1200) ·
@tailwindcss/postcss

## Exact Next Step
Awaiting user visual review of `docs/screenshots/01–04` and the release ZIP. Upon approval:
**Phase 2 upgrade** (scope to be defined by user).

## Environment Snapshot (final, 2026-12-29)
- Node v24.24.0, npm 11.21.3, corepack 0.37.0
- Playwright **1.57.0** (project-pinned + global) + browsers: chromium-1200,
  chromium_headless_shell-1200, ffmpeg-1011 ✓
- Vitest 3.2 (devDependency) ✓ · npm registry reachable ✓
- Spec file: never attached — **SPEC-FILE-MISSING CLOSED by user** (prompt + docs 01–03 + seed +
  tokens.css are the authoritative Source of Truth, confirmed 2026-12-29)
