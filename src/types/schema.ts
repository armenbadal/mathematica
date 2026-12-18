export const STORAGE_VERSION = 2;
export const LESSON_STAR_CAP = 30;

export type ModuleStatus = 'available' | 'coming-soon';

export interface GradeMeta {
  id: string;
  number: number;
  order: number;
  title: string;
  description: string;
}

export interface ModuleMeta {
  id: string;
  gradeId: string;
  order: number;
  title: string;
  shortTitle: string;
  description: string;
  longDescription: string;
  status: ModuleStatus;
  accent: string;
  accentSoft: string;
}

export type DiagramTone = 'a' | 'b' | 'c' | 'diff' | 'total';

export interface SegmentValue {
  id: string;
  label: string;
  value: number;
  tone?: DiagramTone;
  hideValue?: boolean;
}

export interface InlineSvgDiagram {
  type: 'inline-svg';
  svg: string;
  caption?: string;
  ariaLabel?: string;
}

export interface SegmentDiagram {
  type: 'segment-model';
  label: string;
  values: SegmentValue[];
  highlights?: string[];
  highlightNote?: string;
  totalLabel?: string;
  showTotal?: boolean;
  hideTotal?: boolean;
  unit?: string;
  caption?: string;
}

export interface ArithmeticGridDiagram {
  type: 'arithmetic-grid';
  grids: ArithmeticGridData[];
  gridLabels?: string[];
  caption?: string;
  ariaLabel?: string;
}

export type DiagramConfig = InlineSvgDiagram | SegmentDiagram | ArithmeticGridDiagram;

export type TheoryCalloutKind = 'story' | 'pitfall' | 'tip';

export interface TheoryCallout {
  kind: TheoryCalloutKind;
  title?: string;
  text: string;
}

export type MascotCharacter = 'mathos' | 'tatos';
export type MascotPose =
  | 'book'
  | 'lightbulb'
  | 'ruler'
  | 'checklist'
  | 'pencil-thinking'
  | 'geometry'
  | 'balance'
  | 'fractions'
  | 'measurements'
  | 'numbers'
  | 'operations';
export type MascotSize = 'small' | 'medium' | 'large';

export interface MascotConfig {
  character: MascotCharacter;
  pose: MascotPose;
  size?: MascotSize;
}

export interface WorkedExampleStep {
  label?: string;
  text: string;
  grid?: ArithmeticGridData;
}

export interface ArithmeticGridData {
  rows: string[];
  horizontalRules?: number[];
  horizontalRuleSegments?: ArithmeticGridRuleSegment[];
  verticalRuleSegments?: ArithmeticGridVerticalRuleSegment[];
}

export interface ArithmeticGridRuleSegment {
  row: number;
  startColumn: number;
  endColumn: number;
}

export interface ArithmeticGridVerticalRuleSegment {
  column: number;
  startRow: number;
  endRow: number;
}

export const ARITHMETIC_GRID_MODE_IDS = [
  'free',
  'addition',
  'subtraction',
  'multiplication',
  'division',
  'fraction',
] as const;

export type ArithmeticGridModeId = (typeof ARITHMETIC_GRID_MODE_IDS)[number];

export const ARITHMETIC_GRID_AID_IDS = [
  'placeValueAlignment',
  'activeColumn',
  'carryMarks',
  'borrowMarks',
  'partialProducts',
  'division',
  'fractionBar',
] as const;

export type ArithmeticGridAidId = (typeof ARITHMETIC_GRID_AID_IDS)[number];

export type ArithmeticGridAids = Partial<Record<ArithmeticGridAidId, boolean>>;

export const ARITHMETIC_GRID_MAX_ROWS = 30;
export const ARITHMETIC_GRID_MAX_COLUMNS = 30;

export interface WorkedExample {
  title: string;
  problem: string;
  steps: WorkedExampleStep[];
  conclusion?: string;
}

export interface TheoryCheckInOption {
  id: string;
  text: string;
  correct: boolean;
  feedback: string;
}

export interface TheoryCheckIn {
  prompt: string;
  options: TheoryCheckInOption[];
  mascot?: MascotConfig;
}

export type InteractiveBlockKind =
  | 'interactive-model'
  | 'exploration'
  | 'guided-experiment'
  | 'prediction';

export interface TheoryInteractiveBlock {
  id: string;
  kind: InteractiveBlockKind;
  goal: string;
  instruction: string;
  conclusion?: string;
  guidingQuestion?: string;
  lab: LabConfig;
}

export interface TheorySection {
  id: string;
  title: string;
  paragraphs: string[];
  bullets?: string[];
  rule?: string;
  callout?: TheoryCallout;
  workedExample?: WorkedExample;
  checkIn?: TheoryCheckIn;
  diagrams?: DiagramConfig[];
  interactive?: TheoryInteractiveBlock[];
}

export type ArithmeticOperator = '+' | '-' | '*' | '/';

export type LabMissionRule =
  | { type: 'totalEquals'; target: number }
  | { type: 'allEqual' }
  | { type: 'diffEquals'; target: number }
  | { type: 'valueEquals'; index: number; target: number }
  | { type: 'valueAtLeast'; index: number; target: number }
  | { type: 'valueAtMost'; index: number; target: number }
  | { type: 'strictlyIncreasing' }
  | { type: 'uniqueExtreme'; which: 'max' | 'min'; index: number }
  | { type: 'composedEquals'; target: number }
  | { type: 'fractionEquals'; numerator: number; denominator: number }
  | { type: 'rectMeasures'; area?: number; perimeter?: number }
  | { type: 'resultEquals'; target: number }
  | { type: 'hasParentheses'; value: boolean }
  | { type: 'operatorAt'; index: number; operator: ArithmeticOperator }
  | { type: 'convertedEquals'; target: number }
  | { type: 'scaleStepEquals'; target: number }
  | { type: 'modeEquals'; mode: 'whole-known' | 'part-known' | 'construct' | 'measure' }
  | { type: 'unitSelected'; role: 'from' | 'to'; unit: string }
  | { type: 'errorStepEquals'; stepId: string }
  | { type: 'scenarioSelected'; index: number };

export interface LabMission {
  id: string;
  prompt: string;
  hint?: string;
  checks: LabMissionRule[];
  mascot?: MascotConfig;
}

export interface LabPreset {
  id: string;
  label: string;
  note?: string;
  values?: number[];
  units?: [string, string];
  operators?: ArithmeticOperator[];
  parentheses?: [number, number];
  scenarioId?: string;
}

export interface LabBase {
  title?: string;
  description?: string;
  missions?: LabMission[];
  presets?: LabPreset[];
}

export interface EqualizerLab extends LabBase {
  type: 'equalizer';
  config: {
    min: number;
    max: number;
    step?: number;
    initial: [number, number];
    labels: [string, string];
    unit?: string;
  };
}

export interface PathSegment {
  key: string;
  label: string;
  tone?: DiagramTone;
}

export interface PathBuilderLab extends LabBase {
  type: 'path-builder';
  config: {
    min: number;
    max: number;
    step?: number;
    initial: number[];
    segments: PathSegment[];
    totalLabel?: string;
    unit?: string;
  };
}

export interface PlaceColumn {
  label: string;
  multiplier: number;
  tone?: DiagramTone;
}

export interface PlaceValueLab extends LabBase {
  type: 'place-value';
  config: {
    places: PlaceColumn[];
    initialDigits: number[];
  };
}

export interface NumberLineLab extends LabBase {
  type: 'number-line';
  config: {
    min: number;
    max: number;
    step?: number;
    majorStep?: number;
    initial: number;
    compareTo?: number;
    roundTo?: number;
    label?: string;
    unit?: string;
  };
}

export interface FractionBuilderLab extends LabBase {
  type: 'fraction-builder';
  config: {
    maxDenominator: number;
    initialNumerator: number;
    initialDenominator: number;
    shape?: 'bar' | 'circle';
    unitLabel?: string;
    maxWhole?: number;
    initialWhole?: number;
    initialMode?: 'whole-known' | 'part-known';
    valueStep?: number;
  };
}

export interface AreaGridLab extends LabBase {
  type: 'area-grid';
  config: {
    maxWidth: number;
    maxHeight: number;
    initialWidth: number;
    initialHeight: number;
    unit?: string;
  };
}

export interface OrderOfOperationsLab extends LabBase {
  type: 'order-of-operations';
  config: {
    numbers: number[];
    operations: ArithmeticOperator[];
    initialOperators?: ArithmeticOperator[];
    initialParentheses?: [number, number] | null;
    target?: number;
    unit?: string;
  };
}

export interface UnitDefinition {
  id: string;
  label: string;
  factor: number;
}

export interface UnitConverterLab extends LabBase {
  type: 'unit-converter';
  config: {
    units: UnitDefinition[];
    min: number;
    max: number;
    step?: number;
    initialValue: number;
    initialFrom: string;
    initialTo: string;
    groupLabel?: string;
    precision?: number;
  };
}

export interface ErrorSpotterStep {
  id: string;
  text: string;
  correct: boolean;
  explanation: string;
}

export interface ErrorSpotterScenario {
  id: string;
  title: string;
  problem: string;
  question: string;
  steps: ErrorSpotterStep[];
}

export interface ErrorSpotterLab extends LabBase {
  type: 'error-spotter';
  mascot?: MascotConfig;
  config: {
    scenarios: ErrorSpotterScenario[];
    initialScenario?: string;
  };
}

export interface FractionEquivalenceLab extends LabBase {
  type: 'fraction-equivalence';
  config: {
    maxDenominator: number;
    initialNumerator: number;
    initialDenominator: number;
    targetNumerator?: number;
    targetDenominator?: number;
  };
}

export interface MixedNumberLab extends LabBase {
  type: 'mixed-number';
  config: {
    maxWhole: number;
    maxDenominator: number;
    initialWhole: number;
    initialNumerator: number;
    initialDenominator: number;
  };
}

export interface AngleBuilderLab extends LabBase {
  type: 'angle-builder';
  config: {
    minAngle: number;
    maxAngle: number;
    step?: number;
    initialAngle: number;
    targetAngle?: number;
    mode?: 'construct' | 'measure' | 'both';
    measureAngle?: number;
  };
}

export interface GeometryBuilderLab extends LabBase {
  type: 'geometry-builder';
  config: {
    maxWidth: number;
    maxHeight: number;
    initialWidth: number;
    initialHeight: number;
    unit?: string;
  };
}

export interface CircleBuilderLab extends LabBase {
  type: 'circle-builder';
  config: {
    maxRadius: number;
    initialRadius: number;
    unit?: string;
  };
}

export interface GeometryExplorerLab extends LabBase {
  type: 'geometry-explorer';
  config: {
    unit?: string;
    shapes?: string[];
  };
}

export interface DataGraphLab extends LabBase {
  type: 'data-graph';
  config: {
    labels: string[];
    initialValues: number[];
    maxValue: number;
    scaleBase?: number;
    scaleMultipliers?: number[];
    initialScaleMultiplier?: number;
    showPie?: boolean;
    simulation?: {
      buttonLabel: string;
      times: number;
    };
  };
}

export interface ClockTimeLab extends LabBase {
  type: 'clock-time';
  config: {
    initialHour: number;
    initialMinute: number;
  };
}

export interface FractionOperationsLab extends LabBase {
  type: 'fraction-operations';
  config: {
    maxDenominator: number;
    initialFirstNumerator: number;
    initialFirstDenominator: number;
    initialSecondNumerator: number;
    initialSecondDenominator: number;
    operations?: ArithmeticOperator[];
    initialOperation?: ArithmeticOperator;
    allowImproper?: boolean;
    maxNumerator?: number;
  };
}

