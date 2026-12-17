import {
  ARITHMETIC_GRID_MAX_COLUMNS,
  ARITHMETIC_GRID_MAX_ROWS,
  type ArithmeticGridData,
  type ArithmeticGridRuleSegment,
  type ArithmeticGridVerticalRuleSegment,
} from '../types/schema';
import { el } from './dom';
import {
  isMathGridCharacterAllowed,
  resolveMathGridMode,
  type MathGridAidId,
  type MathGridAids,
  type MathGridMode,
  type MathGridModeId,
} from './mathGridModes';

export type {
  MathGridAidId,
  MathGridAids,
  MathGridLayoutConvention,
  MathGridMode,
  MathGridModeId,
} from './mathGridModes';
export { getMathGridMode, resolveMathGridMode } from './mathGridModes';

const invalidPasteMessage = 'Տեղադրվող տեքստը պարունակում է չթույլատրված նիշ։';
const pasteOverflowMessage = 'Տեքստը չի տեղավորվում վանդակներում։';

export type MathGridAnnotationKind =
  | 'carry'
  | 'borrow'
  | 'partial-product'
  | 'division-step'
  | 'fraction'
  | 'hint'
  | 'label';

export interface MathGridAnnotation {
  /** 1-based row. Annotations outside the current grid are ignored. */
  row: number;
  /** 1-based column. Annotations outside the current grid are ignored. */
  column: number;
  text: string;
  /** Defaults to 'hint'. Annotation kinds tied to an aid need that aid enabled. */
  kind?: MathGridAnnotationKind;
}

const annotationKinds: readonly MathGridAnnotationKind[] = [
  'carry',
  'borrow',
  'partial-product',
  'division-step',
  'fraction',
  'hint',
  'label',
];

const annotationAidByKind: Partial<Record<MathGridAnnotationKind, MathGridAidId>> = {
  carry: 'carryMarks',
  borrow: 'borrowMarks',
  'partial-product': 'partialProducts',
  'division-step': 'division',
  fraction: 'fractionBar',
};

const placeValueNames: ReadonlyArray<readonly [string, string]> = [
  ['միավոր', 'մի.'],
  ['տասնյակ', 'տաս.'],
  ['հարյուրյակ', 'հար.'],
  ['հազար', 'հզ.'],
  ['տասը հազար', 'տ.հզ.'],
  ['հարյուր հազար', 'հ.հզ.'],
  ['միլիոն', 'մլն'],
  ['տասը միլիոն', 'տ.մլն'],
  ['հարյուր միլիոն', 'հ.մլն'],
];

function characterErrorMessage(mode: MathGridMode): string {
  return `Թույլատրվում են միայն ${mode.allowedHint}։`;
}

function normalizeAnnotations(input: MathGridAnnotation[] | undefined): MathGridAnnotation[] {
  if (!Array.isArray(input)) return [];
  const result: MathGridAnnotation[] = [];
  for (const annotation of input) {
    if (!annotation || typeof annotation !== 'object') continue;
    if (!Number.isInteger(annotation.row) || annotation.row < 1) continue;
    if (!Number.isInteger(annotation.column) || annotation.column < 1) continue;
    if (typeof annotation.text !== 'string' || annotation.text.trim() === '') continue;
    const kind = annotationKinds.includes(annotation.kind as MathGridAnnotationKind)
      ? (annotation.kind as MathGridAnnotationKind)
      : 'hint';
    result.push({
      row: annotation.row,
      column: annotation.column,
      text: annotation.text,
      kind,
    });
  }
  return result;
}

function isAnnotationVisible(annotation: MathGridAnnotation, aids: MathGridAids): boolean {
  const requiredAid = annotationAidByKind[annotation.kind ?? 'hint'];
  return requiredAid === undefined || aids[requiredAid] === true;
}

function placeValueLabel(power: number): { short: string; full: string } {
  const entry = placeValueNames[power - 1];
  if (entry) return { short: entry[1], full: entry[0] };
  return { short: `10^${power - 1}`, full: `${power}-րդ կարգ` };
}

