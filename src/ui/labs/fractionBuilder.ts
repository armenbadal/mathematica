import type { FractionBuilderLab, LabPreset } from '../../types/schema';
import { el } from '../dom';
import { createMissionController } from './missionController';
import { clamp, createCounter, createPresetBar, makeResultCard } from './shared';
import { setMathText } from '../math';

export function renderFractionBuilder(lab: FractionBuilderLab): HTMLElement {
  const { config } = lab;
  let denominator = config.initialDenominator;
  let numerator = clamp(config.initialNumerator, 0, denominator);
  let shape: 'bar' | 'circle' = config.shape ?? 'bar';

  const wrap = el('div', 'lab');
  const missionCtrl = createMissionController(lab.missions);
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

  const visualHost = el('div', 'frac-visual-host');
  const results = el('div', 'lab-results');
  const fractionCard = makeResultCard('Կոտորակը');
  const remainingCard = makeResultCard('Մնացած մասը');
  const halfCompareCard = makeResultCard('Համեմատում կեսի հետ');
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
    render();
  };
  const presetBar = createPresetBar(lab.presets, applyPreset);

  wrap.append(topControls, visualHost, results, note, actions);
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

  function render(): void {
    numCtrl.val.textContent = String(numerator);
    numCtrl.dec.disabled = numerator <= 0;
    numCtrl.inc.disabled = numerator >= denominator;

    denCtrl.val.textContent = String(denominator);
    denCtrl.dec.disabled = denominator <= 2;
    denCtrl.inc.disabled = denominator >= config.maxDenominator;

    barModeBtn.classList.toggle('is-active', shape === 'bar');
    circleModeBtn.classList.toggle('is-active', shape === 'circle');

    visualHost.replaceChildren(shape === 'circle' ? renderCirclePieces() : renderBarPieces());

    setMathText(fractionCard.value, `$\\frac{${numerator}}{${denominator}}$`);
    setMathText(remainingCard.value, `$\\frac{${denominator - numerator}}{${denominator}}$`);
    const doubleNum = numerator * 2;
    halfCompareCard.value.textContent =
      doubleNum === denominator ? '= 1/2 (ուղիղ կեսը)' : doubleNum < denominator ? '< 1/2' : '> 1/2';

    missionCtrl.evaluate({
      values: [numerator, denominator],
      fraction: { numerator, denominator },
    });
  }

  barModeBtn.addEventListener('click', () => {
    shape = 'bar';
    render();
  });
  circleModeBtn.addEventListener('click', () => {
    shape = 'circle';
    render();
  });
  resetButton.addEventListener('click', () => {
    denominator = config.initialDenominator;
    numerator = clamp(config.initialNumerator, 0, denominator);
    render();
  });

  render();
  return wrap;
}
