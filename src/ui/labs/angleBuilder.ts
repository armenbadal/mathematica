import type { AngleBuilderLab, LabPreset } from '../../types/schema';
import { el } from '../dom';
import { createMissionController } from './missionController';
import { createPresetBar, createSlider, makeResultCard } from './shared';

export function renderAngleBuilder(lab: AngleBuilderLab): HTMLElement {
  const { config } = lab;
  let angle = config.initialAngle;
  const wrap = el('div', 'lab');
  const missionCtrl = createMissionController(lab.missions);
  if (missionCtrl.element) wrap.append(missionCtrl.element);

  const slider = createSlider('Անկյան մեծություն (աստիճան)', angle, config.minAngle, config.maxAngle, config.step ?? 5, () => {
    angle = Number(slider.input.value);
    render();
  });
  slider.input.addEventListener('input', () => {
    angle = Number(slider.input.value);
    render();
  });
  const stage = el('div', 'angle-stage');
  const svgNS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(svgNS, 'svg');
  svg.setAttribute('viewBox', '0 0 260 220');
  svg.setAttribute('class', 'angle-svg');
  const base = document.createElementNS(svgNS, 'line');
  base.setAttribute('x1', '130'); base.setAttribute('y1', '170'); base.setAttribute('x2', '230'); base.setAttribute('y2', '170');
  base.setAttribute('class', 'angle-line');
  const radians = (angle * Math.PI) / 180;
  const arm = document.createElementNS(svgNS, 'line');
  arm.setAttribute('x1', '130'); arm.setAttribute('y1', '170');
  arm.setAttribute('x2', String(130 + 100 * Math.cos(radians)));
  arm.setAttribute('y2', String(170 - 100 * Math.sin(radians)));
  arm.setAttribute('class', 'angle-arm');
  const arc = document.createElementNS(svgNS, 'path');
  const r = 46;
  const endX = 130 + r * Math.cos(radians);
  const endY = 170 - r * Math.sin(radians);
  arc.setAttribute('d', `M 176 170 A ${r} ${r} 0 ${angle > 180 ? 1 : 0} 0 ${endX} ${endY}`);
  arc.setAttribute('class', 'angle-arc');
  svg.append(base, arm, arc);
  stage.append(svg);

  const results = el('div', 'lab-results');
  const angleCard = makeResultCard('Անկյուն');
  const typeCard = makeResultCard('Տեսակ');
  const targetCard = makeResultCard('Թիրախ');
  results.append(angleCard.card, typeCard.card, targetCard.card);
  const actions = el('div', 'lab-actions');
  const reset = el('button', 'btn btn-ghost', 'Վերականգնել սկզբնական վիճակը');
  reset.type = 'button';
  actions.append(reset);

  const applyPreset = (preset: LabPreset): void => {
    if (!preset.values || preset.values.length === 0) return;
    angle = Math.max(config.minAngle, Math.min(config.maxAngle, Math.round(preset.values[0] as number)));
    slider.input.value = String(angle);
    render();
  };
  const presetBar = createPresetBar(lab.presets, applyPreset);
  wrap.append(slider.field, stage, results, actions);
  if (presetBar) wrap.insertBefore(presetBar, slider.field);

  function render(): void {
    slider.output.textContent = `${angle}°`;
    slider.syncStepButtons();
    arm.setAttribute('x2', String(130 + 100 * Math.cos((angle * Math.PI) / 180)));
    arm.setAttribute('y2', String(170 - 100 * Math.sin((angle * Math.PI) / 180)));
    const radiansNow = (angle * Math.PI) / 180;
    const endXNow = 130 + 46 * Math.cos(radiansNow);
    const endYNow = 170 - 46 * Math.sin(radiansNow);
    arc.setAttribute('d', `M 176 170 A 46 46 0 ${angle > 180 ? 1 : 0} 0 ${endXNow} ${endYNow}`);
    const type = angle < 90 ? 'Սուր' : angle === 90 ? 'Ուղիղ' : angle < 180 ? 'Բութ' : 'Ձգված';
    angleCard.value.textContent = `${angle}°`;
    typeCard.value.textContent = type;
    targetCard.value.textContent = config.targetAngle !== undefined ? `${config.targetAngle}°` : 'Փորձիր 0°–180°';
    missionCtrl.evaluate({ values: [angle], composed: angle, result: angle });
  }

  reset.addEventListener('click', () => { angle = config.initialAngle; slider.input.value = String(angle); render(); });
  render();
  return wrap;
}
