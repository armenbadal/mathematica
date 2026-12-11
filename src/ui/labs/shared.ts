import type { LabPreset } from '../../types/schema';
import { el } from '../dom';

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function randomStepValue(min: number, max: number, step: number): number {
  const steps = Math.floor((max - min) / step);
  return min + Math.floor(Math.random() * (steps + 1)) * step;
}

export function formatValue(value: number, unit?: string): string {
  return unit ? `${value} ${unit}` : String(value);
}

export function formatGroupedNumber(value: number): string {
  return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

export function formatDecimal(value: number, precision = 4): string {
  if (!Number.isFinite(value)) {
    return '—';
  }
  const rounded = Number(value.toFixed(precision));
  return String(rounded);
}

export function makeResultCard(
  labelText: string,
  wide = false,
): { card: HTMLElement; value: HTMLElement } {
  const card = el('div', `lab-result${wide ? ' lab-result-wide' : ''}`);
  const label = el('span', 'lab-result-label', labelText);
  const value = el('strong', 'lab-result-value', '0');
  card.append(label, value);
  return { card, value };
}

export interface SliderControl {
  field: HTMLElement;
  input: HTMLInputElement;
  output: HTMLOutputElement;
  syncStepButtons: () => void;
}

export function createSlider(
  labelText: string,
  value: number,
  min: number,
  max: number,
  step: number,
  onStepChange?: () => void,
): SliderControl {
  const field = el('div', 'lab-slider');
  const head = el('div', 'lab-slider-head');
  const label = el('span', 'lab-slider-label', labelText);
  const output = el('output', 'lab-slider-value', String(value));
  head.append(label, output);

  const row = el('div', 'lab-slider-row');
  const decBtn = el('button', 'lab-step-btn', '−');
  decBtn.type = 'button';
  decBtn.setAttribute('aria-label', `${labelText}՝ պակասեցնել ${step}-ով`);

  const input = el('input', 'lab-range');
  input.type = 'range';
  input.min = String(min);
  input.max = String(max);
  input.step = String(step);
  input.value = String(value);
  input.setAttribute('aria-label', labelText);

  const incBtn = el('button', 'lab-step-btn', '+');
  incBtn.type = 'button';
  incBtn.setAttribute('aria-label', `${labelText}՝ ավելացնել ${step}-ով`);

  const syncStepButtons = (): void => {
    const current = Number(input.value);
    decBtn.disabled = current - step < min;
    incBtn.disabled = current + step > max;
  };

  decBtn.addEventListener('click', () => {
    const next = clamp(Number(input.value) - step, min, max);
    input.value = String(next);
    onStepChange?.();
  });
  incBtn.addEventListener('click', () => {
    const next = clamp(Number(input.value) + step, min, max);
    input.value = String(next);
    onStepChange?.();
  });

  row.append(decBtn, input, incBtn);
  field.append(head, row);
  syncStepButtons();
  return { field, input, output, syncStepButtons };
}

export interface CounterControl {
  box: HTMLElement;
  dec: HTMLButtonElement;
  inc: HTMLButtonElement;
  val: HTMLElement;
}

export function createCounter(label: string, onDec: () => void, onInc: () => void): CounterControl {
  const box = el('div', 'frac-counter');
  box.append(el('span', 'frac-counter-label', label));
  const row = el('div', 'frac-counter-row');
  const dec = el('button', 'lab-step-btn', '−');
  dec.type = 'button';
  const val = el('strong', 'frac-counter-val', '0');
  const inc = el('button', 'lab-step-btn', '+');
  inc.type = 'button';
  dec.addEventListener('click', onDec);
  inc.addEventListener('click', onInc);
  row.append(dec, val, inc);
  box.append(row);
  return { box, dec, inc, val };
}

export function createPresetBar(
  presets: LabPreset[] | undefined,
  onApply: (preset: LabPreset) => void,
): HTMLElement | null {
  if (!presets || presets.length === 0) {
    return null;
  }
  const box = el('div', 'lab-presets');
  box.append(el('span', 'lab-presets-label', 'Պատրաստի օրինակներ'));
  const row = el('div', 'lab-presets-row');
  for (const preset of presets) {
    const button = el('button', 'btn btn-outline lab-preset-btn', preset.label);
    button.type = 'button';
    if (preset.note) {
      button.title = preset.note;
    }
    button.addEventListener('click', () => onApply(preset));
    row.append(button);
  }
  box.append(row);
  return box;
}
