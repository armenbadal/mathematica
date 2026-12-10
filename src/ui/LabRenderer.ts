import type { DiagramTone, EqualizerLab, LabConfig, PathBuilderLab } from '../types/schema';
import { el } from './dom';

const fallbackTones: DiagramTone[] = ['a', 'b', 'c'];

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function randomStepValue(min: number, max: number, step: number): number {
  const steps = Math.floor((max - min) / step);
  return min + Math.floor(Math.random() * (steps + 1)) * step;
}

function formatValue(value: number, unit?: string): string {
  return unit ? `${value} ${unit}` : String(value);
}

function createSlider(
  labelText: string,
  value: number,
  min: number,
  max: number,
  step: number,
): { field: HTMLLabelElement; input: HTMLInputElement; output: HTMLOutputElement } {
  const field = el('label', 'lab-slider');
  const head = el('span', 'lab-slider-head');
  const label = el('span', 'lab-slider-label', labelText);
  const output = el('output', 'lab-slider-value', String(value));
  head.append(label, output);
  const input = el('input', 'lab-range');
  input.type = 'range';
  input.min = String(min);
  input.max = String(max);
  input.step = String(step);
  input.value = String(value);
  input.setAttribute('aria-label', labelText);
  field.append(head, input);
  return { field, input, output };
}

function renderEqualizer(lab: EqualizerLab): HTMLElement {
  const { config } = lab;
  const step = config.step ?? 1;
  const initialA = clamp(config.initial[0], config.min, config.max);
  const initialB = clamp(config.initial[1], config.min, config.max);
  const wrap = el('div', 'lab');

  const controls = el('div', 'lab-controls');
  const first = createSlider(config.labels[0], initialA, config.min, config.max, step);
  const second = createSlider(config.labels[1], initialB, config.min, config.max, step);
  controls.append(first.field, second.field);

  const visual = el('div', 'lab-visual');
  const bar = el('div', 'lab-bar');
  bar.setAttribute('role', 'img');
  const segmentA = el('div', 'lab-segment lab-segment-a');
  const segmentB = el('div', 'lab-segment lab-segment-b');
  const labelA = el('span', 'lab-segment-label');
  const labelB = el('span', 'lab-segment-label');
  segmentA.append(labelA);
  segmentB.append(labelB);
  bar.append(segmentA, segmentB);
  const story = el('p', 'lab-story');
  story.setAttribute('aria-live', 'polite');
  visual.append(bar, story);

  const results = el('div', 'lab-results');
  const makeResult = (labelText: string): { card: HTMLElement; value: HTMLElement } => {
    const card = el('div', 'lab-result');
    const label = el('span', 'lab-result-label', labelText);
    const value = el('strong', 'lab-result-value', '0');
    card.append(label, value);
    return { card, value };
  };
  const totalResult = makeResult('Ամբողջը');
  const diffResult = makeResult('Տարբերությունը');
  const equalizeResult = makeResult('Հավասարեցում');
  equalizeResult.card.classList.add('lab-result-wide');
  results.append(totalResult.card, diffResult.card, equalizeResult.card);

  const actions = el('div', 'lab-actions');
  const equalizeButton = el('button', 'btn btn-primary', 'Հավասարեցնել');
  equalizeButton.type = 'button';
  const randomButton = el('button', 'btn btn-ghost', 'Պատահական արժեքներ');
  randomButton.type = 'button';
  actions.append(equalizeButton, randomButton);

  const note = el('p', 'lab-note');
  note.setAttribute('aria-live', 'polite');

  wrap.append(controls, visual, results, actions, note);

  const render = (): void => {
    const a = Number(first.input.value);
    const b = Number(second.input.value);
    const total = a + b;
    const diff = Math.abs(a - b);
    const average = (a + b) / 2;
    const canEqualize =
      diff > 0 && diff % 2 === 0 && (average - config.min) % step === 0;

    first.output.textContent = String(a);
    second.output.textContent = String(b);

    if (total === 0) {
      segmentA.style.width = '50%';
      segmentB.style.width = '50%';
      bar.classList.add('is-empty');
    } else {
      segmentA.style.width = `${(a / total) * 100}%`;
      segmentB.style.width = `${(b / total) * 100}%`;
      bar.classList.remove('is-empty');
    }

    labelA.textContent = a > 0 ? String(a) : '';
    labelB.textContent = b > 0 ? String(b) : '';
    labelA.style.opacity = total > 0 && a / total >= 0.14 ? '1' : '0';
    labelB.style.opacity = total > 0 && b / total >= 0.14 ? '1' : '0';
    bar.setAttribute(
      'aria-label',
      total === 0
        ? 'Մոդելը դատարկ է'
        : `${config.labels[0]}՝ ${a}, ${config.labels[1]}՝ ${b}, ամբողջը՝ ${total}`,
    );

    story.textContent =
      total === 0
        ? 'Երկու մասերն էլ դատարկ են։ Շարժիր սահիչները, որ մոդելը կենդանանա։'
        : `${config.labels[0]}ը ${formatValue(a, config.unit)} է, ${config.labels[1]}ը՝ ${formatValue(
            b,
            config.unit,
          )}։ Միասին՝ ${a} + ${b} = ${formatValue(total, config.unit)}։`;

    totalResult.value.textContent = formatValue(total, config.unit);
    diffResult.value.textContent = formatValue(diff, config.unit);

    if (diff === 0) {
      equalizeResult.value.textContent = 'Արդեն հավասար են';
      equalizeButton.disabled = true;
      note.textContent = 'Մասերը հավասար են, տեղափոխելու բան չկա։';
    } else if (canEqualize) {
      equalizeResult.value.textContent = `Տեղափոխիր ${formatValue(diff / 2, config.unit)}`;
      equalizeButton.disabled = false;
      note.textContent = `Մեծ մասից փոքրին տեղափոխիր ${formatValue(
        diff / 2,
        config.unit,
      )}։ Ստուգումից հետո երկուսն էլ կդառնան ${formatValue(average, config.unit)}։`;
    } else {
      equalizeResult.value.textContent = 'Ոչ ամբողջ քանակ';
      equalizeButton.disabled = true;
      note.textContent =
        diff % 2 !== 0
          ? 'Տարբերությունը կենտ է․ ամբողջ միավորներով հավասարեցնել հնարավոր չէ։ Փոխիր արժեքներից մեկը։'
          : 'Ընտրված քայլով հավասարեցումը ամբողջ թիվ չի ստացվում։ Փոխիր արժեքները։';
    }
  };

  first.input.addEventListener('input', render);
  second.input.addEventListener('input', render);
  equalizeButton.addEventListener('click', () => {
    const a = Number(first.input.value);
    const b = Number(second.input.value);
    const average = (a + b) / 2;
    first.input.value = String(average);
    second.input.value = String(average);
    render();
  });
  randomButton.addEventListener('click', () => {
    first.input.value = String(randomStepValue(config.min, config.max, step));
    second.input.value = String(randomStepValue(config.min, config.max, step));
    render();
  });

  render();
  return wrap;
}

