import type { GeometryExplorerLab } from '../../types/schema';
import { el } from '../dom';

type Shape =
  | 'open-broken-line'
  | 'equilateral'
  | 'isosceles'
  | 'scalene'
  | 'right-triangle'
  | 'obtuse-triangle'
  | 'quadrilateral'
  | 'hexagon'
  | 'circle';

type Point = { x: number; y: number };

const shapeOptions: Array<{ id: Shape; label: string }> = [
  { id: 'open-broken-line', label: 'Բաց բեկյալ' },
  { id: 'equilateral', label: 'Հավասարակողմ եռանկյուն' },
  { id: 'isosceles', label: 'Հավասարասրուն եռանկյուն' },
  { id: 'scalene', label: 'Տարակողմ եռանկյուն' },
  { id: 'right-triangle', label: 'Ուղղանկյուն եռանկյուն' },
  { id: 'obtuse-triangle', label: 'Բութանկյուն եռանկյուն' },
  { id: 'quadrilateral', label: 'Քառանկյուն' },
  { id: 'hexagon', label: 'Վեցանկյուն' },
  { id: 'circle', label: 'Շրջանագիծ' },
];

const svgNamespace = 'http://www.w3.org/2000/svg';

function svgElement(
  tagName: string,
  attributes: Record<string, string>,
): SVGElement {
  const element = document.createElementNS(svgNamespace, tagName);
  for (const [name, value] of Object.entries(attributes)) {
    element.setAttribute(name, value);
  }
  return element;
}

