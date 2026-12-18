import type { LabPreset, NumberLineLab } from '../../types/schema';
import { el } from '../dom';
import { createMissionController, type LabRenderOptions } from './missionController';
import {
  clamp,
  createPresetBar,
  formatValue,
  makeResultCard,
  randomStepValue,
} from './shared';

export function renderNumberLine(lab: NumberLineLab, options?: LabRenderOptions): HTMLElement {
  const { config } = lab;
  const step = config.step ?? 1;
  const majorStep = config.majorStep ?? step * 5;
  let current = clamp(config.initial, config.min, config.max);

  const wrap = el('div', 'lab');
  const missionCtrl = createMissionController(lab.missions, options);
  if (missionCtrl.element) {
    wrap.append(missionCtrl.element);
  }

  const lineBox = el('div', 'nl-box');
  const track = el('div', 'nl-track');
  const roundBracket = el('div', 'nl-round-zone');
  const comparePin = el('div', 'nl-pin is-compare');
  const currentPin = el('div', 'nl-pin is-current');
  const currentBadge = el('span', 'nl-pin-badge');
  currentPin.append(currentBadge);
  track.append(roundBracket, comparePin, currentPin);

  const ticksHost = el('div', 'nl-ticks');
  const tickCount = Math.floor((config.max - config.min) / step);
  const labelEvery = Math.max(1, Math.round(tickCount / 10));

  for (let i = 0; i <= tickCount; i += 1) {
    const val = config.min + i * step;
    const percent = ((val - config.min) / (config.max - config.min)) * 100;
    const isMajor = (val - config.min) % majorStep === 0 || i === 0 || i === tickCount;
    const tickBtn = el('button', `nl-tick${isMajor ? ' is-major' : ''}`);
    tickBtn.type = 'button';
    tickBtn.style.left = `${percent}%`;
    tickBtn.setAttribute('aria-label', String(val));
    if (i % labelEvery === 0 || i === tickCount) {
      tickBtn.append(el('span', 'nl-tick-label', String(val)));
    }
    tickBtn.addEventListener('click', () => {
      current = val;
      render();
    });
    ticksHost.append(tickBtn);
  }

  lineBox.append(track, ticksHost);

  const jumpRow = el('div', 'nl-jumps');
  const jumpValues = [-majorStep, -step, step, majorStep];
  const jumpButtons = jumpValues.map((delta) => {
    const btn = el('button', 'btn btn-outline', delta > 0 ? `+${delta}` : String(delta));
    btn.type = 'button';
    btn.addEventListener('click', () => {
      current = clamp(current + delta, config.min, config.max);
      render();
    });
    jumpRow.append(btn);
    return { btn, delta };
  });

  const results = el('div', 'lab-results');
  const currentResult = makeResultCard(config.label ?? 'Ընտրված կետը');
  const secondResult = makeResultCard(
    config.roundTo
      ? `Կլորացում (${config.roundTo}-ի)`
      : config.compareTo !== undefined
        ? 'Համեմատություն'
        : 'Սկզբից հեռավորությունը',
  );
  const thirdResult = makeResultCard(
    config.roundTo
      ? 'Մոտակա սահմանները'
      : config.compareTo !== undefined
        ? 'Տարբերությունը'
        : 'Մինչև վերջ',
  );
  results.append(currentResult.card, secondResult.card, thirdResult.card);

  const note = el('p', 'lab-note');
  note.setAttribute('aria-live', 'polite');

  const actions = el('div', 'lab-actions');
  const randomBtn = el('button', 'btn btn-primary', 'Պատահական կետ');
  randomBtn.type = 'button';
  const resetBtn = el('button', 'btn btn-ghost', 'Վերականգնել սկզբնական վիճակը');
  resetBtn.type = 'button';
  actions.append(randomBtn, resetBtn);

  const applyPreset = (preset: LabPreset): void => {
    if (!preset.values || preset.values.length === 0) {
      return;
    }
    current = clamp(preset.values[0] as number, config.min, config.max);
    render();
  };
  const presetBar = createPresetBar(lab.presets, applyPreset);

  wrap.append(lineBox, jumpRow, results, note, actions);
  if (presetBar) {
    wrap.insertBefore(presetBar, lineBox);
  }

  function render(): void {
    const span = config.max - config.min;
    const pct = ((current - config.min) / span) * 100;
    currentPin.style.left = `${pct}%`;
    currentBadge.textContent = formatValue(current, config.unit);

    jumpButtons.forEach(({ btn, delta }) => {
      btn.disabled = current + delta < config.min || current + delta > config.max;
    });

    currentResult.value.textContent = formatValue(current, config.unit);

    if (config.compareTo !== undefined) {
      const comparePct = ((config.compareTo - config.min) / span) * 100;
      comparePin.hidden = false;
      comparePin.style.left = `${comparePct}%`;
      comparePin.textContent = String(config.compareTo);
      const sign = current < config.compareTo ? '<' : current > config.compareTo ? '>' : '=';
      secondResult.value.textContent = `${current} ${sign} ${config.compareTo}`;
      thirdResult.value.textContent = formatValue(Math.abs(current - config.compareTo), config.unit);
      note.textContent =
        sign === '='
          ? `Կետերը համընկնում են՝ ${current} = ${config.compareTo}։`
          : sign === '>'
            ? `${current}-ը ճառագայթի վրա ավելի աջ է՝ մեծ է ${config.compareTo}-ից։`
            : `${current}-ը ճառագայթի վրա ավելի ձախ է՝ փոքր է ${config.compareTo}-ից։`;
    } else {
      comparePin.hidden = true;
    }

    if (config.roundTo) {
      const base = Math.floor(current / config.roundTo) * config.roundTo;
      const upper = base + config.roundTo;
      const distDown = current - base;
      const distUp = upper - current;
      const rounded = distUp <= distDown ? upper : base;
      const leftZone = clamp(((base - config.min) / span) * 100, 0, 100);
      const rightZone = clamp(((upper - config.min) / span) * 100, 0, 100);
      roundBracket.hidden = false;
      roundBracket.style.left = `${leftZone}%`;
      roundBracket.style.width = `${Math.max(0, rightZone - leftZone)}%`;

      secondResult.value.textContent = String(rounded);
      thirdResult.value.textContent = `${base} ↔ ${upper}`;
      note.textContent = `${current}-ը գտնվում է ${base}-ի և ${upper}-ի միջև (${base}-ից հեռու է ${distDown}-ով, ${upper}-ից՝ ${distUp}-ով)։ Ավելի մոտ է՝ ${rounded}։`;
    } else {
      roundBracket.hidden = true;
      if (config.compareTo === undefined) {
        secondResult.value.textContent = formatValue(current - config.min, config.unit);
        thirdResult.value.textContent = formatValue(config.max - current, config.unit);
        note.textContent = 'Սեղմիր ճառագայթի կետերի կամ քայլերի կոճակների վրա։';
      }
    }

    missionCtrl.evaluate({ values: [current], composed: current });
  }

  randomBtn.addEventListener('click', () => {
    current = randomStepValue(config.min, config.max, step);
    render();
  });
  resetBtn.addEventListener('click', () => {
    current = clamp(config.initial, config.min, config.max);
    render();
  });

  render();
  return wrap;
}
