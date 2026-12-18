import type { LabConfig } from '../types/schema';
import { renderLabInto, type LabRenderer } from './labs/registry';

export type { LabRenderer };

export function renderLab(
  lab: LabConfig,
  container: HTMLElement,
  options?: Parameters<LabRenderer>[1],
): void {
  renderLabInto(lab, container, options);
}
