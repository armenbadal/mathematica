import type { LabConfig } from '../../types/schema';
import type { LabRenderOptions } from './missionController';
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

export type LabRenderer = (lab: LabConfig, options?: LabRenderOptions) => HTMLElement;

export function renderLabInto(
  lab: LabConfig,
  container: HTMLElement,
  options?: LabRenderOptions,
): void {
  switch (lab.type) {
    case 'equalizer':
      container.replaceChildren(renderEqualizer(lab, options));
      return;
    case 'path-builder':
      container.replaceChildren(renderPathBuilder(lab, options));
      return;
    case 'place-value':
      container.replaceChildren(renderPlaceValue(lab, options));
      return;
    case 'number-line':
      container.replaceChildren(renderNumberLine(lab, options));
      return;
    case 'fraction-builder':
      container.replaceChildren(renderFractionBuilder(lab, options));
      return;
    case 'area-grid':
      container.replaceChildren(renderAreaGrid(lab, options));
      return;
    case 'order-of-operations':
      container.replaceChildren(renderOrderOfOperations(lab, options));
      return;
    case 'unit-converter':
      container.replaceChildren(renderUnitConverter(lab, options));
      return;
    case 'error-spotter':
      container.replaceChildren(renderErrorSpotter(lab, options));
      return;
    case 'fraction-equivalence':
      container.replaceChildren(renderFractionEquivalence(lab, options));
      return;
    case 'mixed-number':
      container.replaceChildren(renderMixedNumber(lab, options));
      return;
    case 'angle-builder':
      container.replaceChildren(renderAngleBuilder(lab, options));
      return;
    case 'geometry-builder':
      container.replaceChildren(renderGeometryBuilder(lab, options));
      return;
    case 'circle-builder':
      container.replaceChildren(renderCircleBuilder(lab, options));
      return;
    case 'geometry-explorer':
      container.replaceChildren(renderGeometryExplorer(lab, options));
      return;
    case 'data-graph':
      container.replaceChildren(renderDataGraph(lab, options));
      return;
    case 'clock-time':
      container.replaceChildren(renderClockTime(lab, options));
      return;
    case 'fraction-operations':
      container.replaceChildren(renderFractionOperations(lab, options));
      return;
    case 'arithmetic-grid':
      container.replaceChildren(renderArithmeticGrid(lab));
      return;
  }
}
