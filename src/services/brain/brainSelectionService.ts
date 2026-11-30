import { create } from 'zustand';
import type {
  BrainLayerId,
  BrainView,
  BrainViewerAPI,
  ExplorationBookmark,
  ExplanationLevel,
  SliceAxis,
  SliceMode,
} from '../../types/brain';
import { dissectionPresets, layers, structureById, structures } from '../../data/brain/structures';
import { networkById } from '../../data/brain/networks';
import { disorderById } from '../../data/brain/disorders';
import { guidedTours } from '../../data/brain/tours';

export function requireIds(ids: string[]) {
  const unique = [...new Set(ids)];
  for (const id of unique) {
    if (!structureById[id]) throw new Error(`Unknown anatomical ID: ${id}`);
  }
  return unique;
}

const clamp = (n: number) => (Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : 1);

const CORTICAL_LAYERS: BrainLayerId[] = ['frontal', 'parietal', 'temporal', 'occipital', 'cingulate', 'insula'];

const defaults = () => ({
  selected: [] as string[],
  highlighted: [] as string[],
  secondaryHighlighted: [] as string[],
  networkId: null as string | null,
  activeDisorderId: null as string | null,
  compareDisorderId: null as string | null,
  activeTour: null as { tourId: string; stepIndex: number } | null,
  isolated: null as string[] | null,
  hidden: {} as Record<string, boolean>,
  opacity: {} as Record<string, number>,
  layerHidden: {} as Partial<Record<BrainLayerId, boolean>>,
  layerOpacity: {} as Partial<Record<BrainLayerId, number>>,
  dimSurroundings: false,
  showLabels3D: false,
  animatePathways: true,
  readingLevel: 'beginner' as ExplanationLevel,
  slice: { axis: 'none' as SliceAxis, position: 0, flipped: false, mode: 'cutaway' as SliceMode },
  multi: false,
});

export interface BrainState extends BrainViewerAPI {
  selected: string[];
  highlighted: string[];
  secondaryHighlighted: string[];
  networkId: string | null;
  activeDisorderId: string | null;
  compareDisorderId: string | null;
  activeTour: { tourId: string; stepIndex: number } | null;
  bookmarks: ExplorationBookmark[];
  isolated: string[] | null;
  hidden: Record<string, boolean>;
  opacity: Record<string, number>;
  layerHidden: Partial<Record<BrainLayerId, boolean>>;
  layerOpacity: Partial<Record<BrainLayerId, number>>;
  dimSurroundings: boolean;
  showLabels3D: boolean;
  animatePathways: boolean;
  readingLevel: ExplanationLevel;
  multi: boolean;
  slice: { axis: SliceAxis; position: number; flipped: boolean; mode: SliceMode };
  camera: { revision: number; view: BrainView; ids: string[] };
  setVisible(id: string, visible: boolean): void;
  setLayer(id: BrainLayerId, patch: { visible?: boolean; opacity?: number }): void;
  setCorticalPeel(opacity: number): void;
  setSlice(patch: Partial<BrainState['slice']>): void;
  sliceAtStructure(id: string, axis?: Exclude<SliceAxis, 'none'>): void;
  setView(view: BrainView): void;
  compare(id: string): void;
  applyDissectionPreset(presetId: string): void;
  exploreDisorder(disorderId: string | null, compareWithId?: string | null): void;
  startTour(tourId: string, stepIndex?: number): void;
  stopTour(): void;
  addBookmark(label?: string): void;
  applyBookmark(id: string): void;
  removeBookmark(id: string): void;
  resetSelection(): void;
  resetVisibility(): void;
  resetMaterials(): void;
  resetCamera(): void;
}

function revealZeroOpacity(ids: string[], state: BrainState) {
  return {
    opacity: {
      ...state.opacity,
      ...Object.fromEntries(ids.filter(id => state.opacity[id] === 0).map(id => [id, 1])),
    },
    layerOpacity: {
      ...state.layerOpacity,
      ...Object.fromEntries(
        ids
          .map(id => structureById[id].layerId)
          .filter(id => state.layerOpacity[id] === 0)
          .map(id => [id, 1]),
      ),
    },
  };
}

