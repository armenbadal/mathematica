import type { LabConfig } from '../../types/schema';
import { renderAreaGrid } from './areaGrid';
import { renderEqualizer } from './equalizer';
import { renderErrorSpotter } from './errorSpotter';
import { renderFractionBuilder } from './fractionBuilder';
import { renderNumberLine } from './numberLine';
import { renderOrderOfOperations } from './orderOfOperations';
import { renderPathBuilder } from './pathBuilder';
import { renderPlaceValue } from './placeValue';
import { renderUnitConverter } from './unitConverter';
import { renderFractionEquivalence } from './fractionEquivalence';
import { renderMixedNumber } from './mixedNumber';
import { renderAngleBuilder } from './angleBuilder';
import { renderGeometryBuilder } from './geometryBuilder';
import { renderCircleBuilder } from './circleBuilder';
import { renderGeometryExplorer } from './geometryExplorer';
import { renderDataGraph } from './dataGraph';
import { renderClockTime } from './clockTime';
import { renderFractionOperations } from './fractionOperations';
import { renderArithmeticGrid } from './arithmeticGrid';

export type LabRenderer = (lab: LabConfig) => HTMLElement;

export function renderLabInto(lab: LabConfig, container: HTMLElement): void {
  switch (lab.type) {
    case 'equalizer':
      container.replaceChildren(renderEqualizer(lab));
      return;
    case 'path-builder':
      container.replaceChildren(renderPathBuilder(lab));
      return;
    case 'place-value':
      container.replaceChildren(renderPlaceValue(lab));
      return;
    case 'number-line':
      container.replaceChildren(renderNumberLine(lab));
      return;
    case 'fraction-builder':
      container.replaceChildren(renderFractionBuilder(lab));
      return;
    case 'area-grid':
      container.replaceChildren(renderAreaGrid(lab));
      return;
    case 'order-of-operations':
      container.replaceChildren(renderOrderOfOperations(lab));
      return;
    case 'unit-converter':
      container.replaceChildren(renderUnitConverter(lab));
      return;
    case 'error-spotter':
      container.replaceChildren(renderErrorSpotter(lab));
      return;
    case 'fraction-equivalence':
      container.replaceChildren(renderFractionEquivalence(lab));
      return;
    case 'mixed-number':
      container.replaceChildren(renderMixedNumber(lab));
      return;
    case 'angle-builder':
      container.replaceChildren(renderAngleBuilder(lab));
      return;
    case 'geometry-builder':
      container.replaceChildren(renderGeometryBuilder(lab));
      return;
    case 'circle-builder':
      container.replaceChildren(renderCircleBuilder(lab));
      return;
    case 'geometry-explorer':
      container.replaceChildren(renderGeometryExplorer(lab));
      return;
    case 'data-graph':
      container.replaceChildren(renderDataGraph(lab));
      return;
    case 'clock-time':
      container.replaceChildren(renderClockTime(lab));
      return;
    case 'fraction-operations':
      container.replaceChildren(renderFractionOperations(lab));
      return;
    case 'arithmetic-grid':
      container.replaceChildren(renderArithmeticGrid(lab));
      return;
  }
}
