import type { FractionEquivalenceLab, LabPreset } from '../../types/schema';
import { el } from '../dom';
import { createMissionController, type LabRenderOptions } from './missionController';
import { clamp, createCounter, createPresetBar, makeResultCard } from './shared';
import { setMathText } from '../math';

export function renderFractionEquivalence(lab: FractionEquivalenceLab, options?: LabRenderOptions): HTMLElement {
  const { config } = lab;
  let denominator = config.initialDenominator;
  let numerator = clamp(config.initialNumerator, 0, denominator);
  const wrap = el('div', 'lab');
  const missionCtrl = createMissionController(lab.missions, options);
  if (missionCtrl.element) wrap.append(missionCtrl.element);

  const controls = el('div', 'frac-controls');
  const num = createCounter('Համարիչ', () => { if (numerator > 0) { numerator -= 1; render(); } }, () => { if (numerator < denominator) { numerator += 1; render(); } });
  const den = createCounter('Հայտարար', () => { if (denominator > 2) { denominator -= 1; numerator = Math.min(numerator, denominator); render(); } }, () => { if (denominator < config.maxDenominator) { denominator += 1; render(); } });
  controls.append(num.box, den.box);

  const visual = el('div', 'equiv-visual');
  const results = el('div', 'lab-results');
  const fractionCard = makeResultCard('Կոտորակը');
  const percentCard = makeResultCard('Տոկոսային մոտավորություն');
  const targetCard = makeResultCard(config.targetNumerator !== undefined && config.targetDenominator !== undefined ? 'Նպատակային կոտորակ' : 'Կրկնելի մոդել');
  results.append(fractionCard.card, percentCard.card, targetCard.card);

  const actions = el('div', 'lab-actions');
  const reset = el('button', 'btn btn-ghost', 'Վերականգնել սկզբնական վիճակը');
  reset.type = 'button';
  actions.append(reset);

  const applyPreset = (preset: LabPreset): void => {
    if (!preset.values || preset.values.length < 2) return;
    numerator = clamp(Math.round(preset.values[0] as number), 0, config.maxDenominator);
    denominator = clamp(Math.round(preset.values[1] as number), 2, config.maxDenominator);
    numerator = Math.min(numerator, denominator);
    render();
  };
  const presetBar = createPresetBar(lab.presets, applyPreset);
  wrap.append(controls, visual, results, actions);
  if (presetBar) wrap.insertBefore(presetBar, controls);

  function render(): void {
    num.val.textContent = String(numerator);
    den.val.textContent = String(denominator);
    num.dec.disabled = numerator <= 0;
    num.inc.disabled = numerator >= denominator;
    den.dec.disabled = denominator <= 2;
    den.inc.disabled = denominator >= config.maxDenominator;

    const bar = el('div', 'equiv-bar');
    for (let i = 0; i < denominator; i += 1) {
      const slice = el('button', `equiv-slice${i < numerator ? ' is-filled' : ''}`, '');
      slice.type = 'button';
      slice.setAttribute('aria-label', `${i + 1}-րդ մասը`);
      slice.addEventListener('click', () => { numerator = i + 1 === numerator ? i : i + 1; render(); });
      bar.append(slice);
    }
    visual.replaceChildren(bar);
    setMathText(fractionCard.value, `$\\frac{${numerator}}{${denominator}}$`);
    percentCard.value.textContent = `${Math.round((numerator / denominator) * 100)}%`;
    targetCard.value.textContent =
      config.targetNumerator !== undefined && config.targetDenominator !== undefined
        ? `${config.targetNumerator}/${config.targetDenominator}`
        : 'Նույն մեծությունը տարբեր բաժանումներով';
    missionCtrl.evaluate({ values: [numerator, denominator], fraction: { numerator, denominator } });
  }

  reset.addEventListener('click', () => { denominator = config.initialDenominator; numerator = clamp(config.initialNumerator, 0, denominator); render(); });
  render();
  return wrap;
}
