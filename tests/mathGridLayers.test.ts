import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { JSDOM } from 'jsdom';
import { checkMathGridAnswer } from '../src/engine/mathGridExercise';
import { parseLesson, SchemaError } from '../src/types/schema';
import { renderArithmeticGrid } from '../src/ui/labs/arithmeticGrid';
import { createGuidedMathGrid, renderGuidedMathGrid } from '../src/ui/MathGridGuided';
import {
  createMathGridExercise,
  renderMathGridExercise,
} from '../src/ui/MathGridExercise';
import { lessonRaw } from './fixtures';

describe('math grid exercise checking', () => {
  it('accepts equivalent arithmetic signs and ignores given scaffold cells', () => {
    const result = checkMathGridAnswer(
      { rows: [' 12 ', '− 3 '] },
      {
        expected: { rows: [' 12 ', '- 3 '] },
        given: { rows: [' 12 ', '    '] },
      },
    );

    expect(result).toMatchObject({
      status: 'correct',
      correct: true,
      missing: 0,
      wrong: 0,
      extra: 0,
      mismatches: [],
    });

    expect(
      checkMathGridAnswer(
        { rows: ['5×3'] },
        { expected: { rows: ['5*3'] } },
      ).status,
    ).toBe('correct');
    expect(
      checkMathGridAnswer(
        { rows: ['8÷2'] },
        { expected: { rows: ['8:2'] } },
      ).status,
    ).toBe('correct');
  });

  it('distinguishes incomplete answers from wrong or extra cells', () => {
    const incomplete = checkMathGridAnswer(
      { rows: ['1  '] },
      { expected: { rows: ['12'] } },
    );
    expect(incomplete).toMatchObject({
      status: 'incomplete',
      correct: false,
      missing: 1,
      wrong: 0,
      extra: 0,
    });
    expect(incomplete.message).toContain('ավարտված չէ');

    const wrong = checkMathGridAnswer(
      { rows: ['13'] },
      { expected: { rows: ['12'] } },
    );
    expect(wrong).toMatchObject({ status: 'incorrect', wrong: 1 });
    expect(wrong.message).toContain('սխալ');

    const extra = checkMathGridAnswer(
      { rows: ['123'] },
      { expected: { rows: ['12 '] } },
    );
    expect(extra).toMatchObject({ status: 'incorrect', extra: 1 });
  });
});

describe('guided math grid', () => {
  let dom: JSDOM;

  beforeEach(() => {
    dom = new JSDOM('', { url: 'https://example.test/' });
    vi.stubGlobal('document', dom.window.document);
  });

  afterEach(() => {
    dom.window.close();
    vi.unstubAllGlobals();
  });

  it('navigates steps through setValue and updates annotations', () => {
    const changes: number[] = [];
    const controller = createGuidedMathGrid({
      mode: 'addition',
      aids: { carryMarks: true },
      steps: [
        {
          label: 'Քայլ 1',
          text: 'Գրիր առաջին գումարելին։',
          grid: { rows: [' 12'] },
          annotations: [{ row: 1, column: 1, text: '1', kind: 'carry' }],
        },
        {
          label: 'Քայլ 2',
          text: 'Ավելացրու երկրորդը։',
          grid: { rows: [' 12', '+ 3 '], horizontalRules: [1] },
        },
      ],
    });
    dom.window.document.body.append(controller.element);
    controller.subscribe((index) => changes.push(index));

    const cellsText = () =>
      Array.from(controller.element.querySelectorAll('.math-grid-cell')).map(
        (cell) => cell.textContent,
      );
    const previous = controller.element.querySelectorAll<HTMLButtonElement>(
      '.math-grid-guided-controls button',
    )[0]!;
    const next = controller.element.querySelectorAll<HTMLButtonElement>(
      '.math-grid-guided-controls button',
    )[1]!;

    expect(controller.getStepIndex()).toBe(0);
    expect(controller.element.querySelector('.math-grid-guided-progress')?.textContent).toBe(
      'Քայլ 1 / 2',
    );
    expect(cellsText()).toEqual(['1', '1', '2']);
    expect(controller.element.querySelectorAll('.math-grid-mark')).toHaveLength(1);
    expect(previous.disabled).toBe(true);
    expect(next.disabled).toBe(false);

    next.click();
    expect(controller.getStepIndex()).toBe(1);
    expect(changes).toEqual([1]);
    expect(controller.element.querySelector('.math-grid-guided-text')?.textContent).toContain(
      'Ավելացրու',
    );
    expect(controller.element.querySelectorAll('.math-grid-mark')).toHaveLength(0);
    expect(cellsText()).toEqual(['', '1', '2', '', '+', '', '3', '']);
    expect(controller.element.querySelectorAll('input')).toHaveLength(0);
    expect(previous.disabled).toBe(false);
    expect(next.disabled).toBe(true);

    controller.previous();
    expect(controller.getStepIndex()).toBe(0);
    expect(changes).toEqual([1, 0]);

    controller.goToStep(99);
    expect(controller.getStepIndex()).toBe(1);
    controller.goToStep(-10);
    expect(controller.getStepIndex()).toBe(0);
  });

  it('rejects an empty step list and renders a standalone guided grid', () => {
    expect(() => createGuidedMathGrid({ steps: [] })).toThrow(RangeError);
    const element = renderGuidedMathGrid({
      steps: [{ text: 'Մեկ քայլ։', grid: { rows: ['42'] } }],
    });
    expect(element.querySelectorAll('.math-grid-guided-progress')).toHaveLength(1);
    expect(element.querySelector('.math-grid-guided-progress')?.textContent).toBe(
      'Քայլ 1 / 1',
    );
  });
});

