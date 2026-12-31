# 01 — System Architecture (LOCKED, Phase 1)

> M3 Modular Mobile Studio MVP v1.0. Hebrew RTL (`dir="rtl" lang="he"`).
> Requirements source: user's locked Phase 1–3 prompt + official m3.material.io.
> Traceability IDs `[R-xx]` map 1:1 to prompt requirements (§Traceability Matrix at end).

## 1. Directory & File Map (Next.js App Router)

```
m3-modular-mobile-studio/
├── docs/                                  # Planning artifacts (this layer)
│   ├── 00-spec-mirror/                    # Re-attached spec goes here (SPEC-FILE-MISSING)
│   ├── sop-state.md
│   ├── audit-log.md
│   ├── 01-system-architecture.md          # ← this file
│   ├── 02-data-model-and-db.md
│   ├── 03-design-system-tokens.md
│   └── seed-dataset.json                  # 5 DeviceProfiles + WhatsApp demo Project
├── src/
│   ├── app/                               # App Router shell ONLY (Studio Workspace Shell)
│   │   ├── layout.tsx                     # <html dir="rtl" lang="he">, fonts, global import of tokens.css
│   │   ├── page.tsx                       # Mounts <StudioShell/> (client boundary)
│   │   └── globals.css                    # @import "tailwindcss"; @import "../styles/tokens.css";
│   ├── store/                             # Zustand — single store, slice separation [R: StateStore]
│   │   ├── index.ts                       # createStore(persist(...)) + slice composition
│   │   ├── project-slice.ts               # Project/Screen/LayoutNode/ComponentBlock CRUD + selection
│   │   ├── device-slice.ts                # deviceProfileId, themePack, zoom, pan, wireframe
│   │   ├── history-slice.ts               # undo/redo snapshot stack (pre-change clones)
│   │   ├── ui-slice.ts                    # panels, inspector tab, modals, toasts (studio chrome)
│   │   └── persistence.ts                 # localStorage key, partialize, migrateSchema(v)
│   ├── schemas/                           # Zod contracts — ported 1:1 from doc 02 [R: Schema]
│   │   ├── primitives.ts                  # BlockId, hex color, localized text, safe-string
│   │   ├── project.ts                     # ProjectSchema, schemaVersion "1.0.0"
│   │   ├── device-profile.ts              # DeviceProfileSchema (registry, NOT in Project)
│   │   ├── screen.ts                      # ScreenSchema, AppAccentPreset enum
│   │   ├── layout-node.ts                 # LayoutNodeSchema = discriminated union grid | flex
│   │   ├── component-block.ts             # ComponentBlockSchema + ComponentType enum (12)
│   │   ├── action.ts                      # ActionSchema = navigate | toast | toggle
│   │   ├── import-export.ts               # ExportBundleSchema + parseOrRecover()
│   │   └── index.ts                       # Barrel (re-export ONLY — no logic)
│   ├── components/
│   │   ├── studio/                        # Studio Workspace Shell — 100% official M3 [R: Layer Sep]
│   │   │   ├── StudioShell.tsx            # Top app bar + panel grid (M3 responsive grid)
│   │   │   ├── ScreenListPanel.tsx        # RTL start-side panel: screens + add/duplicate/delete
│   │   │   ├── InspectorPanel.tsx         # End-side panel: selected node props editor
│   │   │   ├── DeviceToolbar.tsx          # Profile select, ThemePack toggle, zoom %, wireframe
│   │   │   └── StudioToast.tsx            # M3 snackbar for studio-level feedback
│   │   ├── canvas/                        # CanvasEngine — the workspace surface
│   │   │   ├── CanvasStage.tsx            # Dot-grid surface, pan/zoom transform container
│   │   │   ├── DeviceFrame.tsx            # DeviceProfile bezel + device-level event capture
│   │   │   ├── ScreenRenderer.tsx         # Screen → LayoutNode tree → ComponentBlock render
│   │   │   └── SelectionOverlay.tsx       # M3-selection handles (keyboard-nudgeable)
│   │   └── blocks/                        # ComponentRegistry render impls (one per ComponentType)
│   │       ├── AppBarBlock.tsx            ├── BottomNavBlock.tsx
│   │       ├── TextBlock.tsx              ├── ButtonBlock.tsx
│   │       ├── ListBlock.tsx              ├── ListItemBlock.tsx
│   │       ├── ImageBlock.tsx             ├── ChatBubbleBlock.tsx
│   │       ├── TextInputBlock.tsx         ├── FabBlock.tsx
│   │       ├── DividerBlock.tsx           └── EmptyStateBlock.tsx
│   ├── engine/                            # Pure TS, zero React, zero store imports
│   │   ├── canvas-engine.ts               # pan/zoom math, pointer/wheel arbitration [R: isolation]
│   │   ├── device-profile-engine.ts       # profile registry lookup, dp→px, sizeClass resolve
│   │   ├── layout-engine.ts               # grid/flex node → style props (CSS logical only)
│   │   ├── component-registry.ts          # ComponentType → { defaults, zod, rendererId, slots }
│   │   ├── motion-engine.ts               # M3 transition tokens → keyframes/classes
│   │   └── action-dispatcher.ts           # Action → { navigate | toast | toggle } effect plan
│   └── styles/
│       └── tokens.css                     # SINGLE SOURCE OF TRUTH [R: Phase 3]
├── tests/
│   ├── unit/                              # Vitest: schema, boundary, round-trip
│   │   ├── schemas.spec.ts
│   │   ├── import-export.spec.ts
│   │   └── layout-engine.spec.ts
│   ├── e2e/                               # Playwright Chromium
│   │   ├── studio-shell.spec.ts           # RTL overflow, panels, zoom centering
│   │   └── live-interactions.spec.ts      # in-phone tap → navigate → transition → toast
│   └── fixtures/seed.ts                   # loads docs/seed-dataset.json
├── scripts/
│   ├── check-deps.mjs                    # DAG verification (gate 1)
│   └── check-contrast.mjs                # WCAG verification (gate 2)
└── playwright.config.ts / vitest.config.ts / tsconfig.json / next.config.ts
```