export interface ArithmeticGridLab extends LabBase {
  type: 'arithmetic-grid';
  config: {
    initialRows: number;
    initialColumns: number;
    mode?: ArithmeticGridModeId;
    aids?: ArithmeticGridAids;
  };
}

export type LabConfig =
  | EqualizerLab
  | PathBuilderLab
  | PlaceValueLab
  | NumberLineLab
  | FractionBuilderLab
  | AreaGridLab
  | OrderOfOperationsLab
  | UnitConverterLab
  | ErrorSpotterLab
  | FractionEquivalenceLab
  | MixedNumberLab
  | AngleBuilderLab
  | GeometryBuilderLab
  | CircleBuilderLab
  | GeometryExplorerLab
  | DataGraphLab
  | ClockTimeLab
  | FractionOperationsLab
  | ArithmeticGridLab;

export type VariableSpec =
  | { type: 'int'; min: number; max: number; step?: number }
  | { type: 'pick'; values: Array<string | number> }
  | { type: 'derived'; expression: string };

export interface GeneratorConstraints {
  integer?: string[];
  positive?: string[];
  divisibleBy?: Array<{ expression: string; divisor: number }>;
  maxAttempts?: number;
}

export type ExerciseKind = 'input' | 'compare' | 'choice';

export interface TemplateSegmentValue {
  id: string;
  label: string;
  value: number | string;
  tone?: DiagramTone;
  hideValue?: boolean;
}

export interface TemplateSegmentDiagram {
  type: 'segment-model';
  label: string;
  values: TemplateSegmentValue[];
  highlights?: string[];
  highlightNote?: string;
  totalLabel?: string;
  showTotal?: boolean;
  hideTotal?: boolean;
  unit?: string;
  caption?: string;
}

export interface CompareConfig {
  leftLabel: string;
  rightLabel: string;
  leftValue: string;
  rightValue: string;
}

export interface ExerciseChoiceOption {
  id: string;
  text: string;
  correct: boolean;
  feedback?: string;
}

export interface GeneratorTemplate {
  id: string;
  label: string;
  description?: string;
  mascot?: MascotConfig;
  kind?: ExerciseKind;
  variables: Record<string, VariableSpec>;
  constraints?: GeneratorConstraints;
  prompt: string;
  equation?: string;
  diagram?: TemplateSegmentDiagram;
  compare?: CompareConfig;
  choices?: ExerciseChoiceOption[];
  answer?: string;
  answerType?: 'number' | 'text';
  unit?: string;
  hints: [string, string];
  solutionSteps: string[];
}

export interface GeneratorConfig {
  intro?: string;
  templates: GeneratorTemplate[];
}

export interface TestOption {
  id: string;
  text: string;
  correct: boolean;
  explanation: string;
}

export interface TestQuestion {
  id: string;
  prompt: string;
  options: TestOption[];
  hint?: string;
}

export interface LessonData {
  id: string;
  moduleId: string;
  order: number;
  title: string;
  description: string;
  objectives?: string[];
  estimatedMinutes?: number;
  mascot?: MascotConfig;
  theory: TheorySection[];
  lab?: LabConfig;
  generator: GeneratorConfig;
  test: TestQuestion[];
}

export interface GeneratedCompareData {
  leftLabel: string;
  rightLabel: string;
  correctOperator: '<' | '=' | '>';
}

export interface GeneratedExercise {
  id: string;
  templateId: string;
  templateLabel: string;
  mascot?: MascotConfig;
  kind: ExerciseKind;
  prompt: string;
  equation?: string;
  diagram?: SegmentDiagram;
  compare?: GeneratedCompareData;
  choices?: ExerciseChoiceOption[];
  answer: string;
  answerType: 'number' | 'text';
  unit?: string;
  hints: [string, string];
  solutionSteps: string[];
}

export interface LessonProgress {
  stars: number;
  solved: number;
  attempts: number;
  correct: number;
  bestTestScore: number;
  lastVisited: string | null;
}

export interface ProgressState {
  version: number;
  updatedAt: string;
  lessons: Record<string, LessonProgress>;
}

export class SchemaError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SchemaError';
  }
}

type JsonRecord = Record<string, unknown>;

export function isRecord(value: unknown): value is JsonRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function fail(path: string, message: string): never {
  throw new SchemaError(`${path}: ${message}`);
}

function requireRecord(value: unknown, path: string): JsonRecord {
  if (!isRecord(value)) {
    fail(path, 'օբյեկտ է պահանջվում');
  }
  return value;
}

function requireString(record: JsonRecord, key: string, path: string): string {
  const value = record[key];
  if (typeof value !== 'string' || value.trim().length === 0) {
    fail(`${path}.${key}`, 'ոչ դատարկ տող է պահանջվում');
  }
  return value;
}

function optionalString(record: JsonRecord, key: string, path: string): string | undefined {
  const value = record[key];
  if (value === undefined || value === null) {
    return undefined;
  }
  if (typeof value !== 'string') {
    fail(`${path}.${key}`, 'տող է պահանջվում');
  }
  return value;
}

function requireNumber(
  record: JsonRecord,
  key: string,
  path: string,
  options: { integer?: boolean; min?: number; max?: number } = {},
): number {
  const value = record[key];
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    fail(`${path}.${key}`, 'թիվ է պահանջվում');
  }
  if (options.integer && !Number.isInteger(value)) {
    fail(`${path}.${key}`, 'ամբողջ թիվ է պահանջվում');
  }
  if (options.min !== undefined && value < options.min) {
    fail(`${path}.${key}`, `արժեքը պետք է լինի առնվազն ${options.min}`);
  }
  if (options.max !== undefined && value > options.max) {
    fail(`${path}.${key}`, `արժեքը պետք է լինի առավելագույնը ${options.max}`);
  }
  return value;
}

function optionalNumber(
  record: JsonRecord,
  key: string,
  path: string,
  options: { integer?: boolean; min?: number; max?: number } = {},
): number | undefined {
  if (record[key] === undefined || record[key] === null) {
    return undefined;
  }
  return requireNumber(record, key, path, options);
}

function optionalBoolean(record: JsonRecord, key: string, path: string): boolean | undefined {
  const value = record[key];
  if (value === undefined || value === null) {
    return undefined;
  }
  if (typeof value !== 'boolean') {
    fail(`${path}.${key}`, 'boolean արժեք է պահանջվում');
  }
  return value;
}

function requireArray(record: JsonRecord, key: string, path: string): unknown[] {
  const value = record[key];
  if (!Array.isArray(value)) {
    fail(`${path}.${key}`, 'զանգված է պահանջվում');
  }
  return value;
}

function optionalArray(record: JsonRecord, key: string, path: string): unknown[] | undefined {
  const value = record[key];
  if (value === undefined || value === null) {
    return undefined;
  }
  if (!Array.isArray(value)) {
    fail(`${path}.${key}`, 'զանգված է պահանջվում');
  }
  return value;
}

function requireStringArray(record: JsonRecord, key: string, path: string): string[] {
  const values = requireArray(record, key, path);
  if (values.length === 0) {
    fail(`${path}.${key}`, 'առնվազն մեկ տող է պահանջվում');
  }
  return values.map((value, index) => {
    if (typeof value !== 'string' || value.trim().length === 0) {
      fail(`${path}.${key}[${index}]`, 'ոչ դատարկ տող է պահանջվում');
    }
    return value;
  });
}

function optionalStringArray(record: JsonRecord, key: string, path: string): string[] | undefined {
  const values = optionalArray(record, key, path);
  if (!values) {
    return undefined;
  }
  return values.map((value, index) => {
    if (typeof value !== 'string' || value.trim().length === 0) {
      fail(`${path}.${key}[${index}]`, 'ոչ դատարկ տող է պահանջվում');
    }
    return value;
  });
}

function assertUnique(values: string[], path: string): void {
  const seen = new Set<string>();
  for (const value of values) {
    if (seen.has(value)) {
      fail(path, `կրկնվող id՝ ${value}`);
    }
    seen.add(value);
  }
}

const idPattern = /^[a-z0-9][a-z0-9-]*$/;
const variablePattern = /^[a-zA-Z_][a-zA-Z0-9_]*$/;
const colorPattern = /^#[0-9a-fA-F]{6}$/;

function requireId(record: JsonRecord, key: string, path: string): string {
  const value = requireString(record, key, path);
  if (!idPattern.test(value)) {
    fail(`${path}.${key}`, 'id-ը պետք է բաղկացած լինի լատինատառ փոքր տառերից, թվերից և գծիկներից');
  }
  return value;
}

export function parseGrade(raw: unknown, source: string): GradeMeta {
  const record = requireRecord(raw, source);
  return {
    id: requireId(record, 'id', source),
    number: requireNumber(record, 'number', source, { integer: true, min: 1 }),
    order: requireNumber(record, 'order', source, { integer: true, min: 1 }),
    title: requireString(record, 'title', source),
    description: requireString(record, 'description', source),
  };
}

export function parseModule(raw: unknown, source: string): ModuleMeta {
  const record = requireRecord(raw, source);
  const id = requireId(record, 'id', source);
  const gradeId = requireId(record, 'gradeId', source);
  const status = requireString(record, 'status', source);
  if (status !== 'available' && status !== 'coming-soon') {
    fail(`${source}.status`, 'կարգավիճակը պետք է լինի «available» կամ «coming-soon»');
  }
  const accent = optionalString(record, 'accent', source) ?? '#4f46e5';
  const accentSoft = optionalString(record, 'accentSoft', source) ?? '#eef2ff';
  if (!colorPattern.test(accent)) {
    fail(`${source}.accent`, 'գույնը պետք է լինի #RRGGBB ձևաչափով');
  }
  if (!colorPattern.test(accentSoft)) {
    fail(`${source}.accentSoft`, 'գույնը պետք է լինի #RRGGBB ձևաչափով');
  }
  const description = requireString(record, 'description', source);
  return {
    id,
    gradeId,
    order: requireNumber(record, 'order', source, { integer: true, min: 1 }),
    title: requireString(record, 'title', source),
    shortTitle: optionalString(record, 'shortTitle', source) ?? requireString(record, 'title', source),
    description,
    longDescription: optionalString(record, 'longDescription', source) ?? description,
    status,
    accent,
    accentSoft,
  };
}

function parseSegmentValue(raw: unknown, path: string, index: number): SegmentValue {
  const record = requireRecord(raw, path);
  const id = optionalString(record, 'id', path) ?? `part-${index + 1}`;
  if (!idPattern.test(id)) {
    fail(`${path}.id`, 'id-ը պարունակում է անվավեր նշաններ');
  }
  const tone = optionalString(record, 'tone', path);
  if (tone !== undefined && !['a', 'b', 'c', 'diff', 'total'].includes(tone)) {
    fail(`${path}.tone`, 'անհայտ գույնի նշում');
  }
  return {
    id,
    label: requireString(record, 'label', path),
    value: requireNumber(record, 'value', path, { min: 0 }),
    tone: tone as DiagramTone | undefined,
    hideValue: optionalBoolean(record, 'hideValue', path),
  };
}

