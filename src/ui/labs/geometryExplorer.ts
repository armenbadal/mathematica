import type { GeometryExplorerLab } from '../../types/schema';
import { el } from '../dom';
import { createMissionController, type LabRenderOptions } from './missionController';

type Shape =
  | 'open-broken-line'
  | 'equilateral'
  | 'isosceles'
  | 'scalene'
  | 'right-triangle'
  | 'obtuse-triangle'
  | 'quadrilateral'
  | 'hexagon'
  | 'circle'
  | 'parallel-lines'
  | 'perpendicular-lines'
  | 'intersecting-lines'
  | 'circle-arc';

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
  { id: 'parallel-lines', label: 'Զուգահեռ ուղիղներ' },
  { id: 'perpendicular-lines', label: 'Ուղղահայաց ուղիղներ' },
  { id: 'intersecting-lines', label: 'Հատվող ուղիղներ' },
  { id: 'circle-arc', label: 'Շրջանագիծ և աղեղ' },
];

const svgNamespace = 'http://www.w3.org/2000/svg';

function svgElement(tagName: string, attributes: Record<string, string>): SVGElement {
  const element = document.createElementNS(svgNamespace, tagName);
  for (const [name, value] of Object.entries(attributes)) {
    element.setAttribute(name, value);
  }
  return element;
}

