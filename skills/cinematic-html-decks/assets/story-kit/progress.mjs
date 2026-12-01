// Independent, dependency-free story math. No DOM, clock, renderer, or scheduler.
const finite = (value, label) => {
  if (!Number.isFinite(value)) throw new TypeError(`${label} must be finite`);
  return value;
};

export function clamp01(value) {
  return Math.min(1, Math.max(0, finite(value, 'progress')));
}

export function segmentProgress(progress, start, end) {
  finite(start, 'start');
  finite(end, 'end');
  if (start < 0 || end > 1 || end <= start) {
    throw new RangeError('segment must have 0 <= start < end <= 1');
  }
  return clamp01((finite(progress, 'progress') - start) / (end - start));
}

export function smoothstep(progress) {
  const p = clamp01(progress);
  return p * p * (3 - 2 * p);
}

// Contiguous, nonempty chapters cover [0, 1]. Exact boundaries belong to the
// incoming chapter; 1 belongs to the final chapter at local progress 1.
export function createStoryProgress(definitions) {
  if (!Array.isArray(definitions) || definitions.length === 0) {
    throw new TypeError('at least one chapter is required');
  }
  const ids = new Set();
  let previousEnd = 0;
  const chapters = definitions.map(({ id, start, end }) => {
    if (typeof id !== 'string' || !id.trim() || ids.has(id)) {
      throw new TypeError('chapter IDs must be nonempty and unique');
    }
    segmentProgress(start, start, end);
    if (start !== previousEnd) throw new RangeError('chapter ranges must be contiguous from 0');
    previousEnd = end;
    ids.add(id);
    return Object.freeze({ id, start, end });
  });
  if (previousEnd !== 1) throw new RangeError('the final chapter must end at 1');
  Object.freeze(chapters);
  return Object.freeze({
    chapters,
    at(progress) {
      const p = clamp01(progress);
      const index = p === 1 ? chapters.length - 1 : chapters.findIndex(chapter => p < chapter.end);
      const chapter = chapters[index];
      return { progress: p, chapterId: chapter.id, index, localProgress: segmentProgress(p, chapter.start, chapter.end) };
    },
    progressFor(chapterId, localProgress) {
      const chapter = chapters.find(candidate => candidate.id === chapterId);
      if (!chapter) throw new RangeError(`unknown chapter: ${chapterId}`);
      return chapter.start + (chapter.end - chapter.start) * clamp01(localProgress);
    },
  });
}

// Numeric representation state only. Entity IDs, selection, counts, and claims
// belong to the application model. Equal successive values create readable holds.
// Sampling is linear; apply smoothstep to a local beat once if easing is wanted.
export function createKeyframeTrack(definitions) {
  if (!Array.isArray(definitions) || definitions.length === 0) {
    throw new TypeError('at least one keyframe is required');
  }
  let keys;
  let previousAt = -Infinity;
  const frames = definitions.map(({ at, value }) => {
    finite(at, 'keyframe position');
    if (at < 0 || at > 1 || at <= previousAt) {
      throw new RangeError('keyframe positions must increase within [0, 1]');
    }
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      throw new TypeError('keyframe value must be a numeric record');
    }
    const currentKeys = Object.keys(value).sort();
    if (currentKeys.length === 0 || (keys && (keys.length !== currentKeys.length || keys.some((key, i) => key !== currentKeys[i])))) {
      throw new TypeError('keyframes must have the same nonempty numeric properties');
    }
    keys ??= currentKeys;
    const snapshot = {};
    for (const key of keys) snapshot[key] = finite(value[key], `keyframe ${key}`);
    previousAt = at;
    return { at, value: snapshot };
  });
  return progress => {
    const p = clamp01(progress);
    if (p <= frames[0].at) return { ...frames[0].value };
    const upper = frames.findIndex(frame => frame.at > p);
    if (upper === -1) return { ...frames.at(-1).value };
    const from = frames[upper - 1];
    const to = frames[upper];
    const t = (p - from.at) / (to.at - from.at);
    return Object.fromEntries(keys.map(key => [key, from.value[key] + (to.value[key] - from.value[key]) * t]));
  };
}