function parseDiagram(raw: unknown, path: string): DiagramConfig {
  const record = requireRecord(raw, path);
  const type = requireString(record, 'type', path);
  if (type === 'inline-svg') {
    const svg = requireString(record, 'svg', path);
    if (!/^\s*<svg[\s>]/i.test(svg)) {
      fail(`${path}.svg`, 'SVG տողը պետք է սկսվի <svg> պիտակով');
    }
    if (/<script[\s>]/i.test(svg)) {
      fail(`${path}.svg`, 'SVG-ում <script> չի թույլատրվում');
    }
    return {
      type,
      svg,
      caption: optionalString(record, 'caption', path),
      ariaLabel: optionalString(record, 'ariaLabel', path),
    };
  }
  if (type === 'segment-model') {
    const valuesRaw = requireArray(record, 'values', path);
    if (valuesRaw.length === 0) {
      fail(`${path}.values`, 'առնվազն մեկ արժեք է պահանջվում');
    }
    const values = valuesRaw.map((value, index) =>
      parseSegmentValue(value, `${path}.values[${index}]`, index),
    );
    const highlights = optionalStringArray(record, 'highlights', path);
    if (highlights) {
      for (const highlight of highlights) {
        if (!values.some((value) => value.id === highlight)) {
          fail(`${path}.highlights`, `չգտնված արժեք՝ ${highlight}`);
        }
      }
    }
    return {
      type,
      label: requireString(record, 'label', path),
      values,
      highlights,
      highlightNote: optionalString(record, 'highlightNote', path),
      totalLabel: optionalString(record, 'totalLabel', path),
      showTotal: optionalBoolean(record, 'showTotal', path),
      hideTotal: optionalBoolean(record, 'hideTotal', path),
      unit: optionalString(record, 'unit', path),
      caption: optionalString(record, 'caption', path),
    };
  }
  if (type === 'arithmetic-grid') {
    const gridsRaw = requireArray(record, 'grids', path);
    if (gridsRaw.length === 0 || gridsRaw.length > 4) {
      fail(`${path}.grids`, 'պետք է լինի 1-ից 4 վանդակավոր գրառում');
    }
    const grids = gridsRaw.map((grid, index) => {
      const parsed = parseArithmeticGridData(grid, `${path}.grids[${index}]`);
      if (!parsed) fail(`${path}.grids[${index}]`, 'վանդակավոր տվյալներ են պահանջվում');
      return parsed;
    });
    const gridLabels = optionalStringArray(record, 'gridLabels', path);
    if (gridLabels && gridLabels.length !== grids.length) {
      fail(`${path}.gridLabels`, 'պիտակների քանակը պետք է համապատասխանի վանդակների քանակին');
    }
    return {
      type,
      grids,
      gridLabels,
      caption: optionalString(record, 'caption', path),
      ariaLabel: optionalString(record, 'ariaLabel', path),
    };
  }
  return fail(`${path}.type`, `անհայտ գծագրի տեսակ՝ ${type}`);
}

function parseTheoryCallout(raw: unknown, path: string): TheoryCallout | undefined {
  if (raw === undefined || raw === null) {
    return undefined;
  }
  const record = requireRecord(raw, path);
  const kind = requireString(record, 'kind', path);
  if (kind !== 'story' && kind !== 'pitfall' && kind !== 'tip') {
    fail(`${path}.kind`, 'պետք է լինի «story», «pitfall» կամ «tip»');
  }
  return {
    kind,
    title: optionalString(record, 'title', path),
    text: requireString(record, 'text', path),
  };
}

function parseMascot(raw: unknown, path: string): MascotConfig | undefined {
  if (raw === undefined || raw === null) {
    return undefined;
  }
  const record = requireRecord(raw, path);
  const character = requireString(record, 'character', path);
  if (character !== 'mathos' && character !== 'tatos') {
    fail(`${path}.character`, 'պետք է լինի «mathos» կամ «tatos»');
  }
  const pose = requireString(record, 'pose', path);
  const mathosPoses: MascotPose[] = [
    'book',
    'lightbulb',
    'ruler',
    'checklist',
    'pencil-thinking',
    'geometry',
  ];
  const tatosPoses: MascotPose[] = [
    'balance',
    'fractions',
    'geometry',
    'measurements',
    'numbers',
    'operations',
  ];
  const allowedPoses = character === 'mathos' ? mathosPoses : tatosPoses;
  if (!allowedPoses.includes(pose as MascotPose)) {
    fail(`${path}.pose`, `կերպարի համար անհայտ դիրք՝ ${pose}`);
  }
  const size = optionalString(record, 'size', path);
  if (size !== undefined && size !== 'small' && size !== 'medium' && size !== 'large') {
    fail(`${path}.size`, 'պետք է լինի «small», «medium» կամ «large»');
  }
  return {
    character,
    pose: pose as MascotPose,
    size: size as MascotSize | undefined,
  };
}

function parseArithmeticGridData(raw: unknown, path: string): ArithmeticGridData | undefined {
  if (raw === undefined || raw === null) {
    return undefined;
  }
  const record = requireRecord(raw, path);
  const rowsRaw = requireArray(record, 'rows', path);
  if (rowsRaw.length === 0 || rowsRaw.length > ARITHMETIC_GRID_MAX_ROWS) {
    fail(`${path}.rows`, `պետք է լինի 1-ից ${ARITHMETIC_GRID_MAX_ROWS} տող`);
  }
  const rows = rowsRaw.map((row, index) => {
    if (typeof row !== 'string') {
      fail(`${path}.rows[${index}]`, 'տող է պահանջվում');
    }
    return row;
  });
  const columnCount = Array.from(rows[0] ?? '').length;
  if (columnCount === 0 || columnCount > ARITHMETIC_GRID_MAX_COLUMNS) {
    fail(`${path}.rows`, `յուրաքանչյուր տողում պետք է լինի 1-ից ${ARITHMETIC_GRID_MAX_COLUMNS} վանդակ`);
  }
  const allowedCell = /^[0-9+\-−*×·/÷=(): ]$/u;
  rows.forEach((row, index) => {
    const cells = Array.from(row);
    if (cells.length !== columnCount) {
      fail(`${path}.rows[${index}]`, 'բոլոր տողերը պետք է ունենան նույն քանակի վանդակներ');
    }
    if (cells.some((cell) => !allowedCell.test(cell))) {
      fail(`${path}.rows[${index}]`, 'վանդակներում կան չթույլատրված նիշեր');
    }
  });
  const rulesRaw = optionalArray(record, 'horizontalRules', path);
  const horizontalRules = rulesRaw?.map((rule, index) =>
    requireNumber({ rule }, 'rule', `${path}.horizontalRules[${index}]`, {
      integer: true,
      min: 1,
      max: rows.length - 1,
    }),
  );
  if (horizontalRules && new Set(horizontalRules).size !== horizontalRules.length) {
    fail(`${path}.horizontalRules`, 'գծերի դիրքերը չպետք է կրկնվեն');
  }
  const ruleSegmentsRaw = optionalArray(record, 'horizontalRuleSegments', path);
  const horizontalRuleSegments = ruleSegmentsRaw?.map((rawSegment, index) => {
    const segmentPath = `${path}.horizontalRuleSegments[${index}]`;
    const segment = requireRecord(rawSegment, segmentPath);
    const row = requireNumber(segment, 'row', segmentPath, {
      integer: true,
      min: 1,
      max: rows.length - 1,
    });
    const startColumn = requireNumber(segment, 'startColumn', segmentPath, {
      integer: true,
      min: 1,
      max: columnCount,
    });
    const endColumn = requireNumber(segment, 'endColumn', segmentPath, {
      integer: true,
      min: 1,
      max: columnCount,
    });
    if (startColumn > endColumn) {
      fail(`${segmentPath}.startColumn`, 'պետք է փոքր կամ հավասար լինի endColumn-ին');
    }
    return { row, startColumn, endColumn };
  });
  const verticalRuleSegmentsRaw = optionalArray(record, 'verticalRuleSegments', path);
  const verticalRuleSegments = verticalRuleSegmentsRaw?.map((rawSegment, index) => {
    const segmentPath = `${path}.verticalRuleSegments[${index}]`;
    const segment = requireRecord(rawSegment, segmentPath);
    const column = requireNumber(segment, 'column', segmentPath, {
      integer: true,
      min: 1,
      max: columnCount - 1,
    });
    const startRow = requireNumber(segment, 'startRow', segmentPath, {
      integer: true,
      min: 1,
      max: rows.length,
    });
    const endRow = requireNumber(segment, 'endRow', segmentPath, {
      integer: true,
      min: 1,
      max: rows.length,
    });
    if (startRow > endRow) {
      fail(`${segmentPath}.startRow`, 'պետք է փոքր կամ հավասար լինի endRow-ին');
    }
    return { column, startRow, endRow };
  });
  return { rows, horizontalRules, horizontalRuleSegments, verticalRuleSegments };
}

function parseWorkedExample(raw: unknown, path: string): WorkedExample | undefined {
  if (raw === undefined || raw === null) {
    return undefined;
  }
  const record = requireRecord(raw, path);
  const stepsRaw = requireArray(record, 'steps', path);
  if (stepsRaw.length === 0) {
    fail(`${path}.steps`, 'առնվազն մեկ քայլ է պահանջվում');
  }
  const steps = stepsRaw.map((step, index) => {
    const stepPath = `${path}.steps[${index}]`;
    const stepRecord = requireRecord(step, stepPath);
    return {
      label: optionalString(stepRecord, 'label', stepPath),
      text: requireString(stepRecord, 'text', stepPath),
      grid: parseArithmeticGridData(stepRecord.grid, `${stepPath}.grid`),
    };
  });
  return {
    title: requireString(record, 'title', path),
    problem: requireString(record, 'problem', path),
    steps,
    conclusion: optionalString(record, 'conclusion', path),
  };
}

function parseTheoryCheckIn(raw: unknown, path: string): TheoryCheckIn | undefined {
  if (raw === undefined || raw === null) {
    return undefined;
  }
  const record = requireRecord(raw, path);
  const optionsRaw = requireArray(record, 'options', path);
  if (optionsRaw.length < 2) {
    fail(`${path}.options`, 'առնվազն երկու տարբերակ է պահանջվում');
  }
  const options = optionsRaw.map((option, index) => {
    const optionPath = `${path}.options[${index}]`;
    const optionRecord = requireRecord(option, optionPath);
    const correct = optionRecord.correct;
    if (typeof correct !== 'boolean') {
      fail(`${optionPath}.correct`, 'boolean արժեք է պահանջվում');
    }
    return {
      id: requireId(optionRecord, 'id', optionPath),
      text: requireString(optionRecord, 'text', optionPath),
      correct,
      feedback: requireString(optionRecord, 'feedback', optionPath),
    };
  });
  assertUnique(
    options.map((option) => option.id),
    `${path}.options`,
  );
  if (options.filter((option) => option.correct).length !== 1) {
    fail(`${path}.options`, 'պետք է լինի ուղիղ մեկ ճիշտ պատասխան');
  }
  return {
    prompt: requireString(record, 'prompt', path),
    options,
    mascot: parseMascot(record.mascot, `${path}.mascot`),
  };
}

const interactiveBlockKinds: InteractiveBlockKind[] = [
  'interactive-model',
  'exploration',
  'guided-experiment',
  'prediction',
];

function parseInteractiveBlock(raw: unknown, path: string): TheoryInteractiveBlock {
  const record = requireRecord(raw, path);
  const kind = requireString(record, 'kind', path);
  if (!interactiveBlockKinds.includes(kind as InteractiveBlockKind)) {
    fail(
      `${path}.kind`,
      'պետք է լինի «interactive-model», «exploration», «guided-experiment» կամ «prediction»',
    );
  }
  return {
    id: requireId(record, 'id', path),
    kind: kind as InteractiveBlockKind,
    goal: requireString(record, 'goal', path),
    instruction: requireString(record, 'instruction', path),
    conclusion: optionalString(record, 'conclusion', path),
    guidingQuestion: optionalString(record, 'guidingQuestion', path),
    lab: parseLab(record.lab, `${path}.lab`),
  };
}

