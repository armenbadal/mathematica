import type { FractionOperationsLab, LabPreset } from '../../types/schema';
import { el } from '../dom';
import { createMissionController } from './missionController';
import { clamp, createCounter, createPresetBar, makeResultCard } from './shared';
import { setMathText } from '../math';

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) [x, y] = [y, x % y];
  return x || 1;
}

function lcm(a: number, b: number): number {
  return (a * b) / gcd(a, b);
}

export function renderFractionOperations(lab: FractionOperationsLab): HTMLElement {
  const { config } = lab;
  let operation: '+' | '-' = '+';
  let firstNum = config.initialFirstNumerator;
  let firstDen = config.initialFirstDenominator;
  let secondNum = config.initialSecondNumerator;
  let secondDen = config.initialSecondDenominator;
  const wrap = el('div', 'lab');
  const missionCtrl = createMissionController(lab.missions);
  if (missionCtrl.element) wrap.append(missionCtrl.element);

  const controls = el('div', 'frac-controls');
  const firstNumCtrl = createCounter('Առաջին համարիչ', () => { if (firstNum > 0) { firstNum -= 1; render(); } }, () => { if (firstNum < firstDen) { firstNum += 1; render(); } });
  const firstDenCtrl = createCounter('Առաջին հայտարար', () => { if (firstDen > 2) { firstDen -= 1; firstNum = Math.min(firstNum, firstDen); render(); } }, () => { if (firstDen < config.maxDenominator) { firstDen += 1; render(); } });
  const secondNumCtrl = createCounter('Երկրորդ համարիչ', () => { if (secondNum > 0) { secondNum -= 1; render(); } }, () => { if (secondNum < secondDen) { secondNum += 1; render(); } });
  const secondDenCtrl = createCounter('Երկրորդ հայտարար', () => { if (secondDen > 2) { secondDen -= 1; secondNum = Math.min(secondNum, secondDen); render(); } }, () => { if (secondDen < config.maxDenominator) { secondDen += 1; render(); } });
  controls.append(firstNumCtrl.box, firstDenCtrl.box, secondNumCtrl.box, secondDenCtrl.box);

  const toggle = el('div', 'shape-toggle');
  const addBtn = el('button', 'btn btn-outline', '+ Գումարում');
  const subtractBtn = el('button', 'btn btn-outline', '− Հանում');
  addBtn.type = subtractBtn.type = 'button';
  toggle.append(addBtn, subtractBtn);
  addBtn.addEventListener('click', () => { operation = '+'; render(); });
  subtractBtn.addEventListener('click', () => { operation = '-'; render(); });

  const visual = el('div', 'fraction-operation-visual');
  const results = el('div', 'lab-results');
  const expressionCard = makeResultCard('Արտահայտություն');
  const commonCard = makeResultCard('Ընդհանուր հայտարար');
  const resultCard = makeResultCard('Պատասխան');
  results.append(expressionCard.card, commonCard.card, resultCard.card);
  const actions = el('div', 'lab-actions');
  const reset = el('button', 'btn btn-ghost', 'Վերականգնել սկզբնական վիճակը');
  reset.type = 'button';
  actions.append(reset);

  const applyPreset = (preset: LabPreset): void => {
    if (!preset.values || preset.values.length < 4) return;
    firstNum = clamp(Math.round(preset.values[0] as number), 0, config.maxDenominator);
    firstDen = clamp(Math.round(preset.values[1] as number), 2, config.maxDenominator);
    secondNum = clamp(Math.round(preset.values[2] as number), 0, config.maxDenominator);
    secondDen = clamp(Math.round(preset.values[3] as number), 2, config.maxDenominator);
    firstNum = Math.min(firstNum, firstDen);
    secondNum = Math.min(secondNum, secondDen);
    render();
  };
  const presetBar = createPresetBar(lab.presets, applyPreset);
  wrap.append(controls, toggle, visual, results, actions);
  if (presetBar) wrap.insertBefore(presetBar, controls);

  function render(): void {
    firstNumCtrl.val.textContent = String(firstNum);
    firstDenCtrl.val.textContent = String(firstDen);
    secondNumCtrl.val.textContent = String(secondNum);
    secondDenCtrl.val.textContent = String(secondDen);
    addBtn.classList.toggle('is-active', operation === '+');
    subtractBtn.classList.toggle('is-active', operation === '-');

    const commonDenominator = lcm(firstDen, secondDen);
    const rawNumerator = operation === '+' ? firstNum * (commonDenominator / firstDen) + secondNum * (commonDenominator / secondDen) : firstNum * (commonDenominator / firstDen) - secondNum * (commonDenominator / secondDen);
    const divisor = gcd(Math.abs(rawNumerator), commonDenominator);
    const resultNum = rawNumerator / divisor;
    const resultDen = commonDenominator / divisor;

    const rows = el('div', 'fraction-operation-equation');
    rows.append(el('strong', 'fraction-term', `${firstNum}/${firstDen}`));
    rows.append(el('strong', 'fraction-operation-sign', operation));
    rows.append(el('strong', 'fraction-term', `${secondNum}/${secondDen}`));
    rows.append(el('strong', 'fraction-operation-sign', '='));
    rows.append(el('strong', 'fraction-term is-result', rawNumerator < 0 ? '—' : `${resultNum}/${resultDen}`));
    visual.replaceChildren(rows);

    setMathText(
      expressionCard.value,
      `$\\frac{${firstNum}}{${firstDen}} ${operation} \\frac{${secondNum}}{${secondDen}}$`,
    );
    commonCard.value.textContent = String(commonDenominator);
    setMathText(
      resultCard.value,
      rawNumerator < 0 ? 'Բացասական արդյունք' : `$\\frac{${resultNum}}{${resultDen}}$`,
    );
    missionCtrl.evaluate({ values: [firstNum, firstDen, secondNum, secondDen], fraction: rawNumerator < 0 ? undefined : { numerator: resultNum, denominator: resultDen }, result: rawNumerator < 0 ? undefined : (rawNumerator / commonDenominator) });
  }

  reset.addEventListener('click', () => {
    operation = '+';
    firstNum = config.initialFirstNumerator;
    firstDen = config.initialFirstDenominator;
    secondNum = config.initialSecondNumerator;
    secondDen = config.initialSecondDenominator;
    render();
  });
  render();
  return wrap;
}