## 2. Module Boundaries (7 locked modules)

| # | Module | Owns | May import | MUST NOT import |
|---|---|---|---|---|
| 1 | **StudioShell** (`components/studio`, `app/`) | Chrome layout, panels, toolbars, studio theming (M3 dark) | `store`, `schemas`, `styles` | `engine` internals, `canvas` internals |
| 2 | **CanvasEngine** (`components/canvas`) | Stage transform, DeviceFrame, ScreenRenderer, selection | `store`, `schemas`, `engine`, `styles` | `components/studio`, `components/blocks` internals |
| 3 | **DeviceProfileEngine** (`engine/device-profile-engine.ts`) | 5 built-in profiles, dp→px, sizeClass | `schemas` | React, store, any component |
| 4 | **LayoutEngine** (`engine/layout-engine.ts`) | LayoutNode → CSS logical style props | `schemas` | React, store, components, DOM |
| 5 | **ComponentRegistry** (`engine/component-registry.ts` + `components/blocks/*`) | Type→defaults→renderer mapping + all 12 block renderers | `schemas`, `styles` | `store`, `components/studio`, `components/canvas` |
| 6 | **MotionEngine** (`engine/motion-engine.ts`) | M3 easing/duration → transition classes; prefers-reduced-motion | `schemas` (Action.transition), `styles` | React, store, components |
| 7 | **StateStore** (`store/*`) | Slices, persistence, migrateSchema, selection, history | `schemas` | React, components, `engine` |

### Dependency DAG (verified acyclic — `scripts/check-deps.mjs`)
```
styles/tokens.css ◄───────────── everything (leaf)
schemas/* ◄─ engine/* ◄─ components/{canvas,blocks} ─┐
schemas/* ◄─ store/*    ◄───────────────────────────┴─ components/studio ◄─ app/*
```
Strict layering: `styles < schemas < engine < components < store < app`. The store never imports
components; engines never import the store; schemas import nothing but zod.

## 3. Unidirectional Data Flow (single loop)

```
User input (pointer/keyboard/UI event)
   │  capture-phase arbitration (see §4)
   ▼
store action (project-slice | device-slice | ui-slice | history-slice)
   │  history-slice snapshots PRE-state before mutation
   ▼
New immutable state (Zustand) ──► LocalStorage persist (partialized)
   │
   ▼
Subscribed components re-render (StudioShell panels, CanvasStage, ScreenRenderer)
   │  render path: Screen → LayoutEngine.resolve(node) → ComponentRegistry.render(block)
   ▼
Live interaction preview (MotionEngine classes; ActionDispatcher effect plan)
```
- No component ever writes state directly outside store actions; no engine holds state.
- Selection is a cross-cutting store field (`ui.selectedBlockId`), not component state.
- All mutation entry points validate payloads against Zod schemas before commit (defense in depth).

## 4. Pointer / Wheel Event Isolation [R: pan vs swipe; R: centered zoom]

**Problem**: canvas pan (grab workspace, drag) and in-phone horizontal swipe (`shared_axis_x`
screen transition) compete for the same pointer stream. Un-isolated, a screen-transition drag
pans the studio and a canvas pan swipes the phone.

**Locked rules** (implemented in `CanvasStage` / `DeviceFrame`, pure math in `canvas-engine.ts`):

