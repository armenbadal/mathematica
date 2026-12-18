import type { FractionBuilderLab, LabPreset } from '../../types/schema';
import { el } from '../dom';
import { createMissionController, type LabRenderOptions } from './missionController';
import { clamp, createCounter, createPresetBar, createSlider, formatDecimal, makeResultCard } from './shared';
import { setMathText } from '../math';

function formatValueNumber(value: number): string {
  return Number.isInteger(value) ? String(value) : formatDecimal(value, 2);
}

export function renderFractionBuilder(lab: FractionBuilderLab, options?: LabRenderOptions): HTMLElement {
  const { config } = lab;
  let denominator = config.initialDenominator;
  let numerator = clamp(config.initialNumerator, 0, denominator);
  let shape: 'bar' | 'circle' = config.shape ?? 'bar';
  const hasWholeModel = config.maxWhole !== undefined;
  const maxWhole = config.maxWhole ?? 100;
  const valueStep = config.valueStep ?? 1;
  let mode: 'whole-known' | 'part-known' = config.initialMode ?? 'whole-known';
  let wholeValue = clamp(config.initialWhole ?? Math.min(100, maxWhole), 0, maxWhole);
  let partValue = (wholeValue * numerator) / denominator;

  const wrap = el('div', 'lab');
  const missionCtrl = createMissionController(lab.missions, options);
  if (missionCtrl.element) {
    wrap.append(missionCtrl.element);
  }

  const topControls = el('div', 'frac-controls');
  const numCtrl = createCounter(
    'Համարիչ (վերցրած մասեր)',
    () => {
      if (numerator > 0) {
        numerator -= 1;
        render();
      }
    },
    () => {
      if (numerator < denominator) {
        numerator += 1;
        render();
      }
    },
  );
  const denCtrl = createCounter(
    'Հայտարար (ընդամենը մաս)',
    () => {
      if (denominator > 2) {
        denominator -= 1;
        numerator = Math.min(numerator, denominator);
        render();
      }
    },
    () => {
      if (denominator < config.maxDenominator) {
        denominator += 1;
        render();
      }
    },
  );

  const shapeToggle = el('div', 'frac-shape-toggle');
  const barModeBtn = el('button', 'btn btn-outline', 'Շերտ');
  barModeBtn.type = 'button';
  const circleModeBtn = el('button', 'btn btn-outline', 'Շրջան');
  circleModeBtn.type = 'button';
  shapeToggle.append(barModeBtn, circleModeBtn);
  topControls.append(numCtrl.box, denCtrl.box, shapeToggle);

  const modeToggle = el('div', 'frac-shape-toggle frac-mode-toggle');
  const wholeKnownBtn = el('button', 'btn btn-outline', 'Հայտնի է ամբողջը');
  wholeKnownBtn.type = 'button';
  const partKnownBtn = el('button', 'btn btn-outline', 'Հայտնի է մասը');
  partKnownBtn.type = 'button';
  modeToggle.append(wholeKnownBtn, partKnownBtn);
  modeToggle.hidden = !hasWholeModel;

  let valueSlider: ReturnType<typeof createSlider> | null = null;
  let sliderLabel: HTMLElement | null = null;
  const valueControls = el('div', 'frac-value-controls');
  if (hasWholeModel) {
    valueSlider = createSlider(
      'Ամբողջի արժեքը',
      wholeValue,
      0,
      maxWhole,
      valueStep,
      () => {
        if (!valueSlider) {
          return;
        }
        const next = Number(valueSlider.input.value);
        if (mode === 'whole-known') {
          wholeValue = next;
        } else {
          partValue = next;
        }
        render();
      },
    );
    sliderLabel = valueSlider.field.querySelector('.lab-slider-label') as HTMLElement | null;
    valueSlider.input.addEventListener('input', () => {
      if (!valueSlider) {
        return;
      }
      const next = Number(valueSlider.input.value);
      if (mode === 'whole-known') {
        wholeValue = next;
      } else {
        partValue = next;
      }
      render();
    });
    valueControls.append(modeToggle, valueSlider.field);
  }

  const visualHost = el('div', 'frac-visual-host');
  const results = el('div', 'lab-results');
  const fractionCard = makeResultCard('Կոտորակը');
  const remainingCard = makeResultCard('Մնացած մասը');
  const halfCompareCard = makeResultCard('Համեմատում կեսի հետ');
  const wholeCard = makeResultCard('Ամբողջը');
  const partCard = makeResultCard('Մասը');
  if (hasWholeModel) {
    results.append(wholeCard.card, partCard.card);
  }
  results.append(fractionCard.card, remainingCard.card, halfCompareCard.card);

  const actions = el('div', 'lab-actions');
  const resetButton = el('button', 'btn btn-ghost', 'Վերականգնել սկզբնական վիճակը');
  resetButton.type = 'button';
  actions.append(resetButton);

  const note = el('p', 'lab-note', 'Սեղմիր մասերի վրա՝ ներկելու կամ մաքրելու համար։');

  const applyPreset = (preset: LabPreset): void => {
    if (!preset.values || preset.values.length < 2) {
      return;
    }
    denominator = clamp(Math.round(preset.values[1] as number), 2, config.maxDenominator);
    numerator = clamp(Math.round(preset.values[0] as number), 0, denominator);
    if (hasWholeModel && preset.values[2] !== undefined) {
      wholeValue = clamp(Math.round(preset.values[2] as number), 0, maxWhole);
      partValue = (wholeValue * numerator) / denominator;
    }
    render();
  };
  const presetBar = createPresetBar(lab.presets, applyPreset);

  wrap.append(topControls);
  if (hasWholeModel) {
    wrap.append(valueControls);
  }
  wrap.append(visualHost, results, note, actions);
  if (presetBar) {
    wrap.insertBefore(presetBar, topControls);
  }

  const renderBarPieces = (): HTMLElement => {
    const grid = el('div', 'frac-bar');
    for (let i = 0; i < denominator; i += 1) {
      const filled = i < numerator;
      const cell = el('button', `frac-slice${filled ? ' is-filled' : ''}`, String(i + 1));
      cell.type = 'button';
      cell.setAttribute('aria-pressed', String(filled));
      cell.addEventListener('click', () => {
        numerator = i + 1 === numerator ? i : i + 1;
        render();
      });
      grid.append(cell);
    }
    return grid;
  };

  const renderCirclePieces = (): HTMLElement => {
    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('viewBox', '0 0 220 220');
    svg.setAttribute('class', 'frac-circle-svg');
    const cx = 110;
    const cy = 110;
    const r = 92;

    for (let i = 0; i < denominator; i += 1) {
      const startAngle = (i / denominator) * Math.PI * 2 - Math.PI / 2;
      const endAngle = ((i + 1) / denominator) * Math.PI * 2 - Math.PI / 2;
      const x1 = cx + r * Math.cos(startAngle);
      const y1 = cy + r * Math.sin(startAngle);
      const x2 = cx + r * Math.cos(endAngle);
      const y2 = cy + r * Math.sin(endAngle);
      const largeArc = endAngle - startAngle > Math.PI ? 1 : 0;

      const path = document.createElementNS(svgNS, 'path');
      path.setAttribute(
        'd',
        `M ${cx} ${cy} L ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z`,
      );
      path.setAttribute('class', `frac-pie-slice${i < numerator ? ' is-filled' : ''}`);
      path.addEventListener('click', () => {
        numerator = i + 1 === numerator ? i : i + 1;
        render();
      });
      svg.append(path);
    }
    return svg as unknown as HTMLElement;
  };

  const getEffectiveWhole = (): number => {
    if (!hasWholeModel) {
      return 0;
    }
    if (mode === 'whole-known') {
      return wholeValue;
    }
    return numerator === 0 ? 0 : (partValue * denominator) / numerator;
  };

  const getEffectivePart = (): number => {
    if (!hasWholeModel) {
      return 0;
    }
    if (mode === 'whole-known') {
      return (wholeValue * numerator) / denominator;
    }
    return partValue;
  };

  function render(): void {
    numCtrl.val.textContent = String(numerator);
    numCtrl.dec.disabled = numerator <= 0;
    numCtrl.inc.disabled = numerator >= denominator;

    denCtrl.val.textContent = String(denominator);
    denCtrl.dec.disabled = denominator <= 2;
    denCtrl.inc.disabled = denominator >= config.maxDenominator;

    barModeBtn.classList.toggle('is-active', shape === 'bar');
    circleModeBtn.classList.toggle('is-active', shape === 'circle');
    wholeKnownBtn.classList.toggle('is-active', mode === 'whole-known');
    partKnownBtn.classList.toggle('is-active', mode === 'part-known');

    visualHost.replaceChildren(shape === 'circle' ? renderCirclePieces() : renderBarPieces());

    setMathText(fractionCard.value, `$\\frac{${numerator}}{${denominator}}$`);
    setMathText(remainingCard.value, `$\\frac{${denominator - numerator}}{${denominator}}$`);
    const doubleNum = numerator * 2;
    halfCompareCard.value.textContent =
      doubleNum === denominator ? '= 1/2 (ուղիղ կեսը)' : doubleNum < denominator ? '< 1/2' : '> 1/2';

    if (hasWholeModel) {
      const effectiveWhole = getEffectiveWhole();
      const effectivePart = getEffectivePart();
      wholeCard.value.textContent =
        numerator === 0 && mode === 'part-known' ? '—' : formatValueNumber(effectiveWhole);
      partCard.value.textContent = formatValueNumber(effectivePart);
      if (valueSlider) {
        const currentSliderValue = mode === 'whole-known' ? wholeValue : partValue;
        if (sliderLabel) {
          sliderLabel.textContent = mode === 'whole-known' ? 'Ամբողջի արժեքը' : 'Մասի արժեքը';
        }
        valueSlider.input.value = String(currentSliderValue);
        valueSlider.output.textContent = String(currentSliderValue);
        valueSlider.syncStepButtons();
      }
      missionCtrl.evaluate({
        values: [numerator, denominator, effectiveWhole, effectivePart],
        fraction: { numerator, denominator },
        mode,
      });
    } else {
      missionCtrl.evaluate({
        values: [numerator, denominator],
        fraction: { numerator, denominator },
      });
    }
  }

  barModeBtn.addEventListener('click', () => {
    shape = 'bar';
    render();
  });
  circleModeBtn.addEventListener('click', () => {
    shape = 'circle';
    render();
  });
  if (hasWholeModel) {
    wholeKnownBtn.addEventListener('click', () => {
      if (mode === 'whole-known') {
        return;
      }
      wholeValue =
        numerator === 0
          ? 0
          : clamp(Math.round((partValue * denominator) / numerator), 0, maxWhole);
      mode = 'whole-known';
      render();
    });
    partKnownBtn.addEventListener('click', () => {
      if (mode === 'part-known') {
        return;
      }
      partValue = (wholeValue * numerator) / denominator;
      mode = 'part-known';
      render();
    });
  }
  resetButton.addEventListener('click', () => {
    denominator = config.initialDenominator;
    numerator = clamp(config.initialNumerator, 0, denominator);
    if (hasWholeModel) {
      mode = config.initialMode ?? 'whole-known';
      wholeValue = clamp(config.initialWhole ?? Math.min(100, maxWhole), 0, maxWhole);
      partValue = (wholeValue * numerator) / denominator;
    }
    render();
  });

  render();
  return wrap;
}
