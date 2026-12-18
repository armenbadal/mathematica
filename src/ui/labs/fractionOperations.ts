import type { ArithmeticOperator, FractionOperationsLab, LabPreset } from '../../types/schema';
import { el } from '../dom';
import { createMissionController, type LabRenderOptions } from './missionController';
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

const operationLabels: Record<ArithmeticOperator, string> = {
  '+': '+ Գումարում',
  '-': '− Հանում',
  '*': '× Բազմապատկում',
  '/': '÷ Բաժանում',
};

const operationSymbols: Record<ArithmeticOperator, string> = {
  '+': '+',
  '-': '−',
  '*': '·',
  '/': ':',
};

const operationTex: Record<ArithmeticOperator, string> = {
  '+': '+',
  '-': '-',
  '*': '\\cdot',
  '/': ':',
};

export function renderFractionOperations(lab: FractionOperationsLab, options?: LabRenderOptions): HTMLElement {
  const { config } = lab;
  const operations: ArithmeticOperator[] =
    config.operations && config.operations.length > 0 ? config.operations : ['+', '-'];
  const allowImproper = config.allowImproper ?? false;
  const maxNumerator = config.maxNumerator ?? config.maxDenominator;
  let operation: ArithmeticOperator =
    config.initialOperation && operations.includes(config.initialOperation)
      ? config.initialOperation
      : (operations[0] as ArithmeticOperator);
  let firstNum = config.initialFirstNumerator;
  let firstDen = config.initialFirstDenominator;
  let secondNum = config.initialSecondNumerator;
  let secondDen = config.initialSecondDenominator;
  const wrap = el('div', 'lab');
  const missionCtrl = createMissionController(lab.missions, options);
  if (missionCtrl.element) wrap.append(missionCtrl.element);

  const controls = el('div', 'frac-controls');
  const firstNumCtrl = createCounter(
    'Առաջին համարիչ',
    () => {
      if (firstNum > 0) {
        firstNum -= 1;
        render();
      }
    },
    () => {
      const limit = allowImproper ? maxNumerator : firstDen;
      if (firstNum < limit) {
        firstNum += 1;
        render();
      }
    },
  );
  const firstDenCtrl = createCounter(
    'Առաջին հայտարար',
    () => {
      if (firstDen > 2) {
        firstDen -= 1;
        firstNum = allowImproper ? Math.min(firstNum, maxNumerator) : Math.min(firstNum, firstDen);
        render();
      }
    },
    () => {
      if (firstDen < config.maxDenominator) {
        firstDen += 1;
        render();
      }
    },
  );
  const secondNumCtrl = createCounter(
    'Երկրորդ համարիչ',
    () => {
      if (secondNum > 0) {
        secondNum -= 1;
        render();
      }
    },
    () => {
      const limit = allowImproper ? maxNumerator : secondDen;
      if (secondNum < limit) {
        secondNum += 1;
        render();
      }
    },
  );
  const secondDenCtrl = createCounter(
    'Երկրորդ հայտարար',
    () => {
      if (secondDen > 2) {
        secondDen -= 1;
        secondNum = allowImproper ? Math.min(secondNum, maxNumerator) : Math.min(secondNum, secondDen);
        render();
      }
    },
    () => {
      if (secondDen < config.maxDenominator) {
        secondDen += 1;
        render();
      }
    },
  );
  controls.append(firstNumCtrl.box, firstDenCtrl.box, secondNumCtrl.box, secondDenCtrl.box);

  const toggle = el('div', 'shape-toggle');
  const operationButtons = new Map<ArithmeticOperator, HTMLButtonElement>();
  for (const op of operations) {
    const button = el('button', 'btn btn-outline', operationLabels[op]);
    button.type = 'button';
    button.addEventListener('click', () => {
      operation = op;
      render();
    });
    toggle.append(button);
    operationButtons.set(op, button);
  }

  const visual = el('div', 'fraction-operation-visual');
  const results = el('div', 'lab-results');
  const expressionCard = makeResultCard('Արտահայտություն');
  const secondCard = makeResultCard('Ընդհանուր հայտարար');
  const resultCard = makeResultCard('Պատասխան');
  const secondCardLabel = secondCard.card.querySelector('.lab-result-label') as HTMLElement | null;
  results.append(expressionCard.card, secondCard.card, resultCard.card);
  const actions = el('div', 'lab-actions');
  const reset = el('button', 'btn btn-ghost', 'Վերականգնել սկզբնական վիճակը');
  reset.type = 'button';
  actions.append(reset);

  const applyPreset = (preset: LabPreset): void => {
    if (!preset.values || preset.values.length < 4) return;
    firstDen = clamp(Math.round(preset.values[1] as number), 2, config.maxDenominator);
    secondDen = clamp(Math.round(preset.values[3] as number), 2, config.maxDenominator);
    const firstLimit = allowImproper ? maxNumerator : firstDen;
    const secondLimit = allowImproper ? maxNumerator : secondDen;
    firstNum = clamp(Math.round(preset.values[0] as number), 0, firstLimit);
    secondNum = clamp(Math.round(preset.values[2] as number), 0, secondLimit);
    const presetOperation = preset.operators?.[0];
    if (presetOperation && operations.includes(presetOperation)) {
      operation = presetOperation;
    }
    render();
  };
  const presetBar = createPresetBar(lab.presets, applyPreset);
  wrap.append(controls, toggle, visual, results, actions);
  if (presetBar) wrap.insertBefore(presetBar, controls);

  const renderAreaModel = (resultNumerator: number, resultDenominator: number): HTMLElement | null => {
    if (
      operation !== '*' ||
      firstNum > firstDen ||
      secondNum > secondDen ||
      firstDen < 1 ||
      secondDen < 1
    ) {
      return null;
    }
    const model = el('div', 'fraction-area-model');
    const grid = el('div', 'fraction-area-grid');
    const cellSize = Math.max(14, Math.min(40, Math.floor(280 / Math.max(firstDen, secondDen))));
    grid.style.gridTemplateColumns = `repeat(${firstDen}, ${cellSize}px)`;
    grid.style.gridAutoRows = `${cellSize}px`;
    for (let row = 0; row < secondDen; row += 1) {
      for (let column = 0; column < firstDen; column += 1) {
        const vertical = column < firstNum;
        const horizontal = row < secondNum;
        const cell = el(
          'div',
          `fraction-area-cell${vertical && horizontal ? ' is-both' : vertical ? ' is-first' : horizontal ? ' is-second' : ''}`,
        );
        grid.append(cell);
      }
    }
    const caption = el(
      'p',
      'fraction-area-caption',
      `${firstNum}/${firstDen} · ${secondNum}/${secondDen} = ${resultNumerator}/${resultDenominator}`,
    );
    model.append(grid, caption);
    return model;
  };

  function render(): void {
    firstNumCtrl.val.textContent = String(firstNum);
    firstNumCtrl.dec.disabled = firstNum <= 0;
    firstNumCtrl.inc.disabled = firstNum >= (allowImproper ? maxNumerator : firstDen);
    firstDenCtrl.val.textContent = String(firstDen);
    firstDenCtrl.dec.disabled = firstDen <= 2;
    firstDenCtrl.inc.disabled = firstDen >= config.maxDenominator;
    secondNumCtrl.val.textContent = String(secondNum);
    secondNumCtrl.dec.disabled = secondNum <= 0;
    secondNumCtrl.inc.disabled = secondNum >= (allowImproper ? maxNumerator : secondDen);
    secondDenCtrl.val.textContent = String(secondDen);
    secondDenCtrl.dec.disabled = secondDen <= 2;
    secondDenCtrl.inc.disabled = secondDen >= config.maxDenominator;

    for (const [op, button] of operationButtons) {
      button.classList.toggle('is-active', op === operation);
    }

    let commonDenominator = 1;
    let rawNumerator = 0;
    let rawDenominator = 1;
    let resultNum = 0;
    let resultDen = 1;
    let invalidReason: string | null = null;
    let resultValue: number | undefined;
    let reducedFraction: { numerator: number; denominator: number } | undefined;

    if (operation === '+' || operation === '-') {
      commonDenominator = lcm(firstDen, secondDen);
      const scaledFirst = firstNum * (commonDenominator / firstDen);
      const scaledSecond = secondNum * (commonDenominator / secondDen);
      rawNumerator = operation === '+' ? scaledFirst + scaledSecond : scaledFirst - scaledSecond;
      rawDenominator = commonDenominator;
      const divisor = gcd(Math.abs(rawNumerator), commonDenominator);
      resultNum = rawNumerator / divisor;
      resultDen = commonDenominator / divisor;
    } else if (operation === '*') {
      rawNumerator = firstNum * secondNum;
      rawDenominator = firstDen * secondDen;
      const divisor = gcd(rawNumerator, rawDenominator);
      resultNum = rawNumerator / divisor;
      resultDen = rawDenominator / divisor;
    } else if (secondNum === 0) {
      invalidReason = 'Բաժանում զրոյի վրա';
    } else {
      rawNumerator = firstNum * secondDen;
      rawDenominator = firstDen * secondNum;
      const divisor = gcd(rawNumerator, rawDenominator);
      resultNum = rawNumerator / divisor;
      resultDen = rawDenominator / divisor;
    }

    if (!invalidReason) {
      if ((operation === '+' || operation === '-') && rawNumerator < 0) {
        invalidReason = 'Բացասական արդյունք';
      } else {
        resultValue = rawNumerator / rawDenominator;
        reducedFraction = { numerator: resultNum, denominator: resultDen };
      }
    }

    const content = el('div', 'fraction-operation-content');
    const rows = el('div', 'fraction-operation-equation');
    rows.append(el('strong', 'fraction-term', `${firstNum}/${firstDen}`));
    rows.append(el('strong', 'fraction-operation-sign', operationSymbols[operation]));
    rows.append(el('strong', 'fraction-term', `${secondNum}/${secondDen}`));
    rows.append(el('strong', 'fraction-operation-sign', '='));
    const resultText =
      invalidReason !== null
        ? '—'
        : resultDen === 1
          ? String(resultNum)
          : `${resultNum}/${resultDen}`;
    rows.append(el('strong', 'fraction-term is-result', resultText));
    content.append(rows);

    if (operation === '*' && invalidReason === null) {
      const areaModel = renderAreaModel(resultNum, resultDen);
      if (areaModel) {
        content.append(areaModel);
      }
    }
    visual.replaceChildren(content);

    setMathText(
      expressionCard.value,
      `$\\frac{${firstNum}}{${firstDen}} ${operationTex[operation]} \\frac{${secondNum}}{${secondDen}}$`,
    );
    if (secondCardLabel) {
      secondCardLabel.textContent =
        operation === '+' || operation === '-'
          ? 'Ընդհանուր հայտարար'
          : operation === '*'
            ? 'Կրճատումից առաջ'
            : 'Բաժանման փոխարկում';
    }
    if (operation === '+' || operation === '-') {
      secondCard.value.textContent = String(commonDenominator);
    } else if (operation === '*') {
      setMathText(secondCard.value, `$\\frac{${rawNumerator}}{${rawDenominator}}$`);
    } else if (secondNum === 0) {
      secondCard.value.textContent = '—';
    } else {
      setMathText(
        secondCard.value,
        `$\\frac{${firstNum}}{${firstDen}} \\cdot \\frac{${secondDen}}{${secondNum}}$`,
      );
    }
    if (invalidReason) {
      resultCard.value.textContent = invalidReason;
    } else if (resultDen === 1) {
      resultCard.value.textContent = String(resultNum);
    } else {
      setMathText(resultCard.value, `$\\frac{${resultNum}}{${resultDen}}$`);
    }

    missionCtrl.evaluate({
      values: [firstNum, firstDen, secondNum, secondDen],
      fraction: reducedFraction,
      result: resultValue,
      operators: [operation],
    });
  }

  reset.addEventListener('click', () => {
    operation =
      config.initialOperation && operations.includes(config.initialOperation)
        ? config.initialOperation
        : (operations[0] as ArithmeticOperator);
    firstNum = config.initialFirstNumerator;
    firstDen = config.initialFirstDenominator;
    secondNum = config.initialSecondNumerator;
    secondDen = config.initialSecondDenominator;
    render();
  });
  render();
  return wrap;
}