export const useBrainStore = create<BrainState>((set, get) => ({
  ...defaults(),
  bookmarks: [],
  camera: { revision: 0, view: 'free', ids: [] },

  selectStructure: (id, additive = false) => {
    requireIds([id]);
    const s = get();
    const selected = additive
      ? s.selected.includes(id)
        ? s.selected.filter(i => i !== id)
        : [...s.selected, id]
      : [id];
    set({
      selected,
      ...revealZeroOpacity([id], s),
      hidden: { ...s.hidden, [id]: false },
      layerHidden: { ...s.layerHidden, [structureById[id].layerId]: false },
      isolated: s.isolated && !s.isolated.includes(id) ? null : s.isolated,
    });
  },

  highlightStructures: ids => {
    const valid = requireIds(ids);
    set(s => ({
      highlighted: valid,
      secondaryHighlighted: [],
      networkId: null,
      activeDisorderId: null,
      compareDisorderId: null,
      ...revealZeroOpacity(valid, s),
      hidden: { ...s.hidden, ...Object.fromEntries(valid.map(id => [id, false])) },
      layerHidden: { ...s.layerHidden, ...Object.fromEntries(valid.map(id => [structureById[id].layerId, false])) },
      isolated: valid.length && s.isolated && valid.some(id => !s.isolated!.includes(id)) ? null : s.isolated,
    }));
  },

  isolateStructures: ids => {
    const valid = requireIds(ids);
    const s = get();
    set({
      isolated: valid.length ? valid : null,
      ...revealZeroOpacity(valid, s),
      hidden: { ...s.hidden, ...Object.fromEntries(valid.map(id => [id, false])) },
      layerHidden: { ...s.layerHidden, ...Object.fromEntries(valid.map(id => [structureById[id].layerId, false])) },
    });
  },

  setStructureOpacity: (id, opacity) => {
    requireIds([id]);
    set(s => ({ opacity: { ...s.opacity, [id]: clamp(opacity) } }));
  },

  focusStructure: id => {
    requireIds([id]);
    const s = get();
    const target = structureById[id];
    // When focusing an internal structure while cortex is fully opaque and not isolated, gently peel surrounding cortex via dimSurroundings only if user hasn't set custom opacity
    set({
      ...revealZeroOpacity([id], s),
      camera: { revision: s.camera.revision + 1, view: 'free', ids: [id] },
      slice: { ...s.slice, axis: 'none' },
      hidden: { ...s.hidden, [id]: false },
      layerHidden: { ...s.layerHidden, [target.layerId]: false },
      isolated: s.isolated && !s.isolated.includes(id) ? null : s.isolated,
    });
  },

  highlightNetwork: idOrIds => {
    if (Array.isArray(idOrIds)) {
      const ids = requireIds(idOrIds);
      set(s => ({
        highlighted: ids,
        secondaryHighlighted: [],
        networkId: null,
        activeDisorderId: null,
        compareDisorderId: null,
        isolated: null,
        hidden: {},
        layerHidden: {},
        ...revealZeroOpacity(ids, s),
        camera: { revision: s.camera.revision + 1, view: 'free', ids },
        slice: { ...s.slice, axis: 'none' },
      }));
      return;
    }
    const network = networkById[idOrIds];
    if (!network) throw new Error(`Unknown network: ${idOrIds}`);
    const ids = requireIds(network.structureIds);
    set(s => ({
      highlighted: ids,
      secondaryHighlighted: [],
      networkId: idOrIds,
      activeDisorderId: null,
      compareDisorderId: null,
      isolated: null,
      hidden: {},
      layerHidden: {},
      ...revealZeroOpacity(ids, s),
      camera: { revision: s.camera.revision + 1, view: 'free', ids },
      slice: { ...s.slice, axis: 'none' },
    }));
  },

  setVisible: (id, visible) => {
    requireIds([id]);
    set(s => ({
      hidden: { ...s.hidden, [id]: !visible },
      ...(visible ? revealZeroOpacity([id], s) : {}),
    }));
  },

  setLayer: (id, patch) =>
    set(s => ({
      layerHidden: patch.visible === undefined ? s.layerHidden : { ...s.layerHidden, [id]: !patch.visible },
      layerOpacity: patch.opacity === undefined ? s.layerOpacity : { ...s.layerOpacity, [id]: clamp(patch.opacity) },
    })),

  setCorticalPeel: opacity => {
    const clamped = clamp(opacity);
    set(s => ({
      layerOpacity: {
        ...s.layerOpacity,
        ...Object.fromEntries(CORTICAL_LAYERS.map(l => [l, clamped])),
      },
      layerHidden: {
        ...s.layerHidden,
        ...(clamped > 0 ? Object.fromEntries(CORTICAL_LAYERS.map(l => [l, false])) : {}),
      },
    }));
  },

  setSlice: patch =>
    set(s => ({
      slice: {
        ...s.slice,
        ...patch,
        ...(patch.position !== undefined
          ? { position: Math.max(-2, Math.min(2, Number.isFinite(patch.position) ? patch.position : 0)) }
          : {}),
      },
    })),

  sliceAtStructure: (id, axis = 'coronal') => {
    requireIds([id]);
    const b = structureById[id].bounds;
    const cx = (b[0][0] + b[1][0]) * 0.5;
    const cy = (b[0][1] + b[1][1]) * 0.5;
    const cz = (b[0][2] + b[1][2]) * 0.5;
    const position = axis === 'sagittal' ? cx : axis === 'axial' ? cy : -cz;
    set(s => ({
      slice: {
        ...s.slice,
        axis,
        position: Math.max(-2, Math.min(2, Number(position.toFixed(2)))),
        flipped: false,
      },
    }));
  },

  setView: view => {
    const axis: SliceAxis = view === 'coronal' || view === 'axial' ? view : 'none';
    set(s => ({
      camera: { revision: s.camera.revision + 1, view, ids: [] },
      slice: { ...s.slice, axis, position: 0, flipped: false },
      ...(view === 'medial'
        ? {
            isolated: structures.filter(st => st.side !== 'left').map(st => st.id),
            hidden: {},
            layerHidden: {},
          }
        : {}),
    }));
  },

  compare: id => {
    requireIds([id]);
    const st = structureById[id];
    const ids = st.homologId !== id ? [id, st.homologId] : [id];
    set(s => ({
      selected: ids,
      hidden: {},
      layerHidden: {},
      isolated: ids,
      ...revealZeroOpacity(ids, s),
      slice: { ...s.slice, axis: 'none' },
      camera: { revision: s.camera.revision + 1, view: 'free', ids },
    }));
  },

  applyDissectionPreset: presetId => {
    const preset = dissectionPresets.find(p => p.id === presetId);
    if (!preset) return;
    const nextLayerHidden: Partial<Record<BrainLayerId, boolean>> = {};
    if (preset.visibleSystems) {
      for (const l of layers) {
        nextLayerHidden[l.id] = !preset.visibleSystems.includes(l.systemId);
      }
    }
    const nextLayerOpacity: Partial<Record<BrainLayerId, number>> = {};
    if (preset.corticalOpacity !== undefined) {
      for (const l of CORTICAL_LAYERS) {
        nextLayerOpacity[l] = clamp(preset.corticalOpacity);
      }
    }
    set(s => ({
      isolated: preset.isolatedIds ? requireIds(preset.isolatedIds) : null,
      highlighted: preset.highlightedIds ? requireIds(preset.highlightedIds) : s.highlighted,
      hidden: {},
      opacity: {},
      layerHidden: nextLayerHidden,
      layerOpacity: nextLayerOpacity,
      dimSurroundings: false,
      slice: preset.slice
        ? { axis: preset.slice.axis, position: preset.slice.position, flipped: preset.slice.flipped, mode: preset.slice.mode ?? 'cutaway' }
        : { ...s.slice, axis: 'none' },
      camera: {
        revision: s.camera.revision + 1,
        view: preset.view ?? 'free',
        ids: preset.isolatedIds ?? [],
      },
    }));
  },

  exploreDisorder: (disorderId, compareWithId = null) => {
    if (!disorderId) {
      set({ activeDisorderId: null, compareDisorderId: null, highlighted: [], secondaryHighlighted: [], dimSurroundings: false });
      return;
    }
    const d = disorderById[disorderId];
    if (!d) throw new Error(`Unknown disorder: ${disorderId}`);
    const primaryIds = requireIds(d.affectedStructureIds);
    const compareRecord = compareWithId ? disorderById[compareWithId] : null;
    const secondaryIds = compareRecord ? requireIds(compareRecord.affectedStructureIds) : [];
    const allIds = [...new Set([...primaryIds, ...secondaryIds])];
    const hasDeep = allIds.some(id => structureById[id].systemId !== 'cortex');
    set(s => ({
      activeDisorderId: disorderId,
      compareDisorderId: compareWithId,
      networkId: null,
      highlighted: primaryIds,
      secondaryHighlighted: secondaryIds,
      isolated: null,
      hidden: {},
      layerHidden: {},
      dimSurroundings: true,
      layerOpacity: hasDeep
        ? { ...s.layerOpacity, ...Object.fromEntries(CORTICAL_LAYERS.map(l => [l, 0.28])) }
        : {},
      camera: { revision: s.camera.revision + 1, view: 'free', ids: allIds },
      slice: { ...s.slice, axis: 'none' },
    }));
  },

  startTour: (tourId, stepIndex = 0) => {
    const tour = guidedTours.find(t => t.id === tourId);
    if (!tour) return;
    const clampedIdx = Math.max(0, Math.min(tour.steps.length - 1, stepIndex));
    const step = tour.steps[clampedIdx];
    const nextLayerOpacity: Partial<Record<BrainLayerId, number>> = {};
    if (step.corticalOpacity !== undefined) {
      for (const l of CORTICAL_LAYERS) nextLayerOpacity[l] = clamp(step.corticalOpacity);
    }
    const net = step.networkId ? networkById[step.networkId] : null;
    const sel = step.selectedIds ? requireIds(step.selectedIds) : [];
    const hi = net ? requireIds(net.structureIds) : step.highlightedIds ? requireIds(step.highlightedIds) : [];
    const focusIds = step.focusIds ?? ([...sel, ...hi].length ? [...sel, ...hi] : []);
    set(s => ({
      activeTour: { tourId, stepIndex: clampedIdx },
      selected: sel,
      highlighted: hi,
      secondaryHighlighted: [],
      networkId: step.networkId ?? null,
      activeDisorderId: null,
      compareDisorderId: null,
      isolated: null,
      hidden: {},
      opacity: {},
      layerHidden: { pathways: step.showPathways === false },
      layerOpacity: nextLayerOpacity,
      dimSurroundings: false,
      animatePathways: true,
      slice: step.slice
        ? { axis: step.slice.axis, position: step.slice.position, flipped: step.slice.flipped, mode: step.slice.mode ?? 'cutaway' }
        : { ...s.slice, axis: 'none' },
      camera: { revision: s.camera.revision + 1, view: step.view ?? 'free', ids: focusIds },
    }));
  },

  stopTour: () => set({ activeTour: null }),

  addBookmark: customLabel => {
    const s = get();
    const last = s.selected.at(-1);
    const autoLabel =
      customLabel?.trim() ||
      (last
        ? structureById[last].commonName
        : s.networkId
          ? networkById[s.networkId]?.name
          : s.slice.axis !== 'none'
            ? `${s.slice.axis} ${(s.slice.position * 60).toFixed(0)} mm`
            : `View ${s.bookmarks.length + 1}`);
    const bm: ExplorationBookmark = {
      id: `bm-${Date.now()}-${s.bookmarks.length}`,
      label: autoLabel,
      selected: [...s.selected],
      highlighted: [...s.highlighted],
      networkId: s.networkId,
      isolated: s.isolated ? [...s.isolated] : null,
      view: s.camera.view,
      slice: { ...s.slice },
      layerOpacity: { ...s.layerOpacity },
      layerHidden: { ...s.layerHidden },
    };
    set({ bookmarks: [...s.bookmarks, bm] });
  },

  applyBookmark: id => {
    const bm = get().bookmarks.find(b => b.id === id);
    if (!bm) return;
    set(s => ({
      selected: [...bm.selected],
      highlighted: [...bm.highlighted],
      networkId: bm.networkId,
      isolated: bm.isolated ? [...bm.isolated] : null,
      slice: { ...bm.slice },
      layerOpacity: { ...bm.layerOpacity },
      layerHidden: { ...bm.layerHidden },
      camera: { revision: s.camera.revision + 1, view: bm.view, ids: [...bm.selected, ...bm.highlighted] },
    }));
  },

  removeBookmark: id => set(s => ({ bookmarks: s.bookmarks.filter(b => b.id !== id) })),

  resetSelection: () =>
    set({
      selected: [],
      highlighted: [],
      secondaryHighlighted: [],
      networkId: null,
      activeDisorderId: null,
      compareDisorderId: null,
      activeTour: null,
    }),
  resetVisibility: () => set({ hidden: {}, layerHidden: {}, isolated: null }),
  resetMaterials: () => set({ opacity: {}, layerOpacity: {}, dimSurroundings: false }),
  resetCamera: () => set(s => ({ camera: { revision: s.camera.revision + 1, view: 'free', ids: [] } })),
  resetBrainView: () => set(s => ({ ...defaults(), camera: { revision: s.camera.revision + 1, view: 'free', ids: [] } })),
}));

