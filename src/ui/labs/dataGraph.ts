import type { DataGraphLab, LabPreset } from '../../types/schema';
import { el } from '../dom';
import { createMissionController } from './missionController';
import { clamp, createPresetBar, makeResultCard } from './shared';

export function renderDataGraph(lab: DataGraphLab): HTMLElement {
  const { config } = lab;
  let values = [...config.initialValues];
  let mode: 'bar' | 'table' = 'bar';
  const wrap = el('div', 'lab');
  const missionCtrl = createMissionController(lab.missions);
  if (missionCtrl.element) wrap.append(missionCtrl.element);

  const toggle = el('div', 'shape-toggle');
  const barBtn = el('button', 'btn btn-outline', 'Սյունակային դիագրամ');
  const tableBtn = el('button', 'btn btn-outline', 'Աղյուսակ');
  barBtn.type = tableBtn.type = 'button';
  toggle.append(barBtn, tableBtn);
  const stage = el('div', 'data-stage');
  const controls = el('div', 'data-controls');

  for (let i = 0; i < config.labels.length; i += 1) {
    const box = el('div', 'data-category');
    box.append(el('strong', 'data-category-label', config.labels[i] ?? ''));
    const row = el('div', 'data-category-row');
    const dec = el('button', 'lab-step-btn', '−');
    const val = el('output', 'data-category-value', String(values[i]));
    const inc = el('button', 'lab-step-btn', '+');
    dec.type = inc.type = 'button';
    dec.addEventListener('click', () => { values[i] = clamp(values[i] - 1, 0, config.maxValue); render(); });
    inc.addEventListener('click', () => { values[i] = clamp(values[i] + 1, 0, config.maxValue); render(); });
    row.append(dec, val, inc);
    box.append(row);
    controls.append(box);
  }

  const results = el('div', 'lab-results');
  const totalCard = makeResultCard('Ընդամենը');
  const maxCard = makeResultCard('Առավելագույն');
  const minCard = makeResultCard('Նվազագույն');
  results.append(totalCard.card, maxCard.card, minCard.card);
  const actions = el('div', 'lab-actions');
  const reset = el('button', 'btn btn-ghost', 'Վերականգնել սկզբնական վիճակը');
  reset.type = 'button';
  actions.append(reset);

  barBtn.addEventListener('click', () => { mode = 'bar'; render(); });
  tableBtn.addEventListener('click', () => { mode = 'table'; render(); });
  const applyPreset = (preset: LabPreset): void => {
    if (!preset.values || preset.values.length !== values.length) return;
    values = preset.values.map((value) => clamp(Math.round(value), 0, config.maxValue));
    render();
  };
  const presetBar = createPresetBar(lab.presets, applyPreset);
  wrap.append(toggle, controls, stage, results, actions);
  if (presetBar) wrap.insertBefore(presetBar, toggle);

  function render(): void {
    barBtn.classList.toggle('is-active', mode === 'bar');
    tableBtn.classList.toggle('is-active', mode === 'table');
    const outputs = controls.querySelectorAll('.data-category-value');
    for (let i = 0; i < values.length; i += 1) {
      (outputs[i] as HTMLOutputElement).textContent = String(values[i]);
      const row = controls.children[i] as HTMLElement;
      const buttons = row.querySelectorAll('button');
      (buttons[0] as HTMLButtonElement).disabled = values[i] <= 0;
      (buttons[1] as HTMLButtonElement).disabled = values[i] >= config.maxValue;
    }
    if (mode === 'bar') {
      const chart = el('div', 'bar-chart');
      config.labels.forEach((label, i) => {
        const column = el('div', 'bar-column');
        const bar = el('div', 'bar-column-fill');
        bar.style.height = `${(values[i] / config.maxValue) * 100}%`;
        bar.append(el('strong', 'bar-column-value', String(values[i])));
        column.append(bar, el('span', 'bar-column-label', label));
        chart.append(column);
      });
      stage.replaceChildren(chart);
    } else {
      const table = el('div', 'data-table');
      config.labels.forEach((label, i) => table.append(el('span', 'data-table-label', label), el('strong', 'data-table-value', String(values[i]))));
      stage.replaceChildren(table);
    }
    const total = values.reduce((sum, value) => sum + value, 0);
    totalCard.value.textContent = String(total);
    maxCard.value.textContent = String(Math.max(...values));
    minCard.value.textContent = String(Math.min(...values));
    missionCtrl.evaluate({ values, result: total, composed: total });
  }

  reset.addEventListener('click', () => { values = [...config.initialValues]; mode = 'bar'; render(); });
  render();
  return wrap;
}