function buildPlaceValueGuide(columnCount: number): HTMLElement {
  const guide = el('div', 'math-grid-place-values');
  guide.setAttribute('aria-hidden', 'true');
  guide.style.setProperty('--math-grid-columns', String(columnCount));
  for (let columnIndex = 0; columnIndex < columnCount; columnIndex += 1) {
    const { short, full } = placeValueLabel(columnCount - columnIndex);
    const label = el('span', 'math-grid-place-value', short);
    label.title = full;
    guide.append(label);
  }
  return guide;
}

/**
 * A complete, serializable snapshot of a grid. The shape intentionally matches
 * ArithmeticGridData so a value can be stored, compared or passed back to
 * setValue() without exposing DOM details.
 */
export interface MathGridValue extends ArithmeticGridData {
  rows: string[];
  horizontalRules: number[];
  horizontalRuleSegments: ArithmeticGridRuleSegment[];
  verticalRuleSegments: ArithmeticGridVerticalRuleSegment[];
}

export interface MathGridSetValueOptions {
  /** Notify onChange/subscribers after applying the value. Defaults to true. */
  notify?: boolean;
  /** Replace annotations in the same render. Omit to keep current annotations. */
  annotations?: MathGridAnnotation[];
}

export interface MathGridOptions {
  editable?: boolean;
  rowCount?: number;
  columnCount?: number;
  ariaLabel?: string;
  /** Arithmetic convention: allowed characters, layout metadata and default label. */
  mode?: MathGridModeId | MathGridMode;
  /** Opt-in visual aids. Aids tied to annotations reveal those annotation kinds. */
  aids?: MathGridAids;
  /** Initial annotations. Use controller.setAnnotations() to update them later. */
  annotations?: MathGridAnnotation[];
  onChange?: (value: MathGridValue) => void;
}

export interface MathGridController {
  readonly element: HTMLElement;
  getValue(): MathGridValue;
  setValue(value: ArithmeticGridData, options?: MathGridSetValueOptions): void;
  getAnnotations(): MathGridAnnotation[];
  setAnnotations(annotations: MathGridAnnotation[]): void;
  subscribe(listener: (value: MathGridValue) => void): () => void;
}

interface GridModel {
  values: string[][];
  rowCount: number;
  columnCount: number;
  horizontalRuleColumns: Map<number, Set<number>>;
  verticalRuleRows: Map<number, Set<number>>;
}

interface GridSelection {
  row: number;
  column: number;
}

function rowCells(row: unknown): string[] {
  if (typeof row !== 'string') return [];
  return Array.from(row, (cell) => (cell === ' ' ? '' : cell));
}

function clampDimension(
  value: number | undefined,
  fallback: number,
  maximum: number,
): number {
  if (typeof value !== 'number' || Number.isNaN(value)) return fallback;
  return Math.min(maximum, Math.max(1, Math.trunc(value)));
}

function addRange(
  map: Map<number, Set<number>>,
  key: number,
  start: number,
  end: number,
  limit: number,
): void {
  const from = Math.max(1, Math.min(start, end));
  const to = Math.min(limit, Math.max(start, end));
  if (from > to) return;
  let cells = map.get(key);
  if (!cells) {
    cells = new Set();
    map.set(key, cells);
  }
  for (let position = from; position <= to; position += 1) cells.add(position);
}

