export type Laterality = 'left' | 'right' | 'bilateral' | 'midline';
export type BrainLayerId = 'frontal' | 'parietal' | 'temporal' | 'occipital' | 'cingulate' | 'insula';
export interface SourceReference { id: string; title: string; url: string; note?: string }
export interface BrainStructure {
  id: string; name: string; commonName: string; aliases: string[]; parentId: string;
  side: Laterality; category: string; layerId: BrainLayerId; meshIds: string[];
  summary: string; location: string; functions: string[]; sensory: string; motor: string;
  cognitive: string; connections: string; topics: string[]; neighborIds: string[]; sourceIds: string[];
  homologId: string; bounds: number[][];
}
export interface BrainNetwork {
  id: string; name: string; kind: 'anatomical' | 'functional' | 'educational';
  structureIds: string[]; explanation: string; limitations: string; sourceIds: string[];
}
export interface EducationalCase { title: string; description: string; illustrative: true }
export interface BrainDisorder {
  id: string; name: string; category: string; overview: string;
  subtypes?: BrainDisorder[]; definition?: string; normalFunction?: string;
  symptoms: { description: string; qualifiers?: string[] }[];
  affectedStructureIds: string[]; affectedNetworkIds: string[];
  sensoryPathways?: string[]; associationAreas?: string[];
  mechanisms?: string[]; educationalExamples?: EducationalCase[];
  recognitionVsSensation?: string; references: SourceReference[]; limitations: string[];
}
export type SliceAxis = 'none' | 'sagittal' | 'coronal' | 'axial';
export type BrainView = 'free' | 'superior' | 'inferior' | 'anterior' | 'posterior' | 'left' | 'right' | 'medial' | 'coronal' | 'axial';
export interface BrainViewerAPI {
  selectStructure(id: string, additive?: boolean): void;
  highlightStructures(ids: string[]): void;
  isolateStructures(ids: string[]): void;
  setStructureOpacity(id: string, opacity: number): void;
  focusStructure(id: string): void;
  highlightNetwork(id: string): void;
  resetBrainView(): void;
}
