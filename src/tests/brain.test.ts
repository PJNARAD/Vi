/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it } from 'vitest';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Box3, Mesh, Raycaster, Vector3 } from 'three';
import {
  corticalPresets,
  corticalStructures,
  dissectionPresets,
  layers,
  searchStructures,
  searchUnavailableStructures,
  structureById,
  structures,
  unavailableStructures,
} from '../data/brain/structures';
import { networkById, networks } from '../data/brain/networks';
import { sourceById } from '../data/brain/sources';
import { disorderById, disorders, validateDisorder } from '../data/brain/disorders';
import { guidedTours } from '../data/brain/tours';
import { brainViewer, structureAppearance, useBrainStore } from '../services/brain/brainSelectionService';
import {
  boundsFor,
  buildVolumeSliceTexture,
  centroidFor,
  intersectsSlice,
  sampleVolumeAtWorld,
  slicePlane,
  validateMeshIds,
  type ReferenceVolume,
} from '../services/brain/brainModelLoader';
import type { BrainDisorder } from '../types/brain';

beforeEach(() => {
  brainViewer.resetBrainView();
  useBrainStore.setState({ bookmarks: [] });
});

describe('whole-brain anatomical registry (149 structures)', () => {
  it('contains 149 unique co-registered structures across all 6 anatomical systems', () => {
    expect(structures).toHaveLength(149);
    expect(corticalStructures).toHaveLength(68);
    expect(structures.filter(s => s.systemId === 'subcortex')).toHaveLength(28);
    expect(structures.filter(s => s.systemId === 'brainstem')).toHaveLength(3);
    expect(structures.filter(s => s.systemId === 'cerebellum')).toHaveLength(13);
    expect(structures.filter(s => s.systemId === 'ventricles')).toHaveLength(6);
    expect(structures.filter(s => s.systemId === 'pathways')).toHaveLength(31);
    expect(new Set(structures.map(s => s.id)).size).toBe(149);

    for (const s of structures) {
      expect(s.meshIds).toEqual([s.id]);
      expect(structureById[s.homologId].homologId).toBe(s.id);
      if (s.side === 'left' || s.side === 'right') {
        expect(structureById[s.homologId].side).not.toBe(s.side);
      } else {
        expect(s.homologId).toBe(s.id);
      }
      expect(layers.some(l => l.id === s.layerId)).toBe(true);
      expect(s.sourceIds.length).toBeGreaterThan(0);
      expect(s.sourceIds.every(id => !!sourceById[id])).toBe(true);
      expect(s.neighborIds.length).toBeGreaterThan(0);
      expect(s.neighborIds.every(id => structureById[id]?.neighborIds.includes(s.id))).toBe(true);
      expect(s.levels.beginner.length).toBeGreaterThan(20);
      expect(s.levels.intermediate.length).toBeGreaterThan(20);
      expect(s.levels.advanced.length).toBeGreaterThan(20);
      expect(s.examples.length).toBeGreaterThan(0);

      const cx = (s.bounds[0][0] + s.bounds[1][0]) * 0.5;
      if (s.side === 'left') expect(cx, s.id).toBeLessThan(0);
      else if (s.side === 'right') expect(cx, s.id).toBeGreaterThan(0);
      else expect(Math.abs(cx), s.id).toBeLessThanOrEqual(0.15);

      if (s.systemId === 'pathways') {
        expect(s.centerline?.length, s.id).toBe(24);
        expect(s.centerline!.every(pt => pt.length === 3 && pt.every(Number.isFinite))).toBe(true);
      }
    }
  });

  it('searches cortical, subcortical, brainstem, cerebellar, ventricular and pathway structures plus unavailable scope notes', () => {
    expect(searchStructures('fusiform').some(s => s.id === 'ctx-lh-fusiform')).toBe(true);
    expect(searchStructures('left fusiform')[0].id).toBe('ctx-lh-fusiform');
    const heschl = searchStructures('Heschl');
    expect(heschl).toHaveLength(4);
    expect(heschl.slice(0, 2).map(s => s.id).sort()).toEqual(['ctx-lh-transversetemporal', 'ctx-rh-transversetemporal']);
    expect(searchStructures('hippocampus').some(s => s.id === 'sub-lh-hippocampus')).toBe(true);
    expect(searchStructures('thalamus').some(s => s.id === 'sub-rh-thalamus')).toBe(true);
    expect(searchStructures('pons')[0].id).toBe('bs-pons');
    expect(searchStructures('dentate').some(s => s.id === 'cb-lh-deep-nuclei')).toBe(true);
    expect(searchStructures('lateral ventricle').some(s => s.id === 'vent-lh-lateral')).toBe(true);
    expect(searchStructures('arcuate').some(s => s.id === 'wm-lh-arcuate')).toBe(true);
    expect(searchStructures('corticospinal').some(s => s.id === 'wm-lh-corticospinal')).toBe(true);

    expect(searchUnavailableStructures('claustrum')).toHaveLength(1);
    expect(searchUnavailableStructures('circle of Willis')).toHaveLength(1);
    for (const u of unavailableStructures) {
      expect(u.nearestStructureIds.every(id => !!structureById[id])).toBe(true);
    }
    for (const cp of corticalPresets) {
      expect(cp.structureIds.every(id => !!structureById[id])).toBe(true);
    }
  });

  it('rejects missing, extra and duplicate geometry mappings', () => {
    const ids = structures.map(s => s.id);
    expect(() => validateMeshIds(ids)).not.toThrow();
    expect(() => validateMeshIds(corticalStructures.map(s => s.id))).not.toThrow();
    expect(() => validateMeshIds(ids.slice(1))).toThrow(/Unsupported/);
    expect(() => validateMeshIds([...ids, ids[0]])).toThrow(/Unsupported|duplicate/);
  });

  it('resolves every network, guided tour and disorder reference including visual agnosia subtypes', () => {
    expect(networks).toHaveLength(13);
    for (const n of networks) {
      expect(n.structureIds.every(id => !!structureById[id])).toBe(true);
      expect(n.sourceIds.every(id => !!sourceById[id])).toBe(true);
      if (n.pathwayIds) expect(n.pathwayIds.every(id => structureById[id]?.systemId === 'pathways')).toBe(true);
      if (n.nodes) {
        for (const node of n.nodes) {
          expect(node.structureIds.every(id => !!structureById[id])).toBe(true);
        }
      }
      if (n.edges && n.nodes) {
        const nodeIds = new Set(n.nodes.map(nd => nd.id));
        for (const edge of n.edges) {
          expect(nodeIds.has(edge.from)).toBe(true);
          expect(nodeIds.has(edge.to)).toBe(true);
          if (edge.tractIds) expect(edge.tractIds.every(id => !!structureById[id])).toBe(true);
        }
      }
    }

    expect(disorders.length).toBeGreaterThanOrEqual(8);
    for (const d of disorders) {
      expect(validateDisorder(d), d.id).toEqual([]);
      expect(d.limitations.length).toBeGreaterThan(0);
    }
    expect(disorderById['apperceptive-visual']).toBeDefined();
    expect(disorderById['associative-visual']).toBeDefined();

    const record: BrainDisorder = {
      id: 'example-only',
      name: 'Schema test',
      category: 'test',
      overview: '',
      symptoms: [],
      affectedStructureIds: ['ctx-lh-fusiform'],
      affectedNetworkIds: ['visual-recognition'],
      references: [sourceById.haxby],
      limitations: ['Not clinical content'],
    };
    expect(validateDisorder(record)).toEqual([]);
    expect(validateDisorder({ ...record, subtypes: [{ ...record, affectedStructureIds: ['invented-nucleus'] }] })).toEqual([
      'Unknown structure: invented-nucleus',
    ]);
    expect(validateDisorder({ ...record, affectedNetworkIds: ['missing'] })).toContain('Unknown network: missing');

    expect(guidedTours).toHaveLength(4);
    for (const tour of guidedTours) {
      expect(tour.steps.length).toBeGreaterThanOrEqual(3);
      for (const step of tour.steps) {
        if (step.selectedIds) expect(step.selectedIds.every(id => !!structureById[id])).toBe(true);
        if (step.highlightedIds) expect(step.highlightedIds.every(id => !!structureById[id])).toBe(true);
        if (step.focusIds) expect(step.focusIds.every(id => !!structureById[id])).toBe(true);
        if (step.networkId) expect(networkById[step.networkId]).toBeDefined();
      }
    }
  });
});