function normalizeGrid(data: ArithmeticGridData, options: MathGridOptions = {}): GridModel {
  const sourceRows = Array.isArray(data?.rows) ? data.rows : [];
  const sourceCells = sourceRows.map(rowCells);
  const dataRowCount = sourceCells.length;
  const dataColumnCount = sourceCells.reduce(
    (maximum, row) => Math.max(maximum, row.length),
    0,
  );

  if (dataRowCount > ARITHMETIC_GRID_MAX_ROWS || dataColumnCount > ARITHMETIC_GRID_MAX_COLUMNS) {
    throw new RangeError(
      `MathGrid supports at most ${ARITHMETIC_GRID_MAX_ROWS} rows and ${ARITHMETIC_GRID_MAX_COLUMNS} columns.`,
    );
  }

  // Requested dimensions are clamped to the supported range, but they never
  // shrink the existing content: values outside a smaller request are kept.
  const rowCount = Math.max(
    clampDimension(options.rowCount, Math.max(dataRowCount, 1), ARITHMETIC_GRID_MAX_ROWS),
    dataRowCount,
    1,
  );
  const columnCount = Math.max(
    clampDimension(
      options.columnCount,
      Math.max(dataColumnCount, 1),
      ARITHMETIC_GRID_MAX_COLUMNS,
    ),
    dataColumnCount,
    1,
  );

  const values = Array.from({ length: rowCount }, (_, rowIndex) =>
    Array.from(
      { length: columnCount },
      (_, columnIndex) => sourceCells[rowIndex]?.[columnIndex] ?? '',
    ),
  );

  const horizontalRuleColumns = new Map<number, Set<number>>();
  const verticalRuleRows = new Map<number, Set<number>>();

  for (const row of data?.horizontalRules ?? []) {
    if (Number.isInteger(row) && row >= 1 && row <= rowCount) {
      addRange(horizontalRuleColumns, row, 1, columnCount, columnCount);
    }
  }
  for (const segment of data?.horizontalRuleSegments ?? []) {
    if (!segment || !Number.isInteger(segment.row) || segment.row < 1 || segment.row > rowCount) {
      continue;
    }
    addRange(
      horizontalRuleColumns,
      segment.row,
      segment.startColumn,
      segment.endColumn,
      columnCount,
    );
  }
  for (const segment of data?.verticalRuleSegments ?? []) {
    if (
      !segment ||
      !Number.isInteger(segment.column) ||
      segment.column < 1 ||
      segment.column > columnCount
    ) {
      continue;
    }
    addRange(verticalRuleRows, segment.column, segment.startRow, segment.endRow, rowCount);
  }

  return { values, rowCount, columnCount, horizontalRuleColumns, verticalRuleRows };
}

function contiguousColumns(
  columns: Set<number>,
  columnCount: number,
): Array<{ startColumn: number; endColumn: number }> {
  const positions = Array.from(columns)
    .filter((column) => column >= 1 && column <= columnCount)
    .sort((a, b) => a - b);
  const segments: Array<{ startColumn: number; endColumn: number }> = [];
  let start: number | undefined;
  let previous: number | undefined;

  for (const position of positions) {
    if (start === undefined || previous === undefined) {
      start = position;
      previous = position;
      continue;
    }
    if (position === previous + 1) {
      previous = position;
      continue;
    }
    segments.push({ startColumn: start, endColumn: previous });
    start = position;
    previous = position;
  }

  if (start !== undefined && previous !== undefined) {
    segments.push({ startColumn: start, endColumn: previous });
  }
  return segments;
}

function contiguousRows(
  rows: Set<number>,
  rowCount: number,
): Array<{ startRow: number; endRow: number }> {
  const positions = Array.from(rows)
    .filter((row) => row >= 1 && row <= rowCount)
    .sort((a, b) => a - b);
  const segments: Array<{ startRow: number; endRow: number }> = [];
  let start: number | undefined;
  let previous: number | undefined;

  for (const position of positions) {
    if (start === undefined || previous === undefined) {
      start = position;
      previous = position;
      continue;
    }
    if (position === previous + 1) {
      previous = position;
      continue;
    }
    segments.push({ startRow: start, endRow: previous });
    start = position;
    previous = position;
  }

  if (start !== undefined && previous !== undefined) {
    segments.push({ startRow: start, endRow: previous });
  }
  return segments;
}