function renderPathBuilder(lab: PathBuilderLab): HTMLElement {
  const { config } = lab;
  const step = config.step ?? 1;
  const wrap = el('div', 'lab');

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
  const makeResult = (labelText: string): { card: HTMLElement; value: HTMLElement } => {
    const card = el('div', 'lab-result');
    const label = el('span', 'lab-result-label', labelText);
    const value = el('strong', 'lab-result-value', '0');
    card.append(label, value);
    return { card, value };
  };
  const totalResult = makeResult('Ամբողջ ճանապարհը');
  const largestResult = makeResult('Ամենաերկար հատվածը');
  const diffResult = makeResult('Տարբերությունը');
  results.append(totalResult.card, largestResult.card, diffResult.card);

  const actions = el('div', 'lab-actions');
  const randomButton = el('button', 'btn btn-primary', 'Պատահական արժեքներ');
  randomButton.type = 'button';
  const resetButton = el('button', 'btn btn-ghost', 'Վերականգնել սկզբնականը');
  resetButton.type = 'button';
  actions.append(randomButton, resetButton);

  const note = el('p', 'lab-note');
  note.setAttribute('aria-live', 'polite');

  wrap.append(controls, visual, results, actions, note);

  const render = (): void => {
    const values = sliders.map((slider) => Number(slider.input.value));
    const total = values.reduce((sum, value) => sum + value, 0);
    const largestIndex = values.reduce(
      (best, value, index) => (value > values[best] ? index : best),
      0,
    );
    const smallestIndex = values.reduce(
      (best, value, index) => (value < values[best] ? index : best),
      0,
    );
    const largest = values[largestIndex] ?? 0;
    const smallest = values[smallestIndex] ?? 0;

    sliders.forEach((slider, index) => {
      slider.output.textContent = String(values[index]);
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
      note.textContent = `Ամենաերկար հատվածը ${formatValue(
        largest,
        config.unit,
      )} է, ամենակարճից ${formatValue(largest - smallest, config.unit)}-ով ավելի։`;
    }
  };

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

export function renderLab(lab: LabConfig, container: HTMLElement): void {
  if (lab.type === 'equalizer') {
    container.replaceChildren(renderEqualizer(lab));
    return;
  }
  if (lab.type === 'path-builder') {
    container.replaceChildren(renderPathBuilder(lab));
    return;
  }
  container.replaceChildren(el('p', 'lab-note', 'Այս փորձը դեռ հասանելի չէ։'));
}
