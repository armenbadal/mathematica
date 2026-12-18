import type { AngleBuilderLab, LabPreset } from '../../types/schema';
import { el } from '../dom';
import { createMissionController, type LabRenderOptions } from './missionController';
import { clamp, createPresetBar, createSlider, makeResultCard } from './shared';

const SVG_NS = 'http://www.w3.org/2000/svg';

function svgEl(tag: string, attrs: Record<string, string>): SVGElement {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [key, value] of Object.entries(attrs)) {
    node.setAttribute(key, value);
  }
  return node;
}

export function renderAngleBuilder(lab: AngleBuilderLab, options?: LabRenderOptions): HTMLElement {
  const { config } = lab;
  const minAngle = config.minAngle;
  const maxAngle = config.maxAngle;
  const step = config.step ?? 5;
  const initialMode = config.mode === 'measure' ? 'measure' : 'construct';
  const canSwitchMode = config.mode === 'both';
  let mode: 'construct' | 'measure' = initialMode;
  let angle = clamp(config.initialAngle, minAngle, maxAngle);
  let measuredAngle = clamp(config.measureAngle ?? config.initialAngle, minAngle, maxAngle);
  let submitted: number | null = null;

  const wrap = el('div', 'lab');
  const missionCtrl = createMissionController(lab.missions, options);
  if (missionCtrl.element) wrap.append(missionCtrl.element);

  const modeToggle = el('div', 'shape-toggle angle-mode-toggle');
  const constructBtn = el('button', 'btn btn-outline', 'Կառուցել');
  const measureBtn = el('button', 'btn btn-outline', 'Չափել');
  constructBtn.type = measureBtn.type = 'button';
  modeToggle.append(constructBtn, measureBtn);
  modeToggle.hidden = !canSwitchMode;

  const slider = createSlider(
    'Անկյան մեծություն (աստիճան)',
    angle,
    minAngle,
    maxAngle,
    step,
    () => {
      angle = Number(slider.input.value);
      render();
    },
  );
  slider.input.addEventListener('input', () => {
    angle = Number(slider.input.value);
    render();
  });

  const measureBox = el('div', 'angle-measure-answer');
  const measureLabel = el('label', 'angle-measure-label', 'Գրի՛ր անկյան աստիճանային չափը');
  const measureRow = el('div', 'angle-measure-row');
  const measureInput = el('input', 'angle-measure-input');
  measureInput.type = 'number';
  measureInput.min = '0';
  measureInput.max = '180';
  measureInput.step = '1';
  measureInput.inputMode = 'numeric';
  measureInput.setAttribute('aria-label', 'Անկյան աստիճանային չափը');
  const measureUnit = el('span', 'angle-measure-unit', '°');
  const checkBtn = el('button', 'btn btn-outline', 'Ստուգել');
  checkBtn.type = 'button';
  const feedback = el('p', 'angle-measure-feedback');
  feedback.setAttribute('aria-live', 'polite');
  measureRow.append(measureInput, measureUnit, checkBtn);
  measureBox.append(measureLabel, measureRow, feedback);
  measureLabel.htmlFor = 'angle-measure-input';
  measureInput.id = 'angle-measure-input';

  const stage = el('div', 'angle-stage');
  const svg = svgEl('svg', {
    viewBox: '0 0 360 270',
    class: 'angle-svg',
    role: 'img',
    'aria-label': 'Անկյունաչափով անկյան մոդել',
  });
  const vx = 180;
  const vy = 215;
  const protractorR = 130;
  const armLength = 124;
  const arcR = 46;

  const protractorBody = svgEl('path', {
    d: `M ${vx - protractorR} ${vy} A ${protractorR} ${protractorR} 0 0 1 ${vx + protractorR} ${vy} Z`,
    fill: '#f1f5f9',
    'fill-opacity': '0.82',
    stroke: '#64748b',
    'stroke-width': '1.5',
  });
  svg.append(protractorBody);

  for (let deg = 0; deg <= 180; deg += 5) {
    const rad = (deg * Math.PI) / 180;
    const major = deg % 10 === 0;
    const inner = protractorR - (major ? 14 : 7);
    svg.append(
      svgEl('line', {
        x1: String(vx + inner * Math.cos(rad)),
        y1: String(vy - inner * Math.sin(rad)),
        x2: String(vx + protractorR * Math.cos(rad)),
        y2: String(vy - protractorR * Math.sin(rad)),
        stroke: major ? '#475569' : '#94a3b8',
        'stroke-width': major ? '1.2' : '0.8',
      }),
    );
    if (deg % 10 === 0) {
      const label = svgEl('text', {
        x: String(vx + (protractorR - 27) * Math.cos(rad)),
        y: String(vy - (protractorR - 27) * Math.sin(rad)),
        'text-anchor': 'middle',
        'dominant-baseline': 'middle',
        'font-size': '7.5',
        fill: '#475569',
      });
      label.textContent = String(deg);
      svg.append(label);
    }
  }
  svg.append(
    svgEl('line', {
      x1: String(vx),
      y1: String(vy),
      x2: String(vx + protractorR + 4),
      y2: String(vy),
      stroke: '#334155',
      'stroke-width': '3.5',
      'stroke-linecap': 'round',
    }),
  );
  const arm = svgEl('line', {
    x1: String(vx),
    y1: String(vy),
    x2: String(vx + armLength),
    y2: String(vy),
    stroke: '#2f5fa8',
    'stroke-width': '3.5',
    'stroke-linecap': 'round',
  });
  const arc = svgEl('path', {
    d: '',
    fill: 'none',
    stroke: '#c98a2e',
    'stroke-width': '4',
  });
  const vertexDot = svgEl('circle', {
    cx: String(vx),
    cy: String(vy),
    r: '5',
    fill: '#1e293b',
  });
  svg.append(arm, arc, vertexDot);
  stage.append(svg);

  const results = el('div', 'lab-results');
  const angleCard = makeResultCard('Անկյուն');
  const typeCard = makeResultCard('Տեսակ');
  const targetCard = makeResultCard('Թիրախ');
  results.append(angleCard.card, typeCard.card, targetCard.card);

  const note = el(
    'p',
    'lab-note',
    'Անկյունաչափի կենտրոնը դիր անկյան գագաթին, իսկ զրոյական գիծը՝ անկյան մի կողմի երկայնքով։',
  );
  const actions = el('div', 'lab-actions');
  const reset = el('button', 'btn btn-ghost', 'Վերականգնել սկզբնական վիճակը');
  reset.type = 'button';
  actions.append(reset);

  const applyPreset = (preset: LabPreset): void => {
    if (!preset.values || preset.values.length === 0) return;
    const value = clamp(Math.round(preset.values[0] as number), minAngle, maxAngle);
    if (mode === 'construct') {
      angle = value;
      slider.input.value = String(angle);
    } else {
      measuredAngle = value;
      submitted = null;
      measureInput.value = '';
      feedback.textContent = '';
    }
    render();
  };
  const presetBar = createPresetBar(lab.presets, applyPreset);
  wrap.append(modeToggle, slider.field, measureBox, stage, results, note, actions);
  if (presetBar) wrap.insertBefore(presetBar, modeToggle);

  const updateSnapshot = (): void => {
    if (mode === 'construct') {
      missionCtrl.evaluate({ values: [angle], composed: angle, result: angle, mode: 'construct' });
    } else {
      missionCtrl.evaluate({
        values: submitted === null ? [] : [submitted],
        result: submitted ?? undefined,
        mode: 'measure',
      });
    }
  };

  checkBtn.addEventListener('click', () => {
    const raw = measureInput.value.trim();
    if (raw.length === 0 || !Number.isFinite(Number(raw))) {
      submitted = null;
      feedback.textContent = 'Գրի՛ր չափը աստիճաններով։';
      feedback.className = 'angle-measure-feedback is-error';
      updateSnapshot();
      return;
    }
    const answer = Number(raw);
    submitted = answer;
    if (Math.abs(answer - measuredAngle) < 1e-9) {
      feedback.textContent = `Ճիշտ է․ անկյունը ${measuredAngle}° է։`;
      feedback.className = 'angle-measure-feedback is-success';
    } else {
      feedback.textContent = 'Դեռ ճիշտ չէ։ Ստուգիր անկյունաչափի տեղադրումը և սանդղակի ցուցմունքը։';
      feedback.className = 'angle-measure-feedback is-error';
    }
    updateSnapshot();
  });

  constructBtn.addEventListener('click', () => {
    if (mode === 'construct') return;
    mode = 'construct';
    submitted = null;
    measureInput.value = '';
    feedback.textContent = '';
    render();
  });
  measureBtn.addEventListener('click', () => {
    if (mode === 'measure') return;
    mode = 'measure';
    submitted = null;
    measureInput.value = '';
    feedback.textContent = '';
    render();
  });

  function render(): void {
    modeToggle.hidden = !canSwitchMode;
    constructBtn.classList.toggle('is-active', mode === 'construct');
    measureBtn.classList.toggle('is-active', mode === 'measure');
    constructBtn.setAttribute('aria-pressed', String(mode === 'construct'));
    measureBtn.setAttribute('aria-pressed', String(mode === 'measure'));
    slider.field.hidden = mode !== 'construct';
    measureBox.hidden = mode !== 'measure';
    results.hidden = mode !== 'construct';

    const shownAngle = mode === 'construct' ? angle : measuredAngle;
    const rad = (shownAngle * Math.PI) / 180;
    arm.setAttribute('x2', String(vx + armLength * Math.cos(rad)));
    arm.setAttribute('y2', String(vy - armLength * Math.sin(rad)));
    const endX = vx + arcR * Math.cos(rad);
    const endY = vy - arcR * Math.sin(rad);
    arc.setAttribute('d', `M ${vx + arcR} ${vy} A ${arcR} ${arcR} 0 0 0 ${endX} ${endY}`);

    if (mode === 'construct') {
      slider.input.value = String(angle);
      slider.output.textContent = `${angle}°`;
      slider.syncStepButtons();
      const type = angle < 90 ? 'Սուր' : angle === 90 ? 'Ուղիղ' : angle < 180 ? 'Բութ' : 'Փռված';
      angleCard.value.textContent = `${angle}°`;
      typeCard.value.textContent = type;
      targetCard.value.textContent =
        config.targetAngle !== undefined ? `${config.targetAngle}°` : 'Փորձիր 0°–180°';
    }
    updateSnapshot();
  }

  reset.addEventListener('click', () => {
    angle = clamp(config.initialAngle, minAngle, maxAngle);
    measuredAngle = clamp(config.measureAngle ?? config.initialAngle, minAngle, maxAngle);
    submitted = null;
    measureInput.value = '';
    feedback.textContent = '';
    feedback.className = 'angle-measure-feedback';
    render();
  });

  render();
  return wrap;
}
