import type { ArithmeticGridData, ArithmeticGridModeId } from '../types/schema';

export type MathGridMismatchKind = 'missing' | 'wrong' | 'extra';

export interface MathGridMismatch {
  row: number;
  column: number;
  expected: string;
  actual: string;
  kind: MathGridMismatchKind;
}

export type MathGridCheckStatus = 'incomplete' | 'correct' | 'incorrect';

export interface MathGridCheckResult {
  status: MathGridCheckStatus;
  correct: boolean;
  message: string;
  mismatches: MathGridMismatch[];
  missing: number;
  wrong: number;
  extra: number;
}

export interface MathGridAnswerSpec {
  mode?: ArithmeticGridModeId;
  expected: ArithmeticGridData;
  /**
   * Cells that are already part of the prompt. Differences in those cells are
   * ignored so learners are only checked on the cells they supply.
   */
  given?: ArithmeticGridData;
}

const resultMessages: Record<MathGridCheckStatus, string> = {
  correct: 'Ճիշտ է։',
  incomplete: 'Պատասխանը դեռ ավարտված չէ։',
  incorrect: 'Դեռ սխալ կա։ Ստուգիր նշաններն ու կարգերը։',
};

function gridCell(data: ArithmeticGridData | undefined, row: number, column: number): string {
  const sourceRow = data?.rows?.[row - 1];
  if (typeof sourceRow !== 'string') return '';
  return Array.from(sourceRow)[column - 1] ?? '';
}

function normalizeCell(character: string): string {
  if (character === '' || character === ' ' || character.trim() === '') return '';
  switch (character) {
    case '−':
      return '-';
    case '×':
    case '·':
      return '*';
    case '÷':
    case ':':
      return '/';
    default:
      return character;
  }
}

function gridDimensions(data: ArithmeticGridData | undefined): {
  rows: number;
  columns: number;
} {
  const rows = Array.isArray(data?.rows) ? data.rows.length : 0;
  let columns = 0;
  for (const row of data?.rows ?? []) {
    if (typeof row === 'string') {
      columns = Math.max(columns, Array.from(row).length);
    }
  }
  return { rows, columns };
}

/**
 * Compares a learner's grid value with an expected answer using the public
 * value shape. Equivalent arithmetic signs (`-` / `−`, `*` / `×` / `·`, `/` /
 * `÷` / `:`) are treated as equal.
 */
export function checkMathGridAnswer(
  value: ArithmeticGridData,
  spec: MathGridAnswerSpec,
): MathGridCheckResult {
  const valueDimensions = gridDimensions(value);
  const expectedDimensions = gridDimensions(spec.expected);
  const rowCount = Math.max(valueDimensions.rows, expectedDimensions.rows);
  const columnCount = Math.max(valueDimensions.columns, expectedDimensions.columns);

  const mismatches: MathGridMismatch[] = [];
  let missing = 0;
  let wrong = 0;
  let extra = 0;

  for (let row = 1; row <= rowCount; row += 1) {
    for (let column = 1; column <= columnCount; column += 1) {
      if (normalizeCell(gridCell(spec.given, row, column)) !== '') continue;
      const expected = normalizeCell(gridCell(spec.expected, row, column));
      const actual = normalizeCell(gridCell(value, row, column));
      if (expected === actual) continue;

      const kind: MathGridMismatchKind =
        actual === '' ? 'missing' : expected === '' ? 'extra' : 'wrong';
      if (kind === 'missing') missing += 1;
      else if (kind === 'extra') extra += 1;
      else wrong += 1;
      mismatches.push({
        row,
        column,
        expected: gridCell(spec.expected, row, column),
        actual: gridCell(value, row, column),
        kind,
      });
    }
  }

  const status: MathGridCheckStatus =
    mismatches.length === 0
      ? 'correct'
      : wrong === 0 && extra === 0 && missing > 0
        ? 'incomplete'
        : 'incorrect';

  return {
    status,
    correct: status === 'correct',
    message: resultMessages[status],
    mismatches,
    missing,
    wrong,
    extra,
  };
}
