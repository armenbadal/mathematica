# MathGrid

`MathGrid` is the shared written-arithmetic grid used by theory diagrams, worked
examples, the editable arithmetic-grid lab and reusable guided/exercise layers.
It renders one character per cell and keeps the place-value alignment visible
without turning the lesson into a general-purpose spreadsheet.

Source files:

- `src/ui/MathGrid.ts` — component, controller API, modes integration, aids and annotations.
- `src/ui/mathGridModes.ts` — mode definitions and character checks.
- `src/ui/MathGridGuided.ts` — step-by-step read-only player.
- `src/ui/MathGridExercise.ts` — editable exercise runner with feedback.
- `src/engine/mathGridExercise.ts` — pure answer comparison.
- `src/types/schema.ts` — `ArithmeticGridData`, mode/aid IDs and lab config validation.
- Styles: `.math-grid*` rules in `src/styles/main.css`.

## What it is for

- Displaying column addition, subtraction, multiplication, long division and
  fraction notation.
- Letting a student write a calculation one digit or operator per cell.
- Drawing full or partial horizontal and vertical rules under/next to a
  calculation.
- Applying an arithmetic mode and optional visual aids.
- Supporting guided steps and answer checking through the public value API.

It is intentionally **not** a rich-text editor, a spreadsheet or a symbolic math
editor.

## Value model

A grid value is serializable and matches the lesson JSON shape:

```ts
interface MathGridValue {
  rows: string[];                     // one character per cell, ' ' = empty
  horizontalRules: number[];          // 1-based full-row rules
  horizontalRuleSegments: Array<{
    row: number;
    startColumn: number;
    endColumn: number;
  }>;
  verticalRuleSegments: Array<{
    column: number;
    startRow: number;
    endRow: number;
  }>;
}
```

All rows in a returned value have the same length. Empty cells are represented
by a space so a value can be written back to lesson JSON without a separate
encoding. Positions are 1-based and segment bounds are inclusive.

Annotations are separate presentation metadata and are not part of
`MathGridValue`, so serialized values and lesson JSON stay unchanged.

## Public API

### `renderMathGrid(data, options?): HTMLElement`

The existing entry point is unchanged. It creates a grid and returns its root
element. Existing lessons, diagrams and labs continue to use it without changes.

```ts
const element = renderMathGrid(
  { rows: ['  45286 ', '+ 3947  ', '  49233 '], horizontalRules: [2] },
  { ariaLabel: 'Գումարում սյունակով' },
);
container.append(element);
```

Read-only is the default. No selection state is exposed and the sheet uses
`role="table"` / `role="cell"` semantics.

### `createMathGrid(data, options?): MathGridController`

Use this when the caller needs to read or update the grid.

```ts
interface MathGridController {
  readonly element: HTMLElement;
  getValue(): MathGridValue;
  setValue(value: ArithmeticGridData, options?: {
    notify?: boolean;
    annotations?: MathGridAnnotation[];
  }): void;
  getAnnotations(): MathGridAnnotation[];
  setAnnotations(annotations: MathGridAnnotation[]): void;
  subscribe(listener: (value: MathGridValue) => void): () => void;
}
```

- `getValue()` returns a detached snapshot. Mutating it does not change the
  grid.
- `setValue(value)` replaces the cells, dimensions and rules. It keeps the
  active cell focused when the grid already had focus. Passing `annotations`
  replaces annotations in the same render.
- `setValue(value, { notify: false })` is useful when an external store is
  applying a value that came from the grid itself and another notification
  would cause a loop.
- `getAnnotations()` returns detached annotation objects.
- `setAnnotations(list)` replaces annotations and re-renders; it does not emit
  a value-change notification.
- `subscribe()` returns an unsubscribe function.
- `options.onChange` receives the same value as subscribers.

Change notifications fire for:

- typing a character or rejecting/clearing an invalid character;
- Backspace clearing the previous cell;
- pasting cells;
- adding/removing rows or columns;
- adding/removing horizontal or vertical rules;
- the **Clear** action;
- `setValue()` unless `notify: false` is passed.

The initial render does not fire a notification. Annotation changes never fire
value notifications.

### Options

