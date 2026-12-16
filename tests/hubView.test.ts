// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { buildLibrary } from '../src/data/library';
import { renderHubView } from '../src/ui/HubView';
import { createEmptyLessonProgress, type ProgressState } from '../src/types/schema';
import { file, gradeRaw, lessonRaw, moduleRaw } from './fixtures';

function makeLibrary() {
  return buildLibrary({
    grades: [
      file('grades/g4.json', gradeRaw({ id: 'grade-4', number: 4, order: 1 })),
      file('grades/g5.json', gradeRaw({ id: 'grade-5', number: 5, order: 2 })),
    ],
    modules: [
      file(
        'modules/grade-4/m4.json',
        moduleRaw({
          id: 'module-4',
          gradeId: 'grade-4',
          title: 'Թեմա չորրորդի համար',
          shortTitle: 'Չորրորդի թեմա',
        }),
      ),
      file(
        'modules/grade-5/m5.json',
        moduleRaw({
          id: 'module-5',
          gradeId: 'grade-5',
          title: 'Թեմա հինգերորդի համար',
          shortTitle: 'Հինգերորդի թեմա',
        }),
      ),
    ],
    lessons: [
      file(
        'lessons/grade-4/l4.json',
        lessonRaw({ id: 'lesson-4', moduleId: 'module-4', title: 'Դաս չորրորդի համար' }),
      ),
      file(
        'lessons/grade-5/l5.json',
        lessonRaw({ id: 'lesson-5', moduleId: 'module-5', title: 'Դաս հինգերորդի համար' }),
      ),
    ],
  });
}

function progressWith(stars: number): ProgressState {
  return {
    version: 2,
    updatedAt: '2026-12-14T00:00:00.000Z',
    lessons: {
      'lesson-5': { ...createEmptyLessonProgress(), stars, solved: 4, bestTestScore: 90 },
    },
  };
}

describe('grade-aware hub view', () => {
  it('renders the selected grade title, modules and stats only', () => {
    const library = makeLibrary();
    const root = document.createElement('div');
    const onSelectGrade = vi.fn();

    renderHubView(root, {
      library,
      progress: progressWith(12),
      grade: library.grades[0]!,
      grades: library.grades,
      onSelectGrade,
      onOpenLesson: vi.fn(),
    });

    expect(root.querySelector('.hero-title')?.textContent).toBe('Մաթեմատիկա');
    expect(root.querySelector('.eyebrow')?.textContent).toBe('4-րդ դասարան');

    const gradeButtons = [...root.querySelectorAll<HTMLButtonElement>('.hero-grade-button')];
    expect(gradeButtons.map((button) => button.textContent)).toEqual(['4', '5']);
    expect(gradeButtons.map((button) => button.getAttribute('aria-pressed'))).toEqual([
      'true',
      'false',
    ]);
    expect(root.querySelector('.hero-grade-button.is-active')?.textContent).toBe('4');

    const moduleTitles = [...root.querySelectorAll('.module-title')].map(
      (node) => node.textContent,
    );
    expect(moduleTitles).toEqual(['Չորրորդի թեմա']);

    const lessonTitles = [...root.querySelectorAll('.lesson-title')].map(
      (node) => node.textContent,
    );
    expect(lessonTitles).toEqual(['Դաս չորրորդի համար']);

    const starValue = root.querySelector('.stat-stars .stat-value')?.textContent;
    expect(starValue).toBe('0');

    gradeButtons[1]?.click();
    expect(onSelectGrade).toHaveBeenCalledWith('grade-5');
  });

  it('shows grade-5 content and progress when grade-5 is selected', () => {
    const library = makeLibrary();
    const root = document.createElement('div');

    renderHubView(root, {
      library,
      progress: progressWith(12),
      grade: library.grades[1]!,
      grades: library.grades,
      onSelectGrade: vi.fn(),
      onOpenLesson: vi.fn(),
    });

    expect(root.querySelector('.hero-grade-button.is-active')?.textContent).toBe('5');
    expect(
      [...root.querySelectorAll('.module-title')].map((node) => node.textContent),
    ).toEqual(['Հինգերորդի թեմա']);
    expect(root.querySelector('.stat-stars .stat-value')?.textContent).toBe('12');
    expect(root.querySelector('.stat-tests .stat-value')?.textContent).toBe('1 / 1');
  });

  it('shows a friendly empty state for a grade without content', () => {
    const library = makeLibrary();
    const root = document.createElement('div');
    const grade6 = {
      id: 'grade-6',
      number: 6,
      order: 3,
      title: '6-րդ դասարան',
      description: '',
    };

    renderHubView(root, {
      library,
      progress: progressWith(0),
      grade: grade6,
      grades: [...library.grades, grade6],
      onSelectGrade: vi.fn(),
      onOpenLesson: vi.fn(),
    });

    expect(root.querySelector('.modules-empty')?.textContent).toContain('շուտով');
    expect(root.querySelector('.lessons-empty')?.textContent).toContain('շուտով');
  });
});
