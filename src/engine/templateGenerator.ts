import {
  LESSON_STAR_CAP,
  type ExerciseChoiceOption,
  type GeneratedCompareData,
  type GeneratedExercise,
  type GeneratorTemplate,
  type LessonData,
  type LessonProgress,
  type SegmentDiagram,
  type TemplateSegmentDiagram,
  type VariableSpec,
} from '../types/schema';

type VariableValue = string | number;
type VariableMap = Record<string, VariableValue>;

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pickValue<T>(values: readonly T[]): T {
  return values[Math.floor(Math.random() * values.length)] as T;
}

function shuffle<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    const current = copy[index] as T;
    copy[index] = copy[swapIndex] as T;
    copy[swapIndex] = current;
  }
  return copy;
}

export function renderTemplate(template: string, variables: VariableMap): string {
  return template.replace(/\{\{\s*([a-zA-Z_][a-zA-Z0-9_]*)\s*\}\}/g, (_full, name: string) => {
    if (!(name in variables)) {
      throw new Error(`Անհայտ փոփոխական՝ {{${name}}}`);
    }
    return String(variables[name]);
  });
}

function tokenizeExpression(input: string): string[] {
  const tokens: string[] = [];
  let index = 0;
  while (index < input.length) {
    const char = input[index] as string;
    if (/\s/.test(char)) {
      index += 1;
      continue;
    }
    if (/[0-9.]/.test(char)) {
      let number = char;
      index += 1;
      while (index < input.length && /[0-9.]/.test(input[index] as string)) {
        number += input[index];
        index += 1;
      }
      tokens.push(number);
      continue;
    }
    if ('+-*/%()'.includes(char)) {
      tokens.push(char);
      index += 1;
      continue;
    }
    throw new Error(`Անվավեր նշան արտահայտության մեջ՝ «${char}»`);
  }
  return tokens;
}

function evaluateArithmetic(input: string): number {
  const tokens = tokenizeExpression(input);
  let position = 0;

  const peek = (): string | undefined => tokens[position];
  const consume = (expected?: string): string => {
    const token = tokens[position];
    if (token === undefined) {
      throw new Error('Արտահայտությունը թերի է');
    }
    if (expected !== undefined && token !== expected) {
      throw new Error(`Սպասվում էր «${expected}», ստացվեց «${token}»`);
    }
    position += 1;
    return token;
  };

  const parsePrimary = (): number => {
    const token = peek();
    if (token === '(') {
      consume('(');
      const value = parseExpression();
      consume(')');
      return value;
    }
    if (token === undefined || !/^[0-9.]+$/.test(token)) {
      throw new Error('Թիվ կամ փակագիծ է սպասվում');
    }
    consume();
    const value = Number(token);
    if (!Number.isFinite(value)) {
      throw new Error(`Անվավեր թիվ՝ ${token}`);
    }
    return value;
  };

  const parseUnary = (): number => {
    const token = peek();
    if (token === '-') {
      consume('-');
      return -parseUnary();
    }
    if (token === '+') {
      consume('+');
      return parseUnary();
    }
    return parsePrimary();
  };

  const parseTerm = (): number => {
    let value = parseUnary();
    while (peek() === '*' || peek() === '/' || peek() === '%') {
      const operator = consume();
      const right = parseUnary();
      if ((operator === '/' || operator === '%') && right === 0) {
        throw new Error('Զրոյի բաժանում չի թույլատրվում');
      }
      if (operator === '*') {
        value *= right;
      } else if (operator === '/') {
        value /= right;
      } else {
        value %= right;
      }
    }
    return value;
  };

  const parseExpression = (): number => {
    let value = parseTerm();
    while (peek() === '+' || peek() === '-') {
      const operator = consume();
      const right = parseTerm();
      value = operator === '+' ? value + right : value - right;
    }
    return value;
  };

  if (tokens.length === 0) {
    throw new Error('Դատարկ արտահայտություն');
  }
  const result = parseExpression();
  if (position !== tokens.length) {
    throw new Error('Արտահայտության ավելորդ մաս');
  }
  return result;
}

export function evaluateArithmeticExpression(expression: string): number {
  return evaluateArithmetic(expression);
}

function evaluateTemplateExpression(expression: string, variables: VariableMap): number {
  const rendered = renderTemplate(expression, variables);
  const value = evaluateArithmetic(rendered);
  if (!Number.isFinite(value)) {
    throw new Error('Արտահայտությունը վերադարձրեց անվերջ արժեք');
  }
  return value;
}