function serializeValue(
  values: string[][],
  columnCount: number,
  rowCount: number,
  horizontalRuleColumns: Map<number, Set<number>>,
  verticalRuleRows: Map<number, Set<number>>,
): MathGridValue {
  const horizontalRules: number[] = [];
  const horizontalRuleSegments: ArithmeticGridRuleSegment[] = [];

  for (const [row, columns] of Array.from(horizontalRuleColumns.entries()).sort(
    ([first], [second]) => first - second,
  )) {
    if (columns.size >= columnCount) {
      horizontalRules.push(row);
      continue;
    }
    for (const segment of contiguousColumns(columns, columnCount)) {
      horizontalRuleSegments.push({ row, ...segment });
    }
  }

  const verticalRuleSegments: ArithmeticGridVerticalRuleSegment[] = [];
  for (const [column, rows] of Array.from(verticalRuleRows.entries()).sort(
    ([first], [second]) => first - second,
  )) {
    for (const segment of contiguousRows(rows, rowCount)) {
      verticalRuleSegments.push({ column, ...segment });
    }
  }

  return {
    rows: values.map((row) => row.map((cell) => (cell === '' ? ' ' : cell)).join('')),
    horizontalRules,
    horizontalRuleSegments,
    verticalRuleSegments,
  };
}

interface ParsedPaste {
  rows: string[][];
}

/**
 * Parses clipboard text into cell rows. Newlines delimit rows, tabs delimit
 * explicit columns, and other whitespace is ignored (matching the one-character
 * cell convention). A single trailing newline is treated as a line terminator,
 * not as an extra empty row.
 */
function parsePastedText(
  text: string,
  mode: MathGridMode,
): ParsedPaste | { error: string } {
  const normalized = text.replace(/\r\n?/gu, '\n').replace(/\n$/u, '');
  const lines = normalized.split('\n');
  const rows = lines.map((line) => {
    const fields = line.split('\t');
    if (fields.length === 1) {
      return Array.from(line).filter((character) => !/\s/u.test(character));
    }
    const cells: string[] = [];
    for (const field of fields) {
      const characters = Array.from(field).filter((character) => !/\s/u.test(character));
      if (characters.length === 0) {
        cells.push('');
      } else {
        cells.push(...characters);
      }
    }
    return cells;
  });

  if (
    rows.some((row) =>
      row.some((cell) => cell !== '' && !isMathGridCharacterAllowed(mode, cell)),
    )
  ) {
    return { error: invalidPasteMessage };
  }
  return { rows };
}

