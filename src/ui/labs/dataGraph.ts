import type { DataGraphLab, LabPreset } from '../../types/schema';
import { el } from '../dom';
import { createMissionController, type LabRenderOptions } from './missionController';
import { clamp, createPresetBar, makeResultCard } from './shared';

const PIE_COLORS = [
  '#4f46e5',
  '#10b981',
  '#f59e0b',
  '#ef4444',
  '#8b5cf6',
  '#06b6d4',
  '#84cc16',
  '#ec4899',
];

function formatNumber(value: number): string {
  return Number.isInteger(value) ? String(value) : String(Number(value.toFixed(2)));
}

export function renderDataGraph(lab: DataGraphLab, options?: LabRenderOptions): HTMLElement {
  const { config } = lab;
  let values = [...config.initialValues];
  let mode: 'bar' | 'table' | 'pie' = 'bar';
  const scaleMultipliers = config.scaleMultipliers ?? [];
  const hasScale = config.scaleBase !== undefined && scaleMultipliers.length > 0;
  let scaleMultiplier = config.initialScaleMultiplier ?? scaleMultipliers[0] ?? 1;
  const initialScaleMultiplier = scaleMultiplier;
  const wrap = el('div', 'lab');
  const missionCtrl = createMissionController(lab.missions, options);
  if (missionCtrl.element) wrap.append(missionCtrl.element);

  const toggle = el('div', 'shape-toggle');
  const barBtn = el('button', 'btn btn-outline', 'Սյունակային դիագրամ');
  const tableBtn = el('button', 'btn btn-outline', 'Աղյուսակ');
  barBtn.type = tableBtn.type = 'button';
  toggle.append(barBtn, tableBtn);
  let pieBtn: HTMLButtonElement | null = null;
  if (config.showPie) {
    pieBtn = el('button', 'btn btn-outline', 'Շրջանային դիագրամ');
    pieBtn.type = 'button';
    toggle.append(pieBtn);
  }

  const scaleBar = el('div', 'scale-controls');
  const scaleLabel = el('span', 'scale-controls-label', 'Սանդղակի քայլ՝ ');
  const scaleValue = el('strong', 'scale-step-readout', '1');
  const scaleButtons = el('div', 'shape-toggle');
  scaleBar.append(scaleLabel, scaleValue, scaleButtons);
  scaleBar.hidden = !hasScale;
  if (hasScale) {
    scaleLabel.append(scaleValue);
    for (const multiplier of scaleMultipliers) {
      const btn = el('button', 'btn btn-outline', `×${multiplier}`);
      btn.type = 'button';
      btn.addEventListener('click', () => {
        scaleMultiplier = multiplier;
        render();
      });
      scaleButtons.append(btn);
      if (multiplier === scaleMultiplier) {
        btn.classList.add('is-active');
      }
    }
  }

  const stage = el('div', 'data-stage');
  const controls = el('div', 'data-controls');
  const valueOutputs: HTMLOutputElement[] = [];
  const decButtons: HTMLButtonElement[] = [];
  const incButtons: HTMLButtonElement[] = [];

  for (let i = 0; i < config.labels.length; i += 1) {
    const box = el('div', 'data-category');
    box.append(el('strong', 'data-category-label', config.labels[i] ?? ''));
    const row = el('div', 'data-category-row');
    const dec = el('button', 'lab-step-btn', '−');
    const val = el('output', 'data-category-value', String(values[i]));
    const inc = el('button', 'lab-step-btn', '+');
    dec.type = inc.type = 'button';
    dec.addEventListener('click', () => {
      values[i] = clamp((values[i] ?? 0) - 1, 0, config.maxValue);
      render();
    });
    inc.addEventListener('click', () => {
      values[i] = clamp((values[i] ?? 0) + 1, 0, config.maxValue);
      render();
    });
    row.append(dec, val, inc);
    box.append(row);
    controls.append(box);
    valueOutputs.push(val);
    decButtons.push(dec);
    incButtons.push(inc);
  }

  const results = el('div', 'lab-results');
  const totalCard = makeResultCard('Ընդամենը');
  const maxCard = makeResultCard('Առավելագույն');
  const minCard = makeResultCard('Նվազագույն');
  results.append(totalCard.card, maxCard.card, minCard.card);
  const scaleCard = makeResultCard('Սանդղակի քայլ');
  if (hasScale) {
    results.append(scaleCard.card);
  }

  const actions = el('div', 'lab-actions');
  let simulateBtn: HTMLButtonElement | null = null;
  if (config.simulation) {
    simulateBtn = el('button', 'btn btn-outline', config.simulation.buttonLabel);
    simulateBtn.type = 'button';
    simulateBtn.addEventListener('click', () => {
      const times = config.simulation?.times ?? 0;
      for (let step = 0; step < times; step += 1) {
        const available = values
          .map((value, index) => (value < config.maxValue ? index : -1))
          .filter((index) => index >= 0);
        if (available.length === 0) {
          break;
        }
        const pick = available[Math.floor(Math.random() * available.length)] as number;
        values[pick] = (values[pick] ?? 0) + 1;
      }
      render();
    });
    actions.append(simulateBtn);
  }
  const reset = el('button', 'btn btn-ghost', 'Վերականգնել սկզբնական վիճակը');
  reset.type = 'button';
  actions.append(reset);

  barBtn.addEventListener('click', () => { mode = 'bar'; render(); });
  tableBtn.addEventListener('click', () => { mode = 'table'; render(); });
  pieBtn?.addEventListener('click', () => { mode = 'pie'; render(); });
  const applyPreset = (preset: LabPreset): void => {
    if (!preset.values || preset.values.length !== values.length) return;
    values = preset.values.map((value) => clamp(Math.round(value), 0, config.maxValue));
    render();
  };
  const presetBar = createPresetBar(lab.presets, applyPreset);
  wrap.append(toggle, scaleBar, controls, stage, results, actions);
  if (presetBar) wrap.insertBefore(presetBar, toggle);

  const buildBarColumns = (): HTMLElement[] =>
    config.labels.map((label, i) => {
      const column = el('div', 'bar-column');
      const bar = el('div', 'bar-column-fill');
      bar.style.height = `${((values[i] ?? 0) / config.maxValue) * 100}%`;
      bar.append(el('strong', 'bar-column-value', String(values[i] ?? 0)));
      column.append(bar, el('span', 'bar-column-label', label));
      return column;
    });

  const renderBars = (): void => {
    const chart = el('div', 'bar-chart');
    chart.append(...buildBarColumns());
    stage.replaceChildren(chart);
  };

  const renderScaledBars = (): void => {
    const step = (config.scaleBase ?? 1) * scaleMultiplier;
    const shell = el('div', 'bar-chart-shell');
    const axis = el('div', 'bar-chart-y-axis');
    const plot = el('div', 'bar-chart-plot');
    const tickValues: number[] = [];
    for (let value = config.maxValue; value > 0; value -= step) {
      tickValues.push(value);
    }
    tickValues.push(0);
    for (const tick of tickValues) {
      const bottom = `${(tick / config.maxValue) * 100}%`;
      const label = el('span', 'bar-chart-tick', String(tick));
      label.style.bottom = bottom;
      axis.append(label);
      const line = el('span', 'bar-chart-gridline');
      line.style.bottom = bottom;
      plot.append(line);
    }
    const bars = el('div', 'bar-chart-bars');
    bars.append(...buildBarColumns());
    plot.append(bars);
    shell.append(axis, plot);
    stage.replaceChildren(shell);
  };

  const renderTable = (): void => {
    const table = el('div', 'data-table');
    config.labels.forEach((label, i) => {
      table.append(el('span', 'data-table-label', label), el('strong', 'data-table-value', String(values[i] ?? 0)));
    });
    stage.replaceChildren(table);
  };

  const renderPie = (total: number): void => {
    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('viewBox', '0 0 240 240');
    svg.setAttribute('class', 'pie-chart-svg');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', 'Շրջանային դիագրամ');
    const cx = 120;
    const cy = 120;
    const radius = 86;
    const legend = el('div', 'pie-chart-legend');

    if (total <= 0) {
      const circle = document.createElementNS(svgNS, 'circle');
      circle.setAttribute('cx', String(cx));
      circle.setAttribute('cy', String(cy));
      circle.setAttribute('r', String(radius));
      circle.setAttribute('class', 'pie-chart-empty');
      svg.append(circle);
      legend.append(el('span', 'pie-chart-empty-note', 'Ավելացրու արժեքներ՝ դիագրամը տեսնելու համար։'));
    } else {
      const positive = values.filter((value) => value > 0);
      if (positive.length === 1) {
        const index = values.findIndex((value) => value > 0);
        const circle = document.createElementNS(svgNS, 'circle');
        circle.setAttribute('cx', String(cx));
        circle.setAttribute('cy', String(cy));
        circle.setAttribute('r', String(radius));
        circle.setAttribute('fill', PIE_COLORS[index % PIE_COLORS.length] as string);
        circle.setAttribute('stroke', '#ffffff');
        circle.setAttribute('stroke-width', '2');
        svg.append(circle);
      } else {
        let startAngle = -Math.PI / 2;
        values.forEach((value, index) => {
          if (value <= 0) {
            return;
          }
          const angle = (value / total) * Math.PI * 2;
          const endAngle = startAngle + angle;
          const x1 = cx + radius * Math.cos(startAngle);
          const y1 = cy + radius * Math.sin(startAngle);
          const x2 = cx + radius * Math.cos(endAngle);
          const y2 = cy + radius * Math.sin(endAngle);
          const path = document.createElementNS(svgNS, 'path');
          path.setAttribute(
            'd',
            `M ${cx} ${cy} L ${x1.toFixed(2)} ${y1.toFixed(2)} A ${radius} ${radius} 0 ${angle > Math.PI ? 1 : 0} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z`,
          );
          path.setAttribute('fill', PIE_COLORS[index % PIE_COLORS.length] as string);
          path.setAttribute('stroke', '#ffffff');
          path.setAttribute('stroke-width', '2');
          svg.append(path);
          startAngle = endAngle;
        });
      }
      config.labels.forEach((label, index) => {
        const value = values[index] ?? 0;
        const item = el('div', 'pie-chart-legend-item');
        const dot = el('span', 'pie-chart-legend-dot');
        dot.style.background = PIE_COLORS[index % PIE_COLORS.length] as string;
        const percent = total > 0 ? Math.round((value / total) * 100) : 0;
        item.append(dot, el('span', 'pie-chart-legend-label', `${label}: ${value} (${percent}%)`));
        legend.append(item);
      });
    }

    const wrapPie = el('div', 'pie-chart-wrap');
    wrapPie.append(svg as unknown as HTMLElement, legend);
    stage.replaceChildren(wrapPie);
  };

  function render(): void {
    barBtn.classList.toggle('is-active', mode === 'bar');
    tableBtn.classList.toggle('is-active', mode === 'table');
    pieBtn?.classList.toggle('is-active', mode === 'pie');
    if (hasScale) {
      const step = (config.scaleBase ?? 1) * scaleMultiplier;
      scaleValue.textContent = String(step);
      const buttons = scaleButtons.querySelectorAll('button');
      scaleMultipliers.forEach((multiplier, index) => {
        buttons[index]?.classList.toggle('is-active', multiplier === scaleMultiplier);
      });
    }
    for (let i = 0; i < values.length; i += 1) {
      const output = valueOutputs[i];
      if (output) {
        output.textContent = String(values[i] ?? 0);
      }
      const dec = decButtons[i];
      const inc = incButtons[i];
      if (dec) {
        dec.disabled = (values[i] ?? 0) <= 0;
      }
      if (inc) {
        inc.disabled = (values[i] ?? 0) >= config.maxValue;
      }
    }

    if (mode === 'bar') {
      if (hasScale) {
        renderScaledBars();
      } else {
        renderBars();
      }
    } else if (mode === 'pie') {
      const total = values.reduce((sum, value) => sum + value, 0);
      renderPie(total);
    } else {
      renderTable();
    }

    const total = values.reduce((sum, value) => sum + value, 0);
    totalCard.value.textContent = String(total);
    maxCard.value.textContent = String(Math.max(...values));
    minCard.value.textContent = String(Math.min(...values));
    if (hasScale) {
      scaleCard.value.textContent = formatNumber((config.scaleBase ?? 1) * scaleMultiplier);
    }
    missionCtrl.evaluate({
      values,
      result: total,
      composed: total,
      scaleStep: hasScale ? (config.scaleBase ?? 1) * scaleMultiplier : undefined,
    });
  }

  reset.addEventListener('click', () => {
    values = [...config.initialValues];
    mode = 'bar';
    scaleMultiplier = initialScaleMultiplier;
    render();
  });
  render();
  return wrap;
}