export function renderGeometryExplorer(
  lab: GeometryExplorerLab,
  renderOptions?: LabRenderOptions,
): HTMLElement {
  const requestedShapes = lab.config.shapes;
  const visibleOptions =
    requestedShapes && requestedShapes.length > 0
      ? shapeOptions.filter((option) => requestedShapes.includes(option.id))
      : shapeOptions;
  const options = visibleOptions.length > 0 ? visibleOptions : shapeOptions;
  const initialShape = options[0]?.id ?? 'open-broken-line';
  let shape: Shape = initialShape;
  let selectedArc: 0 | 1 | null = null;
  const unit = lab.config.unit ?? 'սմ';
  const wrap = el('div', 'lab geometry-explorer');
  const missionCtrl = createMissionController(lab.missions, renderOptions);
  if (missionCtrl.element) wrap.append(missionCtrl.element);

  const choices = el('div', 'shape-toggle geometry-explorer-choices');
  choices.setAttribute('role', 'group');
  choices.setAttribute('aria-label', 'Ընտրիր պատկերը');

  const shapeButtons = options.map(({ id, label }) => {
    const button = el('button', 'btn btn-outline', label);
    button.type = 'button';
    button.setAttribute('aria-pressed', 'false');
    button.addEventListener('click', () => {
      shape = id;
      selectedArc = null;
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

  const actions = el('div', 'lab-actions');
  const reset = el('button', 'btn btn-ghost', 'Վերականգնել սկզբնական վիճակը');
  reset.type = 'button';
  actions.append(reset);

  wrap.append(choices, stage, summary, actions);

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
      case 'parallel-lines': {
        svg.append(
          svgElement('line', {
            x1: '65',
            y1: '95',
            x2: '335',
            y2: '95',
            stroke: '#2f5fa8',
            'stroke-width': '4',
            'stroke-linecap': 'round',
          }),
          svgElement('line', {
            x1: '65',
            y1: '175',
            x2: '335',
            y2: '175',
            stroke: '#2f5fa8',
            'stroke-width': '4',
            'stroke-linecap': 'round',
          }),
          svgElement('line', {
            x1: '200',
            y1: '95',
            x2: '200',
            y2: '175',
            stroke: '#3f7a52',
            'stroke-width': '2.5',
            'stroke-dasharray': '6 4',
          }),
          svgElement('path', {
            d: 'M 200 111 L 216 111 L 216 95',
            fill: 'none',
            stroke: '#3f7a52',
            'stroke-width': '2',
          }),
          svgElement('path', {
            d: 'M 200 159 L 216 159 L 216 175',
            fill: 'none',
            stroke: '#3f7a52',
            'stroke-width': '2',
          }),
          (() => {
            const label = svgElement('text', {
              x: '222',
              y: '140',
              class: 'geometry-explorer-label',
            });
            label.textContent = 'd';
            return label;
          })(),
          (() => {
            const label = svgElement('text', {
              x: '200',
              y: '235',
              class: 'geometry-explorer-label',
              'text-anchor': 'middle',
            });
            label.textContent = 'Զուգահեռ ուղիղներ';
            return label;
          })(),
        );
        summary.textContent =
          'Զուգահեռ ուղիղները նույն հարթության վրա են և չեն հատվում․ նրանց միջև հեռավորությունը հաստատուն է։';
        break;
      }
      case 'perpendicular-lines': {
        svg.append(
          svgElement('line', {
            x1: '65',
            y1: '130',
            x2: '335',
            y2: '130',
            stroke: '#2f5fa8',
            'stroke-width': '4',
            'stroke-linecap': 'round',
          }),
          svgElement('line', {
            x1: '200',
            y1: '35',
            x2: '200',
            y2: '225',
            stroke: '#2f5fa8',
            'stroke-width': '4',
            'stroke-linecap': 'round',
          }),
          svgElement('path', {
            d: 'M 200 114 L 216 114 L 216 130',
            fill: 'none',
            stroke: '#b5432f',
            'stroke-width': '2.5',
          }),
          (() => {
            const label = svgElement('text', {
              x: '224',
              y: '120',
              class: 'geometry-explorer-label',
            });
            label.textContent = '90°';
            return label;
          })(),
          (() => {
            const label = svgElement('text', {
              x: '200',
              y: '248',
              class: 'geometry-explorer-label',
              'text-anchor': 'middle',
            });
            label.textContent = 'Ուղղահայաց ուղիղներ';
            return label;
          })(),
        );
        summary.textContent =
          'Ուղղահայաց ուղիղները հատվում են 90° անկյան տակ և կազմում չորս ուղիղ անկյուն։';
        break;
      }
      case 'intersecting-lines': {
        const cx = 200;
        const cy = 130;
        const r = 30;
        const a1 = (-24.6 * Math.PI) / 180;
        const a2 = (24.6 * Math.PI) / 180;
        svg.append(
          svgElement('line', {
            x1: '80',
            y1: '185',
            x2: '320',
            y2: '75',
            stroke: '#2f5fa8',
            'stroke-width': '4',
            'stroke-linecap': 'round',
          }),
          svgElement('line', {
            x1: '80',
            y1: '75',
            x2: '320',
            y2: '185',
            stroke: '#2f5fa8',
            'stroke-width': '4',
            'stroke-linecap': 'round',
          }),
          svgElement('path', {
            d: `M ${cx + r * Math.cos(a1)} ${cy + r * Math.sin(a1)} A ${r} ${r} 0 0 1 ${cx + r * Math.cos(a2)} ${cy + r * Math.sin(a2)}`,
            fill: 'none',
            stroke: '#c98a2e',
            'stroke-width': '3',
          }),
          svgElement('circle', {
            cx: String(cx),
            cy: String(cy),
            r: '4',
            fill: '#1e293b',
          }),
          (() => {
            const label = svgElement('text', {
              x: '200',
              y: '235',
              class: 'geometry-explorer-label',
              'text-anchor': 'middle',
            });
            label.textContent = 'Հատվող ուղիղներ՝ առանց ուղիղ անկյան';
            return label;
          })(),
        );
        summary.textContent =
          'Հատվող ուղիղները ունեն ընդհանուր կետ, բայց հատման անկյունը ուղիղ չէ, ուստի դրանք ուղղահայաց չեն։';
        break;
      }
      case 'circle-arc': {
        const cx = 200;
        const cy = 130;
        const radius = 92;
        const angleA = (210 * Math.PI) / 180;
        const angleB = (330 * Math.PI) / 180;
        const ax = cx + radius * Math.cos(angleA);
        const ay = cy - radius * Math.sin(angleA);
        const bx = cx + radius * Math.cos(angleB);
        const by = cy - radius * Math.sin(angleB);
        const minorPath = `M ${ax.toFixed(2)} ${ay.toFixed(2)} A ${radius} ${radius} 0 0 0 ${bx.toFixed(2)} ${by.toFixed(2)}`;
        const majorPath = `M ${ax.toFixed(2)} ${ay.toFixed(2)} A ${radius} ${radius} 0 1 1 ${bx.toFixed(2)} ${by.toFixed(2)}`;
        const minorSelected = selectedArc === 0;
        const majorSelected = selectedArc === 1;
        svg.append(
          svgElement('line', {
            x1: String(cx),
            y1: String(cy),
            x2: ax.toFixed(2),
            y2: ay.toFixed(2),
            class: 'geometry-explorer-radius',
          }),
          svgElement('line', {
            x1: String(cx),
            y1: String(cy),
            x2: bx.toFixed(2),
            y2: by.toFixed(2),
            class: 'geometry-explorer-radius',
          }),
          svgElement('path', {
            d: majorPath,
            fill: 'none',
            stroke: majorSelected ? '#c98a2e' : '#94a3b8',
            'stroke-width': majorSelected ? '6' : '3',
            'stroke-linecap': 'round',
          }),
          svgElement('path', {
            d: minorPath,
            fill: 'none',
            stroke: minorSelected ? '#c98a2e' : '#2f5fa8',
            'stroke-width': minorSelected ? '6' : '4',
            'stroke-linecap': 'round',
          }),
          svgElement('path', {
            d: minorPath,
            fill: 'none',
            stroke: 'transparent',
            'stroke-width': '18',
            class: 'geometry-explorer-arc-hit',
            'data-arc': 'minor',
          }),
          svgElement('path', {
            d: majorPath,
            fill: 'none',
            stroke: 'transparent',
            'stroke-width': '18',
            class: 'geometry-explorer-arc-hit',
            'data-arc': 'major',
          }),
          svgElement('circle', {
            cx: String(cx),
            cy: String(cy),
            r: '5',
            class: 'geometry-explorer-vertex',
          }),
          (() => {
            const label = svgElement('text', {
              x: String(cx + 8),
              y: String(cy + 20),
              class: 'geometry-explorer-label',
            });
            label.textContent = 'O';
            return label;
          })(),
          (() => {
            const label = svgElement('text', {
              x: (ax - 13).toFixed(2),
              y: (ay + 16).toFixed(2),
              class: 'geometry-explorer-label',
            });
            label.textContent = 'A';
            return label;
          })(),
          (() => {
            const label = svgElement('text', {
              x: (bx + 8).toFixed(2),
              y: (by + 16).toFixed(2),
              class: 'geometry-explorer-label',
            });
            label.textContent = 'B';
            return label;
          })(),
        );
        const hitPaths = svg.querySelectorAll('.geometry-explorer-arc-hit');
        hitPaths.forEach((node) => {
          const arcKind = node.getAttribute('data-arc');
          node.addEventListener('click', () => {
            selectedArc = arcKind === 'minor' ? 0 : 1;
            render();
          });
        });
        if (selectedArc === 0) {
          summary.textContent =
            'Ընտրված է փոքր աղեղ AB-ն՝ A և B կետերի միջև ավելի կարճ մասը։ O կենտրոնից տարված OA և OB շառավիղները միանում են աղեղի ծայրակետերին։';
        } else if (selectedArc === 1) {
          summary.textContent =
            'Ընտրված է մեծ աղեղ AB-ն՝ շրջանագծի մնացած մասը։ A և B կետերը աղեղի ծայրակետերն են, իսկ O-ն՝ շրջանագծի կենտրոնը։';
        } else {
          summary.textContent =
            'A և B կետերը շրջանագիծը բաժանում են երկու աղեղի։ Սեղմիր փոքր կամ մեծ աղեղի վրա՝ այն ընտրելու համար։';
        }
        break;
      }
    }

    const selectedLabel = shapeOptions.find((option) => option.id === shape)?.label ?? '';
    svg.setAttribute('aria-label', `${selectedLabel}. ${summary.textContent}`);
    const shapeIndex = shapeOptions.findIndex((option) => option.id === shape);
    missionCtrl.evaluate({
      values: [shapeIndex, shape === 'circle-arc' && selectedArc !== null ? selectedArc : -1],
    });
  }

  reset.addEventListener('click', () => {
    shape = initialShape;
    selectedArc = null;
    render();
  });

  render();
  return wrap;
}