function parseTheorySection(raw: unknown, path: string): TheorySection {
  const record = requireRecord(raw, path);
  const id = requireId(record, 'id', path);
  const paragraphs = requireStringArray(record, 'paragraphs', path);
  const diagramsRaw = optionalArray(record, 'diagrams', path);
  const diagrams = diagramsRaw
    ? diagramsRaw.map((diagram, index) => parseDiagram(diagram, `${path}.diagrams[${index}]`))
    : undefined;
  const interactiveRaw = optionalArray(record, 'interactive', path);
  let interactive: TheoryInteractiveBlock[] | undefined;
  if (interactiveRaw) {
    interactive = interactiveRaw.map((block, index) =>
      parseInteractiveBlock(block, `${path}.interactive[${index}]`),
    );
    assertUnique(
      interactive.map((block) => block.id),
      `${path}.interactive`,
    );
    if (interactive.length === 0) {
      interactive = undefined;
    }
  }
  return {
    id,
    title: requireString(record, 'title', path),
    paragraphs,
    bullets: optionalStringArray(record, 'bullets', path),
    rule: optionalString(record, 'rule', path),
    callout: parseTheoryCallout(record.callout, `${path}.callout`),
    workedExample: parseWorkedExample(record.workedExample, `${path}.workedExample`),
    checkIn: parseTheoryCheckIn(record.checkIn, `${path}.checkIn`),
    diagrams,
    interactive,
  };
}

function parseArithmeticOperator(raw: unknown, path: string): ArithmeticOperator {
  if (typeof raw !== 'string' || !['+', '-', '*', '/'].includes(raw)) {
    fail(path, 'թույլատրվում է միայն «+», «-», «*» կամ «/»');
  }
  return raw as ArithmeticOperator;
}

function parseMissionRule(raw: unknown, path: string): LabMissionRule {
  const record = requireRecord(raw, path);
  const type = requireString(record, 'type', path);
  switch (type) {
    case 'totalEquals':
    case 'diffEquals':
    case 'composedEquals':
    case 'resultEquals':
    case 'convertedEquals':
    case 'scaleStepEquals':
      return { type, target: requireNumber(record, 'target', path) };
    case 'allEqual':
    case 'strictlyIncreasing':
      return { type };
    case 'valueEquals':
    case 'valueAtLeast':
    case 'valueAtMost':
      return {
        type,
        index: requireNumber(record, 'index', path, { integer: true, min: 0 }),
        target: requireNumber(record, 'target', path),
      };
    case 'uniqueExtreme': {
      const which = requireString(record, 'which', path);
      if (which !== 'max' && which !== 'min') {
        fail(`${path}.which`, 'պետք է լինի «max» կամ «min»');
      }
      return {
        type,
        which,
        index: requireNumber(record, 'index', path, { integer: true, min: 0 }),
      };
    }
    case 'fractionEquals':
      return {
        type,
        numerator: requireNumber(record, 'numerator', path, { integer: true, min: 0 }),
        denominator: requireNumber(record, 'denominator', path, { integer: true, min: 1 }),
      };
    case 'rectMeasures': {
      const area = optionalNumber(record, 'area', path, { integer: true, min: 1 });
      const perimeter = optionalNumber(record, 'perimeter', path, { integer: true, min: 1 });
      if (area === undefined && perimeter === undefined) {
        fail(path, 'առնվազն area կամ perimeter է պահանջվում');
      }
      return { type, area, perimeter };
    }
    case 'hasParentheses': {
      const value = record.value;
      if (typeof value !== 'boolean') {
        fail(`${path}.value`, 'boolean արժեք է պահանջվում');
      }
      return { type, value };
    }
    case 'operatorAt':
      return {
        type,
        index: requireNumber(record, 'index', path, { integer: true, min: 0 }),
        operator: parseArithmeticOperator(record.operator, `${path}.operator`),
      };
    case 'unitSelected': {
      const role = requireString(record, 'role', path);
      if (role !== 'from' && role !== 'to') {
        fail(`${path}.role`, 'պետք է լինի «from» կամ «to»');
      }
      return { type, role, unit: requireId(record, 'unit', path) };
    }
    case 'errorStepEquals':
      return { type, stepId: requireId(record, 'stepId', path) };
    case 'scenarioSelected':
      return { type, index: requireNumber(record, 'index', path, { integer: true, min: 0 }) };
    case 'modeEquals': {
      const mode = requireString(record, 'mode', path);
      if (mode !== 'whole-known' && mode !== 'part-known' && mode !== 'construct' && mode !== 'measure') {
        fail(`${path}.mode`, 'պետք է լինի «whole-known», «part-known», «construct» կամ «measure»');
      }
      return { type, mode };
    }
    default:
      return fail(`${path}.type`, `անհայտ առաջադրանքի կանոն՝ ${type}`);
  }
}

function parseLabMissions(raw: unknown, path: string): LabMission[] | undefined {
  if (raw === undefined || raw === null) {
    return undefined;
  }
  const list = requireArray({ missions: raw }, 'missions', path);
  if (list.length === 0) {
    return undefined;
  }
  const missions = list.map((item, index) => {
    const itemPath = `${path}[${index}]`;
    const record = requireRecord(item, itemPath);
    const checksRaw = requireArray(record, 'checks', itemPath);
    if (checksRaw.length === 0) {
      fail(`${itemPath}.checks`, 'առնվազն մեկ ստուգման կանոն է պահանջվում');
    }
    return {
      id: requireId(record, 'id', itemPath),
      prompt: requireString(record, 'prompt', itemPath),
      hint: optionalString(record, 'hint', itemPath),
      checks: checksRaw.map((rule, ruleIndex) =>
        parseMissionRule(rule, `${itemPath}.checks[${ruleIndex}]`),
      ),
      mascot: parseMascot(record.mascot, `${itemPath}.mascot`),
    };
  });
  assertUnique(
    missions.map((mission) => mission.id),
    path,
  );
  return missions;
}

function parseLabPresets(raw: unknown, path: string): LabPreset[] | undefined {
  if (raw === undefined || raw === null) {
    return undefined;
  }
  const list = requireArray({ presets: raw }, 'presets', path);
  if (list.length === 0) {
    return undefined;
  }
  const presets = list.map((item, index) => {
    const itemPath = `${path}[${index}]`;
    const record = requireRecord(item, itemPath);

    const valuesRaw = optionalArray(record, 'values', itemPath);
    const values = valuesRaw?.map((value, valueIndex) => {
      if (typeof value !== 'number' || !Number.isFinite(value)) {
        fail(`${itemPath}.values[${valueIndex}]`, 'թիվ է պահանջվում');
      }
      return value;
    });

    const unitsRaw = optionalArray(record, 'units', itemPath);
    let units: [string, string] | undefined;
    if (unitsRaw) {
      if (unitsRaw.length !== 2) {
        fail(`${itemPath}.units`, 'ուղիղ երկու միավոր id է պահանջվում');
      }
      const first = requireId({ unit: unitsRaw[0] }, 'unit', `${itemPath}.units[0]`);
      const second = requireId({ unit: unitsRaw[1] }, 'unit', `${itemPath}.units[1]`);
      units = [first, second];
    }

    const operatorsRaw = optionalArray(record, 'operators', itemPath);
    const operators = operatorsRaw?.map((operator, operatorIndex) =>
      parseArithmeticOperator(operator, `${itemPath}.operators[${operatorIndex}]`),
    );

    const parenthesesRaw = optionalArray(record, 'parentheses', itemPath);
    let parentheses: [number, number] | undefined;
    if (parenthesesRaw) {
      if (
        parenthesesRaw.length !== 2 ||
        !Number.isInteger(parenthesesRaw[0]) ||
        !Number.isInteger(parenthesesRaw[1])
      ) {
        fail(`${itemPath}.parentheses`, 'երկու ամբողջ թիվ է պահանջվում');
      }
      const start = parenthesesRaw[0] as number;
      const end = parenthesesRaw[1] as number;
      if (start < 0 || end <= start) {
        fail(`${itemPath}.parentheses`, 'սկիզբը պետք է փոքր լինի վերջից');
      }
      parentheses = [start, end];
    }

    const scenarioId = optionalString(record, 'scenarioId', itemPath);
    if (scenarioId !== undefined && !idPattern.test(scenarioId)) {
      fail(`${itemPath}.scenarioId`, 'id-ը պարունակում է անվավեր նշաններ');
    }

    if (
      values === undefined &&
      units === undefined &&
      operators === undefined &&
      parentheses === undefined &&
      scenarioId === undefined
    ) {
      fail(itemPath, 'նախադրվածը պետք է ունենա գոնե մեկ վիճակ (values, units, operators, parentheses կամ scenarioId)');
    }

    return {
      id: requireId(record, 'id', itemPath),
      label: requireString(record, 'label', itemPath),
      note: optionalString(record, 'note', itemPath),
      values,
      units,
      operators,
      parentheses,
      scenarioId,
    } satisfies LabPreset;
  });
  assertUnique(
    presets.map((preset) => preset.id),
    path,
  );
  return presets;
}

