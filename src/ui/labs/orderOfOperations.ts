import { evaluateArithmeticExpression } from '../../engine/templateGenerator';
import type {
  ArithmeticOperator,
  LabPreset,
  OrderOfOperationsLab,
} from '../../types/schema';
import { el } from '../dom';
import { createMissionController, type LabRenderOptions } from './missionController';
import { createPresetBar, formatValue, makeResultCard } from './shared';

const operatorSymbols: Record<ArithmeticOperator, string> = {
  '+': '+',
  '-': '−',
  '*': '·',
  '/': ':',
};

const operatorLabels: Record<ArithmeticOperator, string> = {
  '+': 'գումարում',
  '-': 'հանում',
  '*': 'բազմապատկում',
  '/': 'բաժանում',
};

export function renderOrderOfOperations(lab: OrderOfOperationsLab, options?: LabRenderOptions): HTMLElement {
  const { config } = lab;
  const allowed = config.operations;
  let numbers = [...config.numbers];
  let operators: ArithmeticOperator[] =
    config.initialOperators && config.initialOperators.length === numbers.length - 1
      ? [...config.initialOperators]
      : numbers.slice(0, -1).map(() => allowed[0] ?? '+');
  let parenStart: number | null = config.initialParentheses
    ? config.initialParentheses[0]
    : null;
  let parenEnd: number | null = config.initialParentheses ? config.initialParentheses[1] : null;

  const wrap = el('div', 'lab');
  const missionCtrl = createMissionController(lab.missions, options);
  if (missionCtrl.element) {
    wrap.append(missionCtrl.element);
  }

  const board = el('div', 'oo-board');
  const boardCaption = el('p', 'oo-board-caption', 'Սեղմիր գործողության նշանի վրա՝ այն փոխելու համար։');
  const expressionRow = el('div', 'oo-expression');
  board.append(expressionRow, boardCaption);

  const parenRow = el('label', 'oo-paren-row');
  parenRow.append(el('span', 'oo-paren-label', 'Փակագծեր՝'));
  const parenSelect = el('select', 'oo-paren-select');
  parenSelect.setAttribute('aria-label', 'Ընտրիր փակագծերի տիրույթը');
  parenRow.append(parenSelect);

  const results = el('div', 'lab-results');
  const expressionCard = makeResultCard('Արտահայտությունը', true);
  const resultCard = makeResultCard('Արդյունքը');
  const targetCard = makeResultCard(config.target !== undefined ? 'Նպատակը' : 'Վիճակը');
  results.append(expressionCard.card, resultCard.card, targetCard.card);

  const note = el('p', 'lab-note');
  note.setAttribute('aria-live', 'polite');

  const actions = el('div', 'lab-actions');
  const randomButton = el('button', 'btn btn-primary', 'Պատահական գործողություններ');
  randomButton.type = 'button';
  const resetButton = el('button', 'btn btn-ghost', 'Վերականգնել սկզբնական վիճակը');
  resetButton.type = 'button';
  actions.append(randomButton, resetButton);

  const applyPreset = (preset: LabPreset): void => {
    if (preset.values && preset.values.length === numbers.length) {
      numbers = [...preset.values];
    }
    if (preset.operators && preset.operators.length === numbers.length - 1) {
      operators = preset.operators.filter((operator) =>
        allowed.includes(operator),
      ) as ArithmeticOperator[];
      if (operators.length !== numbers.length - 1) {
        operators = numbers.slice(0, -1).map(() => allowed[0] ?? '+');
      }
    }
    if (preset.parentheses) {
      parenStart = preset.parentheses[0];
      parenEnd = preset.parentheses[1];
    } else {
      parenStart = null;
      parenEnd = null;
    }
    if (
      parenStart !== null &&
      parenEnd !== null &&
      (parenStart < 0 || parenEnd >= numbers.length || parenStart >= parenEnd)
    ) {
      parenStart = null;
      parenEnd = null;
    }
    render();
  };
  const presetBar = createPresetBar(lab.presets, applyPreset);

  const rebuildParenOptions = (): void => {
    parenSelect.replaceChildren();
    const noneOption = document.createElement('option');
    noneOption.value = 'none';
    noneOption.textContent = 'Առանց փակագծերի';
    parenSelect.append(noneOption);

    for (let start = 0; start < numbers.length - 1; start += 1) {
      for (let end = start + 1; end < numbers.length; end += 1) {
        const option = document.createElement('option');
        option.value = `${start}:${end}`;
        option.textContent = `Փակագծեր՝ ${numbers
          .slice(start, end + 1)
          .map((value) => formatValue(value))
          .join(' … ')}`;
        parenSelect.append(option);
      }
    }

    parenSelect.value =
      parenStart !== null && parenEnd !== null ? `${parenStart}:${parenEnd}` : 'none';
  };

  const buildExpression = (pretty: boolean): string => {
    const parts: string[] = [];
    numbers.forEach((value, index) => {
      if (parenStart !== null && index === parenStart) {
        parts.push('(');
      }
      parts.push(String(value));
      if (parenEnd !== null && index === parenEnd) {
        parts.push(')');
      }
      if (index < operators.length) {
        const operator = operators[index] ?? '+';
        parts.push(pretty ? ` ${operatorSymbols[operator]} ` : operator);
      }
    });
    return parts.join('');
  };

  function render(): void {
    rebuildParenOptions();
    expressionRow.replaceChildren();

    numbers.forEach((value, index) => {
      if (parenStart !== null && index === parenStart) {
        expressionRow.append(el('span', 'oo-paren', '('));
      }

      expressionRow.append(el('span', 'oo-number', String(value)));

      if (parenEnd !== null && index === parenEnd) {
        expressionRow.append(el('span', 'oo-paren', ')'));
      }

      if (index < operators.length) {
        const operator = operators[index] ?? '+';
        const cycleButton = el(
          'button',
          'oo-operator',
          operatorSymbols[operator],
        );
        cycleButton.type = 'button';
        cycleButton.setAttribute(
          'aria-label',
          `${operatorLabels[operator]}։ Սեղմիր հաջորդ գործողության համար`,
        );
        cycleButton.title = `Հաջորդ գործողությունը՝ ${allowed
          .map((item) => operatorSymbols[item])
          .join(', ')}`;
        cycleButton.addEventListener('click', () => {
          const currentIndex = allowed.indexOf(operator);
          operators[index] = allowed[(currentIndex + 1) % allowed.length] ?? '+';
          render();
        });
        expressionRow.append(cycleButton);
      }
    });

    let result: number | undefined;
    try {
      const value = evaluateArithmeticExpression(buildExpression(false));
      if (Number.isFinite(value)) {
        result = value;
      }
    } catch {
      result = undefined;
    }

    const prettyExpression = buildExpression(true);
    expressionCard.value.textContent = prettyExpression;
    resultCard.value.textContent =
      result === undefined ? '—' : formatValue(result, config.unit);

    if (config.target !== undefined) {
      targetCard.value.textContent = formatValue(config.target, config.unit);
      if (result === undefined) {
        note.textContent = 'Այս կարգով արտահայտությունը հնարավոր չէ հաշվել։ Փորձիր ուրիշ գործողություններ։';
      } else if (Math.abs(result - config.target) < 1e-9) {
        note.textContent = 'Հրաշալի է․ արդյունքը համընկնում է նպատակի հետ։';
      } else {
        note.textContent =
          'Նպատակին հասնելու համար հիշիր կարգը՝ նախ փակագծերը, ապա բազմապատկումն ու բաժանումը, վերջում՝ գումարումն ու հանումը։';
      }
    } else {
      targetCard.value.textContent = 'Ազատ փորձ';
      note.textContent =
        'Փորձարկիր տարբեր գործողություններ և փակագծեր՝ տեսնելու, թե ինչպես է փոխվում արդյունքը։';
    }

    missionCtrl.evaluate({
      values: [...numbers],
      result,
      hasParentheses: parenStart !== null && parenEnd !== null,
      operators: [...operators],
    });
  }

  parenSelect.addEventListener('change', () => {
    if (parenSelect.value === 'none') {
      parenStart = null;
      parenEnd = null;
    } else {
      const [startRaw, endRaw] = parenSelect.value.split(':');
      parenStart = Number(startRaw);
      parenEnd = Number(endRaw);
    }
    render();
  });

  randomButton.addEventListener('click', () => {
    operators = numbers.slice(0, -1).map(() => {
      const index = Math.floor(Math.random() * allowed.length);
      return allowed[index] ?? '+';
    });
    render();
  });
  resetButton.addEventListener('click', () => {
    numbers = [...config.numbers];
    operators =
      config.initialOperators && config.initialOperators.length === numbers.length - 1
        ? [...config.initialOperators]
        : numbers.slice(0, -1).map(() => allowed[0] ?? '+');
    parenStart = config.initialParentheses ? config.initialParentheses[0] : null;
    parenEnd = config.initialParentheses ? config.initialParentheses[1] : null;
    render();
  });

  wrap.append(board, parenRow, results, note, actions);
  if (presetBar) {
    wrap.insertBefore(presetBar, board);
  }

  render();
  return wrap;
}
