/** Actions exposed by the active explorer to the global header (reset, export, copy equation). */
import { create } from 'zustand';
import type { CsvData } from '../utils/clipboard';

export interface ModuleActions {
  moduleId: string | null;
  reset: (() => void) | null;
  exportCsv: (() => CsvData) | null;
  equation: { tex: string; plain: string } | null;
}

export const useModuleActions = create<ModuleActions>()(() => ({ moduleId: null, reset: null, exportCsv: null, equation: null }));
