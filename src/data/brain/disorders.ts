import type { BrainDisorder } from '../../types/brain';
import { structureById } from './structures';
import { networkById } from './networks';

/** No clinical content is shipped. A future editor must provide evidence and localization
 * qualifiers for each subtype instead of inheriting a single fixed lesion from agnosia. */
export const disorders: BrainDisorder[] = [];
export const agnosiaContentRequirements = {
  subtypeIds: ['visual', 'auditory', 'tactile', 'apperceptive-visual', 'associative-visual', 'prosopagnosia'],
  requiredSections: ['definition', 'normalFunction', 'sensoryPathways', 'associationAreas', 'symptoms', 'recognitionVsSensation', 'references', 'limitations'],
  editorialNote: 'Distinguish elementary sensation from recognition. Record subtype-specific and side-specific evidence; do not assume one lesion site. Do not label whole anatomical parcels as exact functional ROIs.',
} as const;

/** Run at ingestion, including nested subtype records; never silently accept missing anatomy. */
export function validateDisorder(record: BrainDisorder): string[] {
  return [
    ...record.affectedStructureIds.filter(id => !structureById[id]).map(id => `Unknown structure: ${id}`),
    ...record.affectedNetworkIds.filter(id => !networkById[id]).map(id => `Unknown network: ${id}`),
    ...(!record.references.length ? ['At least one scientific reference is required'] : []),
    ...(!record.limitations.length ? ['Localization limitations are required'] : []),
    ...(record.subtypes ?? []).flatMap(validateDisorder),
  ];
}