1. **Hit-test layering (capture phase)**: `DeviceFrame` listens on its own subtree in the
   CAPTURE phase and calls `event.stopPropagation()` when the pointer-down lands inside the
   device viewport. The stage's pan handler therefore never fires for in-phone gestures.
2. **Surface contract**: stage pan activates ONLY on pointer-down on the dot-grid backdrop
   (target === stage surface) or with `Space`/middle-button modifier anywhere. In-phone taps
   and swipes are never interpreted as pan.
3. **Direction lock (gesture intent)**: first significant move (>8px, the M3 touch-slop) locks
   the gesture axis: horizontal ⇒ in-phone `shared_axis_x` drag (DeviceFrame), vertical ⇒ list
   scroll (phone content), never both. Once locked, the other axis ignores further movement.
4. **Wheel arbitration**: bare wheel = phone content scroll; `Ctrl`/`⌘ + wheel` = studio zoom;
   `Shift + wheel` = studio pan along inline axis. DeviceFrame consumes bare wheel inside the
   viewport; stage consumes the rest.
5. **Centered zoom, zero sideways drift** [R]: zoom is computed around the **viewport center C**
   (not the pointer):
   ```
   C      = stageRect.center
   s'     = clamp(s * 2^(-deltaY * k), 0.25, 4)
   pan'   = C - (C - pan) * (s' / s)      // keeps the screen point at C fixed at C
   ```
   Because the zoom anchor is the constant viewport center, `(C - pan') `scales exactly with
   `s'`, leaving the rendered device center visually stationary — no lateral drift by
   construction. Pointer-anchored zoom is deliberately NOT used (it drifts when the pointer
   moves during the gesture).
6. **RTL coordinate note**: pan math uses physical pixel deltas (zoom-agnostic), which are
   direction-neutral; RTL only affects logical property mapping in LayoutEngine output.

## 5. Strict Layer Separation [R]
- **Studio Workspace Shell** (`app/`, `components/studio/`): 100% official M3 dark — M3 tokens,
  type scale, M3 responsive grid (4/8/12 cols), M3 motion. Never reads app-accent tokens.
- **Device Viewport** (`DeviceFrame` subtree): swappable `DeviceProfile` × `ThemePack`
  (`oneui7` | `m3_stock`) × per-screen `appAccent` (5 presets) × `wireframe` mode. Tokens are
  scoped via `data-theme-pack` / `data-app-accent` / `data-wireframe` attributes on
  `DeviceFrame` — CSS custom properties cascade ONLY inside the device subtree (see tokens.css §4).
- No shared mutable CSS variables between the two layers; the studio never re-themes from
  in-device presets.

## 6. Post-MVP Extension Hooks (architecture reserves, NOT implemented in MVP)

| Extension | Reserved hook in MVP | How it extends later |
|---|---|---|
| Multi-Artboard | `CanvasStage` renders a `screens: ScreenId[]` viewport array (MVP length 1) + `ScreenRenderer` is per-screen isolated | Add sibling DeviceFrames + drag positions on stage |
| Asset Picker | `ComponentBlock.props` keeps `imageAssetId?: string` + registry `slots` metadata | Add asset library slice + picker modal feeding the id |
| M3 Overlays | `SelectionOverlay` sits in its own absolutely-positioned layer above the device | Add grid/keyline/baseline overlay toggle reading the same geometry |
| Guided Scenarios | `ActionDispatcher` returns an effect *plan* (pure data) instead of executing side effects | Wrap plan execution in scripted scenario runner |
| Player Mode Export | Import/Export bundle already lossless round-trip JSON (doc 02 §6) | Static HTML export = ScreenRenderer + tokens.css without studio chrome |

## 7. Traceability Matrix (prompt requirement → this doc)

| ID | Prompt requirement | Covered in |
|---|---|---|
| R1 | Exact `src/app/ store/ schemas/ components/{studio,canvas,blocks}/ engine/ styles/ tests/` map | §1 |
| R2 | Module boundaries: StudioShell, CanvasEngine, DeviceProfileEngine, LayoutEngine, ComponentRegistry, MotionEngine, StateStore | §2 |
| R3 | Unidirectional data flow | §3 |
| R4 | Pointer/wheel isolation: pan vs in-phone swipe; centered zoom, zero sideways drift | §4 (rules 1–5) |
| R5 | Post-MVP hooks: Multi-Artboard, Asset Picker, M3 Overlays, Guided Scenarios, Player Mode Export | §6 |
| R6 | Strict layer separation Studio Shell (M3) vs Device Viewport (profile×pack×accent) | §5 |

**GATE 1 = PASS** (self-check + `scripts/check-deps.mjs` DAG verification; see audit-log).
