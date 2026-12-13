import mathosBook from '../assets/mathos/mathos-book.png';
import mathosLightbulb from '../assets/mathos/mathos-lightbulb.png';
import mathosRuler from '../assets/mathos/mathos-ruler.png';
import mathosChecklist from '../assets/mathos/mathos-checklist.png';
import mathosPencilThinking from '../assets/mathos/mathos-pencil-thinking.png';
import mathosGeometry from '../assets/mathos/mathos-geometry.png';
import type { MascotConfig, MascotPose } from '../types/schema';
import { el } from './dom';

const mathosImages: Record<MascotPose, string> = {
  book: mathosBook,
  lightbulb: mathosLightbulb,
  ruler: mathosRuler,
  checklist: mathosChecklist,
  'pencil-thinking': mathosPencilThinking,
  geometry: mathosGeometry,
};

export function renderMascot(config: MascotConfig): HTMLElement {
  const size = config.size ?? 'medium';
  const card = el('aside', `mascot mascot-${size}`);

  if (config.character === 'mathos') {
    const image = document.createElement('img');
    image.className = 'mascot-image';
    image.src = mathosImages[config.pose];
    image.alt = 'Մաթոս';
    image.loading = 'eager';
    card.append(image);
  } else {
    card.append(el('span', 'mascot-placeholder', 'Թաթոս'));
  }
  return card;
}
