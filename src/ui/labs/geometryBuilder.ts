import type { GeometryBuilderLab, LabPreset } from '../../types/schema';
import { el } from '../dom';
import { createMissionController, type LabRenderOptions } from './missionController';
import { clamp, createCounter, createPresetBar, makeResultCard } from './shared';

export function renderGeometryBuilder(lab: GeometryBuilderLab, options?: LabRenderOptions): HTMLElement {
  const { config } = lab;
  let width = config.initialWidth;
  let height = config.initialHeight;
  let shape: 'rectangle' | 'right-triangle' = 'rectangle';
  const unit = config.unit ?? 'միավոր';
  const wrap = el('div', 'lab');
  const missionCtrl = createMissionController(lab.missions, options);
  if (missionCtrl.element) wrap.append(missionCtrl.element);

  const controls = el('div', 'frac-controls');
  const widthCtrl = createCounter(`Լայնություն (${unit})`, () => { if (width > 1) { width -= 1; render(); } }, () => { if (width < config.maxWidth) { width += 1; render(); } });
  const heightCtrl = createCounter(`Բարձրություն (${unit})`, () => { if (height > 1) { height -= 1; render(); } }, () => { if (height < config.maxHeight) { height += 1; render(); } });
  const toggles = el('div', 'shape-toggle');
  const rectBtn = el('button', 'btn btn-outline', 'Ուղղանկյուն');
  const triangleBtn = el('button', 'btn btn-outline', 'Ուղղանկյուն եռանկյուն');
  rectBtn.type = triangleBtn.type = 'button';
  rectBtn.addEventListener('click', () => { shape = 'rectangle'; render(); });
  triangleBtn.addEventListener('click', () => { shape = 'right-triangle'; render(); });
  toggles.append(rectBtn, triangleBtn);
  controls.append(widthCtrl.box, heightCtrl.box, toggles);

  const stage = el('div', 'geometry-stage');
  const results = el('div', 'lab-results');
  const shapeCard = makeResultCard('Պատկեր');
  const areaCard = makeResultCard('Մակերես');
  const perimeterCard = makeResultCard(shape === 'rectangle' ? 'Պարագիծ' : 'Ընտրված կողմերի գումար');
  results.append(shapeCard.card, areaCard.card, perimeterCard.card);
  const actions = el('div', 'lab-actions');
  const reset = el('button', 'btn btn-ghost', 'Վերականգնել սկզբնական վիճակը');
  reset.type = 'button';
  actions.append(reset);

  const applyPreset = (preset: LabPreset): void => {
    if (!preset.values || preset.values.length < 2) return;
    width = clamp(Math.round(preset.values[0] as number), 1, config.maxWidth);
    height = clamp(Math.round(preset.values[1] as number), 1, config.maxHeight);
    render();
  };
  const presetBar = createPresetBar(lab.presets, applyPreset);
  wrap.append(controls, stage, results, actions);
  if (presetBar) wrap.insertBefore(presetBar, controls);

  function render(): void {
    widthCtrl.val.textContent = String(width);
    heightCtrl.val.textContent = String(height);
    widthCtrl.dec.disabled = width <= 1;
    widthCtrl.inc.disabled = width >= config.maxWidth;
    heightCtrl.dec.disabled = height <= 1;
    heightCtrl.inc.disabled = height >= config.maxHeight;
    rectBtn.classList.toggle('is-active', shape === 'rectangle');
    triangleBtn.classList.toggle('is-active', shape === 'right-triangle');

    const scaledWidth = 42 + width * 12;
    const scaledHeight = 42 + height * 12;
    if (shape === 'rectangle') {
      const svg = el('div', 'geometry-shape rectangle-shape');
      svg.style.width = `${scaledWidth}px`;
      svg.style.height = `${scaledHeight}px`;
      svg.setAttribute('aria-label', `${width} × ${height} ուղղանկյուն`);
      stage.replaceChildren(svg);
      shapeCard.value.textContent = 'Ուղղանկյուն';
    } else {
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('viewBox', `0 0 ${scaledWidth + 20} ${scaledHeight + 20}`);
      svg.setAttribute('class', 'geometry-triangle');
      const points = `10,${scaledHeight + 10} ${scaledWidth + 10},${scaledHeight + 10} 10,10`;
      const polygon = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
      polygon.setAttribute('points', points);
      polygon.setAttribute('class', 'triangle-polygon');
      svg.append(polygon);
      stage.replaceChildren(svg);
      shapeCard.value.textContent = 'Ուղղանկյուն եռանկյուն';
    }
    const area = shape === 'rectangle' ? width * height : Math.floor((width * height) / 2);
    const perimeter = shape === 'rectangle' ? 2 * (width + height) : width + height + Math.round(Math.sqrt(width * width + height * height));
    areaCard.value.textContent = `${area} քառ. ${unit}`;
    perimeterCard.value.textContent = `${perimeter} ${unit}`;
    missionCtrl.evaluate({ values: [width, height], rect: { width, height } });
  }

  reset.addEventListener('click', () => { width = config.initialWidth; height = config.initialHeight; shape = 'rectangle'; render(); });
  render();
  return wrap;
}
