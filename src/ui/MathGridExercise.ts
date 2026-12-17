import {
  checkMathGridAnswer,
  type MathGridCheckResult,
} from '../engine/mathGridExercise';
import type { ArithmeticGridData } from '../types/schema';
import { el } from './dom';
import {
  createMathGrid,
  type MathGridAids,
  type MathGridAnnotation,
  type MathGridController,
  type MathGridMode,
  type MathGridModeId,
} from './MathGrid';

export interface MathGridExerciseOptions {
  prompt: string;
  initial: ArithmeticGridData;
  expected: ArithmeticGridData;
  given?: ArithmeticGridData;
  mode?: MathGridModeId | MathGridMode;
  aids?: MathGridAids;
  annotations?: MathGridAnnotation[];
  ariaLabel?: string;
  checkLabel?: string;
  resetLabel?: string;
  successMessage?: string;
}

export interface MathGridExerciseController {
  readonly element: HTMLElement;
  readonly grid: MathGridController;
  check(): MathGridCheckResult;
  reset(): void;
}

export function createMathGridExercise(
  options: MathGridExerciseOptions,
): MathGridExerciseController {
  const root = el('div', 'math-grid-exercise');
  const prompt = el('p', 'math-grid-exercise-prompt', options.prompt);
  const grid = createMathGrid(options.initial, {
    editable: true,
    mode: options.mode,
    aids: options.aids,
    annotations: options.annotations,
    ariaLabel: options.ariaLabel ?? 'Վարժության վանդակավոր պատասխան',
  });

  const feedback = el('p', 'math-grid-exercise-feedback');
  feedback.setAttribute('aria-live', 'polite');

  const actions = el('div', 'math-grid-exercise-actions');
  const checkButton = el(
    'button',
    'btn btn-primary',
    options.checkLabel ?? 'Ստուգել պատասխանը',
  );
  checkButton.type = 'button';
  const resetButton = el('button', 'btn btn-ghost', options.resetLabel ?? 'Մաքրել');
  resetButton.type = 'button';
  actions.append(checkButton, resetButton);

  const modeId = typeof options.mode === 'string' ? options.mode : options.mode?.id;

  const clearFeedback = (): void => {
    feedback.textContent = '';
    delete root.dataset.status;
  };

  const check = (): MathGridCheckResult => {
    const result = checkMathGridAnswer(grid.getValue(), {
      mode: modeId,
      expected: options.expected,
      given: options.given,
    });
    feedback.textContent =
      result.correct && options.successMessage ? options.successMessage : result.message;
    root.dataset.status = result.status;
    return result;
  };

  const reset = (): void => {
    grid.setValue(options.initial, {
      notify: false,
      annotations: options.annotations ?? [],
    });
    clearFeedback();
    grid.element.querySelector<HTMLInputElement>('.math-grid-input')?.focus();
  };

  checkButton.addEventListener('click', check);
  resetButton.addEventListener('click', reset);
  grid.subscribe(() => {
    if (root.dataset.status) clearFeedback();
  });

  root.append(prompt, grid.element, actions, feedback);
  return {
    element: root,
    grid,
    check,
    reset,
  };
}

export function renderMathGridExercise(options: MathGridExerciseOptions): HTMLElement {
  return createMathGridExercise(options).element;
}
