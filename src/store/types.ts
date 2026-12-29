import type { Project } from '@/schemas/project';
import type { ThemePack } from '@/schemas/screen';
import type { Transition } from '@/schemas/action';
import type { LayoutPreset } from '@/engine/layout-engine';
import type { Pan } from '@/engine/canvas-engine';

/* Cross-slice state shape (doc 02 §4) */

export interface ProjectSliceState {
  project: Project;
  selectedScreenId: string;
  selectedBlockId: string | null;
  navStack: { screenId: string; transition: Transition; direction: 1 | -1 }[];
}

export interface DeviceSliceState {
  deviceProfileId: string;
  customViewport: { widthPx: number; heightPx: number } | null;
  themePack: ThemePack;
  zoom: number;
  pan: Pan;
  wireframe: boolean;
  gridOverlay: boolean;
  preview: boolean;
}

export interface HistorySliceState {
  past: Project[];
  future: Project[];
}

export interface UiSliceState {
  sheetOpen: boolean;
  sheetTab: 'screens' | 'layout' | 'components' | 'transitions';
  toast: { message: string; duration: 'short2' | 'short4' | 'medium2' | 'medium4' } | null;
  newScreenPreset: LayoutPreset | null;
  importIssues: string[] | null;
}

export type StudioState = ProjectSliceState &
  DeviceSliceState &
  HistorySliceState &
  UiSliceState;
