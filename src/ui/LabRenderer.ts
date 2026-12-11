import type { LabConfig } from '../types/schema';
import { renderLabInto } from './labs/registry';

export function renderLab(lab: LabConfig, container: HTMLElement): void {
  renderLabInto(lab, container);
}