function resolveVariables(template: GeneratorTemplate): VariableMap {
  const variables: VariableMap = {};

  for (const [name, spec] of Object.entries(template.variables)) {
    variables[name] = resolveVariable(spec, variables, name);
  }

  return variables;
}

function resolveVariable(spec: VariableSpec, variables: VariableMap, name: string): VariableValue {
  if (spec.type === 'int') {
    const step = spec.step ?? 1;
    const steps = Math.floor((spec.max - spec.min) / step);
    if (steps < 0) {
      throw new Error(`Փոփոխական ${name}-ի միջակայքը սխալ է`);
    }
    return spec.min + randomInt(0, steps) * step;
  }
  if (spec.type === 'pick') {
    if (spec.values.length === 0) {
      throw new Error(`Փոփոխական ${name}-ի արժեքների ցանկը դատարկ է`);
    }
    return pickValue(spec.values);
  }
  return evaluateTemplateExpression(spec.expression, variables);
}

function constraintsSatisfied(template: GeneratorTemplate, variables: VariableMap): boolean {
  const constraints = template.constraints;
  if (!constraints) {
    return true;
  }
  for (const expression of constraints.integer ?? []) {
    if (!Number.isInteger(evaluateTemplateExpression(expression, variables))) {
      return false;
    }
  }
  for (const expression of constraints.positive ?? []) {
    if (evaluateTemplateExpression(expression, variables) <= 0) {
      return false;
    }
  }
  for (const item of constraints.divisibleBy ?? []) {
    const value = evaluateTemplateExpression(item.expression, variables);
    if (!Number.isInteger(value) || value % item.divisor !== 0) {
      return false;
    }
  }
  return true;
}

function resolveTemplateDiagram(
  diagram: TemplateSegmentDiagram,
  variables: VariableMap,
): SegmentDiagram {
  return {
    type: 'segment-model',
    label: renderTemplate(diagram.label, variables),
    values: diagram.values.map((item) => {
      const value =
        typeof item.value === 'number'
          ? item.value
          : evaluateTemplateExpression(item.value, variables);
      if (!Number.isFinite(value) || value < 0) {
        throw new Error(`Գծագրի «${item.label}» արժեքը անվավեր է`);
      }
      return {
        id: item.id,
        label: renderTemplate(item.label, variables),
        value,
        tone: item.tone,
        hideValue: item.hideValue,
      };
    }),
    highlights: diagram.highlights,
    highlightNote: diagram.highlightNote
      ? renderTemplate(diagram.highlightNote, variables)
      : undefined,
    totalLabel: diagram.totalLabel ? renderTemplate(diagram.totalLabel, variables) : undefined,
    showTotal: diagram.showTotal,
    hideTotal: diagram.hideTotal,
    unit: diagram.unit ? renderTemplate(diagram.unit, variables) : undefined,
    caption: diagram.caption ? renderTemplate(diagram.caption, variables) : undefined,
  };
}

export function getTemplate(lesson: LessonData, templateId: string): GeneratorTemplate | undefined {
  return lesson.generator.templates.find((template) => template.id === templateId);
}

