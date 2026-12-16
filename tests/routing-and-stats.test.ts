import { describe, expect, it } from 'vitest';
import { buildLibrary } from '../src/data/library';
import { gradePath, lessonPath, parseRoute, resolveGrade } from '../src/routing';
import { computeGradeStats } from '../src/ui/hubStats';
import { createEmptyLessonProgress, type ProgressState } from '../src/types/schema';
import { file, gradeRaw, lessonRaw, moduleRaw } from './fixtures';

const grades = [
  {
    id: 'grade-4',
    number: 4,
    order: 1,
    title: '4-րդ դասարան',
    description: '',
  },
  {
    id: 'grade-5',
    number: 5,
    order: 2,
    title: '5-րդ դասարան',
    description: '',
  },
  {
    id: 'grade-6',
    number: 6,
    order: 3,
    title: '6-րդ դասարան',
    description: '',
  },
];

describe('routing', () => {
  it('parses lesson, module and grade hashes', () => {
    expect(parseRoute('#/lesson/fractions-01-fraction-basics')).toEqual({
      view: 'lesson',
      id: 'fractions-01-fraction-basics',
    });
    expect(parseRoute('#/module/fractions')).toEqual({ view: 'module', id: 'fractions' });
    expect(parseRoute('#/grade/4')).toEqual({ view: 'grade', gradeNumber: '4' });
  });

  it('treats the legacy hub and unknown hashes as hub routes', () => {
    expect(parseRoute('')).toEqual({ view: 'hub' });
    expect(parseRoute('#/')).toEqual({ view: 'hub' });
    expect(parseRoute('#/grade/')).toEqual({ view: 'hub' });
    expect(parseRoute('#/unknown')).toEqual({ view: 'hub' });
  });

  it('builds canonical grade and lesson hashes', () => {
    expect(gradePath({ number: 4 })).toBe('#/grade/4');
    expect(lessonPath('lesson-a')).toBe('#/lesson/lesson-a');
  });

  it('resolves grades by number with a grade-5 fallback', () => {
    expect(resolveGrade(grades, '4')?.id).toBe('grade-4');
    expect(resolveGrade(grades, '6')?.id).toBe('grade-6');
    expect(resolveGrade(grades, '99')?.id).toBe('grade-5');
    expect(resolveGrade(grades)?.id).toBe('grade-5');
    expect(resolveGrade([grades[0]!, grades[2]!])?.id).toBe('grade-4');
  });
});

function progressFor(entries: Record<string, Partial<ReturnType<typeof createEmptyLessonProgress>>>): ProgressState {
  const lessons: ProgressState['lessons'] = {};
  for (const [id, overrides] of Object.entries(entries)) {
    lessons[id] = { ...createEmptyLessonProgress(), ...overrides };
  }
  return { version: 2, updatedAt: '2026-12-14T00:00:00.000Z', lessons };
}

function twoGradeLibrary() {
  return buildLibrary({
    grades: [
      file('grades/g4.json', gradeRaw({ id: 'grade-4', number: 4, order: 1 })),
      file('grades/g5.json', gradeRaw({ id: 'grade-5', number: 5, order: 2 })),
    ],
    modules: [
      file('modules/grade-4/m4.json', moduleRaw({ id: 'module-4', gradeId: 'grade-4' })),
      file('modules/grade-5/m5.json', moduleRaw({ id: 'module-5', gradeId: 'grade-5' })),
    ],
    lessons: [
      file(
        'lessons/grade-4/l4.json',
        lessonRaw({ id: 'lesson-4', moduleId: 'module-4', order: 1 }),
      ),
      file(
        'lessons/grade-5/l5.json',
        lessonRaw({ id: 'lesson-5', moduleId: 'module-5', order: 1 }),
      ),
    ],
  });
}

describe('grade statistics isolation', () => {
  it('counts only lessons that belong to the selected grade', () => {
    const library = twoGradeLibrary();
    const progress = progressFor({
      'lesson-4': { stars: 7, solved: 3, attempts: 4, correct: 3, bestTestScore: 80 },
      'lesson-5': { stars: 20, solved: 10, attempts: 12, correct: 9, bestTestScore: 50 },
    });

    const grade4 = computeGradeStats(library, 'grade-4', progress);
    const grade5 = computeGradeStats(library, 'grade-5', progress);

    expect(grade4.lessons.map((lesson) => lesson.id)).toEqual(['lesson-4']);
    expect(grade4.totalStars).toBe(7);
    expect(grade4.totalSolved).toBe(3);
    expect(grade4.completedTests).toBe(1);
    expect(grade4.accuracy).toBe(75);
    expect(grade4.maxStars).toBe(30);

    expect(grade5.lessons.map((lesson) => lesson.id)).toEqual(['lesson-5']);
    expect(grade5.totalStars).toBe(20);
    expect(grade5.accuracy).toBe(75);
  });

  it('returns zeroed statistics for a grade without lessons', () => {
    const library = twoGradeLibrary();
    const stats = computeGradeStats(library, 'grade-6', progressFor({}));
    expect(stats.lessons).toEqual([]);
    expect(stats.totalStars).toBe(0);
    expect(stats.accuracy).toBe(0);
    expect(stats.maxStars).toBe(0);
  });
});