| Option | Default | Meaning |
| --- | --- | --- |
| `editable` | `false` | Enables inputs, selection and editing controls. |
| `rowCount` | data height or 1 | Requested row count. Clamped to 1–30. |
| `columnCount` | data width or 1 | Requested column count. Clamped to 1–30. |
| `ariaLabel` | mode label / Armenian default | Accessible name for the sheet. |
| `mode` | `'free'` | Mode id or custom `MathGridMode` object. |
| `aids` | `{}` | Opt-in visual aids (see below). |
| `annotations` | `[]` | Initial annotation marks. |
| `onChange` | — | Convenience callback for editable grids. |

`rowCount` and `columnCount` never truncate existing content. If a requested
dimension is smaller than the supplied data, the effective dimension grows to
fit every existing cell. Ragged input rows are padded to the widest row. Empty
`rows: []` produces a safe 1×1 blank grid.

Data that already exceeds `ARITHMETIC_GRID_MAX_ROWS` or
`ARITHMETIC_GRID_MAX_COLUMNS` is rejected with a `RangeError` instead of being
silently cut. Lesson JSON is validated before it reaches the component, so
lesson authors normally never see this error.

## Modes

Modes are configuration objects, not separate components. They describe the
allowed characters, layout convention, accessible default label and recommended
aids.

| Mode | Allowed characters | Layout |
| --- | --- | --- |
| `free` | digits and `+ - − * × · / ÷ = ( ) :` | `free` |
| `addition` | digits and `+` | `right-aligned` |
| `subtraction` | digits and `-` / `−` | `right-aligned` |
| `multiplication` | digits and `*` / `×` / `·` | `right-aligned` |
| `division` | digits, `:`, `/`, `÷`, `)`, `-`, `−` | `long-division` |
| `fraction` | digits, `/`, `:`, `÷`, `-`, `−` | `stacked` |

Typing and pasted text are validated against the active mode. The root element
receives `math-grid-mode-<id>`, `data-mode` and `data-layout` attributes so
callers can style or inspect the active convention. If no `ariaLabel` is
passed, the mode provides an appropriate Armenian label.

Helpers exported from `MathGrid`:

```ts
getMathGridMode(id): MathGridMode
resolveMathGridMode(modeIdOrObject): MathGridMode
```

A custom mode object can override any `MathGridMode` field. Recommended aids are
advertised in `mode.recommendedAids` but remain opt-in; passing a mode alone
does not turn aids on.

## Visual aids and annotations

```ts
const controller = createMathGrid(gridData, {
  editable: true,
  mode: 'addition',
  aids: {
    activeColumn: true,
    placeValueAlignment: true,
    carryMarks: true,
  },
  annotations: [
    { row: 1, column: 3, text: '1', kind: 'carry' },
  ],
});
```

Available aid ids:

- `activeColumn` — highlights the column of the active editable cell.
- `placeValueAlignment` — shows a small place-value guide
  (`միավոր`, `տասնյակ`, `հարյուրյակ`, `հազար`…) aligned with the columns.
- `carryMarks` — reveals `carry` annotations.
- `borrowMarks` — reveals `borrow` annotations.
- `partialProducts` — reveals `partial-product` annotations.
- `division` — reveals `division-step` annotations.
- `fractionBar` — reveals `fraction` annotations.

Annotation shape:

```ts
interface MathGridAnnotation {
  row: number;       // 1-based
  column: number;    // 1-based
  text: string;
  kind?:
    | 'carry'
    | 'borrow'
    | 'partial-product'
    | 'division-step'
    | 'fraction'
    | 'hint'
    | 'label';
}
```

Annotations with an aid-backed kind (`carry`, `borrow`, `partial-product`,
`division-step`, `fraction`) render only when the matching aid is enabled.
`hint` and `label` annotations (the default is `hint`) are always shown.
Annotations outside the current dimensions are ignored. Annotation text is
visual (`aria-hidden="true"`) and does not change the value API.

## Guided mode

`MathGridGuided.ts` provides a read-only step player built on `createMathGrid()`
and `setValue()`. Each step supplies its own grid value, text and optional
annotations.

```ts
const guided = createGuidedMathGrid({
  mode: 'addition',
  aids: { carryMarks: true },
  steps: [
    {
      label: 'Քայլ 1',
      text: 'Գրիր առաջին գումարելին։',
      grid: { rows: [' 12'] },
    },
    {
      label: 'Քայլ 2',
      text: 'Ավելացրու երկրորդ գումարելին։',
      grid: { rows: [' 12', '+ 3 '], horizontalRules: [1] },
    },
  ],
});
container.append(guided.element);
```

