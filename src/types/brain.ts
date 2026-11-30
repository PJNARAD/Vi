export type Laterality = 'left' | 'right' | 'bilateral' | 'midline';
export type AnatomicalSystemId = 'cortex' | 'subcortex' | 'brainstem' | 'cerebellum' | 'ventricles' | 'pathways';
export type BrainLayerId =
  | 'frontal'
  | 'parietal'
  | 'temporal'
  | 'occipital'
  | 'cingulate'
  | 'insula'
  | 'subcortex'
  | 'brainstem'
  | 'cerebellum'
  | 'ventricles'
  | 'pathways';

export type ExplanationLevel = 'beginner' | 'intermediate' | 'advanced';
export type RelationshipKind = 'anatomical' | 'functional' | 'correlated' | 'educational';
export type SliceAxis = 'none' | 'sagittal' | 'coronal' | 'axial';
export type SliceMode = 'cutaway' | 'mri-t1' | 'aseg-labels';
export type BrainView = 'free' | 'superior' | 'inferior' | 'anterior' | 'posterior' | 'left' | 'right' | 'medial' | 'coronal' | 'axial';

export interface SourceReference {
  id: string;
  title: string;
  url: string;
  note?: string;
}

export interface StructureExplanationLevels {
  beginner: string;
  intermediate: string;
  advanced: string;
}

export interface BrainStructure {
  id: string;
  name: string;
  commonName: string;
  aliases: string[];
  parentId: string;
  side: Laterality;
  systemId: AnatomicalSystemId;
  category: string;
  layerId: BrainLayerId;
  meshIds: string[];
  summary: string;
  location: string;
  functions: string[];
  sensory: string;
  motor: string;
  cognitive: string;
  connections: string;
  levels: StructureExplanationLevels;
  examples: string[];
  atlasNote: string;
  topics: string[];
  neighborIds: string[];
  sourceIds: string[];
  homologId: string;
  bounds: number[][];
  centerline?: number[][];
}

export interface CorticalRegionPreset {
  id: string;
  name: string;
  category: 'functional-approximation' | 'lobar-territory';
  description: string;
  caveat: string;
  structureIds: string[];
}

export interface UnavailableStructure {
  id: string;
  name: string;
  aliases: string[];
  system: string;
  reason: string;
  nearestStructureIds: string[];
}

export interface NetworkNode {
  id: string;
  label: string;
  role: string;
  structureIds: string[];
}

export interface NetworkEdge {
  from: string;
  to: string;
  kind: RelationshipKind;
  label: string;
  tractIds?: string[];
  bidirectional?: boolean;
}

export interface BrainNetwork {
  id: string;
  name: string;
  domain: string;
  kind: RelationshipKind;
  structureIds: string[];
  pathwayIds?: string[];
  nodes?: NetworkNode[];
  edges?: NetworkEdge[];
  explanation: string;
  flowSummary?: string;
  limitations: string;
  sourceIds: string[];
}

export interface EducationalCase {
  title: string;
  description: string;
  illustrative: true;
}

export interface DisorderStructureContribution {
  structureId: string;
  role: string;
  evidenceLevel: 'established' | 'network-level' | 'educational-approximation';
}

export interface BrainDisorder {
  id: string;
  name: string;
  category: string;
  overview: string;
  subtypes?: BrainDisorder[];
  definition?: string;
  normalFunction?: string;
  cognitiveFunctions?: string[];
  symptoms: { description: string; qualifiers?: string[] }[];
  affectedStructureIds: string[];
  affectedNetworkIds: string[];
  structureContributions?: DisorderStructureContribution[];
  sensoryPathways?: string[];
  associationAreas?: string[];
  mechanisms?: string[];
  educationalExamples?: EducationalCase[];
  recognitionVsSensation?: string;
  establishedVsSimplified?: { established: string; simplified: string };
  references: SourceReference[];
  limitations: string[];
}

export interface DissectionPreset {
  id: string;
  name: string;
  badge: string;
  description: string;
  view?: BrainView;
  corticalOpacity?: number;
  visibleSystems?: AnatomicalSystemId[];
  isolatedIds?: string[];
  highlightedIds?: string[];
  slice?: { axis: SliceAxis; position: number; flipped: boolean; mode?: SliceMode };
}

export interface GuidedTourStep {
  title: string;
  narration: string;
  scientificNote: string;
  view?: BrainView;
  focusIds?: string[];
  selectedIds?: string[];
  highlightedIds?: string[];
  networkId?: string | null;
  corticalOpacity?: number;
  showPathways?: boolean;
  slice?: { axis: SliceAxis; position: number; flipped: boolean; mode?: SliceMode };
}

export interface GuidedBrainTour {
  id: string;
  title: string;
  subtitle: string;
  durationLabel: string;
  steps: GuidedTourStep[];
}

export interface ExplorationBookmark {
  id: string;
  label: string;
  selected: string[];
  highlighted: string[];
  networkId: string | null;
  isolated: string[] | null;
  view: BrainView;
  slice: { axis: SliceAxis; position: number; flipped: boolean; mode: SliceMode };
  layerOpacity: Partial<Record<BrainLayerId, number>>;
  layerHidden: Partial<Record<BrainLayerId, boolean>>;
}

export interface BrainViewerAPI {
  selectStructure(id: string, additive?: boolean): void;
  highlightStructures(ids: string[]): void;
  isolateStructures(ids: string[]): void;
  setStructureOpacity(id: string, opacity: number): void;
  focusStructure(id: string): void;
  highlightNetwork(networkIdOrStructureIds: string | string[]): void;
  resetBrainView(): void;
}
