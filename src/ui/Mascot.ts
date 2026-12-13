import mathosBook from '../assets/mathos/mathos-book.png';
import mathosLightbulb from '../assets/mathos/mathos-lightbulb.png';
import mathosRuler from '../assets/mathos/mathos-ruler.png';
import mathosChecklist from '../assets/mathos/mathos-checklist.png';
import mathosPencilThinking from '../assets/mathos/mathos-pencil-thinking.png';
import mathosGeometry from '../assets/mathos/mathos-geometry.png';
import tatosBalance from '../assets/thathos/thathos-balance.png';
import tatosFractions from '../assets/thathos/thathos-fractions.png';
import tatosGeometry from '../assets/thathos/thathos-geometry.png';
import tatosMeasurements from '../assets/thathos/thathos-measurements.png';
import tatosNumbers from '../assets/thathos/thathos-numbers.png';
import tatosOperations from '../assets/thathos/thathos-operations.png';
import type { MascotConfig, MascotPose } from '../types/schema';
import { el } from './dom';

const mathosImages: Partial<Record<MascotPose, string>> = {
  book: mathosBook,
  lightbulb: mathosLightbulb,
  ruler: mathosRuler,
  checklist: mathosChecklist,
  'pencil-thinking': mathosPencilThinking,
  geometry: mathosGeometry,
};

const tatosImages: Partial<Record<MascotPose, string>> = {
  balance: tatosBalance,
  fractions: tatosFractions,
  geometry: tatosGeometry,
  measurements: tatosMeasurements,
  numbers: tatosNumbers,
  operations: tatosOperations,
};

export function renderMascot(config: MascotConfig): HTMLElement {
  const size = config.size ?? 'medium';
  const card = el('aside', `mascot mascot-${size}`);

  const images = config.character === 'mathos' ? mathosImages : tatosImages;
  const image = document.createElement('img');
  image.className = 'mascot-image';
  image.src = images[config.pose] ?? '';
  image.alt = config.character === 'mathos' ? 'Մաթոս' : 'Թաթոս';
  image.loading = 'eager';
  card.append(image);
  return card;
}
