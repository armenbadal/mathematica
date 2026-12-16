import type { RawLibraryFile } from '../src/data/library';
import realLesson from '../src/data/lessons/grade-5/natural-numbers-01-place-value.json';

export function gradeRaw(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: 'grade-4',
    number: 4,
    order: 1,
    title: '4-րդ դասարան',
    description: 'Չորրորդ դասարանի փորձնական նկարագրություն։',
    ...overrides,
  };
}

export function moduleRaw(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: 'module-a',
    gradeId: 'grade-4',
    order: 1,
    title: 'Փորձնական թեմա',
    shortTitle: 'Փորձնական',
    description: 'Փորձնական նկարագրություն։',
    longDescription: 'Ավելի երկար փորձնական նկարագրություն։',
    status: 'coming-soon',
    accent: '#2f5fa8',
    accentSoft: '#e7edf7',
    ...overrides,
  };
}

export function lessonRaw(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    ...realLesson,
    id: 'lesson-a',
    moduleId: 'module-a',
    order: 1,
    ...overrides,
  };
}

export function file(path: string, raw: unknown): RawLibraryFile {
  return { path, raw };
}