export function createMathGrid(
  data: ArithmeticGridData,
  options: MathGridOptions = {},
): MathGridController {
  const editable = options.editable ?? false;
  const mode = resolveMathGridMode(options.mode);
  const aids: MathGridAids = options.aids ?? {};
  const initial = normalizeGrid(data, options);
  let values = initial.values;
  let rowCount = initial.rowCount;
  let columnCount = initial.columnCount;
  let annotations = normalizeAnnotations(options.annotations);
  const horizontalRuleColumns = initial.horizontalRuleColumns;
  const verticalRuleRows = initial.verticalRuleRows;
  let activeRow = 0;
  let activeColumn = 0;
  let selectionAnchor: GridSelection = { row: 1, column: 1 };
  let selectionFocus: GridSelection = { row: 1, column: 1 };
  let isPointerSelecting = false;
  let isSettingFocus = false;
  let capturedPointerId: number | undefined;
  let placeValueGuide: HTMLElement | undefined;

  const listeners = new Set<(value: MathGridValue) => void>();
  const root = el(
    'div',
    `math-grid math-grid-mode-${mode.id}${editable ? ' is-editable' : ' is-read-only'}`,
  );
  root.dataset.mode = mode.id;
  root.dataset.layout = mode.layout;
  for (const [aid, enabled] of Object.entries(aids)) {
    if (enabled) root.classList.add(`math-grid-aid-${aid}`);
  }
  const scroll = el('div', 'math-grid-scroll');
  const grid = el('div', 'math-grid-sheet');
  grid.setAttribute('role', editable ? 'grid' : 'table');
  grid.setAttribute('aria-label', options.ariaLabel ?? mode.ariaLabel);
  if (editable) {
    grid.setAttribute('aria-multiselectable', 'true');
  }

  const message = el('p', 'math-grid-message');
  message.setAttribute('aria-live', 'polite');

  const controls = el('div', 'math-grid-controls');
  let horizontalRuleButton: HTMLButtonElement | undefined;
  let verticalRuleButton: HTMLButtonElement | undefined;

  const getValue = (): MathGridValue =>
    serializeValue(
      values,
      columnCount,
      rowCount,
      horizontalRuleColumns,
      verticalRuleRows,
    );

  const emitChange = (): void => {
    const value = getValue();
    options.onChange?.(value);
    for (const listener of Array.from(listeners)) listener(value);
  };

  const subscribe = (listener: (value: MathGridValue) => void): (() => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  };

  const makeButton = (label: string, text: string, action: () => void): HTMLButtonElement => {
    const button = el('button', 'btn btn-outline math-grid-control', text);
    button.type = 'button';
    button.setAttribute('aria-label', label);
    button.addEventListener('click', action);
    controls.append(button);
    return button;
  };

  const clampActiveCell = (): void => {
    activeRow = Math.min(Math.max(activeRow, 0), rowCount - 1);
    activeColumn = Math.min(Math.max(activeColumn, 0), columnCount - 1);
    selectionAnchor = {
      row: Math.min(Math.max(selectionAnchor.row, 1), rowCount),
      column: Math.min(Math.max(selectionAnchor.column, 1), columnCount),
    };
    selectionFocus = {
      row: Math.min(Math.max(selectionFocus.row, 1), rowCount),
      column: Math.min(Math.max(selectionFocus.column, 1), columnCount),
    };
  };

  const syncSelection = (): void => {
    if (!editable) return;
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
      if (aids.activeColumn) {
        cell.classList.toggle('is-active-column', column === activeColumn + 1);
      }
    });
  };

  const horizontalSelection = ():
    | { row: number; startColumn: number; endColumn: number }
    | undefined => {
    if (selectionAnchor.row !== selectionFocus.row || selectionAnchor.row > rowCount) {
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
    if (
      selectionAnchor.column !== selectionFocus.column ||
      selectionAnchor.column > columnCount
    ) {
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
    if (!editable || row < 0 || row >= rowCount || column < 0 || column >= columnCount) {
      return;
    }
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

  const updatePointerFocus = (cell: HTMLElement): void => {
    const row = Number(cell.dataset.row);
    const column = Number(cell.dataset.column);
    if (
      !Number.isInteger(row) ||
      !Number.isInteger(column) ||
      row < 1 ||
      row > rowCount ||
      column < 1 ||
      column > columnCount
    ) {
      return;
    }
    selectionFocus = { row, column };
    activeRow = row - 1;
    activeColumn = column - 1;
    syncSelection();
    syncControls();
  };

  const removeDocumentPointerListeners = (): void => {
    document.removeEventListener('pointerup', handleDocumentPointerUp, true);
    document.removeEventListener('pointercancel', handleDocumentPointerCancel, true);
    document.removeEventListener('pointermove', handleDocumentPointerMove, true);
  };

  const finishPointerSelection = (): void => {
    if (!isPointerSelecting) return;
    isPointerSelecting = false;
    removeDocumentPointerListeners();
    if (capturedPointerId !== undefined) {
      try {
        grid.releasePointerCapture(capturedPointerId);
      } catch {
        // The pointer may already have been released by the browser.
      }
      capturedPointerId = undefined;
    }
    if (selectionFocus.row >= 1 && selectionFocus.column >= 1) {
      focusCell(selectionFocus.row - 1, selectionFocus.column - 1, true);
    }
  };

  function handleDocumentPointerUp(): void {
    finishPointerSelection();
  }

  function handleDocumentPointerCancel(): void {
    finishPointerSelection();
  }

  function handleDocumentPointerMove(event: PointerEvent): void {
    if (!isPointerSelecting) return;
    let elementAtPoint: Element | null = null;
    if (typeof document.elementFromPoint === 'function') {
      try {
        elementAtPoint = document.elementFromPoint(event.clientX, event.clientY);
      } catch {
        // Layout hit-testing is not available in every environment (for
        // example, jsdom); pointerenter remains the fallback there.
      }
    }
    const cell = elementAtPoint?.closest<HTMLElement>('.math-grid-cell');
    if (cell && grid.contains(cell)) updatePointerFocus(cell);
  }

  const startPointerSelection = (
    event: PointerEvent,
    cellRow: number,
    cellColumn: number,
  ): void => {
    if (!editable || event.button !== 0) return;
    event.preventDefault();
    isPointerSelecting = true;
    selectionAnchor = { row: cellRow, column: cellColumn };
    selectionFocus = { row: cellRow, column: cellColumn };
    focusCell(cellRow - 1, cellColumn - 1, true);

    const pointerId = event.pointerId;
    if (
      typeof pointerId === 'number' &&
      typeof grid.setPointerCapture === 'function'
    ) {
      try {
        grid.setPointerCapture(pointerId);
        capturedPointerId = pointerId;
      } catch {
        // Pointer capture is an enhancement; pointerenter still works without it.
      }
    }

    document.addEventListener('pointerup', handleDocumentPointerUp, true);
    document.addEventListener('pointercancel', handleDocumentPointerCancel, true);
    document.addEventListener('pointermove', handleDocumentPointerMove, true);
  };

  const render = (focusActive = false): void => {
    clampActiveCell();
    const visibleAnnotations = new Map<string, MathGridAnnotation[]>();
    for (const annotation of annotations) {
      if (annotation.row > rowCount || annotation.column > columnCount) continue;
      if (!isAnnotationVisible(annotation, aids)) continue;
      const key = `${annotation.row}:${annotation.column}`;
      const existing = visibleAnnotations.get(key);
      if (existing) existing.push(annotation);
      else visibleAnnotations.set(key, [annotation]);
    }
    if (aids.placeValueAlignment) {
      const guide = buildPlaceValueGuide(columnCount);
      if (placeValueGuide) placeValueGuide.replaceWith(guide);
      else scroll.prepend(guide);
      placeValueGuide = guide;
    } else if (placeValueGuide) {
      placeValueGuide.remove();
      placeValueGuide = undefined;
    }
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
        cell.setAttribute('role', editable ? 'gridcell' : 'cell');
        if (editable) {
          const selected =
            cellRow >= Math.min(selectionAnchor.row, selectionFocus.row) &&
            cellRow <= Math.max(selectionAnchor.row, selectionFocus.row) &&
            cellColumn >= Math.min(selectionAnchor.column, selectionFocus.column) &&
            cellColumn <= Math.max(selectionAnchor.column, selectionFocus.column);
          cell.setAttribute('aria-selected', String(selected));
          cell.classList.toggle('is-selected', selected);
          if (aids.activeColumn && columnIndex === activeColumn) {
            cell.classList.add('is-active-column');
          }
        }
        cell.setAttribute('aria-colindex', String(columnIndex + 1));
        cell.dataset.row = String(cellRow);
        cell.dataset.column = String(cellColumn);
        cell.addEventListener('pointerdown', (event) => {
          startPointerSelection(event, cellRow, cellColumn);
        });
        cell.addEventListener('pointerenter', () => {
          if (!editable || !isPointerSelecting) return;
          updatePointerFocus(cell);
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
          input.setAttribute('aria-label', `Տող ${rowIndex + 1}, սյուն ${columnIndex + 1}`);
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
              Array.from(event.data).some(
                (character) => !isMathGridCharacterAllowed(mode, character),
              )
            ) {
              event.preventDefault();
              message.textContent = characterErrorMessage(mode);
            }
          });
          input.addEventListener('input', () => {
            const entered = Array.from(input.value);
            if (
              entered.some((character) => !isMathGridCharacterAllowed(mode, character))
            ) {
              input.value = '';
              if (values[rowIndex]![columnIndex] !== '') {
                values[rowIndex]![columnIndex] = '';
                emitChange();
              }
              message.textContent = characterErrorMessage(mode);
              return;
            }
            const nextValue = entered[0] ?? '';
            const changed = values[rowIndex]![columnIndex] !== nextValue;
            values[rowIndex]![columnIndex] = nextValue;
            input.value = nextValue;
            message.textContent = '';
            if (changed) emitChange();
            if (entered.length > 0) {
              focusCell(rowIndex, Math.min(columnIndex + 1, columnCount - 1));
            }
          });
          input.addEventListener('keydown', (event) => {
            let targetRow = rowIndex;
            let targetColumn = columnIndex;
            const plainNavigation = !event.altKey && !event.ctrlKey && !event.metaKey;
            if (plainNavigation && event.key === 'ArrowLeft') targetColumn -= 1;
            else if (plainNavigation && event.key === 'ArrowRight') targetColumn += 1;
            else if (plainNavigation && event.key === 'ArrowUp') targetRow -= 1;
            else if (plainNavigation && event.key === 'ArrowDown') targetRow += 1;
            else if (event.key === 'Home') {
              targetColumn = 0;
              if (event.ctrlKey || event.metaKey) targetRow = 0;
            } else if (event.key === 'End') {
              targetColumn = columnCount - 1;
              if (event.ctrlKey || event.metaKey) targetRow = rowCount - 1;
            } else if (event.key === 'Backspace' && !input.value && columnIndex > 0) {
              event.preventDefault();
              if (values[rowIndex]![columnIndex - 1] !== '') {
                values[rowIndex]![columnIndex - 1] = '';
                emitChange();
              }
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
            const parsed = parsePastedText(pastedText, mode);
            if ('error' in parsed) {
              message.textContent = parsed.error;
              return;
            }
            const pastedRows = parsed.rows;
            const pastedWidth = pastedRows.reduce(
              (maximum, row) => Math.max(maximum, row.length),
              0,
            );
            if (pastedWidth === 0 || pastedRows.length === 0) {
              message.textContent = '';
              return;
            }
            if (
              rowIndex + pastedRows.length > rowCount ||
              columnIndex + pastedWidth > columnCount
            ) {
              message.textContent = pasteOverflowMessage;
              return;
            }

            let changed = false;
            const cellInputs = grid.querySelectorAll<HTMLInputElement>('.math-grid-input');
            pastedRows.forEach((row, rowOffset) => {
              row.forEach((cellValue, columnOffset) => {
                const targetRow = rowIndex + rowOffset;
                const targetColumn = columnIndex + columnOffset;
                if (values[targetRow]![targetColumn] !== cellValue) {
                  values[targetRow]![targetColumn] = cellValue;
                  changed = true;
                }
                const targetInput =
                  cellInputs[targetRow * columnCount + targetColumn];
                if (targetInput) targetInput.value = cellValue;
              });
            });
            message.textContent = '';
            if (changed) emitChange();
            const lastRow = Math.min(rowIndex + pastedRows.length - 1, rowCount - 1);
            const lastColumn = Math.min(columnIndex + pastedWidth - 1, columnCount - 1);
            focusCell(lastRow, lastColumn, true);
          });
          cell.append(input);
        } else {
          cell.textContent = value;
          cell.setAttribute('aria-label', value || 'Դատարկ վանդակ');
        }
        const cellAnnotations = visibleAnnotations.get(`${cellRow}:${cellColumn}`) ?? [];
        for (const annotation of cellAnnotations) {
          const kind = annotation.kind ?? 'hint';
          cell.classList.add('has-annotation', `has-${kind}-annotation`);
          const mark = el('span', `math-grid-mark math-grid-mark-${kind}`, annotation.text);
          mark.setAttribute('aria-hidden', 'true');
          cell.append(mark);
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

  const getAnnotations = (): MathGridAnnotation[] =>
    annotations.map((annotation) => ({ ...annotation }));

  const setAnnotations = (next: MathGridAnnotation[]): void => {
    annotations = normalizeAnnotations(next);
    const hadFocus = root.contains(document.activeElement);
    render(hadFocus);
  };

  const setValue = (
    next: ArithmeticGridData,
    setOptions: MathGridSetValueOptions = {},
  ): void => {
    const hadFocus = root.contains(document.activeElement);
    const nextModel = normalizeGrid(next);
    if (setOptions.annotations !== undefined) {
      annotations = normalizeAnnotations(setOptions.annotations);
    }
    values = nextModel.values;
    rowCount = nextModel.rowCount;
    columnCount = nextModel.columnCount;
    horizontalRuleColumns.clear();
    for (const [row, columns] of nextModel.horizontalRuleColumns) {
      horizontalRuleColumns.set(row, new Set(columns));
    }
    verticalRuleRows.clear();
    for (const [column, rows] of nextModel.verticalRuleRows) {
      verticalRuleRows.set(column, new Set(rows));
    }
    clampActiveCell();
    selectionAnchor = { row: activeRow + 1, column: activeColumn + 1 };
    selectionFocus = { row: activeRow + 1, column: activeColumn + 1 };
    message.textContent = '';
    render(hadFocus);
    if (setOptions.notify ?? true) emitChange();
  };

  if (editable) {
    makeButton('Ավելացնել տող', '+ տող', () => {
      if (rowCount >= ARITHMETIC_GRID_MAX_ROWS) return;
      rowCount += 1;
      values.push(Array.from({ length: columnCount }, () => ''));
      render(true);
      emitChange();
    });
    makeButton('Հեռացնել վերջին տողը', '− տող', () => {
      if (rowCount <= 1) return;
      values.pop();
      rowCount -= 1;
      for (const ruleRow of Array.from(horizontalRuleColumns.keys())) {
        if (ruleRow >= rowCount) horizontalRuleColumns.delete(ruleRow);
      }
      for (const [column, ruleRows] of Array.from(verticalRuleRows)) {
        ruleRows.delete(rowCount + 1);
        if (ruleRows.size === 0) verticalRuleRows.delete(column);
      }
      activeRow = Math.min(activeRow, rowCount - 1);
      selectionAnchor.row = Math.min(selectionAnchor.row, rowCount);
      selectionFocus.row = Math.min(selectionFocus.row, rowCount);
      render(true);
      emitChange();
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
      emitChange();
    });
    makeButton('Հեռացնել վերջին սյունը', '− սյուն', () => {
      if (columnCount <= 1) return;
      columnCount -= 1;
      values.forEach((row) => row.pop());
      for (const [row, ruleColumns] of Array.from(horizontalRuleColumns)) {
        ruleColumns.delete(columnCount + 1);
        if (ruleColumns.size === 0) horizontalRuleColumns.delete(row);
      }
      for (const column of Array.from(verticalRuleRows.keys())) {
        if (column >= columnCount) verticalRuleRows.delete(column);
      }
      activeColumn = Math.min(activeColumn, columnCount - 1);
      selectionAnchor.column = Math.min(selectionAnchor.column, columnCount);
      selectionFocus.column = Math.min(selectionFocus.column, columnCount);
      render(true);
      emitChange();
    });
    horizontalRuleButton = makeButton(
      'Հորիզոնական գիծ ավելացնել կամ հեռացնել',
      'Ավելացնել հորիզոնական գիծ',
      () => {
        const range = horizontalSelection();
        if (!range) return;
        toggleRange(horizontalRuleColumns, range.row, range.startColumn, range.endColumn);
        render(true);
        emitChange();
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
        emitChange();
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
      emitChange();
    });
  }

  scroll.append(grid);
  if (editable) root.append(controls);
  root.append(scroll, message);

  if (editable) {
    grid.addEventListener('pointerup', finishPointerSelection);
    grid.addEventListener('pointercancel', finishPointerSelection);
  }

  render();

  return {
    element: root,
    getValue,
    setValue,
    getAnnotations,
    setAnnotations,
    subscribe,
  };
}

export function renderMathGrid(
  data: ArithmeticGridData,
  options: MathGridOptions = {},
): HTMLElement {
  return createMathGrid(data, options).element;
}
