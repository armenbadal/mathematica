import type { LabPreset, UnitConverterLab, UnitDefinition } from '../../types/schema';
import { el } from '../dom';
import { createMissionController, type LabRenderOptions } from './missionController';
import {
  clamp,
  createPresetBar,
  createSlider,
  formatDecimal,
  makeResultCard,
} from './shared';

function unitById(units: UnitDefinition[], id: string): UnitDefinition {
  return units.find((unit) => unit.id === id) ?? (units[0] as UnitDefinition);
}

export function renderUnitConverter(lab: UnitConverterLab, options?: LabRenderOptions): HTMLElement {
  const { config } = lab;
  const units = config.units;
  const step = config.step ?? 1;
  const precision = config.precision ?? 4;
  let value = clamp(config.initialValue, config.min, config.max);
  let fromId = config.initialFrom;
  let toId = config.initialTo;

  const wrap = el('div', 'lab');
  const missionCtrl = createMissionController(lab.missions, options);
  if (missionCtrl.element) {
    wrap.append(missionCtrl.element);
  }

  const controls = el('div', 'uc-controls');
  const slider = createSlider(
    'Չափվող արժեքը',
    value,
    config.min,
    config.max,
    step,
    () => render(),
  );
  controls.append(slider.field);

  const selectRow = el('div', 'uc-select-row');
  const makeUnitSelect = (labelText: string, onChange: (id: string) => void): HTMLSelectElement => {
    const field = el('label', 'uc-select-field');
    field.append(el('span', 'uc-select-label', labelText));
    const select = el('select', 'uc-select');
    select.setAttribute('aria-label', labelText);
    for (const unit of units) {
      const option = document.createElement('option');
      option.value = unit.id;
      option.textContent = unit.label;
      select.append(option);
    }
    select.addEventListener('change', () => onChange(select.value));
    field.append(select);
    selectRow.append(field);
    return select;
  };
  const fromSelect = makeUnitSelect('Ից միավոր', (id) => {
    fromId = id;
    render();
  });
  const toSelect = makeUnitSelect('Դեպի միավոր', (id) => {
    toId = id;
    render();
  });
  controls.append(selectRow);

  const visual = el('div', 'uc-visual');
  const makeBarRow = (className: string) => {
    const row = el('div', 'uc-bar-row');
    const label = el('span', 'uc-bar-label');
    const track = el('div', 'uc-bar-track');
    const fill = el('span', `uc-bar-fill ${className}`);
    track.append(fill);
    row.append(label, track);
    return { row, label, fill };
  };
  const fromBar = makeBarRow('is-from');
  const toBar = makeBarRow('is-to');
  const equality = el('p', 'uc-equality');
  equality.setAttribute('aria-live', 'polite');
  visual.append(fromBar.row, toBar.row, equality);

  const results = el('div', 'lab-results');
  const convertedCard = makeResultCard('Փոխարկված արժեքը');
  const factorCard = makeResultCard('Փոխարկման գործակիցը');
  const baseCard = makeResultCard('Ընդհանուր մեծությունը');
  results.append(convertedCard.card, factorCard.card, baseCard.card);

  const note = el('p', 'lab-note');
  note.setAttribute('aria-live', 'polite');

  const actions = el('div', 'lab-actions');
  const resetButton = el('button', 'btn btn-ghost', 'Վերականգնել սկզբնական վիճակը');
  resetButton.type = 'button';
  actions.append(resetButton);

  const applyPreset = (preset: LabPreset): void => {
    if (preset.values && preset.values.length > 0) {
      value = clamp(preset.values[0] as number, config.min, config.max);
      slider.input.value = String(value);
    }
    if (preset.units && preset.units.length === 2) {
      if (units.some((unit) => unit.id === preset.units?.[0])) {
        fromId = preset.units[0];
      }
      if (units.some((unit) => unit.id === preset.units?.[1])) {
        toId = preset.units[1];
      }
    }
    render();
  };
  const presetBar = createPresetBar(lab.presets, applyPreset);

  wrap.append(controls, visual, results, note, actions);
  if (presetBar) {
    wrap.insertBefore(presetBar, controls);
  }

  function render(): void {
    const from = unitById(units, fromId);
    const to = unitById(units, toId);
    value = Number(slider.input.value);
    slider.output.textContent = formatDecimal(value, precision);
    slider.syncStepButtons();

    fromSelect.value = from.id;
    toSelect.value = to.id;

    const converted = (value * from.factor) / to.factor;
    const baseValue = value * from.factor;
    const maxBase = Math.max(config.max * Math.max(...units.map((unit) => unit.factor)), 1e-9);
    const percent = clamp((baseValue / maxBase) * 100, 1.5, 100);

    fromBar.label.textContent = `${formatDecimal(value, precision)} ${from.label}`;
    toBar.label.textContent = `${formatDecimal(converted, precision)} ${to.label}`;
    fromBar.fill.style.width = `${percent}%`;
    toBar.fill.style.width = `${percent}%`;
    equality.textContent = `${formatDecimal(value, precision)} ${from.label} = ${formatDecimal(
      converted,
      precision,
    )} ${to.label} — նույն մեծությունը՝ տարբեր միավորներով։`;

    convertedCard.value.textContent = `${formatDecimal(converted, precision)} ${to.label}`;
    factorCard.value.textContent = formatDecimal(from.factor / to.factor, 6);
    baseCard.value.textContent = formatDecimal(baseValue, 6);

    note.textContent =
      from.id === to.id
        ? 'Ընտրիր տարբեր միավորներ, որպեսզի տեսնես փոխարկումը։'
        : `1 ${from.label} = ${formatDecimal(from.factor / to.factor, 6)} ${to.label}։ Փոխարկելիս բազմապատկիր արժեքը այս գործակցով։`;

    missionCtrl.evaluate({
      values: [value],
      converted,
      fromUnit: from.id,
      toUnit: to.id,
    });
  }

  slider.input.addEventListener('input', render);
  resetButton.addEventListener('click', () => {
    value = clamp(config.initialValue, config.min, config.max);
    slider.input.value = String(value);
    fromId = config.initialFrom;
    toId = config.initialTo;
    render();
  });

  render();
  return wrap;
}
