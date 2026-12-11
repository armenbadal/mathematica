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
  }
}