export function generateExercise(lesson: LessonData, templateId: string): GeneratedExercise {
  const template = getTemplate(lesson, templateId);
  if (!template) {
    throw new Error(`Չի գտնվել վարժության կաղապարը՝ ${templateId}`);
  }

  const maxAttempts = template.constraints?.maxAttempts ?? 100;
  let variables: VariableMap | null = null;
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const candidate = resolveVariables(template);
    if (constraintsSatisfied(template, candidate)) {
      variables = candidate;
      break;
    }
  }
  if (!variables) {
    throw new Error(
      `Չհաջողվեց գեներացնել «${template.label}» վարժությունը՝ սահմանափակումները չբավարարվեցին`,
    );
  }

  const kind = template.kind ?? 'input';
  let answerType = template.answerType ?? 'number';
  let answer = '';
  let compare: GeneratedCompareData | undefined;
  let choices: ExerciseChoiceOption[] | undefined;

  if (kind === 'compare') {
    if (!template.compare) {
      throw new Error(`«${template.label}» համեմատման տվյալները բացակայում են`);
    }
    const left = evaluateTemplateExpression(template.compare.leftValue, variables);
    const right = evaluateTemplateExpression(template.compare.rightValue, variables);
    const correctOperator: '<' | '=' | '>' = left < right ? '<' : left > right ? '>' : '=';
    compare = {
      leftLabel: renderTemplate(template.compare.leftLabel, variables),
      rightLabel: renderTemplate(template.compare.rightLabel, variables),
      correctOperator,
    };
    answer = correctOperator;
    answerType = 'text';
  } else if (kind === 'choice') {
    if (!template.choices || template.choices.length < 2) {
      throw new Error(`«${template.label}» ընտրության տարբերակները բացակայում են`);
    }
    choices = shuffle(
      template.choices.map((option) => ({
        id: option.id,
        text: renderTemplate(option.text, variables),
        correct: option.correct,
        feedback: option.feedback ? renderTemplate(option.feedback, variables) : undefined,
      })),
    );
    const correctOption = choices.find((option) => option.correct);
    if (!correctOption) {
      throw new Error(`«${template.label}» ճիշտ տարբերակը չի գտնվել`);
    }
    answer = correctOption.text;
    answerType = 'text';
  } else {
    const rawAnswer = template.answer ?? '';
    if (answerType === 'number') {
      const value = evaluateTemplateExpression(rawAnswer, variables);
      if (!Number.isInteger(value)) {
        throw new Error(`«${template.label}» պատասխանը ամբողջ թիվ չէ`);
      }
      answer = String(value);
    } else {
      answer = renderTemplate(rawAnswer, variables).trim();
      if (answer.length === 0) {
        throw new Error(`«${template.label}» պատասխանը դատարկ է`);
      }
    }
  }

  return {
    id: `${lesson.id}-${template.id}-${Date.now().toString(36)}-${Math.random()
      .toString(36)
      .slice(2, 7)}`,
    templateId: template.id,
    templateLabel: template.label,
    mascot: template.mascot,
    kind,
    prompt: renderTemplate(template.prompt, variables),
    equation: template.equation ? renderTemplate(template.equation, variables) : undefined,
    diagram: template.diagram ? resolveTemplateDiagram(template.diagram, variables) : undefined,
    compare,
    choices,
    answer,
    answerType,
    unit: template.unit ? renderTemplate(template.unit, variables) : undefined,
    hints: [
      renderTemplate(template.hints[0], variables),
      renderTemplate(template.hints[1], variables),
    ],
    solutionSteps: template.solutionSteps.map((step) => renderTemplate(step, variables)),
  };
}

export function generateRandomExercise(lesson: LessonData): GeneratedExercise {
  const template = pickValue(lesson.generator.templates);
  return generateExercise(lesson, template.id);
}

export function normalizeAnswer(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/\u00a0/g, ' ')
    .replace(/−/g, '-')
    .replace(/\s+/g, '')
    .replace(/,/g, '.')
    .replace(/[.;:!?…]/g, '');
}

export function isAnswerCorrect(exercise: GeneratedExercise, raw: string): boolean {
  if (exercise.kind === 'compare') {
    return raw.trim() === exercise.compare?.correctOperator;
  }
  if (exercise.kind === 'choice') {
    return Boolean(exercise.choices?.some((choice) => choice.id === raw && choice.correct));
  }
  const normalized = normalizeAnswer(raw);
  if (normalized.length === 0) {
    return false;
  }
  if (exercise.answerType === 'number') {
    const userValue = Number(normalized);
    const expectedValue = Number(exercise.answer);
    if (!Number.isFinite(userValue) || !Number.isFinite(expectedValue)) {
      return false;
    }
    return Math.abs(userValue - expectedValue) < 1e-9;
  }
  return normalized === normalizeAnswer(exercise.answer);
}

export function computeStars(
  attempts: number,
  hintsUsed: number,
  solutionShown: boolean,
): number {
  if (attempts <= 0) {
    return 0;
  }
  if (solutionShown) {
    return 1;
  }
  if (attempts === 1 && hintsUsed === 0) {
    return 3;
  }
  if (attempts <= 2 && hintsUsed <= 1) {
    return 2;
  }
  return 1;
}

export function registerAttempt(progress: LessonProgress): LessonProgress {
  return {
    ...progress,
    attempts: progress.attempts + 1,
  };
}

export function registerSolved(progress: LessonProgress, stars: number): LessonProgress {
  const safeStars = Math.max(0, Math.min(3, Math.round(stars)));
  return {
    ...progress,
    solved: progress.solved + 1,
    correct: progress.correct + 1,
    stars: Math.min(LESSON_STAR_CAP, progress.stars + safeStars),
  };
}

export function updateBestTestScore(
  progress: LessonProgress,
  scorePercent: number,
): LessonProgress {
  const safeScore = Math.max(0, Math.min(100, Math.round(scorePercent)));
  return {
    ...progress,
    bestTestScore: Math.max(progress.bestTestScore, safeScore),
  };
}
