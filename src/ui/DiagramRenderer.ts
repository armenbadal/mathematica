import type {
  ArithmeticGridDiagram,
  DiagramConfig,
  DiagramTone,
  SegmentDiagram,
} from '../types/schema';
import { el } from './dom';
import { renderMathGrid } from './MathGrid';

const toneOrder: DiagramTone[] = ['a', 'b', 'c'];

function formatValue(value: number, unit?: string): string {
  return unit ? `${value} ${unit}` : String(value);
}

function renderInlineSvg(
  diagram: Extract<DiagramConfig, { type: 'inline-svg' }>,
): HTMLElement {
  const figure = el('figure', 'diagram-wrap');
  if (diagram.ariaLabel) {
    figure.setAttribute('aria-label', diagram.ariaLabel);
  }
  figure.innerHTML = diagram.svg;
  if (diagram.caption) {
    figure.append(el('figcaption', 'diagram-caption', diagram.caption));
  }
  return figure;
}

function renderSegmentModel(diagram: SegmentDiagram): HTMLElement {
  const figure = el('figure', 'diagram-wrap structured-diagram');
  const model = el('div', 'segment-model');
  model.append(el('span', 'diagram-label', diagram.label));

  const totalWidth = diagram.values.reduce((sum, value) => sum + value.value, 0);
  const highlights = new Set(diagram.highlights ?? []);
  const bar = el('div', 'segment-bar');
  bar.setAttribute('role', 'img');
  bar.setAttribute(
    'aria-label',
    diagram.values.map((value) => `${value.label}: ${value.value}`).join(', '),
  );

  diagram.values.forEach((value, index) => {
    const tone = value.tone ?? toneOrder[index % toneOrder.length] ?? 'a';
    const piece = el('div', `segment-piece tone-${tone}`);
    if (highlights.has(value.id)) {
      piece.classList.add('is-highlighted');
    }
    const percent =
      totalWidth > 0 ? (value.value / totalWidth) * 100 : 100 / diagram.values.length;
    const displayValue = value.hideValue ? '?' : formatValue(value.value, diagram.unit);
    piece.style.width = `${percent}%`;
    piece.title = `${value.label}՝ ${displayValue}`;
    if (value.hideValue) {
      piece.classList.add('is-unknown');
    }
    const valueNode = el('strong', 'segment-value', displayValue);
    const labelNode = el('span', 'segment-label', value.label);
    piece.append(valueNode, labelNode);
    bar.append(piece);
  });

  model.append(bar);

  if (diagram.showTotal) {
    const total = diagram.values.reduce((sum, value) => sum + value.value, 0);
    const totalDisplay = diagram.hideTotal ? '?' : formatValue(total, diagram.unit);
    const totalRow = el('div', 'segment-total');
    totalRow.append(
      el('span', 'segment-total-label', diagram.totalLabel ?? 'Ամբողջը'),
      el('strong', 'segment-total-value', totalDisplay),
    );
    model.append(totalRow);
  }

  if (diagram.highlightNote) {
    model.append(el('p', 'segment-highlight-note', diagram.highlightNote));
  }

  figure.append(model);
  if (diagram.caption) {
    figure.append(el('figcaption', 'diagram-caption', diagram.caption));
  }
  return figure;
}

function renderArithmeticGridDiagram(diagram: ArithmeticGridDiagram): HTMLElement {
  const figure = el('figure', 'diagram-wrap');
  const group = el('div', 'math-grid-diagram-group');
  diagram.grids.forEach((grid, index) => {
    const item = el('div', 'math-grid-diagram-item');
    const label = diagram.gridLabels?.[index];
    if (label) {
      item.append(el('span', 'math-grid-diagram-label', label));
    }
    item.append(
      renderMathGrid(grid, {
        ariaLabel: label
          ? `Վանդակավոր գրառում՝ ${label}`
          : `${diagram.ariaLabel ?? 'Վանդակավոր թվաբանական դիագրամ'} ${index + 1}`,
      }),
    );
    group.append(item);
  });
  figure.append(group);
  if (diagram.ariaLabel) {
    figure.setAttribute('aria-label', diagram.ariaLabel);
  }
  if (diagram.caption) {
    figure.append(el('figcaption', 'diagram-caption', diagram.caption));
  }
  return figure;
}

export function renderDiagram(diagram: DiagramConfig, container: HTMLElement): void {
  if (diagram.type === 'inline-svg') {
    container.replaceChildren(renderInlineSvg(diagram));
    return;
  }
  if (diagram.type === 'segment-model') {
    container.replaceChildren(renderSegmentModel(diagram));
    return;
  }
  container.replaceChildren(renderArithmeticGridDiagram(diagram));
}
