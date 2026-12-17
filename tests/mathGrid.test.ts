import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { JSDOM } from 'jsdom';
import {
  createMathGrid,
  getMathGridMode,
  renderMathGrid,
  type MathGridValue,
} from '../src/ui/MathGrid';

describe('math grid', () => {
  let dom: JSDOM;

  beforeEach(() => {
    dom = new JSDOM('', { url: 'https://example.test/' });
    vi.stubGlobal('document', dom.window.document);
  });

  afterEach(() => {
    dom.window.close();
    vi.unstubAllGlobals();
  });

  const mount = (grid: HTMLElement): HTMLElement => {
    dom.window.document.body.append(grid);
    return grid;
  };

  const inputsOf = (grid: HTMLElement): HTMLInputElement[] =>
    Array.from(grid.querySelectorAll<HTMLInputElement>('.math-grid-input'));

  const paste = (input: HTMLInputElement, text: string): void => {
    const event = new dom.window.Event('paste', { bubbles: true, cancelable: true });
    Object.defineProperty(event, 'clipboardData', {
      value: { getData: () => text },
    });
    input.dispatchEvent(event);
  };

  const press = (key: string, init: KeyboardEventInit = {}): KeyboardEvent => {
    const event = new dom.window.KeyboardEvent('keydown', {
      key,
      bubbles: true,
      cancelable: true,
      ...init,
    });
    (dom.window.document.activeElement ?? dom.window.document.body).dispatchEvent(event);
    return event;
  };

  const selectedRow = (grid: HTMLElement, rowIndex: number): boolean[] =>
    Array.from(
      grid.querySelectorAll('.math-grid-row')[rowIndex]!.querySelectorAll('.math-grid-cell'),
    ).map((cell) => cell.classList.contains('is-selected'));

  it('renders read-only arithmetic with aligned cells and row rules', () => {
    const grid = renderMathGrid({
      rows: [' 45286', '+ 3947', ' 49233'],
      horizontalRules: [2],
    });

    expect(grid.querySelectorAll('input')).toHaveLength(0);
    expect(grid.querySelectorAll('[role="row"]')).toHaveLength(3);
    expect(grid.querySelector('.has-horizontal-rule')).not.toBeNull();
    expect(Array.from(grid.querySelectorAll('.math-grid-cell')).map((cell) => cell.textContent))
      .toEqual(['', '4', '5', '2', '8', '6', '+', '', '3', '9', '4', '7', '', '4', '9', '2', '3', '3']);
  });

  it('renders horizontal rule segments only across their selected cells', () => {
    const grid = renderMathGrid({
      rows: ['       ', '12345  ', '       '],
      horizontalRuleSegments: [{ row: 2, startColumn: 2, endColumn: 4 }],
    });
    const cells = Array.from(grid.querySelectorAll('.math-grid-row:nth-child(2) .math-grid-cell'));

    expect(cells.map((cell) => cell.classList.contains('has-horizontal-rule-segment'))).toEqual([
      false,
      true,
      true,
      true,
      false,
      false,
      false,
    ]);
  });

  it('renders vertical rules on the right edge of their selected cells', () => {
    const grid = renderMathGrid({
      rows: ['    ', '1234', '    '],
      verticalRuleSegments: [{ column: 2, startRow: 1, endRow: 2 }],
    });

    expect(
      Array.from(grid.querySelectorAll('.math-grid-row')).map((row) =>
        Array.from(row.querySelectorAll('.math-grid-cell')).map((cell) =>
          cell.classList.contains('has-vertical-rule-segment'),
        ),
      ),
    ).toEqual([
      [false, true, false, false],
      [false, true, false, false],
      [false, false, false, false],
    ]);
  });

  it('adds a horizontal segment to a mouse-dragged selection', () => {
    const grid = renderMathGrid({ rows: ['    ', '    ', '    '] }, { editable: true });
    dom.window.document.body.append(grid);
    const cells = grid.querySelectorAll<HTMLElement>('.math-grid-cell');
    cells[4]!.dispatchEvent(
      new dom.window.MouseEvent('pointerdown', { button: 0, bubbles: true, cancelable: true }),
    );
    cells[6]!.dispatchEvent(new dom.window.Event('pointerenter'));
    grid.querySelector('.math-grid-sheet')!.dispatchEvent(
      new dom.window.Event('pointerup', { bubbles: true }),
    );

    const horizontalButton = grid.querySelector<HTMLButtonElement>(
      '[aria-label="Հորիզոնական գիծ ավելացնել կամ հեռացնել"]',
    )!;
    expect(
      Array.from(grid.querySelectorAll('.math-grid-row')[1]!.querySelectorAll('.math-grid-cell'))
        .map((cell) => cell.classList.contains('is-selected')),
    ).toEqual([true, true, true, false]);
    horizontalButton.click();

    expect(
      Array.from(grid.querySelectorAll('.math-grid-row')[1]!.querySelectorAll('.math-grid-cell'))
        .map((cell) => cell.classList.contains('has-horizontal-rule-segment')),
    ).toEqual([true, true, true, false]);
  });

  it('adds a vertical segment to a Shift+Arrow-selected range', () => {
    const grid = renderMathGrid({ rows: ['   ', '   ', '   '] }, { editable: true });
    dom.window.document.body.append(grid);
    const firstInput = grid.querySelector<HTMLInputElement>('.math-grid-input')!;
    firstInput.focus();
    firstInput.dispatchEvent(
      new dom.window.KeyboardEvent('keydown', {
        key: 'ArrowDown',
        shiftKey: true,
        bubbles: true,
        cancelable: true,
      }),
    );

    const verticalButton = grid.querySelector<HTMLButtonElement>(
      '[aria-label="Ուղղահայաց գիծ ավելացնել կամ հեռացնել"]',
    )!;
    expect(verticalButton.disabled).toBe(false);
    verticalButton.click();

    expect(
      Array.from(grid.querySelectorAll('.math-grid-row')).map((row) =>
        row.querySelector('.math-grid-cell')?.classList.contains('has-vertical-rule-segment'),
      ),
    ).toEqual([true, true, false]);
  });

  it('accepts one allowed character, advances focus, and rejects invalid input', () => {
    const grid = renderMathGrid(
      { rows: ['   '] },
      { editable: true, ariaLabel: 'Թվաբանական գրառում' },
    );
    dom.window.document.body.append(grid);
    const inputs = grid.querySelectorAll<HTMLInputElement>('.math-grid-input');
    inputs[0]!.value = '8';
    inputs[0]!.dispatchEvent(new dom.window.Event('input', { bubbles: true }));

    expect(inputs[1]!.value).toBe('');
    expect(dom.window.document.activeElement).toBe(inputs[1]);
    expect(inputs[0]!.tabIndex).toBe(-1);
    expect(inputs[1]!.tabIndex).toBe(0);

    inputs[1]!.value = 'x';
    inputs[1]!.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
    expect(inputs[1]!.value).toBe('');
    expect(grid.querySelector('.math-grid-message')?.textContent).toContain('Թույլատրվում են');
  });

  it('supports row rules and prevents shrinking below one row or column', () => {
    const grid = renderMathGrid({ rows: [' '] }, { editable: true });
    dom.window.document.body.append(grid);
    const addRow = grid.querySelector<HTMLButtonElement>('[aria-label="Ավելացնել տող"]')!;
    const addColumn = grid.querySelector<HTMLButtonElement>('[aria-label="Ավելացնել սյուն"]')!;
    const removeRow = grid.querySelector<HTMLButtonElement>(
      '[aria-label="Հեռացնել վերջին տողը"]',
    )!;
    const removeColumn = grid.querySelector<HTMLButtonElement>(
      '[aria-label="Հեռացնել վերջին սյունը"]',
    )!;

    expect(removeRow.disabled).toBe(true);
    expect(removeColumn.disabled).toBe(true);
    addRow.click();
    addRow.click();
    addColumn.click();
    grid.querySelectorAll<HTMLInputElement>('.math-grid-input')[2]!.focus();
    grid.querySelector<HTMLButtonElement>(
      '[aria-label="Հորիզոնական գիծ ավելացնել կամ հեռացնել"]',
    )!.click();

    expect(
      grid.querySelectorAll('.math-grid-row')[1]?.querySelector('.math-grid-cell')?.classList
        .contains('has-horizontal-rule-segment'),
    ).toBe(true);
    expect(grid.querySelectorAll('[role="row"]')).toHaveLength(3);
    expect(grid.querySelectorAll('[role="gridcell"]')).toHaveLength(6);
  });

  it('clamps requested dimensions without truncating existing cell values', () => {
    const grid = renderMathGrid(
      { rows: ['1234', '5678'] },
      { rowCount: 1, columnCount: 2 },
    );
    const sheet = grid.querySelector<HTMLElement>('.math-grid-sheet')!;

    expect(sheet.getAttribute('aria-rowcount')).toBe('2');
    expect(sheet.getAttribute('aria-colcount')).toBe('4');
    expect(grid.querySelectorAll('.math-grid-row')).toHaveLength(2);
    expect(
      Array.from(grid.querySelectorAll('.math-grid-cell')).map((cell) => cell.textContent),
    ).toEqual(['1', '2', '3', '4', '5', '6', '7', '8']);
  });

  it('clamps excessive requested dimensions to the supported maximum', () => {
    const grid = renderMathGrid(
      { rows: [' '] },
      { rowCount: 1000, columnCount: 1000 },
    );
    const sheet = grid.querySelector<HTMLElement>('.math-grid-sheet')!;

    expect(sheet.getAttribute('aria-rowcount')).toBe('30');
    expect(sheet.getAttribute('aria-colcount')).toBe('30');
    expect(grid.querySelectorAll('.math-grid-row')).toHaveLength(30);
    expect(grid.querySelectorAll('.math-grid-cell')).toHaveLength(900);
  });

  it('handles empty and inconsistent input rows safely', () => {
    const empty = renderMathGrid({ rows: [] });
    const emptySheet = empty.querySelector<HTMLElement>('.math-grid-sheet')!;
    expect(emptySheet.getAttribute('aria-rowcount')).toBe('1');
    expect(emptySheet.getAttribute('aria-colcount')).toBe('1');
    expect(empty.querySelectorAll('.math-grid-cell')).toHaveLength(1);

    const ragged = renderMathGrid({ rows: ['1', '1234', ''] });
    expect(ragged.querySelectorAll('.math-grid-row')).toHaveLength(3);
    expect(
      Array.from(ragged.querySelectorAll('.math-grid-row')).map((row) =>
        Array.from(row.querySelectorAll('.math-grid-cell')).map(
          (cell) => cell.textContent,
        ),
      ),
    ).toEqual([
      ['1', '', '', ''],
      ['1', '2', '3', '4'],
      ['', '', '', ''],
    ]);
  });

  it('rejects data beyond the maximum instead of silently truncating it', () => {
    expect(() =>
      renderMathGrid({ rows: Array.from({ length: 31 }, () => ' ') }),
    ).toThrow(RangeError);
    expect(() => renderMathGrid({ rows: [' '.repeat(31)] })).toThrow(RangeError);
  });

  it('keeps read-only grids unselectable and uses table semantics', () => {
    const grid = renderMathGrid({ rows: ['12', '34'] });
    const sheet = grid.querySelector<HTMLElement>('.math-grid-sheet')!;
    const cells = Array.from(grid.querySelectorAll<HTMLElement>('.math-grid-cell'));

    expect(sheet.getAttribute('role')).toBe('table');
    expect(sheet.hasAttribute('aria-multiselectable')).toBe(false);
    expect(cells.every((cell) => !cell.hasAttribute('aria-selected'))).toBe(true);
    expect(cells.every((cell) => !cell.classList.contains('is-selected'))).toBe(true);
    expect(cells.every((cell) => cell.getAttribute('role') === 'cell')).toBe(true);
  });

  it('exposes real selection state on editable grid cells', () => {
    const grid = renderMathGrid({ rows: ['  '] }, { editable: true });
    const sheet = grid.querySelector<HTMLElement>('.math-grid-sheet')!;
    const cells = Array.from(grid.querySelectorAll<HTMLElement>('.math-grid-cell'));

    expect(sheet.getAttribute('role')).toBe('grid');
    expect(sheet.getAttribute('aria-multiselectable')).toBe('true');
    expect(cells.map((cell) => cell.getAttribute('aria-selected'))).toEqual([
      'true',
      'false',
    ]);
  });

  it('pastes single-line text across columns', () => {
    const controller = createMathGrid({ rows: ['    '] }, { editable: true });
    mount(controller.element);
    paste(inputsOf(controller.element)[0]!, '12+3');

    expect(controller.getValue().rows).toEqual(['12+3']);
    expect(inputsOf(controller.element).map((input) => input.value)).toEqual([
      '1',
      '2',
      '+',
      '3',
    ]);
  });

  it('preserves row and tab boundaries in multi-line paste', () => {
    const controller = createMathGrid(
      { rows: ['     ', '     ', '     '] },
      { editable: true },
    );
    mount(controller.element);
    paste(inputsOf(controller.element)[0]!, '1\t2\n3\t4');

    expect(controller.getValue().rows).toEqual(['12   ', '34   ', '     ']);
  });

  it('ignores spaces in pasted rows while preserving line boundaries', () => {
    const controller = createMathGrid(
      { rows: ['     ', '     '] },
      { editable: true },
    );
    mount(controller.element);
    paste(inputsOf(controller.element)[0]!, ' 12 \n+345');

    expect(controller.getValue().rows).toEqual(['12   ', '+345 ']);
  });

  it('rejects invalid or overflowing paste without changing cells', () => {
    const controller = createMathGrid(
      { rows: ['  ', '  '] },
      { editable: true },
    );
    mount(controller.element);
    const firstInput = inputsOf(controller.element)[0]!;

    paste(firstInput, '1x');
    expect(controller.getValue().rows).toEqual(['  ', '  ']);
    expect(controller.element.querySelector('.math-grid-message')?.textContent).toContain(
      'չթույլատրված',
    );

    paste(firstInput, '123');
    expect(controller.getValue().rows).toEqual(['  ', '  ']);
    expect(controller.element.querySelector('.math-grid-message')?.textContent).toContain(
      'չի տեղավորվում',
    );
  });

  it('keeps drag selection alive outside the grid and finishes on pointerup', () => {
    const grid = renderMathGrid(
      { rows: ['   ', '   '] },
      { editable: true },
    );
    mount(grid);
    const cells = Array.from(grid.querySelectorAll<HTMLElement>('.math-grid-cell'));
    const sheet = grid.querySelector('.math-grid-sheet')!;

    cells[0]!.dispatchEvent(
      new dom.window.MouseEvent('pointerdown', {
        button: 0,
        bubbles: true,
        cancelable: true,
      }),
    );
    sheet.dispatchEvent(new dom.window.Event('pointerleave'));
    cells[2]!.dispatchEvent(new dom.window.Event('pointerenter'));
    dom.window.document.body.dispatchEvent(
      new dom.window.MouseEvent('pointerup', { bubbles: true }),
    );

    expect(selectedRow(grid, 0)).toEqual([true, true, true]);
    const horizontalButton = grid.querySelector<HTMLButtonElement>(
      '[aria-label="Հորիզոնական գիծ ավելացնել կամ հեռացնել"]',
    )!;
    expect(horizontalButton.disabled).toBe(false);
  });

  it('finishes drag selection when the pointer is cancelled', () => {
    const grid = renderMathGrid(
      { rows: ['   ', '   '] },
      { editable: true },
    );
    mount(grid);
    const cells = Array.from(grid.querySelectorAll<HTMLElement>('.math-grid-cell'));
    const sheet = grid.querySelector('.math-grid-sheet')!;

    cells[0]!.dispatchEvent(
      new dom.window.MouseEvent('pointerdown', {
        button: 0,
        bubbles: true,
        cancelable: true,
      }),
    );
    cells[1]!.dispatchEvent(new dom.window.Event('pointerenter'));
    sheet.dispatchEvent(new dom.window.Event('pointercancel', { bubbles: true }));

    expect(selectedRow(grid, 0)).toEqual([true, true, false]);
    expect(dom.window.document.activeElement).toBe(inputsOf(grid)[1]);
  });

  it('updates drag selection from pointer movement coordinates', () => {
    const grid = renderMathGrid(
      { rows: ['   ', '   '] },
      { editable: true },
    );
    mount(grid);
    const cells = Array.from(grid.querySelectorAll<HTMLElement>('.math-grid-cell'));
    Object.defineProperty(dom.window.document, 'elementFromPoint', {
      configurable: true,
      value: () => cells[5],
    });

    cells[0]!.dispatchEvent(
      new dom.window.MouseEvent('pointerdown', {
        button: 0,
        bubbles: true,
        cancelable: true,
      }),
    );
    dom.window.document.dispatchEvent(
      new dom.window.MouseEvent('pointermove', {
        bubbles: true,
        clientX: 10,
        clientY: 10,
      }),
    );
    dom.window.document.dispatchEvent(
      new dom.window.MouseEvent('pointerup', { bubbles: true }),
    );

    expect(selectedRow(grid, 0)).toEqual([true, true, true]);
    expect(selectedRow(grid, 1)).toEqual([true, true, true]);
  });

  it('supports Home, End, Ctrl+Home and Ctrl+End navigation', () => {
    const grid = renderMathGrid(
      { rows: ['   ', '   ', '   '] },
      { editable: true },
    );
    mount(grid);
    const inputs = inputsOf(grid);
    inputs[4]!.focus();

    press('End');
    expect(dom.window.document.activeElement).toBe(inputs[5]);
    press('Home');
    expect(dom.window.document.activeElement).toBe(inputs[3]);
    press('End', { ctrlKey: true });
    expect(dom.window.document.activeElement).toBe(inputs[8]);
    press('Home', { ctrlKey: true });
    expect(dom.window.document.activeElement).toBe(inputs[0]);

    press('End', { shiftKey: true });
    expect(selectedRow(grid, 0)).toEqual([true, true, true]);
  });

  it('restores focus after adding and removing rows and columns', () => {
    const grid = renderMathGrid(
      { rows: ['  ', '  '] },
      { editable: true },
    );
    mount(grid);
    inputsOf(grid)[3]!.focus();

    grid.querySelector<HTMLButtonElement>('[aria-label="Ավելացնել տող"]')!.click();
    expect(inputsOf(grid)[3]).toBe(dom.window.document.activeElement);

    grid.querySelector<HTMLButtonElement>('[aria-label="Ավելացնել սյուն"]')!.click();
    expect(inputsOf(grid)[4]).toBe(dom.window.document.activeElement);

    grid.querySelector<HTMLButtonElement>('[aria-label="Հեռացնել վերջին սյունը"]')!.click();
    expect(inputsOf(grid)[3]).toBe(dom.window.document.activeElement);

    grid.querySelector<HTMLButtonElement>('[aria-label="Հեռացնել վերջին տողը"]')!.click();
    expect(inputsOf(grid)[3]).toBe(dom.window.document.activeElement);
  });

  it('updates read-only grids programmatically without making them editable', () => {
    const changes: MathGridValue[] = [];
    const controller = createMathGrid(
      { rows: ['  '] },
      { onChange: (value) => changes.push(value) },
    );
    mount(controller.element);

    controller.setValue({ rows: ['12'] });

    expect(controller.getValue().rows).toEqual(['12']);
    expect(controller.element.querySelectorAll('input')).toHaveLength(0);
    expect(
      Array.from(controller.element.querySelectorAll('.math-grid-cell')).map(
        (cell) => cell.textContent,
      ),
    ).toEqual(['1', '2']);
    expect(changes.map((value) => value.rows)).toEqual([['12']]);
  });

  it('provides a controller value API with change notifications', () => {
    const changes: MathGridValue[] = [];
    const controller = createMathGrid(
      { rows: ['  '] },
      {
        editable: true,
        onChange: (value) => changes.push(value),
      },
    );
    mount(controller.element);
    const unsubscribe = controller.subscribe((value) => changes.push(value));

    expect(controller.getValue().rows).toEqual(['  ']);
    const firstInput = inputsOf(controller.element)[0]!;
    firstInput.value = '7';
    firstInput.dispatchEvent(new dom.window.Event('input', { bubbles: true }));

    expect(controller.getValue().rows).toEqual(['7 ']);
    expect(changes.map((value) => value.rows)).toEqual([['7 '], ['7 ']]);

    unsubscribe();
    controller.setValue(
      {
        rows: ['89', '01'],
        horizontalRuleSegments: [{ row: 1, startColumn: 1, endColumn: 1 }],
      },
      { notify: false },
    );
    expect(changes).toHaveLength(2);
    expect(controller.getValue()).toEqual({
      rows: ['89', '01'],
      horizontalRules: [],
      horizontalRuleSegments: [{ row: 1, startColumn: 1, endColumn: 1 }],
      verticalRuleSegments: [],
    });
    expect(inputsOf(controller.element).map((input) => input.value)).toEqual([
      '8',
      '9',
      '0',
      '1',
    ]);

    controller.setValue({ rows: ['12'] });
    expect(changes).toHaveLength(3);
    expect(changes[2]?.rows).toEqual(['12']);
  });

  it('applies mode metadata and mode-specific character validation', () => {
    const controller = createMathGrid(
      { rows: ['   '] },
      { editable: true, mode: 'addition' },
    );
    mount(controller.element);
    const sheet = controller.element.querySelector<HTMLElement>('.math-grid-sheet')!;
    const input = inputsOf(controller.element)[0]!;

    expect(getMathGridMode('addition').layout).toBe('right-aligned');
    expect(controller.element.classList.contains('math-grid-mode-addition')).toBe(true);
    expect(controller.element.dataset.layout).toBe('right-aligned');
    expect(sheet.getAttribute('aria-label')).toBe(
      'Սյունակով գումարման վանդակավոր գրառում',
    );

    input.value = '−';
    input.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
    expect(input.value).toBe('');
    expect(controller.getValue().rows).toEqual(['   ']);
    expect(controller.element.querySelector('.math-grid-message')?.textContent).toContain(
      '+ նշանը',
    );

    input.value = '+';
    input.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
    expect(controller.getValue().rows).toEqual(['+  ']);
  });

  it('rejects pasted characters not allowed by the active mode', () => {
    const controller = createMathGrid(
      { rows: ['   '] },
      { editable: true, mode: 'multiplication' },
    );
    mount(controller.element);
    const input = inputsOf(controller.element)[0]!;

    paste(input, '12×');
    expect(controller.getValue().rows).toEqual(['12×']);

    paste(input, '1+');
    expect(controller.getValue().rows).toEqual(['12×']);
    expect(controller.element.querySelector('.math-grid-message')?.textContent).toContain(
      'չթույլատրված',
    );
  });

  it('highlights the active column only when the activeColumn aid is enabled', () => {
    const controller = createMathGrid(
      { rows: ['  ', '  '] },
      { editable: true, aids: { activeColumn: true } },
    );
    mount(controller.element);
    const input = inputsOf(controller.element)[1]!;
    input.focus();

    expect(
      Array.from(controller.element.querySelectorAll('.math-grid-cell')).map((cell) =>
        cell.classList.contains('is-active-column'),
      ),
    ).toEqual([false, true, false, true]);

    const plain = renderMathGrid({ rows: ['  '] }, { editable: true });
    mount(plain);
    expect(plain.querySelectorAll('.is-active-column')).toHaveLength(0);
  });

  it('shows a place-value guide aligned with the current columns', () => {
    const controller = createMathGrid(
      { rows: ['     '] },
      { editable: true, aids: { placeValueAlignment: true } },
    );
    mount(controller.element);
    const labels = () =>
      Array.from(controller.element.querySelectorAll('.math-grid-place-value')).map(
        (label) => label.textContent,
      );

    expect(labels()).toEqual(['տ.հզ.', 'հզ.', 'հար.', 'տաս.', 'մի.']);
    expect(
      Array.from(controller.element.querySelectorAll<HTMLElement>('.math-grid-place-value')).map(
        (label) => label.title,
      ),
    ).toEqual(['տասը հազար', 'հազար', 'հարյուրյակ', 'տասնյակ', 'միավոր']);

    controller.element
      .querySelector<HTMLButtonElement>('[aria-label="Ավելացնել սյուն"]')!
      .click();
    expect(labels()).toEqual(['հ.հզ.', 'տ.հզ.', 'հզ.', 'հար.', 'տաս.', 'մի.']);

    const withoutGuide = renderMathGrid({ rows: ['  '] });
    expect(withoutGuide.querySelector('.math-grid-place-values')).toBeNull();
  });

  it('renders annotations gated by their aids and updates them programmatically', () => {
    const controller = createMathGrid(
      { rows: ['12'] },
      {
        aids: { carryMarks: true },
        annotations: [
          { row: 1, column: 1, text: '1', kind: 'carry' },
          { row: 1, column: 2, text: '?', kind: 'borrow' },
          { row: 9, column: 9, text: 'outside' },
        ],
      },
    );
    mount(controller.element);

    const marks = () =>
      Array.from(controller.element.querySelectorAll('.math-grid-mark')).map((mark) => ({
        text: mark.textContent,
        className: mark.className,
      }));
    expect(marks()).toEqual([
      { text: '1', className: 'math-grid-mark math-grid-mark-carry' },
    ]);
    expect(
      controller.element
        .querySelectorAll('.math-grid-cell')[0]
        ?.classList.contains('has-carry-annotation'),
    ).toBe(true);

    controller.setAnnotations([
      { row: 1, column: 1, text: '2', kind: 'borrow' },
      { row: 1, column: 2, text: 'Նշում' },
    ]);
    expect(marks()).toEqual([
      { text: 'Նշում', className: 'math-grid-mark math-grid-mark-hint' },
    ]);

    const copy = controller.getAnnotations();
    expect(copy).toEqual([
      { row: 1, column: 1, text: '2', kind: 'borrow' },
      { row: 1, column: 2, text: 'Նշում', kind: 'hint' },
    ]);
    copy[0]!.text = 'changed';
    expect(controller.getAnnotations()[0]?.text).toBe('2');
  });

  it('resets the selection to the active cell when setValue replaces the value', () => {
    const controller = createMathGrid(
      { rows: ['      ', '      '] },
      { editable: true },
    );
    mount(controller.element);
    const inputs = inputsOf(controller.element);
    inputs[1]!.focus();
    inputs[1]!.dispatchEvent(
      new dom.window.KeyboardEvent('keydown', {
        key: 'ArrowRight',
        shiftKey: true,
        bubbles: true,
        cancelable: true,
      }),
    );
    expect(selectedRow(controller.element, 0)).toEqual([false, true, true, false, false, false]);

    controller.setValue({
      rows: ['      ', '      '],
      horizontalRules: [2],
    });

    expect(selectedRow(controller.element, 0)).toEqual([false, false, true, false, false, false]);
    expect(dom.window.document.activeElement).toBe(inputsOf(controller.element)[2]);
    expect(controller.getValue().horizontalRules).toEqual([2]);
  });

  it('clears the previous cell and moves focus in one Backspace press', () => {
    const controller = createMathGrid(
      { rows: [' 2'] },
      { editable: true },
    );
    mount(controller.element);
    const inputs = inputsOf(controller.element);
    expect(inputs[0]!.tabIndex).toBe(0);
    expect(inputs[1]!.tabIndex).toBe(-1);

    inputs[1]!.dispatchEvent(
      new dom.window.KeyboardEvent('keydown', {
        key: 'Backspace',
        bubbles: true,
        cancelable: true,
      }),
    );

    expect(controller.getValue().rows).toEqual([' 2']);
    const finalInputs = inputsOf(controller.element);
    expect(finalInputs[0]!.value).toBe('');
    expect(finalInputs[1]!.value).toBe('2');
    expect(finalInputs[0]!.tabIndex).toBe(0);
    expect(finalInputs[1]!.tabIndex).toBe(-1);
  });

  it('supports navigation and selection at the maximum grid size', () => {
    const controller = createMathGrid(
      { rows: Array.from({ length: 30 }, () => ' '.repeat(30)) },
      { editable: true },
    );
    mount(controller.element);
    const sheet = controller.element.querySelector<HTMLElement>('.math-grid-sheet')!;
    expect(sheet.getAttribute('aria-rowcount')).toBe('30');
    expect(sheet.getAttribute('aria-colcount')).toBe('30');

    const inputs = inputsOf(controller.element);
    expect(inputs).toHaveLength(900);
    inputs[0]!.focus();
    inputs[0]!.dispatchEvent(
      new dom.window.KeyboardEvent('keydown', {
        key: 'End',
        ctrlKey: true,
        bubbles: true,
        cancelable: true,
      }),
    );
    expect(dom.window.document.activeElement).toBe(inputs[899]);
    expect(inputs[899]!.tabIndex).toBe(0);
  });

  it('rejects paste content that would leave the grid without changing cells', () => {
    const controller = createMathGrid(
      { rows: ['  ', '  ', '  '] },
      { editable: true },
    );
    mount(controller.element);
    const inputs = inputsOf(controller.element);
    inputs[1]!.focus();

    paste(inputs[1]!, '1\n2\n3\n4');

    expect(controller.getValue().rows).toEqual(['  ', '  ', '  ']);
    expect(controller.element.querySelector('.math-grid-message')?.textContent).toContain(
      'չի տեղավորվում',
    );
  });

  it('pastes tab-aligned text preserving empty fields and ignoring spaces', () => {
    const controller = createMathGrid(
      { rows: ['     ', '     ', '     '] },
      { editable: true },
    );
    mount(controller.element);
    paste(inputsOf(controller.element)[0]!, '1\t \n \t34');

    expect(controller.getValue().rows).toEqual(['1    ', ' 34  ', '     ']);
  });

  it('normalizes CRLF and CR paste line endings', () => {
    const controller = createMathGrid(
      { rows: ['     ', '     ', '     '] },
      { editable: true },
    );
    mount(controller.element);
    paste(inputsOf(controller.element)[0]!, '12\r\n34\r56');

    expect(controller.getValue().rows).toEqual(['12   ', '34   ', '56   ']);
  });
});
