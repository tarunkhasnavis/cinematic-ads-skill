import { createStoryProgress, createKeyframeTrack } from './progress.mjs';

// Neutral illustrative objects. A renderer may change their representation,
// but keeps these entity IDs and facts. No product or transaction claim is made.
export const entities = Object.freeze([
  Object.freeze({ id: 'item-a', label: 'Object A' }),
  Object.freeze({ id: 'item-b', label: 'Object B' }),
]);

export const story = createStoryProgress([
  { id: 'collection', start: 0, end: 0.3 },
  { id: 'comparison', start: 0.3, end: 0.7 },
  { id: 'organized', start: 0.7, end: 1 },
]);

// Normalized stage anchors; repeated poses create a hold on either side of
// each handoff. Source and destination renderers must share this geometry.
const itemB = createKeyframeTrack([
  { at: 0, value: { x: 0.7, y: 0.6, scale: 1 } },
  { at: 0.2, value: { x: 0.7, y: 0.6, scale: 1 } },
  { at: 0.4, value: { x: 0.7, y: 0.35, scale: 0.8 } },
  { at: 0.6, value: { x: 0.7, y: 0.35, scale: 0.8 } },
  { at: 0.8, value: { x: 0.5, y: 0.6, scale: 1.1 } },
  { at: 1, value: { x: 0.5, y: 0.6, scale: 1.1 } },
]);

export function sampleStory(progress) {
  const location = story.at(progress);
  return {
    ...location,
    entities,
    // This staged example selects Object B at a named story beat. Pose alone
    // never changes selection. At any seek position the state is reconstructed.
    selectedEntityId: location.progress >= 0.6 ? 'item-b' : null,
    representation: {
      entityId: 'item-b',
      role: ['collection-tile', 'comparison-column', 'organized-member'][location.index],
      pose: itemB(location.progress),
    },
  };
}
