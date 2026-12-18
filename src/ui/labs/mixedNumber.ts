import type { LabPreset, MixedNumberLab } from '../../types/schema';
import { el } from '../dom';
import { createMissionController, type LabRenderOptions } from './missionController';
import { clamp, createCounter, createPresetBar, makeResultCard } from './shared';
import { setMathText } from '../math';

export function renderMixedNumber(lab: MixedNumberLab, options?: LabRenderOptions): HTMLElement {
  const { config } = lab;
  let whole = config.initialWhole;
  let numerator = config.initialNumerator;
  let denominator = config.initialDenominator;
  const wrap = el('div', 'lab');
  const missionCtrl = createMissionController(lab.missions, options);
  if (missionCtrl.element) wrap.append(missionCtrl.element);

  const controls = el('div', 'frac-controls');
  const wholeCtrl = createCounter('Ամբողջ մաս', () => { if (whole > 0) { whole -= 1; render(); } }, () => { if (whole < config.maxWhole) { whole += 1; render(); } });
  const numCtrl = createCounter('Կոտորակային համարիչ', () => { if (numerator > 0) { numerator -= 1; render(); } }, () => { if (numerator < denominator - 1) { numerator += 1; render(); } });
  const denCtrl = createCounter('Հայտարար', () => { if (denominator > 2) { denominator -= 1; numerator = Math.min(numerator, denominator - 1); render(); } }, () => { if (denominator < config.maxDenominator) { denominator += 1; render(); } });
  controls.append(wholeCtrl.box, numCtrl.box, denCtrl.box);

  const visual = el('div', 'mixed-visual');
  const results = el('div', 'lab-results');
  const mixedCard = makeResultCard('Խառը թիվ');
  const improperCard = makeResultCard('Անկանոն կոտորակ');
  const totalCard = makeResultCard('Ամբողջ միավորներով');
  results.append(mixedCard.card, improperCard.card, totalCard.card);
  const actions = el('div', 'lab-actions');
  const reset = el('button', 'btn btn-ghost', 'Վերականգնել սկզբնական վիճակը');
  reset.type = 'button';
  actions.append(reset);

  const applyPreset = (preset: LabPreset): void => {
    if (!preset.values || preset.values.length < 3) return;
    whole = clamp(Math.round(preset.values[0] as number), 0, config.maxWhole);
    numerator = clamp(Math.round(preset.values[1] as number), 0, config.maxDenominator - 1);
    denominator = clamp(Math.round(preset.values[2] as number), 2, config.maxDenominator);
    numerator = Math.min(numerator, denominator - 1);
    render();
  };
  const presetBar = createPresetBar(lab.presets, applyPreset);
  wrap.append(controls, visual, results, actions);
  if (presetBar) wrap.insertBefore(presetBar, controls);

  function render(): void {
    wholeCtrl.val.textContent = String(whole);
    numCtrl.val.textContent = String(numerator);
    denCtrl.val.textContent = String(denominator);
    numCtrl.dec.disabled = numerator <= 0;
    numCtrl.inc.disabled = numerator >= denominator - 1;
    denCtrl.dec.disabled = denominator <= 2;
    denCtrl.inc.disabled = denominator >= config.maxDenominator;
    const pieces = el('div', 'mixed-pieces');
    pieces.append(el('strong', 'mixed-whole', String(whole)));
    const fractionBar = el('div', 'mixed-fraction-bar');
    for (let i = 0; i < denominator; i += 1) {
      fractionBar.append(el('span', `mixed-fraction-part${i < numerator ? ' is-filled' : ''}`));
    }
    pieces.append(fractionBar);
    pieces.append(el('span', 'mixed-fraction-text', `${numerator}/${denominator}`));
    visual.replaceChildren(pieces);
    const improper = whole * denominator + numerator;
    setMathText(mixedCard.value, `${whole}$\\frac{${numerator}}{${denominator}}$`);
    setMathText(improperCard.value, `$\\frac{${improper}}{${denominator}}$`);
    setMathText(totalCard.value, `$${whole}+\\frac{${numerator}}{${denominator}}$`);
    missionCtrl.evaluate({ values: [whole, numerator, denominator], fraction: { numerator: improper, denominator }, composed: whole, result: improper });
  }

  reset.addEventListener('click', () => { whole = config.initialWhole; numerator = config.initialNumerator; denominator = config.initialDenominator; render(); });
  render();
  return wrap;
}