function parseLab(raw: unknown, path: string): LabConfig {
  const record = requireRecord(raw, path);
  const type = requireString(record, 'type', path);
  const title = optionalString(record, 'title', path);
  const description = optionalString(record, 'description', path);
  const missions = parseLabMissions(record.missions, `${path}.missions`);
  const presets = parseLabPresets(record.presets, `${path}.presets`);
  const config = requireRecord(record.config, `${path}.config`);

  if (type === 'equalizer') {
    const min = requireNumber(config, 'min', `${path}.config`, { integer: true });
    const max = requireNumber(config, 'max', `${path}.config`, { integer: true });
    if (min >= max) {
      fail(`${path}.config`, 'min-ը պետք է փոքր լինի max-ից');
    }
    const step = optionalNumber(config, 'step', `${path}.config`, { integer: true, min: 1 }) ?? 1;
    const initialRaw = requireArray(config, 'initial', `${path}.config`);
    if (initialRaw.length !== 2 || initialRaw.some((value) => typeof value !== 'number')) {
      fail(`${path}.config.initial`, 'երկու թիվ է պահանջվում');
    }
    const labels = requireStringArray(config, 'labels', `${path}.config`);
    if (labels.length !== 2) {
      fail(`${path}.config.labels`, 'երկու պիտակ է պահանջվում');
    }
    return {
      type,
      title,
      description,
      missions,
      presets,
      config: {
        min,
        max,
        step,
        initial: [initialRaw[0] as number, initialRaw[1] as number],
        labels: [labels[0] as string, labels[1] as string],
        unit: optionalString(config, 'unit', `${path}.config`),
      },
    };
  }

  if (type === 'path-builder') {
    const min = requireNumber(config, 'min', `${path}.config`, { integer: true });
    const max = requireNumber(config, 'max', `${path}.config`, { integer: true });
    if (min >= max) {
      fail(`${path}.config`, 'min-ը պետք է փոքր լինի max-ից');
    }
    const step = optionalNumber(config, 'step', `${path}.config`, { integer: true, min: 1 }) ?? 1;
    const segmentsRaw = requireArray(config, 'segments', `${path}.config`);
    if (segmentsRaw.length < 2) {
      fail(`${path}.config.segments`, 'առնվազն երկու հատված է պահանջվում');
    }
    const segments = segmentsRaw.map((segment, index) => {
      const segmentPath = `${path}.config.segments[${index}]`;
      const segmentRecord = requireRecord(segment, segmentPath);
      const tone = optionalString(segmentRecord, 'tone', segmentPath);
      if (tone !== undefined && !['a', 'b', 'c', 'diff', 'total'].includes(tone)) {
        fail(`${segmentPath}.tone`, 'անհայտ գույնի նշում');
      }
      return {
        key: requireId(segmentRecord, 'key', segmentPath),
        label: requireString(segmentRecord, 'label', segmentPath),
        tone: tone as DiagramTone | undefined,
      };
    });
    assertUnique(
      segments.map((segment) => segment.key),
      `${path}.config.segments`,
    );
    const initialRaw = requireArray(config, 'initial', `${path}.config`);
    if (
      initialRaw.length !== segments.length ||
      initialRaw.some((value) => typeof value !== 'number')
    ) {
      fail(
        `${path}.config.initial`,
        `պետք է պարունակի ${segments.length} թիվ՝ ըստ հատվածների քանակի`,
      );
    }
    return {
      type,
      title,
      description,
      missions,
      presets,
      config: {
        min,
        max,
        step,
        initial: initialRaw as number[],
        segments,
        totalLabel: optionalString(config, 'totalLabel', `${path}.config`),
        unit: optionalString(config, 'unit', `${path}.config`),
      },
    };
  }

  if (type === 'place-value') {
    const placesRaw = requireArray(config, 'places', `${path}.config`);
    if (placesRaw.length < 2 || placesRaw.length > 5) {
      fail(`${path}.config.places`, 'պահանջվում է 2-ից 5 կարգ');
    }
    const places = placesRaw.map((place, index) => {
      const placePath = `${path}.config.places[${index}]`;
      const placeRecord = requireRecord(place, placePath);
      const tone = optionalString(placeRecord, 'tone', placePath);
      if (tone !== undefined && !['a', 'b', 'c', 'diff', 'total'].includes(tone)) {
        fail(`${placePath}.tone`, 'անհայտ գույնի նշում');
      }
      return {
        label: requireString(placeRecord, 'label', placePath),
        multiplier: requireNumber(placeRecord, 'multiplier', placePath, { integer: true, min: 1 }),
        tone: tone as DiagramTone | undefined,
      };
    });
    const initialRaw = requireArray(config, 'initialDigits', `${path}.config`);
    if (
      initialRaw.length !== places.length ||
      initialRaw.some((value) => typeof value !== 'number' || !Number.isInteger(value) || value < 0 || value > 9)
    ) {
      fail(`${path}.config.initialDigits`, `պահանջվում է ${places.length} թվանշան (0–9)`);
    }
    return {
      type,
      title,
      description,
      missions,
      presets,
      config: {
        places,
        initialDigits: initialRaw as number[],
      },
    };
  }

  if (type === 'number-line') {
    const min = requireNumber(config, 'min', `${path}.config`, { integer: true });
    const max = requireNumber(config, 'max', `${path}.config`, { integer: true });
    if (min >= max) {
      fail(`${path}.config`, 'min-ը պետք է փոքր լինի max-ից');
    }
    const step = optionalNumber(config, 'step', `${path}.config`, { integer: true, min: 1 }) ?? 1;
    const majorStep = optionalNumber(config, 'majorStep', `${path}.config`, { integer: true, min: 1 });
    const initial = requireNumber(config, 'initial', `${path}.config`, { integer: true, min, max });
    const compareTo = optionalNumber(config, 'compareTo', `${path}.config`, { integer: true, min, max });
    const roundTo = optionalNumber(config, 'roundTo', `${path}.config`, { integer: true, min: 2 });
    return {
      type,
      title,
      description,
      missions,
      presets,
      config: {
        min,
        max,
        step,
        majorStep,
        initial,
        compareTo,
        roundTo,
        label: optionalString(config, 'label', `${path}.config`),
        unit: optionalString(config, 'unit', `${path}.config`),
      },
    };
  }

  if (type === 'fraction-builder') {
    const maxDenominator = requireNumber(config, 'maxDenominator', `${path}.config`, {
      integer: true,
      min: 2,
      max: 16,
    });
    const initialDenominator = requireNumber(config, 'initialDenominator', `${path}.config`, {
      integer: true,
      min: 2,
      max: maxDenominator,
    });
    const initialNumerator = requireNumber(config, 'initialNumerator', `${path}.config`, {
      integer: true,
      min: 0,
      max: initialDenominator,
    });
    const shapeRaw = optionalString(config, 'shape', `${path}.config`) ?? 'bar';
    if (shapeRaw !== 'bar' && shapeRaw !== 'circle') {
      fail(`${path}.config.shape`, 'պետք է լինի «bar» կամ «circle»');
    }
    const maxWhole = optionalNumber(config, 'maxWhole', `${path}.config`, {
      integer: true,
      min: 1,
      max: 1000,
    });
    const initialWhole = optionalNumber(config, 'initialWhole', `${path}.config`, {
      integer: true,
      min: 0,
      max: maxWhole ?? 1000,
    });
    const initialModeRaw = optionalString(config, 'initialMode', `${path}.config`);
    if (initialModeRaw !== undefined && initialModeRaw !== 'whole-known' && initialModeRaw !== 'part-known') {
      fail(`${path}.config.initialMode`, 'պետք է լինի «whole-known» կամ «part-known»');
    }
    const valueStep = optionalNumber(config, 'valueStep', `${path}.config`, {
      integer: true,
      min: 1,
      max: maxWhole ?? 1000,
    });
    if ((initialWhole !== undefined || initialModeRaw !== undefined || valueStep !== undefined) && maxWhole === undefined) {
      fail(`${path}.config.maxWhole`, 'արժեքային ռեժիմի համար պահանջվում է maxWhole');
    }
    return {
      type,
      title,
      description,
      missions,
      presets,
      config: {
        maxDenominator,
        initialNumerator,
        initialDenominator,
        shape: shapeRaw,
        unitLabel: optionalString(config, 'unitLabel', `${path}.config`),
        maxWhole,
        initialWhole,
        initialMode: initialModeRaw as 'whole-known' | 'part-known' | undefined,
        valueStep,
      },
    };
  }

  if (type === 'area-grid') {
    const maxWidth = requireNumber(config, 'maxWidth', `${path}.config`, {
      integer: true,
      min: 2,
      max: 14,
    });
    const maxHeight = requireNumber(config, 'maxHeight', `${path}.config`, {
      integer: true,
      min: 2,
      max: 12,
    });
    const initialWidth = requireNumber(config, 'initialWidth', `${path}.config`, {
      integer: true,
      min: 1,
      max: maxWidth,
    });
    const initialHeight = requireNumber(config, 'initialHeight', `${path}.config`, {
      integer: true,
      min: 1,
      max: maxHeight,
    });
    return {
      type,
      title,
      description,
      missions,
      presets,
      config: {
        maxWidth,
        maxHeight,
        initialWidth,
        initialHeight,
        unit: optionalString(config, 'unit', `${path}.config`),
      },
    };
  }

  if (type === 'order-of-operations') {
    const numbersRaw = requireArray(config, 'numbers', `${path}.config`);
    if (numbersRaw.length < 2 || numbersRaw.length > 6) {
      fail(`${path}.config.numbers`, 'պահանջվում է 2-ից 6 թիվ');
    }
    const numbers = numbersRaw.map((value, index) => {
      if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
        fail(`${path}.config.numbers[${index}]`, 'ոչ բացասական թիվ է պահանջվում');
      }
      return value;
    });

    const operationsRaw = optionalArray(config, 'operations', `${path}.config`);
    const operations =
      operationsRaw === undefined
        ? (['+', '-', '*', '/'] as ArithmeticOperator[])
        : operationsRaw.map((operator, index) =>
            parseArithmeticOperator(operator, `${path}.config.operations[${index}]`),
          );
    if (operations.length === 0) {
      fail(`${path}.config.operations`, 'առնվազն մեկ գործողություն է պահանջվում');
    }
    assertUnique(operations, `${path}.config.operations`);

    const initialOperatorsRaw = optionalArray(
      config,
      'initialOperators',
      `${path}.config`,
    );
    let initialOperators: ArithmeticOperator[] | undefined;
    if (initialOperatorsRaw) {
      if (initialOperatorsRaw.length !== numbers.length - 1) {
        fail(
          `${path}.config.initialOperators`,
          `պահանջվում է ${numbers.length - 1} գործողություն`,
        );
      }
      initialOperators = initialOperatorsRaw.map((operator, index) => {
        const parsed = parseArithmeticOperator(
          operator,
          `${path}.config.initialOperators[${index}]`,
        );
        if (!operations.includes(parsed)) {
          fail(
            `${path}.config.initialOperators[${index}]`,
            `գործողությունը թույլատրված չէ՝ ${parsed}`,
          );
        }
        return parsed;
      });
    }

    const parenthesesRaw = config.initialParentheses;
    let initialParentheses: [number, number] | null | undefined;
    if (parenthesesRaw === null) {
      initialParentheses = null;
    } else if (parenthesesRaw !== undefined) {
      if (
        !Array.isArray(parenthesesRaw) ||
        parenthesesRaw.length !== 2 ||
        !Number.isInteger(parenthesesRaw[0]) ||
        !Number.isInteger(parenthesesRaw[1])
      ) {
        fail(`${path}.config.initialParentheses`, 'երկու ամբողջ թիվ է պահանջվում');
      }
      const start = parenthesesRaw[0] as number;
      const end = parenthesesRaw[1] as number;
      if (start < 0 || end >= numbers.length || start >= end) {
        fail(
          `${path}.config.initialParentheses`,
          `սկիզբը և վերջը պետք է ընկած լինեն 0–${numbers.length - 1} սահմաններում և սկիզբը փոքր լինի վերջից`,
        );
      }
      initialParentheses = [start, end];
    }

    return {
      type,
      title,
      description,
      missions,
      presets,
      config: {
        numbers,
        operations,
        initialOperators,
        initialParentheses,
        target: optionalNumber(config, 'target', `${path}.config`),
        unit: optionalString(config, 'unit', `${path}.config`),
      },
    };
  }

  if (type === 'unit-converter') {
    const unitsRaw = requireArray(config, 'units', `${path}.config`);
    if (unitsRaw.length < 2) {
      fail(`${path}.config.units`, 'առնվազն երկու միավոր է պահանջվում');
    }
    const units = unitsRaw.map((unit, index) => {
      const unitPath = `${path}.config.units[${index}]`;
      const unitRecord = requireRecord(unit, unitPath);
      return {
        id: requireId(unitRecord, 'id', unitPath),
        label: requireString(unitRecord, 'label', unitPath),
        factor: requireNumber(unitRecord, 'factor', unitPath, { min: 0.000001 }),
      };
    });
    assertUnique(
      units.map((unit) => unit.id),
      `${path}.config.units`,
    );
    const unitIds = new Set(units.map((unit) => unit.id));

    const min = requireNumber(config, 'min', `${path}.config`);
    const max = requireNumber(config, 'max', `${path}.config`);
    if (min >= max) {
      fail(`${path}.config`, 'min-ը պետք է փոքր լինի max-ից');
    }
    const step =
      optionalNumber(config, 'step', `${path}.config`, { min: 0.000001 }) ?? 1;
    const initialValue = requireNumber(config, 'initialValue', `${path}.config`, {
      min,
      max,
    });
    const initialFrom = requireId(config, 'initialFrom', `${path}.config`);
    const initialTo = requireId(config, 'initialTo', `${path}.config`);
    if (!unitIds.has(initialFrom)) {
      fail(`${path}.config.initialFrom`, `չգտնված միավոր՝ ${initialFrom}`);
    }
    if (!unitIds.has(initialTo)) {
      fail(`${path}.config.initialTo`, `չգտնված միավոր՝ ${initialTo}`);
    }

    return {
      type,
      title,
      description,
      missions,
      presets,
      config: {
        units,
        min,
        max,
        step,
        initialValue,
        initialFrom,
        initialTo,
        groupLabel: optionalString(config, 'groupLabel', `${path}.config`),
        precision: optionalNumber(config, 'precision', `${path}.config`, {
          integer: true,
          min: 0,
          max: 6,
        }),
      },
    };
  }

  if (type === 'fraction-equivalence') {
    const maxDenominator = requireNumber(config, 'maxDenominator', `${path}.config`, { integer: true, min: 2, max: 16 });
    const initialDenominator = requireNumber(config, 'initialDenominator', `${path}.config`, { integer: true, min: 2, max: maxDenominator });
    const initialNumerator = requireNumber(config, 'initialNumerator', `${path}.config`, { integer: true, min: 0, max: initialDenominator });
    return {
      type, title, description, missions, presets,
      config: {
        maxDenominator,
        initialNumerator,
        initialDenominator,
        targetNumerator: optionalNumber(config, 'targetNumerator', `${path}.config`, { integer: true, min: 0 }),
        targetDenominator: optionalNumber(config, 'targetDenominator', `${path}.config`, { integer: true, min: 2, max: maxDenominator }),
      },
    };
  }

  if (type === 'mixed-number') {
    const maxWhole = requireNumber(config, 'maxWhole', `${path}.config`, { integer: true, min: 1, max: 20 });
    const maxDenominator = requireNumber(config, 'maxDenominator', `${path}.config`, { integer: true, min: 2, max: 16 });
    const initialDenominator = requireNumber(config, 'initialDenominator', `${path}.config`, { integer: true, min: 2, max: maxDenominator });
    const initialWhole = requireNumber(config, 'initialWhole', `${path}.config`, { integer: true, min: 0, max: maxWhole });
    const initialNumerator = requireNumber(config, 'initialNumerator', `${path}.config`, { integer: true, min: 0, max: initialDenominator - 1 });
    return {
      type, title, description, missions, presets,
      config: { maxWhole, maxDenominator, initialWhole, initialNumerator, initialDenominator },
    };
  }

  if (type === 'angle-builder') {
    const minAngle = optionalNumber(config, 'minAngle', `${path}.config`, { integer: true, min: 0, max: 180 }) ?? 0;
    const maxAngle = optionalNumber(config, 'maxAngle', `${path}.config`, { integer: true, min: minAngle + 1, max: 180 }) ?? 180;
    const step = optionalNumber(config, 'step', `${path}.config`, { integer: true, min: 1, max: 30 }) ?? 5;
    const initialAngle = requireNumber(config, 'initialAngle', `${path}.config`, { integer: true, min: minAngle, max: maxAngle });
    const modeRaw = optionalString(config, 'mode', `${path}.config`) ?? 'construct';
    if (modeRaw !== 'construct' && modeRaw !== 'measure' && modeRaw !== 'both') {
      fail(`${path}.config.mode`, 'պետք է լինի «construct», «measure» կամ «both»');
    }
    const measureAngle = optionalNumber(config, 'measureAngle', `${path}.config`, {
      integer: true,
      min: minAngle,
      max: maxAngle,
    });
    return {
      type, title, description, missions, presets,
      config: {
        minAngle,
        maxAngle,
        step,
        initialAngle,
        targetAngle: optionalNumber(config, 'targetAngle', `${path}.config`, { integer: true, min: minAngle, max: maxAngle }),
        mode: modeRaw as 'construct' | 'measure' | 'both',
        measureAngle,
      },
    };
  }

  if (type === 'geometry-builder') {
    const maxWidth = requireNumber(config, 'maxWidth', `${path}.config`, { integer: true, min: 2, max: 14 });
    const maxHeight = requireNumber(config, 'maxHeight', `${path}.config`, { integer: true, min: 2, max: 12 });
    const initialWidth = requireNumber(config, 'initialWidth', `${path}.config`, { integer: true, min: 1, max: maxWidth });
    const initialHeight = requireNumber(config, 'initialHeight', `${path}.config`, { integer: true, min: 1, max: maxHeight });
    return {
      type, title, description, missions, presets,
      config: { maxWidth, maxHeight, initialWidth, initialHeight, unit: optionalString(config, 'unit', `${path}.config`) },
    };
  }

  if (type === 'circle-builder') {
    const maxRadius = requireNumber(config, 'maxRadius', `${path}.config`, { integer: true, min: 2, max: 20 });
    const initialRadius = requireNumber(config, 'initialRadius', `${path}.config`, { integer: true, min: 1, max: maxRadius });
    return {
      type, title, description, missions, presets,
      config: { maxRadius, initialRadius, unit: optionalString(config, 'unit', `${path}.config`) },
    };
  }

  if (type === 'geometry-explorer') {
    const shapes = optionalStringArray(config, 'shapes', `${path}.config`);
    const allowedShapes = [
      'open-broken-line',
      'equilateral',
      'isosceles',
      'scalene',
      'right-triangle',
      'obtuse-triangle',
      'quadrilateral',
      'hexagon',
      'circle',
      'parallel-lines',
      'perpendicular-lines',
      'intersecting-lines',
      'circle-arc',
    ];
    if (shapes) {
      for (const shape of shapes) {
        if (!allowedShapes.includes(shape)) {
          fail(`${path}.config.shapes`, `անհայտ պատկեր՝ ${shape}`);
        }
      }
      assertUnique(shapes, `${path}.config.shapes`);
    }
    return {
      type,
      title,
      description,
      missions,
      presets,
      config: {
        unit: optionalString(config, 'unit', `${path}.config`),
        shapes,
      },
    };
  }

  if (type === 'data-graph') {
    const labels = requireStringArray(config, 'labels', `${path}.config`);
    if (labels.length < 2 || labels.length > 8) {
      fail(`${path}.config.labels`, 'պահանջվում է 2-ից 8 կատեգորիա');
    }
    const initialValuesRaw = requireArray(config, 'initialValues', `${path}.config`);
    if (initialValuesRaw.length !== labels.length || initialValuesRaw.some((value) => typeof value !== 'number' || !Number.isInteger(value))) {
      fail(`${path}.config.initialValues`, 'կատեգորիաների քանակին համապատասխան ամբողջ թվերի զանգված է պահանջվում');
    }
    const maxValue = requireNumber(config, 'maxValue', `${path}.config`, { integer: true, min: 1, max: 100 });
    if ((initialValuesRaw as number[]).some((value) => value < 0 || value > maxValue)) {
      fail(`${path}.config.initialValues`, `արժեքները պետք է լինեն 0–${maxValue} սահմաններում`);
    }
    const scaleBase = optionalNumber(config, 'scaleBase', `${path}.config`, {
      integer: true,
      min: 1,
      max: maxValue,
    });
    const scaleMultipliersRaw = optionalArray(config, 'scaleMultipliers', `${path}.config`);
    let scaleMultipliers: number[] | undefined;
    if (scaleMultipliersRaw) {
      if (scaleMultipliersRaw.length === 0) {
        fail(`${path}.config.scaleMultipliers`, 'առնվազն մեկ բազմապատկիչ է պահանջվում');
      }
      scaleMultipliers = scaleMultipliersRaw.map((value, index) => {
        if (typeof value !== 'number' || !Number.isInteger(value) || value < 1) {
          fail(`${path}.config.scaleMultipliers[${index}]`, 'դրական ամբողջ թիվ է պահանջվում');
        }
        return value;
      });
      assertUnique(
        scaleMultipliers.map((value) => String(value)),
        `${path}.config.scaleMultipliers`,
      );
    }
    const initialScaleMultiplierRaw = optionalNumber(
      config,
      'initialScaleMultiplier',
      `${path}.config`,
      { integer: true, min: 1 },
    );
    const hasScale = scaleBase !== undefined || scaleMultipliers !== undefined || initialScaleMultiplierRaw !== undefined;
    let effectiveScaleBase: number | undefined;
    let effectiveScaleMultipliers: number[] | undefined;
    let initialScaleMultiplier: number | undefined;
    if (hasScale) {
      effectiveScaleBase = scaleBase ?? 1;
      effectiveScaleMultipliers = scaleMultipliers ?? [1, 2, 5, 10];
      initialScaleMultiplier = initialScaleMultiplierRaw ?? effectiveScaleMultipliers[0];
      if (!effectiveScaleMultipliers.includes(initialScaleMultiplier as number)) {
        fail(
          `${path}.config.initialScaleMultiplier`,
          'պետք է լինի scaleMultipliers ցանկից',
        );
      }
    }
    const showPie = optionalBoolean(config, 'showPie', `${path}.config`);
    let simulation: { buttonLabel: string; times: number } | undefined;
    if (config.simulation !== undefined && config.simulation !== null) {
      const simulationRecord = requireRecord(config.simulation, `${path}.config.simulation`);
      simulation = {
        buttonLabel: requireString(simulationRecord, 'buttonLabel', `${path}.config.simulation`),
        times: requireNumber(simulationRecord, 'times', `${path}.config.simulation`, {
          integer: true,
          min: 1,
          max: 100,
        }),
      };
    }
    return {
      type, title, description, missions, presets,
      config: {
        labels,
        initialValues: initialValuesRaw as number[],
        maxValue,
        scaleBase: effectiveScaleBase,
        scaleMultipliers: effectiveScaleMultipliers,
        initialScaleMultiplier,
        showPie,
        simulation,
      },
    };
  }

  if (type === 'clock-time') {
    const initialHour = requireNumber(config, 'initialHour', `${path}.config`, { integer: true, min: 0, max: 23 });
    const initialMinute = requireNumber(config, 'initialMinute', `${path}.config`, { integer: true, min: 0, max: 59 });
    return {
      type, title, description, missions, presets,
      config: { initialHour, initialMinute },
    };
  }

  if (type === 'fraction-operations') {
    const maxDenominator = requireNumber(config, 'maxDenominator', `${path}.config`, { integer: true, min: 2, max: 16 });
    const allowImproper = optionalBoolean(config, 'allowImproper', `${path}.config`) ?? false;
    const maxNumeratorRaw = optionalNumber(config, 'maxNumerator', `${path}.config`, {
      integer: true,
      min: 2,
      max: 48,
    });
    const numeratorLimit = allowImproper ? (maxNumeratorRaw ?? maxDenominator) : maxDenominator;
    const operationsRaw = optionalArray(config, 'operations', `${path}.config`);
    let operations: ArithmeticOperator[] = ['+', '-'];
    if (operationsRaw) {
      if (operationsRaw.length === 0) {
        fail(`${path}.config.operations`, 'առնվազն մեկ գործողություն է պահանջվում');
      }
      operations = operationsRaw.map((operator, index) =>
        parseArithmeticOperator(operator, `${path}.config.operations[${index}]`),
      );
      assertUnique(operations, `${path}.config.operations`);
    }
    const initialOperationRaw = config.initialOperation;
    let initialOperation: ArithmeticOperator | undefined;
    if (initialOperationRaw !== undefined) {
      initialOperation = parseArithmeticOperator(initialOperationRaw, `${path}.config.initialOperation`);
      if (!operations.includes(initialOperation)) {
        fail(`${path}.config.initialOperation`, 'գործողությունը ներառված չէ operations ցանկում');
      }
    }
    const initialFirstDenominator = requireNumber(config, 'initialFirstDenominator', `${path}.config`, { integer: true, min: 2, max: maxDenominator });
    const initialSecondDenominator = requireNumber(config, 'initialSecondDenominator', `${path}.config`, { integer: true, min: 2, max: maxDenominator });
    const firstNumeratorMax = allowImproper ? numeratorLimit : initialFirstDenominator;
    const secondNumeratorMax = allowImproper ? numeratorLimit : initialSecondDenominator;
    const initialFirstNumerator = requireNumber(config, 'initialFirstNumerator', `${path}.config`, { integer: true, min: 0, max: firstNumeratorMax });
    const initialSecondNumerator = requireNumber(config, 'initialSecondNumerator', `${path}.config`, { integer: true, min: 0, max: secondNumeratorMax });
    return {
      type, title, description, missions, presets,
      config: {
        maxDenominator,
        initialFirstNumerator,
        initialFirstDenominator,
        initialSecondNumerator,
        initialSecondDenominator,
        operations,
        initialOperation,
        allowImproper,
        maxNumerator: maxNumeratorRaw,
      },
    };
  }

  if (type === 'arithmetic-grid') {
    const configPath = `${path}.config`;
    const modeRaw = optionalString(config, 'mode', configPath);
    if (
      modeRaw !== undefined &&
      !ARITHMETIC_GRID_MODE_IDS.includes(modeRaw as ArithmeticGridModeId)
    ) {
      fail(`${configPath}.mode`, `անհայտ ռեժիմ՝ ${modeRaw}`);
    }
    let aids: ArithmeticGridAids | undefined;
    if (config.aids !== undefined && config.aids !== null) {
      const aidsRecord = requireRecord(config.aids, `${configPath}.aids`);
      const parsedAids: ArithmeticGridAids = {};
      for (const [key, value] of Object.entries(aidsRecord)) {
        if (!ARITHMETIC_GRID_AID_IDS.includes(key as ArithmeticGridAidId)) {
          fail(`${configPath}.aids.${key}`, `անհայտ օժանդակ գործիք՝ ${key}`);
        }
        if (typeof value !== 'boolean') {
          fail(`${configPath}.aids.${key}`, 'boolean արժեք է պահանջվում');
        }
        parsedAids[key as ArithmeticGridAidId] = value;
      }
      aids = parsedAids;
    }
    return {
      type,
      title,
      description,
      missions,
      presets,
      config: {
        initialRows: requireNumber(config, 'initialRows', configPath, {
          integer: true,
          min: 1,
          max: ARITHMETIC_GRID_MAX_ROWS,
        }),
        initialColumns: requireNumber(config, 'initialColumns', configPath, {
          integer: true,
          min: 1,
          max: ARITHMETIC_GRID_MAX_COLUMNS,
        }),
        mode: modeRaw as ArithmeticGridModeId | undefined,
        aids,
      },
    };
  }

  if (type === 'error-spotter') {
    const mascot = parseMascot(record.mascot, `${path}.mascot`);
    const scenariosRaw = requireArray(config, 'scenarios', `${path}.config`);
    if (scenariosRaw.length === 0) {
      fail(`${path}.config.scenarios`, 'առնվազն մեկ սցենար է պահանջվում');
    }
    const scenarios = scenariosRaw.map((scenario, scenarioIndex) => {
      const scenarioPath = `${path}.config.scenarios[${scenarioIndex}]`;
      const scenarioRecord = requireRecord(scenario, scenarioPath);
      const stepsRaw = requireArray(scenarioRecord, 'steps', scenarioPath);
      if (stepsRaw.length < 2) {
        fail(`${scenarioPath}.steps`, 'առնվազն երկու քայլ է պահանջվում');
      }
      const steps = stepsRaw.map((step, stepIndex) => {
        const stepPath = `${scenarioPath}.steps[${stepIndex}]`;
        const stepRecord = requireRecord(step, stepPath);
        const correct = stepRecord.correct;
        if (typeof correct !== 'boolean') {
          fail(`${stepPath}.correct`, 'boolean արժեք է պահանջվում');
        }
        return {
          id: requireId(stepRecord, 'id', stepPath),
          text: requireString(stepRecord, 'text', stepPath),
          correct,
          explanation: requireString(stepRecord, 'explanation', stepPath),
        };
      });
      assertUnique(
        steps.map((step) => step.id),
        `${scenarioPath}.steps`,
      );
      if (steps.filter((step) => !step.correct).length !== 1) {
        fail(`${scenarioPath}.steps`, 'պետք է լինի ուղիղ մեկ սխալ քայլ');
      }
      return {
        id: requireId(scenarioRecord, 'id', scenarioPath),
        title: requireString(scenarioRecord, 'title', scenarioPath),
        problem: requireString(scenarioRecord, 'problem', scenarioPath),
        question: requireString(scenarioRecord, 'question', scenarioPath),
        steps,
      };
    });
    assertUnique(
      scenarios.map((scenario) => scenario.id),
      `${path}.config.scenarios`,
    );
    const initialScenario = optionalString(config, 'initialScenario', `${path}.config`);
    if (
      initialScenario !== undefined &&
      !scenarios.some((scenario) => scenario.id === initialScenario)
    ) {
      fail(`${path}.config.initialScenario`, `չգտնված սցենար՝ ${initialScenario}`);
    }

    return {
      type,
      title,
      description,
      missions,
      presets,
      mascot,
      config: {
        scenarios,
        initialScenario,
      },
    };
  }

  return fail(`${path}.type`, `անհայտ լաբորատորիայի տեսակ՝ ${type}`);
}