describe('math grid exercise runner', () => {
  let dom: JSDOM;

  beforeEach(() => {
    dom = new JSDOM('', { url: 'https://example.test/' });
    vi.stubGlobal('document', dom.window.document);
  });

  afterEach(() => {
    dom.window.close();
    vi.unstubAllGlobals();
  });

  const enter = (input: HTMLInputElement, value: string): void => {
    input.value = value;
    input.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
  };

  it('checks, gives feedback, clears feedback on edit and resets the grid', () => {
    const controller = createMathGridExercise({
      prompt: 'Հաշվիր 7 + 5։',
      initial: { rows: ['  '] },
      expected: { rows: ['12'] },
      mode: 'addition',
      successMessage: 'Հիանալի է։',
    });
    dom.window.document.body.append(controller.element);
    const inputs = () =>
      Array.from(controller.element.querySelectorAll<HTMLInputElement>('.math-grid-input'));

    expect(controller.check()).toMatchObject({ status: 'incomplete', correct: false });
    expect(controller.element.dataset.status).toBe('incomplete');
    expect(
      controller.element.querySelector('.math-grid-exercise-feedback')?.textContent,
    ).toContain('ավարտված չէ');

    enter(inputs()[0]!, '1');
    expect(controller.element.dataset.status).toBeUndefined();
    expect(controller.element.querySelector('.math-grid-exercise-feedback')?.textContent).toBe('');
    enter(inputs()[1]!, '2');

    const correct = controller.check();
    expect(correct.correct).toBe(true);
    expect(controller.element.dataset.status).toBe('correct');
    expect(
      controller.element.querySelector('.math-grid-exercise-feedback')?.textContent,
    ).toBe('Հիանալի է։');

    controller.reset();
    expect(controller.grid.getValue().rows).toEqual(['  ']);
    expect(controller.element.dataset.status).toBeUndefined();
    expect(inputs().map((input) => input.value)).toEqual(['', '']);
  });

  it('reports wrong answers and can render without exposing the controller', () => {
    const controller = createMathGridExercise({
      prompt: 'Հաշվիր։',
      initial: { rows: ['  '] },
      expected: { rows: ['12'] },
      given: { rows: ['  '] },
    });
    dom.window.document.body.append(controller.element);
    const inputs = Array.from(
      controller.element.querySelectorAll<HTMLInputElement>('.math-grid-input'),
    );
    enter(inputs[0]!, '1');
    enter(inputs[1]!, '3');

    const result = controller.check();
    expect(result.status).toBe('incorrect');
    expect(result.mismatches).toEqual([
      { row: 1, column: 2, expected: '2', actual: '3', kind: 'wrong' },
    ]);

    const element = renderMathGridExercise({
      prompt: 'Պատասխանիր։',
      initial: { rows: [' '] },
      expected: { rows: ['5'] },
    });
    expect(element.querySelector('.math-grid-exercise-prompt')?.textContent).toBe(
      'Պատասխանիր։',
    );
    expect(element.querySelector('.math-grid-exercise-actions')).not.toBeNull();
  });
});

describe('arithmetic grid lab mode configuration', () => {
  const labLesson = (labConfig: Record<string, unknown>) =>
    lessonRaw({
      lab: {
        type: 'arithmetic-grid',
        title: 'Վանդակավոր հաշվարկ',
        description: 'Սյունակով հաշվիր։',
        config: labConfig,
      },
    });

  it('parses optional mode and aids on arithmetic-grid labs', () => {
    const lesson = parseLesson(
      labLesson({
        initialRows: 5,
        initialColumns: 6,
        mode: 'addition',
        aids: { activeColumn: true, carryMarks: true },
      }),
      'lesson.json',
    );

    expect(lesson.lab.type).toBe('arithmetic-grid');
    if (lesson.lab.type === 'arithmetic-grid') {
      expect(lesson.lab.config).toEqual({
        initialRows: 5,
        initialColumns: 6,
        mode: 'addition',
        aids: { activeColumn: true, carryMarks: true },
      });
    }
  });

  it('rejects unknown modes and non-boolean aid toggles', () => {
    expect(() =>
      parseLesson(
        labLesson({
          initialRows: 5,
          initialColumns: 6,
          mode: 'subtraction-plus',
        }),
        'lesson.json',
      ),
    ).toThrow(SchemaError);

    expect(() =>
      parseLesson(
        labLesson({
          initialRows: 5,
          initialColumns: 6,
          aids: { carryMarks: 'yes' },
        }),
        'lesson.json',
      ),
    ).toThrow(SchemaError);

    expect(() =>
      parseLesson(
        labLesson({
          initialRows: 5,
          initialColumns: 6,
          aids: { unknownAid: true },
        }),
        'lesson.json',
      ),
    ).toThrow(SchemaError);
  });

  it('passes lab mode and aids through to the rendered grid', () => {
    const dom = new JSDOM('', { url: 'https://example.test/' });
    vi.stubGlobal('document', dom.window.document);
    try {
      const element = renderArithmeticGrid({
        type: 'arithmetic-grid',
        title: 'Գումարում',
        description: 'Սյունակով գումարիր։',
        config: {
          initialRows: 3,
          initialColumns: 4,
          mode: 'addition',
          aids: { activeColumn: true },
        },
      });

      expect(element.querySelector('.math-grid')?.classList.contains('math-grid-mode-addition'))
        .toBe(true);
      expect(element.querySelectorAll('.is-active-column')).toHaveLength(3);
      expect(element.querySelector('.lab-note')?.textContent).toContain('+ նշան');
    } finally {
      dom.window.close();
      vi.unstubAllGlobals();
    }
  });
});
