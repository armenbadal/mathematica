import type { LabMissionRule } from '../../types/schema';

export interface LabSnapshot {
  values: number[];
  composed?: number;
  fraction?: { numerator: number; denominator: number };
  rect?: { width: number; height: number };
  result?: number;
  hasParentheses?: boolean;
  operators?: string[];
  converted?: number;
  scaleStep?: number;
  mode?: 'whole-known' | 'part-known' | 'construct' | 'measure';
  fromUnit?: string;
  toUnit?: string;
  selectedStepId?: string | null;
  scenarioIndex?: number;
}

const EPSILON = 1e-9;

export function matchesRule(rule: LabMissionRule, snapshot: LabSnapshot): boolean {
  const { values } = snapshot;
  switch (rule.type) {
    case 'totalEquals':
      return values.reduce((sum, item) => sum + item, 0) === rule.target;
    case 'allEqual':
      return values.length > 0 && values.every((item) => item === values[0]);
    case 'diffEquals':
      return values.length > 0 && Math.max(...values) - Math.min(...values) === rule.target;
    case 'valueEquals':
      return values[rule.index] === rule.target;
    case 'valueAtLeast':
      return (values[rule.index] ?? -Infinity) >= rule.target;
    case 'valueAtMost':
      return (values[rule.index] ?? Infinity) <= rule.target;
    case 'strictlyIncreasing':
      for (let i = 1; i < values.length; i += 1) {
        if ((values[i] ?? 0) <= (values[i - 1] ?? 0)) {
          return false;
        }
      }
      return values.length > 1;
    case 'uniqueExtreme': {
      const targetValue = values[rule.index];
      if (targetValue === undefined) {
        return false;
      }
      return values.every((value, idx) =>
        idx === rule.index
          ? true
          : rule.which === 'max'
            ? value < targetValue
            : value > targetValue,
      );
    }
    case 'composedEquals':
      return snapshot.composed === rule.target;
    case 'fractionEquals':
      return (
        snapshot.fraction !== undefined &&
        snapshot.fraction.numerator * rule.denominator ===
          rule.numerator * snapshot.fraction.denominator
      );
    case 'rectMeasures': {
      if (!snapshot.rect) {
        return false;
      }
      const area = snapshot.rect.width * snapshot.rect.height;
      const perimeter = 2 * (snapshot.rect.width + snapshot.rect.height);
      return (
        (rule.area === undefined || area === rule.area) &&
        (rule.perimeter === undefined || perimeter === rule.perimeter)
      );
    }
    case 'resultEquals':
      return snapshot.result !== undefined && Math.abs(snapshot.result - rule.target) < EPSILON;
    case 'hasParentheses':
      return Boolean(snapshot.hasParentheses) === rule.value;
    case 'operatorAt':
      return snapshot.operators?.[rule.index] === rule.operator;
    case 'convertedEquals':
      return (
        snapshot.converted !== undefined && Math.abs(snapshot.converted - rule.target) < EPSILON
      );
    case 'scaleStepEquals':
      return (
        snapshot.scaleStep !== undefined && Math.abs(snapshot.scaleStep - rule.target) < EPSILON
      );
    case 'modeEquals':
      return snapshot.mode === rule.mode;
    case 'unitSelected':
      return rule.role === 'from'
        ? snapshot.fromUnit === rule.unit
        : snapshot.toUnit === rule.unit;
    case 'errorStepEquals':
      return snapshot.selectedStepId === rule.stepId;
    case 'scenarioSelected':
      return snapshot.scenarioIndex === rule.index;
  }
}
