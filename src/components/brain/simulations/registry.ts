import type { ComponentType } from 'react';
import type { SimulationKind } from '../../../data/brain/simulations';
import type { SimProps } from './shared';
import { ActionSim } from './ActionSim';
import { FaceRecognitionSim } from './FaceRecognitionSim';
import { LanguageSim } from './LanguageSim';
import { MemorySim } from './MemorySim';
import { ObjectRecognitionSim } from './ObjectRecognitionSim';
import { SoundRecognitionSim } from './SoundRecognitionSim';
import { SpatialAttentionSim } from './SpatialAttentionSim';
import { TactileRecognitionSim } from './TactileRecognitionSim';

/**
 * Simulation registry: maps a declarative `SimulationKind` (from the disorder
 * data model) to its rendering component. Adding a new kind = one entry here.
 */
export const simulationRegistry: Record<SimulationKind, ComponentType<SimProps>> = {
  'face-recognition': FaceRecognitionSim,
  'object-recognition': ObjectRecognitionSim,
  'sound-recognition': SoundRecognitionSim,
  'tactile-recognition': TactileRecognitionSim,
  language: LanguageSim,
  memory: MemorySim,
  'spatial-attention': SpatialAttentionSim,
  'action-planning': ActionSim,
};

export function simulationComponent(kind: SimulationKind): ComponentType<SimProps> {
  const component = simulationRegistry[kind];
  if (!component) throw new Error(`No simulation registered for kind: ${kind}`);
  return component;
}

export type { SimProps } from './shared';