describe('interaction API & lab exploration controls', () => {
  it.each(structures)('$id selects, focuses, isolates, hides and changes opacity independently', s => {
    brainViewer.selectStructure(s.id);
    brainViewer.focusStructure(s.id);
    brainViewer.isolateStructures([s.id]);
    brainViewer.setStructureOpacity(s.id, 0.35);
    const state = useBrainStore.getState();
    expect(state.selected).toEqual([s.id]);
    expect(state.camera.ids).toEqual([s.id]);
    expect(structureAppearance(s.id, state)).toMatchObject({ visible: true, selected: true, opacity: 0.35 });
    if (s.homologId !== s.id) {
      expect(structureAppearance(s.homologId, state).visible).toBe(false);
    }
    state.setVisible(s.id, false);
    expect(structureAppearance(s.id, useBrainStore.getState()).visible).toBe(false);
    state.resetVisibility();
    state.resetMaterials();
    state.resetSelection();
    expect(structureAppearance(s.id, useBrainStore.getState())).toMatchObject({ visible: true, selected: false, opacity: 1 });
  });

  it('supports multi-selection, homolog comparison, cortical peel, dissection presets, disorders, tours and bookmarks', () => {
    const a = structures[0];
    const b = structures[1];
    brainViewer.selectStructure(a.id);
    brainViewer.selectStructure(b.id, true);
    expect(useBrainStore.getState().selected).toEqual([a.id, b.id]);
    brainViewer.selectStructure(a.id, true);
    expect(useBrainStore.getState().selected).toEqual([b.id]);

    useBrainStore.getState().compare(a.id);
    expect(useBrainStore.getState().selected).toEqual([a.id, a.homologId]);

    useBrainStore.getState().resetBrainView();
    useBrainStore.getState().setCorticalPeel(0.2);
    expect(structureAppearance('ctx-lh-fusiform', useBrainStore.getState()).opacity).toBeCloseTo(0.2, 5);
    expect(structureAppearance('sub-lh-thalamus', useBrainStore.getState()).opacity).toBe(1);

    for (const preset of dissectionPresets) {
      useBrainStore.getState().applyDissectionPreset(preset.id);
      expect(useBrainStore.getState().camera.revision).toBeGreaterThan(0);
    }

    useBrainStore.getState().exploreDisorder('visual-agnosia', 'amnesia');
    expect(useBrainStore.getState().activeDisorderId).toBe('visual-agnosia');
    expect(useBrainStore.getState().compareDisorderId).toBe('amnesia');
    expect(useBrainStore.getState().highlighted).toEqual(disorderById['visual-agnosia'].affectedStructureIds);
    expect(useBrainStore.getState().secondaryHighlighted).toEqual(disorderById['amnesia'].affectedStructureIds);

    useBrainStore.getState().startTour('tour-memory-papez', 1);
    expect(useBrainStore.getState().activeTour).toEqual({ tourId: 'tour-memory-papez', stepIndex: 1 });
    useBrainStore.getState().stopTour();
    expect(useBrainStore.getState().activeTour).toBeNull();

    useBrainStore.getState().sliceAtStructure('sub-lh-hippocampus', 'coronal');
    expect(useBrainStore.getState().slice.axis).toBe('coronal');
    useBrainStore.getState().addBookmark('Hippocampal coronal');
    expect(useBrainStore.getState().bookmarks).toHaveLength(1);
    const bmId = useBrainStore.getState().bookmarks[0].id;
    brainViewer.resetBrainView();
    useBrainStore.getState().applyBookmark(bmId);
    expect(useBrainStore.getState().slice.axis).toBe('coronal');
    useBrainStore.getState().removeBookmark(bmId);
    expect(useBrainStore.getState().bookmarks).toHaveLength(0);
  });

  it('reveals zero-opacity and hidden targets when selecting or isolating', () => {
    const s = structureById['sub-lh-hippocampus'];
    const state = useBrainStore.getState();
    state.setLayer(s.layerId, { visible: false, opacity: 0 });
    state.setStructureOpacity(s.id, 0);
    state.setVisible(s.id, false);
    state.selectStructure(s.id);
    expect(structureAppearance(s.id, useBrainStore.getState())).toMatchObject({ visible: true, opacity: 1 });
    state.setStructureOpacity(s.id, 0);
    state.isolateStructures([s.id]);
    expect(structureAppearance(s.id, useBrainStore.getState())).toMatchObject({ visible: true, opacity: 1 });
  });

  it('validates IDs and clamps material/slice values', () => {
    expect(() => brainViewer.selectStructure('fake')).toThrow();
    expect(() => brainViewer.highlightStructures(['fake'])).toThrow();
    expect(() => brainViewer.highlightNetwork('fake')).toThrow();
    brainViewer.setStructureOpacity(structures[0].id, 20);
    expect(useBrainStore.getState().opacity[structures[0].id]).toBe(1);
    useBrainStore.getState().setSlice({ position: 99 });
    expect(useBrainStore.getState().slice.position).toBe(2);
  });

  it('network overlays support both named networks and explicit structure arrays', () => {
    brainViewer.selectStructure(structures[0].id);
    brainViewer.highlightNetwork('visual-recognition');
    expect(useBrainStore.getState().highlighted).toEqual(networkById['visual-recognition'].structureIds);
    brainViewer.highlightNetwork(['sub-lh-thalamus', 'wm-lh-optic-radiation', 'ctx-lh-pericalcarine']);
    expect(useBrainStore.getState().highlighted).toEqual(['sub-lh-thalamus', 'wm-lh-optic-radiation', 'ctx-lh-pericalcarine']);
    brainViewer.resetBrainView();
    expect(useBrainStore.getState().highlighted).toEqual([]);
    expect(useBrainStore.getState().slice.axis).toBe('none');
  });
});