function collectPlaceholders(value: string): string[] {
  const names: string[] = [];
  const pattern = /\{\{\s*([a-zA-Z_][a-zA-Z0-9_]*)\s*\}\}/g;
  let match = pattern.exec(value);
  while (match) {
    if (match[1]) {
      names.push(match[1]);
    }
    match = pattern.exec(value);
  }
  return names;
}

function parseVariableSpec(raw: unknown, name: string, path: string): VariableSpec {
  if (!variablePattern.test(name)) {
    fail(path, 'փոփոխականի անունը անվավեր է');
  }
  const record = requireRecord(raw, path);
  const type = requireString(record, 'type', path);
  if (type === 'int') {
    const min = requireNumber(record, 'min', path, { integer: true });
    const max = requireNumber(record, 'max', path, { integer: true });
    if (min > max) {
      fail(path, 'min-ը չի կարող մեծ լինել max-ից');
    }
    return {
      type,
      min,
      max,
      step: optionalNumber(record, 'step', path, { integer: true, min: 1 }),
    };
  }
  if (type === 'pick') {
    const values = requireArray(record, 'values', path);
    if (values.length === 0) {
      fail(`${path}.values`, 'առնվազն մեկ արժեք է պահանջվում');
    }
    return {
      type,
      values: values.map((value, index) => {
        if (typeof value !== 'string' && typeof value !== 'number') {
          fail(`${path}.values[${index}]`, 'տող կամ թիվ է պահանջվում');
        }
        return value;
      }),
    };
  }
  if (type === 'derived') {
    return {
      type,
      expression: requireString(record, 'expression', path),
    };
  }
  return fail(`${path}.type`, `անհայտ փոփոխականի տեսակ՝ ${type}`);
}

