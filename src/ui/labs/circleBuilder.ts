import type { CircleBuilderLab, LabPreset } from '../../types/schema';
import { el } from '../dom';
import { createMissionController, type LabRenderOptions } from './missionController';
import { createPresetBar, createSlider, makeResultCard } from './shared';

export function renderCircleBuilder(lab: CircleBuilderLab, options?: LabRenderOptions): HTMLElement {
  const { config } = lab;
  let radius = config.initialRadius;
  const unit = config.unit ?? 'միավոր';
  const wrap = el('div', 'lab');
  const missionCtrl = createMissionController(lab.missions, options);
  if (missionCtrl.element) wrap.append(missionCtrl.element);

  const slider = createSlider(`Շառավիղ (${unit})`, radius, 1, config.maxRadius, 1, () => { radius = Number(slider.input.value); render(); });
  slider.input.addEventListener('input', () => { radius = Number(slider.input.value); render(); });
  const stage = el('div', 'circle-stage');
  const circle = el('div', 'circle-shape');
  const center = el('span', 'circle-center');
  circle.append(center);
  stage.append(circle);

  const results = el('div', 'lab-results');
  const radiusCard = makeResultCard('Շառավիղ');
  const diameterCard = makeResultCard('Տրամագիծ');
  const circumferenceCard = makeResultCard('Շրջագիծ ≈');
  results.append(radiusCard.card, diameterCard.card, circumferenceCard.card);
  const actions = el('div', 'lab-actions');
  const reset = el('button', 'btn btn-ghost', 'Վերականգնել սկզբնական վիճակը');
  reset.type = 'button';
  actions.append(reset);

  const applyPreset = (preset: LabPreset): void => {
    if (!preset.values || preset.values.length === 0) return;
    radius = Math.max(1, Math.min(config.maxRadius, Math.round(preset.values[0] as number)));
    slider.input.value = String(radius);
    render();
  };
  const presetBar = createPresetBar(lab.presets, applyPreset);
  wrap.append(slider.field, stage, results, actions);
  if (presetBar) wrap.insertBefore(presetBar, slider.field);

  function render(): void {
    slider.output.textContent = `${radius} ${unit}`;
    slider.syncStepButtons();
    const size = 40 + radius * 11;
    circle.style.width = `${size}px`;
    circle.style.height = `${size}px`;
    radiusCard.value.textContent = `${radius} ${unit}`;
    diameterCard.value.textContent = `${radius * 2} ${unit}`;
    circumferenceCard.value.textContent = `${(2 * Math.PI * radius).toFixed(1)} ${unit}`;
    missionCtrl.evaluate({ values: [radius], composed: radius * 2, result: radius * 2 });
  }

  reset.addEventListener('click', () => { radius = config.initialRadius; slider.input.value = String(radius); render(); });
  render();
  return wrap;
}
