import type { ArithmeticGridData } from '../types/schema';
import { el } from './dom';
import {
  createMathGrid,
  resolveMathGridMode,
  type MathGridAids,
  type MathGridAnnotation,
  type MathGridController,
  type MathGridMode,
  type MathGridModeId,
} from './MathGrid';

export interface MathGridGuidedStep {
  label?: string;
  text: string;
  grid: ArithmeticGridData;
  annotations?: MathGridAnnotation[];
  ariaLabel?: string;
}

export interface GuidedMathGridOptions {
  steps: MathGridGuidedStep[];
  mode?: MathGridModeId | MathGridMode;
  aids?: MathGridAids;
  ariaLabel?: string;
  previousLabel?: string;
  nextLabel?: string;
}

export interface GuidedMathGridController {
  readonly element: HTMLElement;
  readonly grid: MathGridController;
  getStepIndex(): number;
  goToStep(index: number): void;
  next(): void;
  previous(): void;
  subscribe(listener: (index: number, step: MathGridGuidedStep) => void): () => void;
}

export function createGuidedMathGrid(
  options: GuidedMathGridOptions,
): GuidedMathGridController {
  const { steps } = options;
  if (steps.length === 0) {
    throw new RangeError('Guided MathGrid requires at least one step.');
  }

  let stepIndex = 0;
  const fallbackAriaLabel = resolveMathGridMode(options.mode).ariaLabel;
  const firstStep = steps[0]!;
  const initialAriaLabel =
    options.ariaLabel ?? firstStep.ariaLabel ?? fallbackAriaLabel;
  const listeners = new Set<(index: number, step: MathGridGuidedStep) => void>();

  const root = el('div', 'math-grid-guided');
  const header = el('div', 'math-grid-guided-header');
  const progress = el('span', 'math-grid-guided-progress');
  const stepLabel = el('span', 'math-grid-guided-label');
  const stepText = el('p', 'math-grid-guided-text');
  header.append(progress, stepLabel);

  const grid = createMathGrid(firstStep.grid, {
    editable: false,
    mode: options.mode,
    aids: options.aids,
    annotations: firstStep.annotations,
    ariaLabel: initialAriaLabel,
  });

  const controls = el('div', 'math-grid-guided-controls');
  const previousButton = el('button', 'btn btn-outline', options.previousLabel ?? 'Նախորդ քայլ');
  previousButton.type = 'button';
  const nextButton = el('button', 'btn btn-outline', options.nextLabel ?? 'Հաջորդ քայլ');
  nextButton.type = 'button';
  controls.append(previousButton, nextButton);

  const sync = (): void => {
    const step = steps[stepIndex]!;
    progress.textContent = `Քայլ ${stepIndex + 1} / ${steps.length}`;
    stepLabel.textContent = step.label ?? '';
    stepLabel.hidden = !step.label;
    stepText.textContent = step.text;
    previousButton.disabled = stepIndex === 0;
    nextButton.disabled = stepIndex === steps.length - 1;
    grid.element
      .querySelector<HTMLElement>('.math-grid-sheet')
      ?.setAttribute(
        'aria-label',
        options.ariaLabel ?? step.ariaLabel ?? fallbackAriaLabel,
      );
  };

  const goToStep = (index: number): void => {
    const nextIndex = Math.min(steps.length - 1, Math.max(0, Math.trunc(index)));
    if (nextIndex === stepIndex) return;
    stepIndex = nextIndex;
    const step = steps[stepIndex]!;
    grid.setValue(step.grid, {
      notify: false,
      annotations: step.annotations ?? [],
    });
    sync();
    for (const listener of Array.from(listeners)) listener(stepIndex, step);
  };

  previousButton.addEventListener('click', () => {
    goToStep(stepIndex - 1);
  });
  nextButton.addEventListener('click', () => {
    goToStep(stepIndex + 1);
  });

  const subscribe = (
    listener: (index: number, step: MathGridGuidedStep) => void,
  ): (() => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  };

  root.append(header, stepText, grid.element, controls);
  sync();

  return {
    element: root,
    grid,
    getStepIndex: () => stepIndex,
    goToStep,
    next: () => goToStep(stepIndex + 1),
    previous: () => goToStep(stepIndex - 1),
    subscribe,
  };
}

export function renderGuidedMathGrid(options: GuidedMathGridOptions): HTMLElement {
  return createGuidedMathGrid(options).element;
}