function parseConstraints(raw: unknown, path: string): GeneratorConstraints | undefined {
  if (raw === undefined || raw === null) {
    return undefined;
  }
  const record = requireRecord(raw, path);
  const divisibleRaw = optionalArray(record, 'divisibleBy', path);
  const divisibleBy = divisibleRaw
    ? divisibleRaw.map((item, index) => {
        const itemPath = `${path}.divisibleBy[${index}]`;
        const itemRecord = requireRecord(item, itemPath);
        return {
          expression: requireString(itemRecord, 'expression', itemPath),
          divisor: requireNumber(itemRecord, 'divisor', itemPath, { integer: true, min: 1 }),
        };
      })
    : undefined;
  return {
    integer: optionalStringArray(record, 'integer', path),
    positive: optionalStringArray(record, 'positive', path),
    divisibleBy,
    maxAttempts: optionalNumber(record, 'maxAttempts', path, {
      integer: true,
      min: 1,
      max: 1000,
    }),
  };
}

function parseTemplateDiagram(
  raw: unknown,
  path: string,
): TemplateSegmentDiagram | undefined {
  if (raw === undefined || raw === null) {
    return undefined;
  }
  const record = requireRecord(raw, path);
  const type = requireString(record, 'type', path);
  if (type !== 'segment-model') {
    fail(`${path}.type`, 'վարժության գծագրի համար աջակցվում է միայն «segment-model»');
  }
  const valuesRaw = requireArray(record, 'values', path);
  if (valuesRaw.length === 0) {
    fail(`${path}.values`, 'առնվազն մեկ արժեք է պահանջվում');
  }
  const values: TemplateSegmentValue[] = valuesRaw.map((item, index) => {
    const itemPath = `${path}.values[${index}]`;
    const itemRecord = requireRecord(item, itemPath);
    const id = optionalString(itemRecord, 'id', itemPath) ?? `part-${index + 1}`;
    if (!idPattern.test(id)) {
      fail(`${itemPath}.id`, 'id-ը պարունակում է անվավեր նշաններ');
    }
    const tone = optionalString(itemRecord, 'tone', itemPath);
    if (tone !== undefined && !['a', 'b', 'c', 'diff', 'total'].includes(tone)) {
      fail(`${itemPath}.tone`, 'անհայտ գույնի նշում');
    }
    const rawValue = itemRecord.value;
    let value: number | string;
    if (typeof rawValue === 'number' && Number.isFinite(rawValue) && rawValue >= 0) {
      value = rawValue;
    } else if (typeof rawValue === 'string' && rawValue.trim().length > 0) {
      value = rawValue;
    } else {
      fail(`${itemPath}.value`, 'պահանջվում է ոչ բացասական թիվ կամ արտահայտություն');
    }
    return {
      id,
      label: requireString(itemRecord, 'label', itemPath),
      value,
      tone: tone as DiagramTone | undefined,
      hideValue: optionalBoolean(itemRecord, 'hideValue', itemPath),
    };
  });
  const highlights = optionalStringArray(record, 'highlights', path);
  if (highlights) {
    for (const highlight of highlights) {
      if (!values.some((value) => value.id === highlight)) {
        fail(`${path}.highlights`, `չգտնված արժեք՝ ${highlight}`);
      }
    }
  }
  return {
    type,
    label: requireString(record, 'label', path),
    values,
    highlights,
    highlightNote: optionalString(record, 'highlightNote', path),
    totalLabel: optionalString(record, 'totalLabel', path),
    showTotal: optionalBoolean(record, 'showTotal', path),
    hideTotal: optionalBoolean(record, 'hideTotal', path),
    unit: optionalString(record, 'unit', path),
    caption: optionalString(record, 'caption', path),
  };
}

function parseCompareConfig(raw: unknown, path: string): CompareConfig {
  const record = requireRecord(raw, path);
  return {
    leftLabel: requireString(record, 'leftLabel', path),
    rightLabel: requireString(record, 'rightLabel', path),
    leftValue: requireString(record, 'leftValue', path),
    rightValue: requireString(record, 'rightValue', path),
  };
}

