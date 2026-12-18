import type { EqualizerLab, LabPreset } from '../../types/schema';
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

export function renderEqualizer(lab: EqualizerLab, options?: LabRenderOptions): HTMLElement {
  const { config } = lab;
  const step = config.step ?? 1;
  const initialA = clamp(config.initial[0], config.min, config.max);
  const initialB = clamp(config.initial[1], config.min, config.max);
  const wrap = el('div', 'lab');
  const missionCtrl = createMissionController(lab.missions, options);
  if (missionCtrl.element) {
    wrap.append(missionCtrl.element);
  }

  let transferSteps = 0;

  const controls = el('div', 'lab-controls');
  const first = createSlider(config.labels[0], initialA, config.min, config.max, step, () =>
    render(),
  );
  const second = createSlider(config.labels[1], initialB, config.min, config.max, step, () =>
    render(),
  );
  controls.append(first.field, second.field);

  const transferBar = el('div', 'lab-transfer-bar');
  const transferToFirst = el('button', 'btn btn-outline lab-transfer-btn', `← Տեղափոխել ${step}`);
  transferToFirst.type = 'button';
  const transferCounter = el('span', 'lab-transfer-count', 'Տեղափոխման քայլեր՝ 0');
  const transferToSecond = el('button', 'btn btn-outline lab-transfer-btn', `Տեղափոխել ${step} →`);
  transferToSecond.type = 'button';
  transferBar.append(transferToFirst, transferCounter, transferToSecond);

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
  const totalResult = makeResultCard('Ամբողջը');
  const diffResult = makeResultCard('Տարբերությունը');
  const equalizeResult = makeResultCard('Հավասարեցում', true);
  results.append(totalResult.card, diffResult.card, equalizeResult.card);

  const actions = el('div', 'lab-actions');
  const equalizeButton = el('button', 'btn btn-primary', 'Ավտոմատ հավասարեցնել');
  equalizeButton.type = 'button';
  const randomButton = el('button', 'btn btn-ghost', 'Պատահական արժեքներ');
  randomButton.type = 'button';
  const resetButton = el('button', 'btn btn-ghost', 'Վերականգնել սկզբնական վիճակը');
  resetButton.type = 'button';
  actions.append(equalizeButton, randomButton, resetButton);

  const note = el('p', 'lab-note');
  note.setAttribute('aria-live', 'polite');

  const applyPreset = (preset: LabPreset): void => {
    if (!preset.values || preset.values.length < 2) {
      return;
    }
    first.input.value = String(clamp(preset.values[0] as number, config.min, config.max));
    second.input.value = String(clamp(preset.values[1] as number, config.min, config.max));
    transferSteps = 0;
    render();
  };

  wrap.append(controls, transferBar, visual, results, actions, note);
  const presetBar = createPresetBar(lab.presets, applyPreset);
  if (presetBar) {
    wrap.insertBefore(presetBar, controls);
  }

  function render(): void {
    const a = Number(first.input.value);
    const b = Number(second.input.value);
    const total = a + b;
    const diff = Math.abs(a - b);
    const average = (a + b) / 2;
    const canEqualize = diff > 0 && diff % 2 === 0 && (average - config.min) % step === 0;

    first.output.textContent = String(a);
    second.output.textContent = String(b);
    first.syncStepButtons();
    second.syncStepButtons();

    transferToFirst.disabled = b - step < config.min || a + step > config.max;
    transferToSecond.disabled = a - step < config.min || b + step > config.max;
    transferCounter.textContent = `Տեղափոխման քայլեր՝ ${transferSteps}`;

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
      note.textContent = `Փորձիր կոճակներով տեղափոխել ${step}-ական, մինչև երկուսն էլ դառնան ${formatValue(average, config.unit)}։`;
    } else {
      equalizeResult.value.textContent = 'Ոչ ամբողջ քանակ';
      equalizeButton.disabled = true;
      note.textContent =
        diff % 2 !== 0
          ? 'Տարբերությունը կենտ է․ ամբողջ միավորներով հավասարեցնել հնարավոր չէ։ Փոխիր արժեքներից մեկը։'
          : 'Ընտրված քայլով հավասարեցումը ամբողջ թիվ չի ստացվում։ Փոխիր արժեքները։';
    }

    missionCtrl.evaluate({ values: [a, b] });
  }

  first.input.addEventListener('input', render);
  second.input.addEventListener('input', render);
  transferToFirst.addEventListener('click', () => {
    const a = Number(first.input.value);
    const b = Number(second.input.value);
    if (b - step >= config.min && a + step <= config.max) {
      first.input.value = String(a + step);
      second.input.value = String(b - step);
      transferSteps += 1;
      render();
    }
  });
  transferToSecond.addEventListener('click', () => {
    const a = Number(first.input.value);
    const b = Number(second.input.value);
    if (a - step >= config.min && b + step <= config.max) {
      first.input.value = String(a - step);
      second.input.value = String(b + step);
      transferSteps += 1;
      render();
    }
  });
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
    transferSteps = 0;
    render();
  });
  resetButton.addEventListener('click', () => {
    first.input.value = String(initialA);
    second.input.value = String(initialB);
    transferSteps = 0;
    render();
  });

  render();
  return wrap;
}
