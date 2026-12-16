import {
  ARITHMETIC_GRID_MAX_COLUMNS,
  ARITHMETIC_GRID_MAX_ROWS,
  type ArithmeticGridData,
} from '../types/schema';
import { el } from './dom';

const allowedCell = /^[0-9+\-−*×·/÷=():]$/u;

export interface MathGridOptions {
  editable?: boolean;
  rowCount?: number;
  columnCount?: number;
  ariaLabel?: string;
}

export function renderMathGrid(
  data: ArithmeticGridData,
  options: MathGridOptions = {},
): HTMLElement {
  const editable = options.editable ?? false;
  let values = data.rows.map((row) => Array.from(row, (cell) => (cell === ' ' ? '' : cell)));
  let rowCount = options.rowCount ?? values.length;
  let columnCount = options.columnCount ?? values[0]?.length ?? 1;
  values = Array.from({ length: rowCount }, (_, row) =>
    Array.from({ length: columnCount }, (_, column) => values[row]?.[column] ?? ''),
  );
  const horizontalRuleColumns = new Map<number, Set<number>>();
  const verticalRuleRows = new Map<number, Set<number>>();
  const addRange = (
    map: Map<number, Set<number>>,
    key: number,
    start: number,
    end: number,
  ): void => {
    let cells = map.get(key);
    if (!cells) {
      cells = new Set();
      map.set(key, cells);
    }
    for (let position = start; position <= end; position += 1) cells.add(position);
  };
  for (const row of data.horizontalRules ?? []) {
    addRange(horizontalRuleColumns, row, 1, columnCount);
  }
  for (const segment of data.horizontalRuleSegments ?? []) {
    addRange(horizontalRuleColumns, segment.row, segment.startColumn, segment.endColumn);
  }
  for (const segment of data.verticalRuleSegments ?? []) {
    addRange(verticalRuleRows, segment.column, segment.startRow, segment.endRow);
  }
  let activeRow = 0;
  let activeColumn = 0;
  let selectionAnchor = { row: 0, column: 0 };
  let selectionFocus = { row: 0, column: 0 };
  let isPointerSelecting = false;
  let isSettingFocus = false;

  const root = el('div', `math-grid${editable ? ' is-editable' : ' is-read-only'}`);
  const grid = el('div', 'math-grid-sheet');
  grid.setAttribute('role', 'grid');
  grid.setAttribute('aria-label', options.ariaLabel ?? 'Վանդակավոր թվաբանական գրառում');

  const message = el('p', 'math-grid-message');
  message.setAttribute('aria-live', 'polite');

  const controls = el('div', 'math-grid-controls');
  let horizontalRuleButton: HTMLButtonElement | undefined;
  let verticalRuleButton: HTMLButtonElement | undefined;
  const makeButton = (label: string, text: string, action: () => void): HTMLButtonElement => {
    const button = el('button', 'btn btn-outline math-grid-control', text);
    button.type = 'button';
    button.setAttribute('aria-label', label);
    button.addEventListener('click', action);
    controls.append(button);
    return button;
  };

  const render = (focusActive = false): void => {
    grid.style.setProperty('--math-grid-columns', String(columnCount));
    grid.setAttribute('aria-rowcount', String(rowCount));
    grid.setAttribute('aria-colcount', String(columnCount));
    const rows: HTMLElement[] = [];

    for (let rowIndex = 0; rowIndex < rowCount; rowIndex += 1) {
      const row = el('div', 'math-grid-row');
      row.setAttribute('role', 'row');
      row.setAttribute('aria-rowindex', String(rowIndex + 1));
      const horizontalColumns = horizontalRuleColumns.get(rowIndex + 1);
      if (horizontalColumns?.size === columnCount) {
        row.classList.add('has-horizontal-rule');
      }

      for (let columnIndex = 0; columnIndex < columnCount; columnIndex += 1) {
        const cell = el('div', 'math-grid-cell');
        const cellRow = rowIndex + 1;
        const cellColumn = columnIndex + 1;
        if (horizontalColumns?.has(cellColumn)) {
          cell.classList.add('has-horizontal-rule-segment');
        }
        if (verticalRuleRows.get(cellColumn)?.has(cellRow)) {
          cell.classList.add('has-vertical-rule-segment');
        }
        cell.setAttribute('role', 'gridcell');
        cell.setAttribute(
          'aria-selected',
          String(
            cellRow >= Math.min(selectionAnchor.row, selectionFocus.row) &&
              cellRow <= Math.max(selectionAnchor.row, selectionFocus.row) &&
              cellColumn >= Math.min(selectionAnchor.column, selectionFocus.column) &&
              cellColumn <= Math.max(selectionAnchor.column, selectionFocus.column),
          ),
        );
        cell.setAttribute('aria-colindex', String(columnIndex + 1));
        cell.dataset.row = String(cellRow);
        cell.dataset.column = String(cellColumn);
        cell.classList.toggle(
          'is-selected',
          cell.getAttribute('aria-selected') === 'true',
        );
        cell.addEventListener('pointerdown', (event) => {
          if (!editable || event.button !== 0) return;
          event.preventDefault();
          isPointerSelecting = true;
          selectionAnchor = { row: cellRow, column: cellColumn };
          selectionFocus = { row: cellRow, column: cellColumn };
          focusCell(cellRow - 1, cellColumn - 1, true);
        });
        cell.addEventListener('pointerenter', () => {
          if (!editable || !isPointerSelecting) return;
          selectionFocus = { row: cellRow, column: cellColumn };
          activeRow = cellRow - 1;
          activeColumn = cellColumn - 1;
          syncSelection();
          syncControls();
        });
        const value = values[rowIndex]?.[columnIndex] ?? '';

        if (editable) {
          const input = el('input', 'math-grid-input');
          input.type = 'text';
          input.maxLength = 1;
          input.value = value;
          input.autocomplete = 'off';
          input.spellcheck = false;
          input.tabIndex =
            rowIndex === activeRow && columnIndex === activeColumn ? 0 : -1;
          input.setAttribute(
            'aria-label',
            `Տող ${rowIndex + 1}, սյուն ${columnIndex + 1}`,
          );
          input.addEventListener('focus', () => {
            activeRow = rowIndex;
            activeColumn = columnIndex;
            if (!isSettingFocus && !isPointerSelecting) {
              selectionAnchor = { row: cellRow, column: cellColumn };
              selectionFocus = { row: cellRow, column: cellColumn };
              syncSelection();
            }
            grid.querySelectorAll<HTMLInputElement>('.math-grid-input').forEach((cellInput) => {
              cellInput.tabIndex = cellInput === input ? 0 : -1;
            });
            syncControls();
          });
          input.addEventListener('beforeinput', (event: InputEvent) => {
            if (
              event.inputType.startsWith('insert') &&
              event.data &&
              Array.from(event.data).some((character) => !allowedCell.test(character))
            ) {
              event.preventDefault();
              message.textContent = 'Թույլատրվում են միայն թվանշաններն ու գործողության նշանները։';
            }
          });
          input.addEventListener('input', () => {
            const entered = Array.from(input.value);
            if (entered.some((character) => !allowedCell.test(character))) {
              input.value = '';
              values[rowIndex]![columnIndex] = '';
              message.textContent = 'Թույլատրվում են միայն թվանշաններն ու գործողության նշանները։';
              return;
            }
            values[rowIndex]![columnIndex] = entered[0] ?? '';
            input.value = entered[0] ?? '';
            message.textContent = '';
            if (entered.length > 0) {
              focusCell(rowIndex, Math.min(columnIndex + 1, columnCount - 1));
            }
          });
          input.addEventListener('keydown', (event) => {
            let targetRow = rowIndex;
            let targetColumn = columnIndex;
            if (event.key === 'ArrowLeft') targetColumn -= 1;
            else if (event.key === 'ArrowRight') targetColumn += 1;
            else if (event.key === 'ArrowUp') targetRow -= 1;
            else if (event.key === 'ArrowDown') targetRow += 1;
            else if (event.key === 'Backspace' && !input.value && columnIndex > 0) {
              event.preventDefault();
              values[rowIndex]![columnIndex - 1] = '';
              const previousInput = grid.querySelectorAll<HTMLInputElement>('.math-grid-input')[
                rowIndex * columnCount + columnIndex - 1
              ];
              if (previousInput) previousInput.value = '';
              focusCell(rowIndex, columnIndex - 1);
              return;
            } else {
              return;
            }
            if (
              targetRow >= 0 &&
              targetRow < rowCount &&
              targetColumn >= 0 &&
              targetColumn < columnCount
            ) {
              event.preventDefault();
              focusCell(targetRow, targetColumn, event.shiftKey);
            }
          });
          input.addEventListener('paste', (event) => {
            const pastedText = event.clipboardData?.getData('text');
            if (pastedText === undefined) return;
            event.preventDefault();
            const characters = Array.from(pastedText).filter((character) => !/\s/u.test(character));
            if (characters.some((character) => !allowedCell.test(character))) {
              message.textContent = 'Տեղադրվող տեքստը պարունակում է չթույլատրված նիշ։';
              return;
            }
            const start = rowIndex * columnCount + columnIndex;
            if (start + characters.length > rowCount * columnCount) {
              message.textContent = 'Տեքստը չի տեղավորվում վանդակներում։';
              return;
            }
            characters.forEach((character, offset) => {
              const cellIndex = start + offset;
              const targetRow = Math.floor(cellIndex / columnCount);
              const targetColumn = cellIndex % columnCount;
              values[targetRow]![targetColumn] = character;
            });
            message.textContent = '';
            const nextIndex = Math.min(start + characters.length, rowCount * columnCount - 1);
            focusCell(Math.floor(nextIndex / columnCount), nextIndex % columnCount);
          });
          cell.append(input);
        } else {
          cell.textContent = value;
          cell.setAttribute('aria-label', value || 'Դատարկ վանդակ');
        }
        row.append(cell);
      }
      rows.push(row);
    }

    grid.replaceChildren(...rows);
    syncControls();
    if (focusActive) {
      focusCell(
        Math.min(activeRow, rowCount - 1),
        Math.min(activeColumn, columnCount - 1),
        true,
      );
    }
  };

  const syncSelection = (): void => {
    grid.querySelectorAll<HTMLElement>('.math-grid-cell').forEach((cell) => {
      const row = Number(cell.dataset.row);
      const column = Number(cell.dataset.column);
      const selected =
        row >= Math.min(selectionAnchor.row, selectionFocus.row) &&
        row <= Math.max(selectionAnchor.row, selectionFocus.row) &&
        column >= Math.min(selectionAnchor.column, selectionFocus.column) &&
        column <= Math.max(selectionAnchor.column, selectionFocus.column);
      cell.classList.toggle('is-selected', selected);
      cell.setAttribute('aria-selected', String(selected));
    });
  };

  const horizontalSelection = ():
    | { row: number; startColumn: number; endColumn: number }
    | undefined => {
    if (selectionAnchor.row !== selectionFocus.row || selectionAnchor.row >= rowCount) {
      return undefined;
    }
    return {
      row: selectionAnchor.row,
      startColumn: Math.min(selectionAnchor.column, selectionFocus.column),
      endColumn: Math.max(selectionAnchor.column, selectionFocus.column),
    };
  };

  const verticalSelection = ():
    | { column: number; startRow: number; endRow: number }
    | undefined => {
    if (selectionAnchor.column !== selectionFocus.column || selectionAnchor.column >= columnCount) {
      return undefined;
    }
    return {
      column: selectionAnchor.column,
      startRow: Math.min(selectionAnchor.row, selectionFocus.row),
      endRow: Math.max(selectionAnchor.row, selectionFocus.row),
    };
  };

  const rangeIsMarked = (
    map: Map<number, Set<number>>,
    key: number,
    start: number,
    end: number,
  ): boolean => {
    const marked = map.get(key);
    if (!marked) return false;
    for (let position = start; position <= end; position += 1) {
      if (!marked.has(position)) return false;
    }
    return true;
  };

  const toggleRange = (
    map: Map<number, Set<number>>,
    key: number,
    start: number,
    end: number,
  ): void => {
    const marked = map.get(key) ?? new Set<number>();
    const remove = rangeIsMarked(map, key, start, end);
    for (let position = start; position <= end; position += 1) {
      if (remove) marked.delete(position);
      else marked.add(position);
    }
    if (marked.size === 0) map.delete(key);
    else map.set(key, marked);
  };

  const focusCell = (row: number, column: number, extendSelection = false): void => {
    activeRow = row;
    activeColumn = column;
    if (extendSelection) {
      selectionFocus = { row: row + 1, column: column + 1 };
    } else {
      selectionAnchor = { row: row + 1, column: column + 1 };
      selectionFocus = { row: row + 1, column: column + 1 };
    }
    const index = row * columnCount + column;
    const inputs = grid.querySelectorAll<HTMLInputElement>('.math-grid-input');
    inputs.forEach((input, inputIndex) => {
      input.tabIndex = inputIndex === index ? 0 : -1;
    });
    isSettingFocus = true;
    inputs[index]?.focus();
    isSettingFocus = false;
    syncSelection();
    syncControls();
  };

  const finishPointerSelection = (): void => {
    if (!isPointerSelecting) return;
    isPointerSelecting = false;
    focusCell(selectionFocus.row - 1, selectionFocus.column - 1, true);
  };

  if (editable) {
    grid.addEventListener('pointerup', finishPointerSelection);
    grid.addEventListener('pointercancel', finishPointerSelection);
    grid.addEventListener('pointerleave', () => {
      isPointerSelecting = false;
    });
  }

  const syncControls = (): void => {
    const addRow = controls.querySelector<HTMLButtonElement>('[aria-label="Ավելացնել տող"]');
    const removeRow = controls.querySelector<HTMLButtonElement>('[aria-label="Հեռացնել վերջին տողը"]');
    const addColumn = controls.querySelector<HTMLButtonElement>('[aria-label="Ավելացնել սյուն"]');
    const removeColumn = controls.querySelector<HTMLButtonElement>('[aria-label="Հեռացնել վերջին սյունը"]');
    if (addRow) addRow.disabled = rowCount >= ARITHMETIC_GRID_MAX_ROWS;
    if (removeRow) removeRow.disabled = rowCount <= 1;
    if (addColumn) addColumn.disabled = columnCount >= ARITHMETIC_GRID_MAX_COLUMNS;
    if (removeColumn) removeColumn.disabled = columnCount <= 1;
    const horizontal = horizontalSelection();
    if (horizontalRuleButton) {
      const hasRule =
        horizontal !== undefined &&
        rangeIsMarked(
          horizontalRuleColumns,
          horizontal.row,
          horizontal.startColumn,
          horizontal.endColumn,
        );
      horizontalRuleButton.disabled = horizontal === undefined;
      horizontalRuleButton.setAttribute('aria-pressed', String(hasRule));
      horizontalRuleButton.textContent = hasRule
        ? 'Հեռացնել հորիզոնական գիծը'
        : 'Ավելացնել հորիզոնական գիծ';
    }
    const vertical = verticalSelection();
    if (verticalRuleButton) {
      const hasRule =
        vertical !== undefined &&
        rangeIsMarked(verticalRuleRows, vertical.column, vertical.startRow, vertical.endRow);
      verticalRuleButton.disabled = vertical === undefined;
      verticalRuleButton.setAttribute('aria-pressed', String(hasRule));
      verticalRuleButton.textContent = hasRule
        ? 'Հեռացնել ուղղահայաց գիծը'
        : 'Ավելացնել ուղղահայաց գիծ';
    }
  };

  if (editable) {
    makeButton('Ավելացնել տող', '+ տող', () => {
      if (rowCount >= ARITHMETIC_GRID_MAX_ROWS) return;
      rowCount += 1;
      values.push(Array.from({ length: columnCount }, () => ''));
      render(true);
    });
    makeButton('Հեռացնել վերջին տողը', '− տող', () => {
      if (rowCount <= 1) return;
      values.pop();
      rowCount -= 1;
      for (const ruleRow of horizontalRuleColumns.keys()) {
        if (ruleRow >= rowCount) horizontalRuleColumns.delete(ruleRow);
      }
      for (const [column, ruleRows] of verticalRuleRows) {
        ruleRows.delete(rowCount + 1);
        if (ruleRows.size === 0) verticalRuleRows.delete(column);
      }
      activeRow = Math.min(activeRow, rowCount - 1);
      selectionAnchor.row = Math.min(selectionAnchor.row, rowCount);
      selectionFocus.row = Math.min(selectionFocus.row, rowCount);
      render(true);
    });
    makeButton('Ավելացնել սյուն', '+ սյուն', () => {
      if (columnCount >= ARITHMETIC_GRID_MAX_COLUMNS) return;
      const fullRuleRows = Array.from(horizontalRuleColumns.entries())
        .filter(([, columns]) => columns.size === columnCount)
        .map(([row]) => row);
      columnCount += 1;
      values.forEach((row) => row.push(''));
      for (const row of fullRuleRows) {
        horizontalRuleColumns.get(row)?.add(columnCount);
      }
      render(true);
    });
    makeButton('Հեռացնել վերջին սյունը', '− սյուն', () => {
      if (columnCount <= 1) return;
      columnCount -= 1;
      values.forEach((row) => row.pop());
      for (const [row, ruleColumns] of horizontalRuleColumns) {
        ruleColumns.delete(columnCount + 1);
        if (ruleColumns.size === 0) horizontalRuleColumns.delete(row);
      }
      for (const column of verticalRuleRows.keys()) {
        if (column >= columnCount) verticalRuleRows.delete(column);
      }
      activeColumn = Math.min(activeColumn, columnCount - 1);
      selectionAnchor.column = Math.min(selectionAnchor.column, columnCount);
      selectionFocus.column = Math.min(selectionFocus.column, columnCount);
      render(true);
    });
    horizontalRuleButton = makeButton(
      'Հորիզոնական գիծ ավելացնել կամ հեռացնել',
      'Ավելացնել հորիզոնական գիծ',
      () => {
        const range = horizontalSelection();
        if (!range) return;
        toggleRange(horizontalRuleColumns, range.row, range.startColumn, range.endColumn);
        render(true);
      },
    );
    verticalRuleButton = makeButton(
      'Ուղղահայաց գիծ ավելացնել կամ հեռացնել',
      'Ավելացնել ուղղահայաց գիծ',
      () => {
        const range = verticalSelection();
        if (!range) return;
        toggleRange(verticalRuleRows, range.column, range.startRow, range.endRow);
        render(true);
      },
    );
    makeButton('Մաքրել վանդակները', 'Մաքրել', () => {
      values = Array.from({ length: rowCount }, () =>
        Array.from({ length: columnCount }, () => ''),
      );
      horizontalRuleColumns.clear();
      verticalRuleRows.clear();
      activeRow = 0;
      activeColumn = 0;
      selectionAnchor = { row: 1, column: 1 };
      selectionFocus = { row: 1, column: 1 };
      message.textContent = '';
      render(true);
    });
  }

  const scroll = el('div', 'math-grid-scroll');
  scroll.append(grid);
  if (editable) root.append(controls);
  root.append(scroll, message);
  render();
  return root;
}
