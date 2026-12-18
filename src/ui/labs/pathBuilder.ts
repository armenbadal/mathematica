import type { DiagramTone, LabPreset, PathBuilderLab } from '../../types/schema';
import { el } from '../dom';
import { createMissionController, type LabRenderOptions } from './missionController';
import {
  clamp,
  createPresetBar,
  createSlider,
  formatValue,
  makeResultCard,
  randomStepValue,
} from './shared';

const fallbackTones: DiagramTone[] = ['a', 'b', 'c'];

export function renderPathBuilder(lab: PathBuilderLab, options?: LabRenderOptions): HTMLElement {
  const { config } = lab;
  const step = config.step ?? 1;
  const wrap = el('div', 'lab');
  const missionCtrl = createMissionController(lab.missions, options);
  if (missionCtrl.element) {
    wrap.append(missionCtrl.element);
  }

  const controls = el(
    'div',
    `lab-controls ${config.segments.length > 2 ? 'lab-controls-many' : ''}`,
  );
  const sliders = config.segments.map((segment, index) =>
    createSlider(
      segment.label,
      clamp(config.initial[index] ?? config.min, config.min, config.max),
      config.min,
      config.max,
      step,
      () => render(),
    ),
  );
  for (const slider of sliders) {
    controls.append(slider.field);
  }

  const visual = el('div', 'lab-visual');
  const bar = el('div', 'lab-bar');
  bar.setAttribute('role', 'img');
  const segments = sliders.map((_slider, index) => {
    const tone = config.segments[index]?.tone ?? fallbackTones[index % fallbackTones.length] ?? 'a';
    const segment = el('div', `lab-segment lab-segment-${tone}`);
    const label = el('span', 'lab-segment-label');
    segment.append(label);
    bar.append(segment);
    return { segment, label };
  });
  const story = el('p', 'lab-story');
  story.setAttribute('aria-live', 'polite');
  visual.append(bar, story);

  const results = el('div', 'lab-results');
  const totalResult = makeResultCard(config.totalLabel ?? 'Ամբողջը');
  const largestResult = makeResultCard('Ամենամեծ մասը');
  const diffResult = makeResultCard('Տարբերությունը');
  results.append(totalResult.card, largestResult.card, diffResult.card);

  const actions = el('div', 'lab-actions');
  const randomButton = el('button', 'btn btn-primary', 'Պատահական արժեքներ');
  randomButton.type = 'button';
  const resetButton = el('button', 'btn btn-ghost', 'Վերականգնել սկզբնական վիճակը');
  resetButton.type = 'button';
  actions.append(randomButton, resetButton);

  const note = el('p', 'lab-note');
  note.setAttribute('aria-live', 'polite');

  wrap.append(controls, visual, results, actions, note);

  const applyPreset = (preset: LabPreset): void => {
    if (!preset.values || preset.values.length !== sliders.length) {
      return;
    }
    sliders.forEach((slider, index) => {
      slider.input.value = String(clamp(preset.values?.[index] ?? config.min, config.min, config.max));
    });
    render();
  };
  const presetBar = createPresetBar(lab.presets, applyPreset);
  if (presetBar) {
    wrap.insertBefore(presetBar, controls);
  }

  function render(): void {
    const values = sliders.map((slider) => Number(slider.input.value));
    const total = values.reduce((sum, value) => sum + value, 0);
    const largestIndex = values.reduce(
      (best, value, index) => (value > (values[best] ?? 0) ? index : best),
      0,
    );
    const smallestIndex = values.reduce(
      (best, value, index) => (value < (values[best] ?? 0) ? index : best),
      0,
    );
    const largest = values[largestIndex] ?? 0;
    const smallest = values[smallestIndex] ?? 0;

    sliders.forEach((slider, index) => {
      slider.output.textContent = String(values[index]);
      slider.syncStepButtons();
      const segment = segments[index];
      const value = values[index] ?? 0;
      if (!segment) {
        return;
      }
      if (total === 0) {
        segment.segment.style.width = `${100 / values.length}%`;
        bar.classList.add('is-empty');
      } else {
        const percent = (value / total) * 100;
        segment.segment.style.width = `${percent}%`;
        segment.label.style.opacity = percent >= 14 ? '1' : '0';
        bar.classList.remove('is-empty');
      }
      segment.label.textContent = value > 0 ? String(value) : '';
      segment.segment.title = `${config.segments[index]?.label ?? ''}՝ ${formatValue(
        value,
        config.unit,
      )}`;
    });

    if (total === 0) {
      bar.classList.add('is-empty');
    }

    bar.setAttribute(
      'aria-label',
      config.segments
        .map((segment, index) => `${segment.label}՝ ${values[index] ?? 0}`)
        .join(', '),
    );

    story.textContent = `${config.segments
      .map((segment, index) => `${segment.label}՝ ${formatValue(values[index] ?? 0, config.unit)}`)
      .join(' · ')}։ Միասին՝ ${formatValue(total, config.unit)}։`;

    totalResult.value.textContent = formatValue(total, config.unit);
    largestResult.value.textContent = `${formatValue(largest, config.unit)} (${
      config.segments[largestIndex]?.label ?? ''
    })`;
    diffResult.value.textContent = formatValue(largest - smallest, config.unit);

    if (total === 0) {
      note.textContent = 'Բոլոր հատվածները դատարկ են։ Շարժիր սահիչները։';
    } else if (largest === smallest) {
      note.textContent = 'Բոլոր հատվածները հավասար են։';
    } else {
      note.textContent = `Ամենամեծ մասը ${formatValue(
        largest,
        config.unit,
      )} է, ամենափոքրից ${formatValue(largest - smallest, config.unit)}-ով ավելի։`;
    }

    missionCtrl.evaluate({ values });
  }

  for (const slider of sliders) {
    slider.input.addEventListener('input', render);
  }
  randomButton.addEventListener('click', () => {
    for (const slider of sliders) {
      slider.input.value = String(randomStepValue(config.min, config.max, step));
    }
    render();
  });
  resetButton.addEventListener('click', () => {
    sliders.forEach((slider, index) => {
      slider.input.value = String(
        clamp(config.initial[index] ?? config.min, config.min, config.max),
      );
    });
    render();
  });

  render();
  return wrap;
}