describe('real dual-GLB geometry & registered MNI305 volume', () => {
  it('loads and raycasts all 149 real cortical, subcortical, brainstem, cerebellar, ventricular and tract meshes', async () => {
    const parseGlb = async (path: string) => {
      const buffer = readFileSync(path);
      const data = new ArrayBuffer(buffer.byteLength);
      new Uint8Array(data).set(buffer);
      return new GLTFLoader().parseAsync(data, '');
    };
    const [cortexGltf, deepGltf] = await Promise.all([
      parseGlb('public/brain/cortex-dk.glb'),
      parseGlb('public/brain/subcortex-tracts.glb'),
    ]);
    const meshes: Mesh[] = [];
    for (const g of [cortexGltf, deepGltf]) {
      g.scene.traverse(obj => {
        if (obj instanceof Mesh) meshes.push(obj);
      });
      g.scene.updateMatrixWorld(true);
    }
    expect(meshes).toHaveLength(149);
    validateMeshIds(meshes.map(m => m.name));

    let triangles = 0;
    for (const mesh of meshes) {
      const geometry = mesh.geometry;
      const position = geometry.getAttribute('position');
      const index = geometry.index!;
      expect(index.count).toBeGreaterThan(3);
      triangles += index.count / 3;
      const a = new Vector3().fromBufferAttribute(position, index.getX(0));
      const b = new Vector3().fromBufferAttribute(position, index.getX(1));
      const c = new Vector3().fromBufferAttribute(position, index.getX(2));
      const center = a.clone().add(b).add(c).divideScalar(3);
      const normal = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
      const ray = new Raycaster(center.clone().addScaledVector(normal, 0.01), normal.clone().negate());
      expect(ray.intersectObject(mesh).length, mesh.name).toBeGreaterThan(0);

      const box = new Box3().setFromObject(mesh);
      const expected = boundsFor([mesh.name]);
      expect(box.min.distanceTo(expected.min), mesh.name).toBeLessThan(1e-3);
      expect(box.max.distanceTo(expected.max), mesh.name).toBeLessThan(1e-3);
    }
    expect(triangles).toBe(37467 + 57012);

    for (const axis of ['sagittal', 'coronal', 'axial'] as const) {
      const plane = slicePlane(axis, axis === 'sagittal' ? 0.25 : 0, false);
      expect(meshes.some(m => intersectsSlice(m.geometry, plane))).toBe(true);
      expect(meshes.some(m => intersectsSlice(m.geometry, slicePlane(axis, 10, false)))).toBe(false);
    }

    for (const m of meshes) {
      m.geometry.dispose();
      (Array.isArray(m.material) ? m.material : [m.material]).forEach(mat => mat.dispose());
    }
  });

  it('decodes the registered fsaverage T1 + aseg volume and extracts sagittal, coronal and axial slice textures', () => {
    const raw = readFileSync('public/brain/fsaverage-volume.bin');
    const ab = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength);
    const view = new DataView(ab);
    const magic = String.fromCharCode(view.getUint8(0), view.getUint8(1), view.getUint8(2), view.getUint8(3));
    expect(magic).toBe('FSV1');
    const vol: ReferenceVolume = {
      nx: view.getUint16(4, true),
      ny: view.getUint16(6, true),
      nz: view.getUint16(8, true),
      r0: view.getFloat32(10, true),
      a0: view.getFloat32(14, true),
      s0: view.getFloat32(18, true),
      stepMm: view.getFloat32(22, true),
      data: new Uint8Array(ab, 32),
    };
    expect([vol.nx, vol.ny, vol.nz]).toEqual([65, 79, 70]);
    expect(vol.data.byteLength).toBe(65 * 79 * 70 * 2);

    const thalSample = sampleVolumeAtWorld(vol, centroidFor('sub-lh-thalamus'));
    expect(thalSample?.tissueName).toBe('Thalamus');
    const ponsSample = sampleVolumeAtWorld(vol, centroidFor('bs-pons'));
    expect(ponsSample?.tissueName).toBe('Brainstem');

    for (const axis of ['sagittal', 'coronal', 'axial'] as const) {
      for (const mode of ['mri-t1', 'aseg-labels'] as const) {
        const slice = buildVolumeSliceTexture(vol, axis, 0, mode);
        expect(slice.widthWorld).toBeGreaterThan(2);
        expect(slice.heightWorld).toBeGreaterThan(2);
        slice.texture.dispose();
      }
    }
  });
});
