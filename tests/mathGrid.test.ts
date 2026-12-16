import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { JSDOM } from 'jsdom';
import { renderMathGrid } from '../src/ui/MathGrid';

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
});