function parseExerciseChoices(raw: unknown, path: string): ExerciseChoiceOption[] {
  const optionsRaw = requireArray({ options: raw }, 'options', path);
  if (optionsRaw.length < 2) {
    fail(path, 'առնվազն երկու տարբերակ է պահանջվում');
  }
  const choices = optionsRaw.map((option, index) => {
    const optionPath = `${path}[${index}]`;
    const optionRecord = requireRecord(option, optionPath);
    const correct = optionRecord.correct;
    if (typeof correct !== 'boolean') {
      fail(`${optionPath}.correct`, 'boolean արժեք է պահանջվում');
    }
    return {
      id: requireId(optionRecord, 'id', optionPath),
      text: requireString(optionRecord, 'text', optionPath),
      correct,
      feedback: optionalString(optionRecord, 'feedback', optionPath),
    };
  });
  assertUnique(
    choices.map((choice) => choice.id),
    path,
  );
  if (choices.filter((choice) => choice.correct).length !== 1) {
    fail(path, 'պետք է լինի ուղիղ մեկ ճիշտ պատասխան');
  }
  return choices;
}

function parseTemplate(raw: unknown, path: string): GeneratorTemplate {
  const record = requireRecord(raw, path);
  const variablesRaw = requireRecord(record.variables, `${path}.variables`);
  const variableEntries = Object.entries(variablesRaw);
  if (variableEntries.length === 0) {
    fail(`${path}.variables`, 'առնվազն մեկ փոփոխական է պահանջվում');
  }
  const variables: Record<string, VariableSpec> = {};
  const definedVariables = new Set<string>();
  for (const [name, spec] of variableEntries) {
    const parsed = parseVariableSpec(spec, name, `${path}.variables.${name}`);
    if (parsed.type === 'derived') {
      for (const reference of collectPlaceholders(parsed.expression)) {
        if (!definedVariables.has(reference)) {
          fail(
            `${path}.variables.${name}`,
            `derived արտահայտությունը հղվում է դեռ չսահմանված {{${reference}}} փոփոխականին`,
          );
        }
      }
    }
    variables[name] = parsed;
    definedVariables.add(name);
  }

  const kindRaw = optionalString(record, 'kind', path) ?? 'input';
  if (kindRaw !== 'input' && kindRaw !== 'compare' && kindRaw !== 'choice') {
    fail(`${path}.kind`, 'պետք է լինի «input», «compare» կամ «choice»');
  }

  const hintsRaw = requireArray(record, 'hints', path);
  if (hintsRaw.length !== 2) {
    fail(`${path}.hints`, 'ճիշտ երկու հուշում է պահանջվում');
  }
  const hints = hintsRaw.map((hint, index) => {
    if (typeof hint !== 'string' || hint.trim().length === 0) {
      fail(`${path}.hints[${index}]`, 'ոչ դատարկ տող է պահանջվում');
    }
    return hint;
  }) as [string, string];

  const answerTypeRaw = optionalString(record, 'answerType', path) ?? 'number';
  if (answerTypeRaw !== 'number' && answerTypeRaw !== 'text') {
    fail(`${path}.answerType`, 'պետք է լինի «number» կամ «text»');
  }

  const equation = optionalString(record, 'equation', path);
  if (equation !== undefined && !equation.includes('?')) {
    fail(`${path}.equation`, 'հավասարումը պետք է պարունակի «?» նշան՝ դատարկ արկղիկի համար');
  }

  const diagram = parseTemplateDiagram(record.diagram, `${path}.diagram`);
  const compare =
    kindRaw === 'compare'
      ? parseCompareConfig(record.compare, `${path}.compare`)
      : undefined;
  const choices =
    kindRaw === 'choice'
      ? parseExerciseChoices(record.choices, `${path}.choices`)
      : undefined;
  const answer =
    kindRaw === 'input'
      ? requireString(record, 'answer', path)
      : optionalString(record, 'answer', path);

  const template: GeneratorTemplate = {
    id: requireId(record, 'id', path),
    label: requireString(record, 'label', path),
    description: optionalString(record, 'description', path),
    mascot: parseMascot(record.mascot, `${path}.mascot`),
    kind: kindRaw,
    variables,
    constraints: parseConstraints(record.constraints, `${path}.constraints`),
    prompt: requireString(record, 'prompt', path),
    equation,
    diagram,
    compare,
    choices,
    answer,
    answerType: answerTypeRaw,
    unit: optionalString(record, 'unit', path),
    hints,
    solutionSteps: requireStringArray(record, 'solutionSteps', path),
  };

  const placeholderSources: string[] = [
    template.prompt,
    template.equation ?? '',
    template.answer ?? '',
    template.unit ?? '',
    template.hints[0],
    template.hints[1],
    ...template.solutionSteps,
  ];
  if (template.compare) {
    placeholderSources.push(
      template.compare.leftLabel,
      template.compare.rightLabel,
      template.compare.leftValue,
      template.compare.rightValue,
    );
  }
  if (template.choices) {
    for (const choice of template.choices) {
      placeholderSources.push(choice.text, choice.feedback ?? '');
    }
  }
  if (template.diagram) {
    placeholderSources.push(
      template.diagram.label,
      template.diagram.highlightNote ?? '',
      template.diagram.totalLabel ?? '',
      template.diagram.unit ?? '',
      template.diagram.caption ?? '',
    );
    for (const item of template.diagram.values) {
      placeholderSources.push(item.label);
      if (typeof item.value === 'string') {
        placeholderSources.push(item.value);
      }
    }
  }

  for (const placeholder of placeholderSources.flatMap(collectPlaceholders)) {
    if (!(placeholder in variables)) {
      fail(`${path}`, `անհայտ փոփոխական՝ {{${placeholder}}}`);
    }
  }

  return template;
}

function parseGenerator(raw: unknown, path: string): GeneratorConfig {
  const record = requireRecord(raw, path);
  const templatesRaw = requireArray(record, 'templates', path);
  if (templatesRaw.length === 0) {
    fail(`${path}.templates`, 'առնվազն մեկ կաղապար է պահանջվում');
  }
  const templates = templatesRaw.map((template, index) =>
    parseTemplate(template, `${path}.templates[${index}]`),
  );
  assertUnique(
    templates.map((template) => template.id),
    `${path}.templates`,
  );
  return {
    intro: optionalString(record, 'intro', path),
    templates,
  };
}

function parseTestQuestion(raw: unknown, path: string): TestQuestion {
  const record = requireRecord(raw, path);
  const optionsRaw = requireArray(record, 'options', path);
  if (optionsRaw.length < 2) {
    fail(`${path}.options`, 'առնվազն երկու տարբերակ է պահանջվում');
  }
  const options: TestOption[] = optionsRaw.map((option, index) => {
    const optionPath = `${path}.options[${index}]`;
    const optionRecord = requireRecord(option, optionPath);
    const correct = optionRecord.correct;
    if (typeof correct !== 'boolean') {
      fail(`${optionPath}.correct`, 'boolean արժեք է պահանջվում');
    }
    return {
      id: requireId(optionRecord, 'id', optionPath),
      text: requireString(optionRecord, 'text', optionPath),
      correct,
      explanation: requireString(optionRecord, 'explanation', optionPath),
    };
  });
  assertUnique(
    options.map((option) => option.id),
    `${path}.options`,
  );
  const correctCount = options.filter((option) => option.correct).length;
  if (correctCount !== 1) {
    fail(`${path}.options`, 'պետք է լինի ուղիղ մեկ ճիշտ պատասխան');
  }
  return {
    id: requireId(record, 'id', path),
    prompt: requireString(record, 'prompt', path),
    options,
    hint: optionalString(record, 'hint', path),
  };
}

export function parseLesson(raw: unknown, source: string): LessonData {
  const record = requireRecord(raw, source);
  const lesson: LessonData = {
    id: requireId(record, 'id', source),
    moduleId: requireString(record, 'moduleId', source),
    order: requireNumber(record, 'order', source, { integer: true, min: 1 }),
    title: requireString(record, 'title', source),
    description: requireString(record, 'description', source),
    objectives: optionalStringArray(record, 'objectives', source),
    estimatedMinutes: optionalNumber(record, 'estimatedMinutes', source, {
      integer: true,
      min: 1,
    }),
    mascot: parseMascot(record.mascot, `${source}.mascot`),
    theory: requireArray(record, 'theory', source).map((section, index) =>
      parseTheorySection(section, `${source}.theory[${index}]`),
    ),
    lab:
      record.lab === undefined || record.lab === null
        ? undefined
        : parseLab(record.lab, `${source}.lab`),
    generator: parseGenerator(record.generator, `${source}.generator`),
    test: requireArray(record, 'test', source).map((question, index) =>
      parseTestQuestion(question, `${source}.test[${index}]`),
    ),
  };

  if (!idPattern.test(lesson.moduleId)) {
    fail(`${source}.moduleId`, 'moduleId-ն անվավեր է');
  }
  if (lesson.theory.length === 0) {
    fail(`${source}.theory`, 'առնվազն մեկ տեսության բաժին է պահանջվում');
  }
  if (lesson.test.length === 0) {
    fail(`${source}.test`, 'առնվազն մեկ թեստային հարց է պահանջվում');
  }
  assertUnique(
    lesson.theory.map((section) => section.id),
    `${source}.theory`,
  );
  assertUnique(
    lesson.theory.flatMap((section) => section.interactive?.map((block) => block.id) ?? []),
    `${source}.theory.interactive`,
  );
  assertUnique(
    lesson.test.map((question) => question.id),
    `${source}.test`,
  );
  return lesson;
}

export function createEmptyLessonProgress(): LessonProgress {
  return {
    stars: 0,
    solved: 0,
    attempts: 0,
    correct: 0,
    bestTestScore: 0,
    lastVisited: null,
  };
}

export function createEmptyProgress(): ProgressState {
  return {
    version: STORAGE_VERSION,
    updatedAt: new Date().toISOString(),
    lessons: {},
  };
}

function clampNumber(value: unknown, fallback: number, min: number, max: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return fallback;
  }
  return Math.min(max, Math.max(min, Math.round(value)));
}

export function normalizeProgressState(raw: unknown): ProgressState {
  const empty = createEmptyProgress();
  if (!isRecord(raw)) {
    return empty;
  }

  const lessonsRaw = isRecord(raw.lessons) ? raw.lessons : {};
  const lessons: Record<string, LessonProgress> = {};
  for (const [lessonId, progressValue] of Object.entries(lessonsRaw)) {
    if (!idPattern.test(lessonId) || !isRecord(progressValue)) {
      continue;
    }
    const lastVisited =
      typeof progressValue.lastVisited === 'string' &&
      !Number.isNaN(Date.parse(progressValue.lastVisited))
        ? progressValue.lastVisited
        : null;
    lessons[lessonId] = {
      stars: clampNumber(progressValue.stars, 0, 0, LESSON_STAR_CAP),
      solved: clampNumber(progressValue.solved, 0, 0, Number.MAX_SAFE_INTEGER),
      attempts: clampNumber(progressValue.attempts, 0, 0, Number.MAX_SAFE_INTEGER),
      correct: clampNumber(progressValue.correct, 0, 0, Number.MAX_SAFE_INTEGER),
      bestTestScore: clampNumber(progressValue.bestTestScore, 0, 0, 100),
      lastVisited,
    };
  }

  const updatedAt =
    typeof raw.updatedAt === 'string' && !Number.isNaN(Date.parse(raw.updatedAt))
      ? raw.updatedAt
      : new Date().toISOString();

  return {
    version: STORAGE_VERSION,
    updatedAt,
    lessons,
  };
}
