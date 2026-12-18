import type { AreaGridLab, LabPreset } from '../../types/schema';
import { el } from '../dom';
import { createMissionController, type LabRenderOptions } from './missionController';
import { clamp, createCounter, createPresetBar, makeResultCard } from './shared';

export function renderAreaGrid(lab: AreaGridLab, options?: LabRenderOptions): HTMLElement {
  const { config } = lab;
  let width = config.initialWidth;
  let height = config.initialHeight;
  const unit = config.unit ?? 'միավոր';

  const wrap = el('div', 'lab');
  const missionCtrl = createMissionController(lab.missions, options);
  if (missionCtrl.element) {
    wrap.append(missionCtrl.element);
  }

  const controls = el('div', 'frac-controls');
  const wCtrl = createCounter(
    `Լայնություն (${unit})`,
    () => {
      if (width > 1) {
        width -= 1;
        render();
      }
    },
    () => {
      if (width < config.maxWidth) {
        width += 1;
        render();
      }
    },
  );
  const hCtrl = createCounter(
    `Բարձրություն (${unit})`,
    () => {
      if (height > 1) {
        height -= 1;
        render();
      }
    },
    () => {
      if (height < config.maxHeight) {
        height += 1;
        render();
      }
    },
  );
  controls.append(wCtrl.box, hCtrl.box);

  const grid = el('div', 'area-grid');
  grid.style.gridTemplateColumns = `repeat(${config.maxWidth}, minmax(0, 1fr))`;

  const cells: HTMLButtonElement[][] = [];
  for (let r = 1; r <= config.maxHeight; r += 1) {
    const rowCells: HTMLButtonElement[] = [];
    for (let c = 1; c <= config.maxWidth; c += 1) {
      const cell = el('button', 'area-cell');
      cell.type = 'button';
      cell.setAttribute('aria-label', `${c} × ${r}`);
      cell.addEventListener('click', () => {
        width = c;
        height = r;
        render();
      });
      grid.append(cell);
      rowCells.push(cell);
    }
    cells.push(rowCells);
  }

  const results = el('div', 'lab-results');
  const dimsCard = makeResultCard('Կողմերը');
  const areaCard = makeResultCard('Մակերեսը');
  const perimeterCard = makeResultCard('Պարագիծը');
  results.append(dimsCard.card, areaCard.card, perimeterCard.card);

  const actions = el('div', 'lab-actions');
  const resetButton = el('button', 'btn btn-ghost', 'Վերականգնել սկզբնական վիճակը');
  resetButton.type = 'button';
  actions.append(resetButton);

  const note = el('p', 'lab-note');

  const applyPreset = (preset: LabPreset): void => {
    if (!preset.values || preset.values.length < 2) {
      return;
    }
    width = clamp(Math.round(preset.values[0] as number), 1, config.maxWidth);
    height = clamp(Math.round(preset.values[1] as number), 1, config.maxHeight);
    render();
  };
  const presetBar = createPresetBar(lab.presets, applyPreset);

  wrap.append(controls, grid, results, note, actions);
  if (presetBar) {
    wrap.insertBefore(presetBar, controls);
  }

  function render(): void {
    wCtrl.val.textContent = String(width);
    wCtrl.dec.disabled = width <= 1;
    wCtrl.inc.disabled = width >= config.maxWidth;

    hCtrl.val.textContent = String(height);
    hCtrl.dec.disabled = height <= 1;
    hCtrl.inc.disabled = height >= config.maxHeight;

    for (let r = 1; r <= config.maxHeight; r += 1) {
      for (let c = 1; c <= config.maxWidth; c += 1) {
        const cell = cells[r - 1]?.[c - 1];
        if (!cell) {
          continue;
        }
        cell.classList.toggle('is-active', c <= width && r <= height);
      }
    }

    const area = width * height;
    const perimeter = 2 * (width + height);
    dimsCard.value.textContent = `${width} × ${height} ${unit}`;
    areaCard.value.textContent = `${area} քառ. ${unit}`;
    perimeterCard.value.textContent = `${perimeter} ${unit}`;
    note.textContent = `Սեղմիր ցանցի որևէ վանդակի վրա․ մակերեսը = ${width} × ${height} = ${area}, պարագիծը = 2 × (${width} + ${height}) = ${perimeter}։`;

    missionCtrl.evaluate({ values: [width, height], rect: { width, height } });
  }

  resetButton.addEventListener('click', () => {
    width = config.initialWidth;
    height = config.initialHeight;
    render();
  });

  render();
  return wrap;
}