/** Framework-independent facade. Import this from disorder, guided-tour or learning modules. */
export const brainViewer: BrainViewerAPI = {
  selectStructure: (...args) => useBrainStore.getState().selectStructure(...args),
  highlightStructures: ids => useBrainStore.getState().highlightStructures(ids),
  isolateStructures: ids => useBrainStore.getState().isolateStructures(ids),
  setStructureOpacity: (id, opacity) => useBrainStore.getState().setStructureOpacity(id, opacity),
  focusStructure: id => useBrainStore.getState().focusStructure(id),
  highlightNetwork: idOrIds => useBrainStore.getState().highlightNetwork(idOrIds),
  resetBrainView: () => useBrainStore.getState().resetBrainView(),
};

export function structureAppearance(id: string, state: BrainState) {
  const s = structureById[id];
  if (!s) throw new Error(`Unknown anatomical ID: ${id}`);
  const selected = state.selected.includes(id);
  const highlighted = state.highlighted.includes(id);
  const secondaryHighlighted = state.secondaryHighlighted.includes(id);
  const activeAny = state.selected.length > 0 || state.highlighted.length > 0 || state.secondaryHighlighted.length > 0;
  const opacity =
    (state.opacity[id] ?? 1) *
    (state.layerOpacity[s.layerId] ?? 1) *
    (state.dimSurroundings && activeAny && !selected && !highlighted && !secondaryHighlighted ? 0.12 : 1);
  return {
    visible: !state.hidden[id] && !state.layerHidden[s.layerId] && (!state.isolated || state.isolated.includes(id)) && opacity > 0,
    opacity,
    selected,
    highlighted,
    secondaryHighlighted,
  };
}
