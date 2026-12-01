import test from 'node:test';
import assert from 'node:assert/strict';
import { clamp01, segmentProgress, smoothstep, createStoryProgress, createKeyframeTrack } from './progress.mjs';
import { sampleStory, story } from './example.mjs';

const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} != ${expected}`);

test('chapter boundaries have one owner and the final endpoint settles', () => {
  assert.equal(story.at(0).chapterId, 'collection');
  assert.equal(story.at(0.3).chapterId, 'comparison');
  assert.equal(story.at(0.3).localProgress, 0);
  assert.equal(story.at(0.7).chapterId, 'organized');
  assert.equal(story.at(1).chapterId, 'organized');
  assert.equal(story.at(1).localProgress, 1);
  assert.equal(story.at(-1).progress, 0);
  assert.equal(story.at(2).progress, 1);
});

test('chapter/local position round-trips for resize restoration', () => {
  for (let n = 0; n <= 100; n++) {
    const p = n / 100;
    const state = story.at(p);
    close(story.progressFor(state.chapterId, state.localProgress), p);
  }
  assert.throws(() => story.progressFor('missing', 0), RangeError);
});

test('invalid, overlapping, or gapped chapter ranges fail before rendering', () => {
  for (const definitions of [
    [],
    [{ id: 'a', start: 0.1, end: 1 }],
    [{ id: 'a', start: 0, end: 0.5 }],
    [{ id: 'a', start: 0, end: 0.5 }, { id: 'b', start: 0.4, end: 1 }],
    [{ id: 'a', start: 0, end: 0.5 }, { id: 'b', start: 0.6, end: 1 }],
    [{ id: 'a', start: 0, end: 0.5 }, { id: 'a', start: 0.5, end: 1 }],
    [{ id: 'a', start: 0, end: Infinity }],
  ]) assert.throws(() => createStoryProgress(definitions));
});

test('segment easing clamps at rest and rejects nonfinite inputs', () => {
  assert.equal(segmentProgress(0, 0.2, 0.8), 0);
  assert.equal(segmentProgress(1, 0.2, 0.8), 1);
  close(segmentProgress(0.5, 0.2, 0.8), 0.5);
  assert.equal(smoothstep(0), 0);
  assert.equal(smoothstep(0.5), 0.5);
  assert.equal(smoothstep(1), 1);
  for (const p of [NaN, Infinity, -Infinity]) {
    assert.throws(() => clamp01(p), TypeError);
    assert.throws(() => story.at(p), TypeError);
  }
  assert.throws(() => segmentProgress(0.5, 0.5, 0.5), RangeError);
});

test('tracks interpolate poses, preserve holds, and return independent snapshots', () => {
  const frames = [
    { at: 0.2, value: { x: 10, y: 20 } },
    { at: 0.4, value: { x: 10, y: 20 } },
    { at: 0.8, value: { x: 50, y: 100 } },
  ];
  const track = createKeyframeTrack(frames);
  frames[0].value.x = 999;
  assert.deepEqual(track(0), { x: 10, y: 20 });
  assert.deepEqual(track(0.3), { x: 10, y: 20 });
  close(track(0.6).x, 30);
  close(track(0.6).y, 60);
  assert.deepEqual(track(1), { x: 50, y: 100 });
  const result = track(0.6);
  result.x = 999;
  close(track(0.6).x, 30);
});

test('tracks reject ambiguous times and changing property schemas', () => {
  for (const frames of [
    [{ at: 0, value: { x: 1 } }, { at: 0, value: { x: 2 } }],
    [{ at: 0, value: { x: 1 } }, { at: 1, value: { y: 2 } }],
    [{ at: 0, value: {} }],
    [{ at: 0, value: { x: NaN } }],
    [{ at: 2, value: { x: 1 } }],
  ]) assert.throws(() => createKeyframeTrack(frames));
});

test('forward, backward, and repeated seeks preserve entity identity and story state', () => {
  const expected = sampleStory(0.5);
  const final = sampleStory(1);
  assert.equal(final.selectedEntityId, 'item-b');
  assert.equal(final.representation.role, 'organized-member');
  assert.deepEqual(sampleStory(0.5), expected);
  assert.equal(sampleStory(0.5).selectedEntityId, null);
  for (const p of [0, 0.3, 0.6, 0.7, 1, 0.1, 0.8, 0]) {
    const state = sampleStory(p);
    assert.equal(state.representation.entityId, 'item-b');
    assert.deepEqual(state.entities.map(entity => entity.id), ['item-a', 'item-b']);
  }
});

test('caller edits do not alter compiled chapter ranges', () => {
  const definitions = [{ id: 'only', start: 0, end: 1 }];
  const timeline = createStoryProgress(definitions);
  definitions[0].id = 'changed';
  definitions[0].end = 0.2;
  assert.equal(timeline.at(0.9).chapterId, 'only');
  close(timeline.at(0.9).localProgress, 0.9);
  assert.ok(Object.isFrozen(timeline.chapters[0]));
});
