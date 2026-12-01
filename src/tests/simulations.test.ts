import { describe, expect, it } from 'vitest';
import { disorderById, disorders } from '../data/brain/disorders';
import {
  simulationByDisorderId,
  simulationDisclaimer,
  simulationForDisorderId,
  simulations,
} from '../data/brain/simulations';
import { simulationRegistry } from '../components/brain/simulations/registry';
import { structureById } from '../data/brain/structures';
import { networkById } from '../data/brain/networks';

const REQUIRED_DISORDERS = [
  'visual-agnosia',
  'prosopagnosia',
  'auditory-agnosia',
  'tactile-agnosia',
  'aphasia',
  'amnesia',
  'hemispatial-neglect',
  'apraxia',
];

describe('perception-simulation data model', () => {
  it('covers every disorder in the syndrome explorer with a registered simulation', () => {
    expect(disorders.length).toBeGreaterThanOrEqual(REQUIRED_DISORDERS.length);
    for (const id of REQUIRED_DISORDERS) {
      expect(disorderById[id], id).toBeDefined();
      const sim = simulationForDisorderId(id);
      expect(sim, id).not.toBeNull();
      expect(sim!.disorderId, id).toBe(id);
      expect(simulationRegistry[sim!.kind], id).toBeTypeOf('function');
    }
    // every root disorder (not just the required list) is covered
    for (const d of disorders) {
      expect(simulationForDisorderId(d.id), d.id).not.toBeNull();
    }
  });

  it('maps agnosia subtypes to their parent simulation', () => {
    expect(simulationForDisorderId('apperceptive-visual')).toBe(simulationForDisorderId('visual-agnosia'));
    expect(simulationForDisorderId('associative-visual')).toBe(simulationForDisorderId('visual-agnosia'));
    expect(simulationByDisorderId['apperceptive-visual']).toBeDefined();
  });

  it('every simulation carries the complete seven-point educational guide', () => {
    expect(simulations.length).toBe(disorders.length);
    for (const sim of simulations) {
      expect(sim.id).toMatch(/^sim-/);
      expect(sim.title.length, sim.id).toBeGreaterThan(5);
      expect(sim.tagline.length, sim.id).toBeGreaterThan(10);
      // 1–7
      const g = sim.guide;
      for (const [key, value] of Object.entries(g)) {
        expect(typeof value, `${sim.id}.${key}`).toBe('string');
        expect(value.trim().length, `${sim.id}.${key}`).toBeGreaterThan(20);
      }
      expect(sim.modes.length, sim.id).toBeGreaterThanOrEqual(2);
      expect(sim.modes[0].id, sim.id).toBe('normal');
      for (const mode of sim.modes) {
        expect(mode.label.length, sim.id).toBeGreaterThan(2);
        expect(mode.description.length, sim.id).toBeGreaterThan(15);
      }
      expect(sim.processingSteps.length, sim.id).toBeGreaterThanOrEqual(4);
      expect(sim.processingSteps.some(s => s.affected), sim.id).toBe(true);
    }
  });

  it('uses honest, non-clinical disclaimer wording', () => {
    expect(simulationDisclaimer).toContain('Illustrative demonstration');
    expect(simulationDisclaimer).toContain('Experiences vary between individuals');
    expect(simulationDisclaimer).toContain('simplifies a complex neurological condition');
    expect(simulationDisclaimer).toContain('never a diagnostic tool');
  });

  it('keeps every referenced structure and network valid', () => {
    for (const d of disorders) {
      for (const id of d.affectedStructureIds) expect(structureById[id], `${d.id}:${id}`).toBeDefined();
      for (const id of d.affectedNetworkIds) expect(networkById[id], `${d.id}:${id}`).toBeDefined();
      expect(d.references.length, d.id).toBeGreaterThan(0);
      expect(d.limitations.length, d.id).toBeGreaterThan(0);
    }
  });

  it('uses distinct simulation kinds across conditions — no generic effect for every disorder', () => {
    const kinds = simulations.map(s => s.kind);
    // the seven mission conditions must use seven different demos
    const missionKinds = REQUIRED_DISORDERS.filter(id => id !== 'apraxia').map(id => simulationForDisorderId(id)!.kind);
    expect(new Set(missionKinds).size).toBe(missionKinds.length);
    expect(new Set(kinds).size).toBeGreaterThanOrEqual(7);
  });

  it('visual agnosia subtypes get their own modes for apperceptive vs associative demos', () => {
    const sim = simulationForDisorderId('visual-agnosia')!;
    const ids = sim.modes.map(m => m.id);
    expect(ids).toContain('apperceptive');
    expect(ids).toContain('associative');
  });

  it('registers one component per simulation kind', () => {
    const kinds = new Set(simulations.map(s => s.kind));
    for (const kind of kinds) {
      expect(simulationRegistry[kind], kind).toBeTypeOf('function');
    }
    expect(Object.keys(simulationRegistry).sort()).toEqual([...kinds].sort());
  });
});
