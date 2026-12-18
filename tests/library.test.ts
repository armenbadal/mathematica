import { describe, expect, it } from 'vitest';
import {
  buildLibrary,
  getGradeByLessonId,
  getGradeLessons,
  getGradeModules,
} from '../src/data/library';
import { loadLibrary } from '../src/data/loader';
import { file, gradeRaw, lessonRaw, moduleRaw } from './fixtures';

describe('real library data', () => {
  const library = loadLibrary();

  it('loads the three grades in order', () => {
    expect(library.grades.map((grade) => grade.id)).toEqual([
      'grade-4',
      'grade-5',
      'grade-6',
    ]);
    expect(library.grades.map((grade) => grade.number)).toEqual([4, 5, 6]);
  });

  it('keeps all existing grade-5 modules and lessons', () => {
    expect(getGradeModules(library, 'grade-5').map((module) => module.id)).toEqual([
      'natural-numbers',
      'operations',
      'part-whole-modeling',
      'fractions',
      'geometry',
      'measurement',
    ]);
    expect(getGradeLessons(library, 'grade-5')).toHaveLength(28);
    expect(library.issues).toEqual([]);
  });

  it('assigns every existing module to its grade', () => {
    for (const module of library.modules) {
      expect(['grade-4', 'grade-5']).toContain(module.gradeId);
    }
  });

  it('activates the grade-4 theme when it gets a lesson', () => {
    const modules = getGradeModules(library, 'grade-4');
    const lessons = getGradeLessons(library, 'grade-4');
    expect(modules.map((module) => module.id)).toEqual(['g4-multi-digit-numbers']);
    expect(modules[0]?.status).toBe('available');
    expect(lessons.map((lesson) => lesson.id)).toEqual([
      'g4-multi-digit-numbers-01-place-value',
      'g4-multi-digit-numbers-02-expanded-form',
      'g4-column-addition-01',
      'g4-column-subtraction-01',
      'g4-column-multiplication-01',
      'g4-long-division-01',
      'g4-inverse-check-01',
      'g4-order-of-operations-01',
    ]);
    const additionLesson = lessons.find((l) => l.id === 'g4-column-addition-01');
    const subtractionLesson = lessons.find((l) => l.id === 'g4-column-subtraction-01');
    const additionDiagram = additionLesson?.theory[0]?.diagrams?.[0];
    expect(additionDiagram?.type).toBe('arithmetic-grid');
    if (additionDiagram?.type === 'arithmetic-grid') {
      expect(additionDiagram.gridLabels).toEqual(['Գումարում']);
      expect(additionDiagram.grids).toHaveLength(1);
    }
    const subtractionDiagram = subtractionLesson?.theory[0]?.diagrams?.[0];
    expect(subtractionDiagram?.type).toBe('arithmetic-grid');
    if (subtractionDiagram?.type === 'arithmetic-grid') {
      expect(subtractionDiagram.gridLabels).toEqual(['Հանում']);
      expect(subtractionDiagram.grids).toHaveLength(1);
    }
    expect(getGradeByLessonId(library, 'g4-multi-digit-numbers-01-place-value')?.id).toBe(
      'grade-4',
    );
    expect(getGradeByLessonId(library, 'g4-multi-digit-numbers-02-expanded-form')?.id).toBe(
      'grade-4',
    );
    expect(getGradeByLessonId(library, 'g4-column-addition-01')?.id).toBe('grade-4');
    expect(getGradeByLessonId(library, 'g4-column-subtraction-01')?.id).toBe('grade-4');
    expect(getGradeByLessonId(library, 'g4-column-multiplication-01')?.id).toBe('grade-4');
    expect(getGradeByLessonId(library, 'g4-long-division-01')?.id).toBe('grade-4');
    expect(getGradeByLessonId(library, 'g4-inverse-check-01')?.id).toBe('grade-4');
    expect(getGradeByLessonId(library, 'g4-order-of-operations-01')?.id).toBe('grade-4');
  });

  it('uses a MathGrid long-division diagram with quotient-zero steps', () => {
    const lesson = getGradeLessons(library, 'grade-4').find(
      (item) => item.id === 'g4-long-division-01',
    );
    const section = lesson?.theory.find((item) => item.id === 'long-division');
    const diagram = section?.diagrams?.[0];

    expect(section?.diagrams?.map((item) => item.type)).toEqual(['arithmetic-grid']);
    if (diagram?.type === 'arithmetic-grid') {
      expect(diagram.gridLabels).toEqual(['26 350 : 25 = 1 054']);
      expect(diagram.grids[0]?.rows).toEqual([
        '            ',
        '  2635025   ',
        ' -25   1054 ',
        '   135      ',
        '  -125      ',
        '    100     ',
        '   -100     ',
        '      0     ',
        '            ',
      ]);
      expect(diagram.grids[0]?.verticalRuleSegments).toEqual([
        { column: 7, startRow: 2, endRow: 3 },
      ]);
      expect(diagram.grids[0]?.horizontalRuleSegments).toEqual([
        { row: 2, startColumn: 8, endColumn: 11 },
        { row: 3, startColumn: 3, endColumn: 4 },
        { row: 5, startColumn: 4, endColumn: 6 },
        { row: 7, startColumn: 5, endColumn: 7 },
      ]);
    }
    expect(section?.workedExample?.title).toBe('26 350 : 25 բաժանումը անկյունով');
  });

  it('leaves grades without content empty but available', () => {
    expect(getGradeModules(library, 'grade-6')).toEqual([]);
    expect(getGradeLessons(library, 'grade-6')).toEqual([]);
  });

  it('embeds an interactive experiment in theory for every lesson', () => {
    const lessons = [...getGradeLessons(library, 'grade-4'), ...getGradeLessons(library, 'grade-5')];
    expect(lessons).toHaveLength(36);
    for (const lesson of lessons) {
      const hasInteractive = lesson.theory.flatMap((section) => section.interactive ?? []).length > 0;
      const hasLegacyLab = lesson.lab !== undefined;
      expect(hasInteractive || hasLegacyLab).toBe(true);
    }
  });

  it('resolves a grade from a lesson id through its module', () => {
    expect(getGradeByLessonId(library, 'fractions-01-fraction-basics')?.id).toBe('grade-5');
    expect(getGradeByLessonId(library, 'missing-lesson')).toBeUndefined();
  });
});

