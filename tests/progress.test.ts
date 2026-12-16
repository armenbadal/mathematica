// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { LocalStorageAdapter, STORAGE_KEY } from '../src/storage/StorageAdapter';
import { createEmptyLessonProgress, type ProgressState } from '../src/types/schema';

function legacyProgress(): ProgressState {
  return {
    version: 2,
    updatedAt: '2026-11-01T10:00:00.000Z',
    lessons: {
      'natural-numbers-01-place-value': {
        ...createEmptyLessonProgress(),
        stars: 11,
        solved: 6,
        attempts: 8,
        correct: 7,
        bestTestScore: 75,
        lastVisited: '2026-11-01T09:59:00.000Z',
      },
    },
  };
}

describe('progress compatibility', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('keeps the existing grade-5 progress under the same storage key', async () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(legacyProgress()));
    const adapter = new LocalStorageAdapter();

    const loaded = await adapter.load();
    expect(loaded?.lessons['natural-numbers-01-place-value']?.stars).toBe(11);
    expect(loaded?.lessons['natural-numbers-01-place-value']?.bestTestScore).toBe(75);
    expect(window.localStorage.getItem(STORAGE_KEY)).not.toBeNull();
  });

  it('stores progress for lessons from different grades in one shared state', async () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(legacyProgress()));
    const adapter = new LocalStorageAdapter();
    const loaded = (await adapter.load())!;

    loaded.lessons['lesson-grade-4'] = {
      ...createEmptyLessonProgress(),
      stars: 3,
      solved: 1,
    };
    loaded.updatedAt = '2026-12-14T00:00:00.000Z';
    await adapter.save(loaded);

    const raw = JSON.parse(window.localStorage.getItem(STORAGE_KEY)!) as ProgressState;
    expect(raw.lessons['natural-numbers-01-place-value']?.stars).toBe(11);
    expect(raw.lessons['lesson-grade-4']?.stars).toBe(3);
  });

  it('does not mix progress between lesson ids', async () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(legacyProgress()));
    const adapter = new LocalStorageAdapter();
    const loaded = (await adapter.load())!;

    expect(loaded.lessons['lesson-grade-6']).toBeUndefined();
    expect(loaded.lessons['natural-numbers-01-place-value']?.stars).toBe(11);
  });
});
