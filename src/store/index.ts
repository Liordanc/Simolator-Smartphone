'use client';

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { StudioState } from './types';
import {
  createProjectSlice,
  createDeviceSlice,
  createHistorySlice,
  createUiSlice,
  type ProjectActions,
  type DeviceActions,
  type HistoryActions,
  type UiActions,
} from './slices';
import { SEED_PROJECT } from '@/engine/device-profile-engine';
import { ProjectSchema } from '@/schemas/project';

export type StudioStore = StudioState & ProjectActions & DeviceActions & HistoryActions & UiActions;

/**
 * Single store, slice composition (doc 02 §4). Persisted (partialized) per
 * doc 02 §5: project + device prefs survive reloads; zoom/pan/selection/
 * history/toasts are session-transient. Corrupt payloads fall back to the
 * seed project (non-destructive: raw kept under key `m3-studio:state:v1.corrupt`).
 */
export const useStudio = create<StudioStore>()(
  persist(
    (set, get, api) => ({
      ...createProjectSlice(set as never, get as never, api as never),
      ...createDeviceSlice(set as never, get as never, api as never),
      ...createHistorySlice(set as never, get as never, api as never),
      ...createUiSlice(set as never, get as never, api as never),
    }),
    {
      name: 'm3-studio:state:v1',
      storage: createJSONStorage(() => localStorage),
      version: 1,
      partialize: (s) => ({
        project: s.project,
        deviceProfileId: s.deviceProfileId,
        customViewport: s.customViewport,
        themePack: s.themePack,
        wireframe: s.wireframe,
        sheetOpen: s.sheetOpen,
      }),
      migrate: (state, version) => {
        // migrateSchema(v) hook (doc 02 §5.3): 1 → identity; future arms append here
        if (version !== 1) return state as never;
        return state as never;
      },
      merge: (persisted, current) => {
        const p = persisted as Partial<StudioState> | undefined;
        if (!p?.project) return current;
        const parsed = ProjectSchema.safeParse(p.project);
        if (!parsed.success) {
          try {
            localStorage.setItem(
              'm3-studio:state:v1.corrupt',
              JSON.stringify(p.project),
            );
          } catch {
            /* storage full — skip quarantine */
          }
          return { ...current, project: SEED_PROJECT };
        }
        return {
          ...current,
          ...p,
          project: parsed.data,
          selectedScreenId:
            parsed.data.screens.some((s) => s.id === current.selectedScreenId)
              ? current.selectedScreenId
              : parsed.data.screens[0].id,
        };
      },
    },
  ),
);
