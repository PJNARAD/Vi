import { create } from 'zustand';

export interface PerceptionLabState {
  /** Root disorder id whose experience is open (null = closed). */
  disorderId: string | null;
  /** Selected subtype id (e.g. apperceptive-visual), when applicable. */
  subtypeId: string | null;
  /** True when collapsed to the floating pill instead of the full panel. */
  minimized: boolean;
  open(disorderId: string, subtypeId?: string | null): void;
  setSubtype(subtypeId: string | null): void;
  minimize(): void;
  restore(): void;
  close(): void;
}

/**
 * State of the "Experience the Perception" lab. Kept outside the brain store so
 * opening, closing or minimizing the lab never disturbs the 3D selection,
 * highlights or camera — the two experiences stay independent yet connected.
 */
export const usePerceptionLabStore = create<PerceptionLabState>(set => ({
  disorderId: null,
  subtypeId: null,
  minimized: false,
  open: (disorderId, subtypeId = null) => set({ disorderId, subtypeId, minimized: false }),
  setSubtype: subtypeId => set({ subtypeId }),
  minimize: () => set({ minimized: true }),
  restore: () => set({ minimized: false }),
  close: () => set({ disorderId: null, subtypeId: null, minimized: false }),
}));
