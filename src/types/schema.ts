export const STORAGE_VERSION = 2;
export const LESSON_STAR_CAP = 30;

export type ModuleStatus = 'available' | 'coming-soon';

export interface ModuleMeta {
  id: string;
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
  unit?: string;
  caption?: string;
}

export type DiagramConfig = InlineSvgDiagram | SegmentDiagram;

export interface TheorySection {
  id: string;
  title: string;
  paragraphs: string[];
  bullets?: string[];
  rule?: string;
  diagrams?: DiagramConfig[];
}

export interface EqualizerLab {
  type: 'equalizer';
  title: string;
  description: string;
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

export interface PathBuilderLab {
  type: 'path-builder';
  title: string;
  description: string;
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

export type LabConfig = EqualizerLab | PathBuilderLab;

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

export interface GeneratorTemplate {
  id: string;
  label: string;
  description?: string;
  variables: Record<string, VariableSpec>;
  constraints?: GeneratorConstraints;
  prompt: string;
  answer: string;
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
  theory: TheorySection[];
  lab: LabConfig;
  generator: GeneratorConfig;
  test: TestQuestion[];
}

export interface GeneratedExercise {
  id: string;
  templateId: string;
  templateLabel: string;
  prompt: string;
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

export function parseModule(raw: unknown, source: string): ModuleMeta {
  const record = requireRecord(raw, source);
  const id = requireId(record, 'id', source);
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
      unit: optionalString(record, 'unit', path),
      caption: optionalString(record, 'caption', path),
    };
  }
  return fail(`${path}.type`, `անհայտ գծագրի տեսակ՝ ${type}`);
}

function parseTheorySection(raw: unknown, path: string): TheorySection {
  const record = requireRecord(raw, path);
  const id = requireId(record, 'id', path);
  const paragraphs = requireStringArray(record, 'paragraphs', path);
  const diagramsRaw = optionalArray(record, 'diagrams', path);
  const diagrams = diagramsRaw
    ? diagramsRaw.map((diagram, index) => parseDiagram(diagram, `${path}.diagrams[${index}]`))
    : undefined;
  return {
    id,
    title: requireString(record, 'title', path),
    paragraphs,
    bullets: optionalStringArray(record, 'bullets', path),
    rule: optionalString(record, 'rule', path),
    diagrams,
  };
}

function parseLab(raw: unknown, path: string): LabConfig {
  const record = requireRecord(raw, path);
  const type = requireString(record, 'type', path);
  const title = requireString(record, 'title', path);
  const description = requireString(record, 'description', path);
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

  const template: GeneratorTemplate = {
    id: requireId(record, 'id', path),
    label: requireString(record, 'label', path),
    description: optionalString(record, 'description', path),
    variables,
    constraints: parseConstraints(record.constraints, `${path}.constraints`),
    prompt: requireString(record, 'prompt', path),
    answer: requireString(record, 'answer', path),
    answerType: answerTypeRaw,
    unit: optionalString(record, 'unit', path),
    hints,
    solutionSteps: requireStringArray(record, 'solutionSteps', path),
  };

  const placeholders = [
    template.prompt,
    template.answer,
    template.unit ?? '',
    template.hints[0],
    template.hints[1],
    ...template.solutionSteps,
  ].flatMap(collectPlaceholders);
  for (const placeholder of placeholders) {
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
    theory: requireArray(record, 'theory', source).map((section, index) =>
      parseTheorySection(section, `${source}.theory[${index}]`),
    ),
    lab: parseLab(record.lab, `${source}.lab`),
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
