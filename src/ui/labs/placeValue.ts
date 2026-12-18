import type { DiagramTone, LabPreset, PlaceValueLab } from '../../types/schema';
import { el } from '../dom';
import { createMissionController, type LabRenderOptions } from './missionController';
import { createPresetBar, formatGroupedNumber, makeResultCard, randomStepValue } from './shared';

const fallbackTones: DiagramTone[] = ['a', 'b', 'c'];

export function renderPlaceValue(lab: PlaceValueLab, options?: LabRenderOptions): HTMLElement {
  const { config } = lab;
  const digits = [...config.initialDigits];
  const wrap = el('div', 'lab');
  const missionCtrl = createMissionController(lab.missions, options);
  if (missionCtrl.element) {
    wrap.append(missionCtrl.element);
  }

  const columnsGrid = el('div', 'pv-grid');
  const columnViews = config.places.map((place, index) => {
    const tone = place.tone ?? fallbackTones[index % fallbackTones.length] ?? 'a';
    const card = el('div', `pv-column tone-${tone}`);
    card.append(el('span', 'pv-label', place.label));

    const controls = el('div', 'pv-controls');
    const incBtn = el('button', 'pv-btn', '▲');
    incBtn.type = 'button';
    incBtn.setAttribute('aria-label', `${place.label}՝ մեծացնել`);
    const digitBox = el('div', 'pv-digit', String(digits[index] ?? 0));
    const decBtn = el('button', 'pv-btn', '▼');
    decBtn.type = 'button';
    decBtn.setAttribute('aria-label', `${place.label}՝ փոքրացնել`);
    controls.append(incBtn, digitBox, decBtn);

    const contribution = el('span', 'pv-contribution');
    card.append(controls, contribution);
    columnsGrid.append(card);

    incBtn.addEventListener('click', () => {
      digits[index] = ((digits[index] ?? 0) + 1) % 10;
      render();
    });
    decBtn.addEventListener('click', () => {
      digits[index] = ((digits[index] ?? 0) + 9) % 10;
      render();
    });

    return { digitBox, contribution };
  });

  const summary = el('div', 'pv-summary');
  const composedCard = makeResultCard('Ստացված թիվը');
  const expandedCard = makeResultCard('Կարգային գումարելիներով', true);
  summary.append(composedCard.card, expandedCard.card);

  const actions = el('div', 'lab-actions');
  const randomButton = el('button', 'btn btn-primary', 'Պատահական թիվ');
  randomButton.type = 'button';
  const resetButton = el('button', 'btn btn-ghost', 'Վերականգնել սկզբնական վիճակը');
  resetButton.type = 'button';
  actions.append(randomButton, resetButton);

  const applyPreset = (preset: LabPreset): void => {
    if (!preset.values || preset.values.length !== config.places.length) {
      return;
    }
    preset.values.forEach((value, index) => {
      digits[index] = Math.min(9, Math.max(0, Math.round(value)));
    });
    render();
  };
  const presetBar = createPresetBar(lab.presets, applyPreset);

  wrap.append(columnsGrid, summary, actions);
  if (presetBar) {
    wrap.insertBefore(presetBar, columnsGrid);
  }

  function render(): void {
    const contributions = config.places.map(
      (place, index) => (digits[index] ?? 0) * place.multiplier,
    );
    const total = contributions.reduce((sum, value) => sum + value, 0);

    config.places.forEach((place, index) => {
      const view = columnViews[index];
      const digit = digits[index] ?? 0;
      if (!view) {
        return;
      }
      view.digitBox.textContent = String(digit);
      view.contribution.textContent = `${digit} × ${formatGroupedNumber(place.multiplier)} = ${formatGroupedNumber(digit * place.multiplier)}`;
    });

    composedCard.value.textContent = formatGroupedNumber(total);
    const nonZeroTerms = contributions
      .filter((value) => value > 0)
      .map((value) => formatGroupedNumber(value));
    expandedCard.value.textContent = nonZeroTerms.length > 0 ? nonZeroTerms.join(' + ') : '0';

    missionCtrl.evaluate({ values: [...digits], composed: total });
  }

  randomButton.addEventListener('click', () => {
    digits.forEach((_d, index) => {
      digits[index] = index === 0 ? randomStepValue(1, 9, 1) : randomStepValue(0, 9, 1);
    });
    render();
  });
  resetButton.addEventListener('click', () => {
    config.initialDigits.forEach((digit, index) => {
      digits[index] = digit;
    });
    render();
  });

  render();
  return wrap;
}