export function renderGeometryExplorer(lab: GeometryExplorerLab): HTMLElement {
  let shape: Shape = 'open-broken-line';
  const unit = lab.config.unit ?? 'սմ';
  const wrap = el('div', 'lab geometry-explorer');
  const choices = el('div', 'shape-toggle geometry-explorer-choices');
  choices.setAttribute('role', 'group');
  choices.setAttribute('aria-label', 'Ընտրիր պատկերը');

  const shapeButtons = shapeOptions.map(({ id, label }) => {
    const button = el('button', 'btn btn-outline', label);
    button.type = 'button';
    button.setAttribute('aria-pressed', 'false');
    button.addEventListener('click', () => {
      shape = id;
      render();
    });
    choices.append(button);
    return { id, button };
  });

  const stage = el('div', 'geometry-explorer-stage');
  const summary = el('p', 'geometry-explorer-summary');
  summary.setAttribute('aria-live', 'polite');
  const svg = svgElement('svg', {
    viewBox: '0 0 400 260',
    class: 'geometry-explorer-svg',
    role: 'img',
  });
  stage.append(svg);

  wrap.append(choices, stage, summary);

  function drawPolygon(points: Point[], closed: boolean): void {
    const pointList = points.map(({ x, y }) => `${x},${y}`).join(' ');
    svg.append(
      svgElement(closed ? 'polygon' : 'polyline', {
        points: pointList,
        class: closed ? 'geometry-explorer-polygon' : 'geometry-explorer-line',
      }),
    );
    points.forEach(({ x, y }, index) => {
      svg.append(
        svgElement('circle', {
          cx: String(x),
          cy: String(y),
          r: '5',
          class: 'geometry-explorer-vertex',
        }),
        svgElement('text', {
          x: String(x + 9),
          y: String(y - 9),
          class: 'geometry-explorer-label',
        }),
      );
      const label = svg.lastElementChild;
      if (label) {
        label.textContent = String.fromCharCode(65 + index);
      }
    });
  }

  function render(): void {
    shapeButtons.forEach(({ id, button }) => {
      const selected = id === shape;
      button.classList.toggle('is-active', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
    svg.replaceChildren();

    switch (shape) {
      case 'open-broken-line':
        drawPolygon(
          [
            { x: 45, y: 205 },
            { x: 115, y: 65 },
            { x: 195, y: 175 },
            { x: 280, y: 75 },
            { x: 355, y: 205 },
          ],
          false,
        );
        summary.textContent = 'Բաց բեկյալ՝ 4 կողմ և 5 գագաթ։ Ծայրերը չեն միանում։';
        break;
      case 'equilateral':
        drawPolygon(
          [
            { x: 200, y: 45 },
            { x: 85, y: 215 },
            { x: 315, y: 215 },
          ],
          true,
        );
        summary.textContent = 'Հավասարակողմ եռանկյուն՝ 3 հավասար կողմ և 3 գագաթ։';
        break;
      case 'isosceles':
        drawPolygon(
          [
            { x: 200, y: 45 },
            { x: 115, y: 215 },
            { x: 285, y: 215 },
          ],
          true,
        );
        summary.textContent = 'Հավասարասրուն եռանկյուն՝ 2 հավասար կողմ և 3 գագաթ։';
        break;
      case 'scalene':
        drawPolygon(
          [
            { x: 80, y: 205 },
            { x: 310, y: 185 },
            { x: 185, y: 45 },
          ],
          true,
        );
        summary.textContent = 'Տարակողմ եռանկյուն՝ 3 տարբեր կողմ և 3 գագաթ։';
        break;
      case 'right-triangle':
        drawPolygon(
          [
            { x: 90, y: 215 },
            { x: 90, y: 55 },
            { x: 320, y: 215 },
          ],
          true,
        );
        svg.append(
          svgElement('path', {
            d: 'M 90 195 L 110 195 L 110 215',
            class: 'geometry-explorer-angle',
          }),
        );
        summary.textContent = 'Ուղղանկյուն եռանկյուն՝ ունի մեկ 90° անկյուն։';
        break;
      case 'obtuse-triangle':
        drawPolygon(
          [
            { x: 70, y: 125 },
            { x: 330, y: 125 },
            { x: 155, y: 220 },
          ],
          true,
        );
        summary.textContent = 'Բութանկյուն եռանկյուն՝ ունի մեկ 90°-ից մեծ անկյուն։';
        break;
      case 'quadrilateral':
        drawPolygon(
          [
            { x: 85, y: 65 },
            { x: 315, y: 65 },
            { x: 315, y: 205 },
            { x: 85, y: 205 },
          ],
          true,
        );
        summary.textContent = 'Քառանկյուն՝ 4 կողմ և 4 գագաթ։';
        break;
      case 'hexagon': {
        const points = Array.from({ length: 6 }, (_, index) => {
          const angle = (Math.PI * index) / 3 - Math.PI / 2;
          return {
            x: 200 + 105 * Math.cos(angle),
            y: 130 + 95 * Math.sin(angle),
          };
        });
        drawPolygon(points, true);
        summary.textContent = 'Վեցանկյուն՝ 6 կողմ և 6 գագաթ։';
        break;
      }
      case 'circle': {
        const centerX = 200;
        const centerY = 130;
        const visualRadius = 95;
        const radiusValue = 5;
        const diameterValue = radiusValue * 2;
        const radiusEndX = centerX + visualRadius / Math.sqrt(2);
        const radiusEndY = centerY - visualRadius / Math.sqrt(2);
        const diameterLabel = svgElement('text', {
          x: String(centerX),
          y: String(centerY - 10),
          class: 'geometry-explorer-label',
          'text-anchor': 'middle',
        });
        diameterLabel.textContent = `d = ${diameterValue} ${unit}`;
        const radiusLabel = svgElement('text', {
          x: String(centerX + visualRadius * 0.43),
          y: String(centerY - visualRadius * 0.48),
          class: 'geometry-explorer-label',
          'text-anchor': 'middle',
        });
        radiusLabel.textContent = `r = ${radiusValue} ${unit}`;
        const centerLabel = svgElement('text', {
          x: String(centerX + 8),
          y: String(centerY + 20),
          class: 'geometry-explorer-label',
        });
        centerLabel.textContent = 'O';
        svg.append(
          svgElement('circle', {
            cx: String(centerX),
            cy: String(centerY),
            r: String(visualRadius),
            class: 'geometry-explorer-circle',
          }),
          svgElement('line', {
            x1: String(centerX - visualRadius),
            y1: String(centerY),
            x2: String(centerX + visualRadius),
            y2: String(centerY),
            class: 'geometry-explorer-diameter',
          }),
          svgElement('line', {
            x1: String(centerX),
            y1: String(centerY),
            x2: String(radiusEndX),
            y2: String(radiusEndY),
            class: 'geometry-explorer-radius',
          }),
          diameterLabel,
          radiusLabel,
          svgElement('circle', {
            cx: String(centerX),
            cy: String(centerY),
            r: '5',
            class: 'geometry-explorer-vertex',
          }),
          centerLabel,
        );
        summary.textContent = `Կենտրոնը՝ O։ Շառավիղը՝ ${radiusValue} ${unit}, տրամագիծը՝ ${diameterValue} ${unit}։`;
        break;
      }
    }

    const selectedLabel = shapeOptions.find((option) => option.id === shape)?.label ?? '';
    svg.setAttribute('aria-label', `${selectedLabel}. ${summary.textContent}`);
  }

  render();
  return wrap;
}
