// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import realLesson from '../src/data/lessons/grade-5/natural-numbers-01-place-value.json';
import {
  createEmptyLessonProgress,
  parseLesson,
  type ModuleMeta,
} from '../src/types/schema';
import { renderLessonView } from '../src/ui/LessonView';

type RawLesson = Record<string, unknown> & {
  theory: Array<Record<string, unknown> & { interactive?: Array<Record<string, unknown>> }>;
  lab?: Record<string, unknown>;
};

function cloneLesson(): RawLesson {
  return structuredClone(realLesson) as unknown as RawLesson;
}

function firstInteractive(raw: RawLesson): Record<string, unknown> {
  const block = raw.theory.flatMap((section) => section.interactive ?? [])[0];
  if (!block) {
    throw new Error('expected an interactive block');
  }
  return block;
}

function legacyRaw(): RawLesson {
  const raw = cloneLesson();
  const block = firstInteractive(raw);
  const lab = block.lab as Record<string, unknown>;
  for (const section of raw.theory) {
    delete section.interactive;
  }
  raw.lab = lab;
  return raw;
}

const moduleMeta: ModuleMeta = {
  id: 'natural-numbers',
  gradeId: 'grade-5',
  order: 1,
  title: 'Բնական թվեր',
  shortTitle: 'Բնական թվեր',
  description: 'Նկարագրություն',
  longDescription: 'Երկար նկարագրություն',
  status: 'available',
  accent: '#2f5fa8',
  accentSoft: '#e7edf7',
};

function renderLesson(lesson: ReturnType<typeof parseLesson>): HTMLElement {
  const root = document.createElement('div');
  renderLessonView(root, {
    module: moduleMeta,
    lesson,
    gradeTitle: '5-րդ դասարան',
    progress: createEmptyLessonProgress(),
    onBack: vi.fn(),
    onProgressChange: vi.fn(),
  });
  return root;
}

describe('theory-embedded interactive blocks', () => {
  it('parses the migrated lesson with an embedded interactive block and no top-level lab', () => {
    const lesson = parseLesson(realLesson, 'natural-numbers-01-place-value');

    expect(lesson.lab).toBeUndefined();
    const blocks = lesson.theory.flatMap((section) => section.interactive ?? []);
    expect(blocks).toHaveLength(1);
    expect(blocks[0]?.kind).toBe('guided-experiment');
    expect(blocks[0]?.goal.length).toBeGreaterThan(0);
    expect(blocks[0]?.instruction.length).toBeGreaterThan(0);
    expect(blocks[0]?.lab.type).toBe('place-value');
  });

  it('keeps legacy lessons with a top-level lab valid', () => {
    const lesson = parseLesson(legacyRaw(), 'legacy-lesson');

    expect(lesson.lab?.type).toBe('place-value');
    expect(lesson.theory.flatMap((section) => section.interactive ?? [])).toEqual([]);
  });

  it('allows embedded labs without the legacy title and description fields', () => {
    const raw = cloneLesson();
    const block = firstInteractive(raw);
    const lab = block.lab as Record<string, unknown>;
    delete lab.title;
    delete lab.description;

    const lesson = parseLesson(raw, 'optional-lab-copy');
    const blockResult = lesson.theory.flatMap((section) => section.interactive ?? [])[0];
    expect(blockResult?.lab.title).toBeUndefined();
    expect(blockResult?.lab.description).toBeUndefined();
  });

  it('rejects an unknown interactive kind', () => {
    const raw = cloneLesson();
    firstInteractive(raw).kind = 'animation';

    expect(() => parseLesson(raw, 'bad-kind')).toThrow(/interactive\[0\]\.kind/);
  });

  it('requires a non-empty goal and instruction', () => {
    const missingGoal = cloneLesson();
    firstInteractive(missingGoal).goal = '   ';
    expect(() => parseLesson(missingGoal, 'missing-goal')).toThrow(/\.goal/);

    const missingInstruction = cloneLesson();
    firstInteractive(missingInstruction).instruction = '';
    expect(() => parseLesson(missingInstruction, 'missing-instruction')).toThrow(/\.instruction/);
  });

  it('rejects duplicate interactive block ids across theory sections', () => {
    const raw = cloneLesson();
    const block = cloneLesson().theory.flatMap((section) => section.interactive ?? [])[0];
    if (!block) {
      throw new Error('expected an interactive block');
    }
    const target = raw.theory.find((section) => (section.interactive?.length ?? 0) === 0);
    if (!target) {
      throw new Error('expected an empty theory section');
    }
    target.interactive = [structuredClone(block)];

    expect(() => parseLesson(raw, 'duplicate-interactive')).toThrow(/կրկնվող id/);
  });

  it('renders interactive blocks inside theory and removes the separate lab tab', () => {
    const root = renderLesson(parseLesson(realLesson, 'natural-numbers-01-place-value'));
    const tabs = [...root.querySelectorAll('.tab-button')].map((node) => node.textContent);

    expect(tabs).toEqual(['Տեսություն', 'Վարժություններ', 'Թեստ']);
    expect(root.textContent).not.toContain('Փորձարկիր');
    expect(root.querySelectorAll('.theory-interactive')).toHaveLength(1);
    expect(root.querySelector('.theory-interactive .lab')).not.toBeNull();
    expect(root.querySelector('.interactive-title')?.textContent).toBe('Կարգային կառուցիչ');
    expect(root.querySelector('.interactive-goal-text')?.textContent.length).toBeGreaterThan(0);
    expect(root.querySelector('.interactive-instruction-text')?.textContent.length).toBeGreaterThan(0);
    expect(root.querySelector('.interactive-conclusion')).not.toBeNull();
    expect(root.querySelector('.interactive-guiding')).not.toBeNull();
  });

  it('renders a legacy top-level lab as a fallback interactive block in theory', () => {
    const lesson = parseLesson(legacyRaw(), 'legacy-lesson');
    const root = renderLesson(lesson);

    expect(root.querySelector('.theory-card-interactive-legacy .theory-interactive')).not.toBeNull();
    expect(root.querySelector('.theory-interactive .lab')).not.toBeNull();
  });
});