Options: `steps` (required, non-empty), `mode`, `aids`, `ariaLabel`,
`previousLabel`, `nextLabel`.

Controller:

```ts
interface GuidedMathGridController {
  readonly element: HTMLElement;
  readonly grid: MathGridController;
  getStepIndex(): number;
  goToStep(index: number): void;
  next(): void;
  previous(): void;
  subscribe(listener: (index: number, step: MathGridGuidedStep) => void): () => void;
}
```

Step changes use `setValue(..., { notify: false, annotations })`, so the grid
itself never emits a spurious user-edit notification. An empty step list throws
`RangeError`. `renderGuidedMathGrid(options)` returns only the root element.

## Exercise checking

The pure checker lives in `src/engine/mathGridExercise.ts` and accepts any
object with the `ArithmeticGridData` shape, including `MathGridValue`.

```ts
import { checkMathGridAnswer } from '../engine/mathGridExercise';

const result = checkMathGridAnswer(controller.getValue(), {
  expected: { rows: ['12'] },
  given: { rows: ['  '] },
});
```

```ts
interface MathGridCheckResult {
  status: 'incomplete' | 'correct' | 'incorrect';
  correct: boolean;
  message: string;
  mismatches: Array<{
    row: number;
    column: number;
    expected: string;
    actual: string;
    kind: 'missing' | 'wrong' | 'extra';
  }>;
  missing: number;
  wrong: number;
  extra: number;
}
```

Behavior:

- Empty cells and spaces compare as empty.
- Equivalent arithmetic signs are accepted: `-` / `−`, `*` / `×` / `·`,
  `/` / `÷` / `:`.
- Cells marked non-empty in `given` are treated as prompt scaffolding and are
  ignored during checking.
- `incomplete` means only expected cells are still empty; any wrong or extra
  cell produces `incorrect`.

### Editable exercise runner

`src/ui/MathGridExercise.ts` puts the checker together with an editable grid,
prompt, feedback region and Check/Reset buttons.

```ts
const exercise = createMathGridExercise({
  prompt: 'Հաշվիր 7 + 5։',
  initial: { rows: ['  '] },
  expected: { rows: ['12'] },
  mode: 'addition',
});
container.append(exercise.element);
```

Options: `prompt`, `initial`, `expected`, `given`, `mode`, `aids`,
`annotations`, `ariaLabel`, `checkLabel`, `resetLabel`, `successMessage`.

Controller:

```ts
interface MathGridExerciseController {
  readonly element: HTMLElement;
  readonly grid: MathGridController;
  check(): MathGridCheckResult;
  reset(): void;
}
```

`check()` updates the live feedback text and `data-status`. Editing the grid
clears stale feedback. `reset()` restores the initial value and annotations.
`renderMathGridExercise(options)` returns only the root element.

## Controlled usage example

```ts
let savedValue: MathGridValue | undefined;

const controller = createMathGrid(
  { rows: Array.from({ length: 8 }, () => ' '.repeat(10)) },
  {
    editable: true,
    mode: 'multiplication',
    aids: { activeColumn: true, placeValueAlignment: true },
    ariaLabel: 'Իմ հաշվարկը',
    onChange: (value) => {
      savedValue = value;
      updatePreview(value);
    },
  },
);

container.append(controller.element);

// Later, for example after loading a saved exercise:
controller.setValue(savedValue ?? { rows: ['          '] }, { notify: false });
```

The component does not persist anything by itself. Lessons that need persistence
should store `getValue()` through the existing progress/storage layer.

## Interactions

### Read-only

- Renders a table of cells with no inputs, no selection and no editing controls.
- `aria-rowcount`, `aria-colcount`, `aria-rowindex` and `aria-colindex` describe
  the table geometry.
- Empty cells receive an accessible label.

### Editable

- One allowed character per cell, determined by the active mode.
- Arrow keys move the active cell. Shift + Arrow extends the selection.
- Home / End move to the start/end of the current row.
- Ctrl + Home / Ctrl + End (or Cmd on macOS) move to the first/last cell of the
  grid. Shift extends the range.