describe('buildLibrary grouping and ordering', () => {
  it('groups modules by grade and lessons by module, sorted by order', () => {
    const library = buildLibrary({
      grades: [
        file('grades/g6.json', gradeRaw({ id: 'grade-6', number: 6, order: 3 })),
        file('grades/g4.json', gradeRaw({ id: 'grade-4', number: 4, order: 1 })),
        file('grades/g5.json', gradeRaw({ id: 'grade-5', number: 5, order: 2 })),
      ],
      modules: [
        file(
          'modules/grade-4/b.json',
          moduleRaw({ id: 'module-b', order: 2, title: 'Երկրորդ' }),
        ),
        file(
          'modules/grade-4/a.json',
          moduleRaw({ id: 'module-a', order: 1, title: 'Առաջին' }),
        ),
        file(
          'modules/grade-5/c.json',
          moduleRaw({ id: 'module-c', gradeId: 'grade-5', order: 1 }),
        ),
      ],
      lessons: [
        file('lessons/grade-4/lb.json', lessonRaw({ id: 'lesson-b', order: 2 })),
        file('lessons/grade-4/la.json', lessonRaw({ id: 'lesson-a', order: 1 })),
        file(
          'lessons/grade-5/lc.json',
          lessonRaw({ id: 'lesson-c', moduleId: 'module-c', order: 1 }),
        ),
      ],
    });

    expect(library.issues).toEqual([]);
    expect(library.grades.map((grade) => grade.id)).toEqual(['grade-4', 'grade-5', 'grade-6']);
    expect(getGradeModules(library, 'grade-4').map((module) => module.id)).toEqual([
      'module-a',
      'module-b',
    ]);
    expect(library.lessonsByModule['module-a']?.map((lesson) => lesson.id)).toEqual([
      'lesson-a',
      'lesson-b',
    ]);
    expect(getGradeLessons(library, 'grade-4').map((lesson) => lesson.id)).toEqual([
      'lesson-a',
      'lesson-b',
    ]);
    expect(getGradeByLessonId(library, 'lesson-c')?.id).toBe('grade-5');
  });

  it('marks a module available when it has lessons', () => {
    const library = buildLibrary({
      grades: [file('grades/g4.json', gradeRaw())],
      modules: [file('modules/m.json', moduleRaw())],
      lessons: [file('lessons/l.json', lessonRaw())],
    });
    expect(library.modules[0]?.status).toBe('available');
  });
});