- Backspace in an empty cell clears the previous cell and moves there.
- Pointer drag selects a rectangular range. Pointer capture plus document-level
  listeners keep the drag alive when the pointer leaves the grid; releasing or
  cancelling outside the grid still finishes the selection.
- The editable sheet uses `role="grid"`, `role="row"`, `role="gridcell"` and
  `aria-multiselectable="true"`. `aria-selected` reflects the real range.

### Clipboard paste

- Newlines separate rows.
- Tabs separate explicit columns; an empty tab field represents an empty cell.
- Other whitespace is ignored, matching the one-character cell convention.
- A single trailing newline is treated as a line terminator, not an extra row.
- Invalid characters (including characters disallowed by the active mode) and
  content that would leave the grid are rejected without changing any cell.
- CRLF and CR line endings are normalized.

### Rules and dimensions

- Full-row rules and partial horizontal/vertical segments are editable through
  the controls.
- Adding/removing rows and columns keeps the active cell focused and clamps the
  selection into the new dimensions.
- Dimensions are limited to 1–30 rows and 1–30 columns.

## How lessons use it

Read-only theory example from
`src/data/lessons/grade-4/g4-multi-digit-numbers-03-arithmetic-operations.json`:

```json
{
  "label": "Քայլ 3 · Հարյուրյակներ",
  "text": "Բազմապատկենք 324-ը հարյուրյակների 1-ով։",
  "grid": {
    "rows": [
      "    324",
      "×   125",
      "   1620",
      "   648 ",
      "  324  ",
      "  40500"
    ],
    "horizontalRules": [2, 5]
  }
}
```

Editable lab example:

```json
{
  "type": "arithmetic-grid",
  "title": "Հաշվիր վանդակավոր էջում",
  "description": "Գրիր և լուծիր սյունակով գումարման, հանման, բազմապատկման կամ բաժանման օրինակ։",
  "config": {
    "initialRows": 10,
    "initialColumns": 12,
    "mode": "addition",
    "aids": {
      "activeColumn": true,
      "placeValueAlignment": true
    }
  }
}
```

`config.mode` and `config.aids` are optional and validated by the schema parser.
Existing lessons that only provide `initialRows` and `initialColumns` continue
to work in `free` mode with no aids.

Long-division diagram example:

```json
{
  "type": "arithmetic-grid",
  "ariaLabel": "26 350-ը 25-ի բաժանման վանդակավոր գրառումը",
  "grids": [
    {
      "rows": [
        "           ",
        "     1 054 ",
        "  25)26350 ",
        "    −25    ",
        "      13   ",
        "      135  ",
        "     −125  ",
        "       100 ",
        "      −100 ",
        "         0 ",
        "           "
      ],
      "horizontalRuleSegments": [
        { "row": 4, "startColumn": 5, "endColumn": 7 },
        { "row": 7, "startColumn": 6, "endColumn": 9 },
        { "row": 9, "startColumn": 7, "endColumn": 10 }
      ]
    }
  ]
}
```

## Current limitations and next layers

Implemented layers: value/selection foundation, arithmetic modes, opt-in visual
aids/annotations, a read-only guided step player and reusable answer checking
with an editable exercise runner.

The implementation has comprehensive test coverage (77 tests) including:

- value serialization and selection state preservation
- mode-specific character validation and paste handling
- dimension clamping without truncating existing content
- pointer and keyboard selection interactions
- annotation visibility gating by aids
- place-value alignment guide lifecycle
- guided step navigation with annotations
- exercise answer checking with equivalent arithmetic signs
- edge cases at maximum grid size (30×30)

Still intentionally **not implemented**:

- automatic derivation of carry/borrow/partial-product annotations from
  arithmetic operands (callers supply annotations explicitly);
- lesson JSON schema entries for guided grids or exercise runners (the UI
  modules are reusable; current lesson JSON still uses theory steps and labels);
- undo/redo and automatic persistence;
- non-rectangular selections and multi-character cells;
- full fraction-specific stacked notation automation beyond mode metadata,
  allowed characters and rules.

Keeping expected answers, feedback text and curriculum rules outside
`MathGrid` is deliberate: the presentation component stays reusable while the
engine checker and UI exercise runner own validation and feedback.