describe('buildLibrary validation', () => {
  it('rejects math-grid examples whose rows do not align', () => {
    const library = buildLibrary({
      grades: [file('grades/g4.json', gradeRaw())],
      modules: [file('modules/m.json', moduleRaw())],
      lessons: [
        file(
          'lessons/l.json',
          lessonRaw({
            theory: [
              {
                id: 'grid-example',
                title: 'Վանդակավոր օրինակ',
                paragraphs: ['Օրինակ։'],
                workedExample: {
                  title: 'Գումարում',
                  problem: 'Հաշվիր։',
                  steps: [
                    {
                      text: 'Հավասարեցրու թվերը։',
                      grid: { rows: ['1234', '+ 2'] },
                    },
                  ],
                },
              },
            ],
          }),
        ),
      ],
    });

    expect(library.lessons).toEqual([]);
    expect(library.issues.some((issue) => issue.includes('նույն քանակի վանդակներ'))).toBe(true);
  });

  it('rejects math-grid rule segments with reversed column bounds', () => {
    const library = buildLibrary({
      grades: [file('grades/g4.json', gradeRaw())],
      modules: [file('modules/m.json', moduleRaw())],
      lessons: [
        file(
          'lessons/l.json',
          lessonRaw({
            theory: [
              {
                id: 'grid-example',
                title: 'Վանդակավոր օրինակ',
                paragraphs: ['Օրինակ։'],
                workedExample: {
                  title: 'Բաժանում',
                  problem: 'Հաշվիր։',
                  steps: [
                    {
                      text: 'Կատարիր գործողությունը։',
                      grid: {
                        rows: ['123', '456', '789'],
                        horizontalRuleSegments: [
                          { row: 2, startColumn: 3, endColumn: 1 },
                        ],
                      },
                    },
                  ],
                },
              },
            ],
          }),
        ),
      ],
    });

    expect(library.lessons).toEqual([]);
    expect(library.issues.some((issue) => issue.includes('startColumn'))).toBe(true);
  });

  it('accepts vertical MathGrid rule segments', () => {
    const library = buildLibrary({
      grades: [file('grades/g4.json', gradeRaw())],
      modules: [file('modules/m.json', moduleRaw())],
      lessons: [
        file(
          'lessons/l.json',
          lessonRaw({
            theory: [
              {
                id: 'grid-example',
                title: 'Վանդակավոր օրինակ',
                paragraphs: ['Օրինակ։'],
                workedExample: {
                  title: 'Բաժանում',
                  problem: 'Հաշվիր։',
                  steps: [
                    {
                      text: 'Կատարիր գործողությունը։',
                      grid: {
                        rows: ['123', '456', '789'],
                        verticalRuleSegments: [
                          { column: 2, startRow: 1, endRow: 3 },
                        ],
                      },
                    },
                  ],
                },
              },
            ],
          }),
        ),
      ],
    });

    expect(library.issues).toEqual([]);
    expect(
      library.lessons[0]?.theory[0]?.workedExample?.steps[0]?.grid?.verticalRuleSegments,
    ).toEqual([{ column: 2, startRow: 1, endRow: 3 }]);
  });

  it('rejects a module with an unknown gradeId', () => {
    const library = buildLibrary({
      grades: [file('grades/g4.json', gradeRaw())],
      modules: [file('modules/m.json', moduleRaw({ gradeId: 'grade-9' }))],
      lessons: [file('lessons/l.json', lessonRaw())],
    });

    expect(library.modules).toEqual([]);
    expect(library.lessons).toEqual([]);
    expect(library.issues.some((issue) => issue.includes('gradeId'))).toBe(true);
    expect(library.issues.some((issue) => issue.includes('moduleId'))).toBe(true);
  });

  it('rejects a lesson with an unknown moduleId', () => {
    const library = buildLibrary({
      grades: [file('grades/g4.json', gradeRaw())],
      modules: [file('modules/m.json', moduleRaw())],
      lessons: [file('lessons/l.json', lessonRaw({ moduleId: 'missing-module' }))],
    });

    expect(library.lessons).toEqual([]);
    expect(library.issues.some((issue) => issue.includes('missing-module'))).toBe(true);
  });

  it('detects duplicate grades, modules and lessons', () => {
    const library = buildLibrary({
      grades: [
        file('grades/g4-a.json', gradeRaw()),
        file('grades/g4-b.json', gradeRaw({ number: 4 })),
      ],
      modules: [
        file('modules/m-a.json', moduleRaw()),
        file('modules/m-b.json', moduleRaw({ order: 2 })),
      ],
      lessons: [
        file('lessons/l-a.json', lessonRaw()),
        file('lessons/l-b.json', lessonRaw({ order: 2 })),
      ],
    });

    expect(library.grades).toHaveLength(1);
    expect(library.modules).toHaveLength(1);
    expect(library.lessons).toHaveLength(1);
    expect(
      library.issues.filter((issue) => issue.includes('կրկնվող')).length,
    ).toBe(3);
  });

  it('detects duplicate grade numbers even with different ids', () => {
    const library = buildLibrary({
      grades: [
        file('grades/g4-a.json', gradeRaw({ id: 'grade-four' })),
        file('grades/g4-b.json', gradeRaw({ id: 'grade-four-b', number: 4 })),
      ],
      modules: [],
      lessons: [],
    });

    expect(library.grades).toHaveLength(1);
    expect(library.issues.some((issue) => issue.includes('grade համար'))).toBe(true);
  });
});
