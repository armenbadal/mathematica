import type { LabMission } from '../../types/schema';
import { el, svgIcon } from '../dom';
import { setMathText } from '../math';
import { renderMascot } from '../Mascot';
import { matchesRule, type LabSnapshot } from './missionRules';

export interface LabRenderOptions {
  embedded?: boolean;
}

export interface MissionController {
  element: HTMLElement | null;
  evaluate: (snapshot: LabSnapshot) => void;
}

export function createMissionController(
  missions?: LabMission[],
  options: LabRenderOptions = {},
): MissionController {
  if (!missions || missions.length === 0) {
    return { element: null, evaluate: () => {} };
  }

  const embedded = options.embedded === true;
  let currentIndex = 0;
  let lastSnapshot: LabSnapshot | null = null;
  const completedIds = new Set<string>();

  const card = el('div', embedded ? 'lab-missions is-embedded' : 'lab-missions');
  const top = el('div', 'lab-missions-top');
  const titleBadge = el('span', 'lab-missions-badge');
  const dots = el('div', 'lab-missions-dots');
  const countLabel = el('span', 'lab-missions-count');
  top.append(titleBadge, dots, countLabel);

  const promptEl = el('p', 'lab-mission-prompt');
  const promptRow = el('div', 'lab-mission-prompt-row');
  promptRow.append(promptEl);
  const statusRow = el('div', 'lab-mission-status');
  const hintBox = el('p', 'lab-mission-hint');
  hintBox.hidden = true;

  const nav = el('div', 'lab-mission-nav');
  const hintBtn = el('button', 'btn btn-hint lab-mission-hint-btn');
  hintBtn.type = 'button';
  hintBtn.append(svgIcon('hint', 'button-icon'), el('span', undefined, 'Հուշում'));
  const prevBtn = el('button', 'btn btn-ghost', 'Նախորդ');
  prevBtn.type = 'button';
  const nextBtn = el('button', 'btn btn-outline', 'Հաջորդ');
  nextBtn.type = 'button';
  nav.append(hintBtn, prevBtn, nextBtn);

  card.append(top, promptRow, statusRow, hintBox, nav);

  const renderMissionUI = (): void => {
    const mission = missions[currentIndex];
    if (!mission) {
      return;
    }

    const isDone =
      lastSnapshot !== null && mission.checks.every((rule) => matchesRule(rule, lastSnapshot!));
    if (isDone) {
      completedIds.add(mission.id);
    }
    const alreadyCompleted = completedIds.has(mission.id);

    card.classList.toggle('is-complete', isDone);
    titleBadge.textContent = embedded
      ? `Քայլ ${currentIndex + 1} / ${missions.length}`
      : `Առաջադրանք ${currentIndex + 1} / ${missions.length}`;
    countLabel.textContent = embedded
      ? `Բացահայտված՝ ${completedIds.size} / ${missions.length}`
      : `Կատարված՝ ${completedIds.size} / ${missions.length}`;
    setMathText(promptEl, mission.prompt);
    promptRow.replaceChildren(promptEl);
    if (mission.mascot) {
      promptRow.append(renderMascot(mission.mascot));
    }

    if (mission.hint) {
      hintBtn.hidden = false;
      hintBox.textContent = mission.hint;
    } else {
      hintBtn.hidden = true;
      hintBox.hidden = true;
    }

    statusRow.replaceChildren();
    if (isDone) {
      statusRow.className = 'lab-mission-status is-done';
      statusRow.append(
        svgIcon('check', 'button-icon'),
        el('span', undefined, embedded ? 'Հիանալի է՝ փորձը հաջողվեց։' : 'Հրաշալի է՝ կատարվեց։'),
      );
    } else if (alreadyCompleted) {
      statusRow.className = 'lab-mission-status is-past';
      statusRow.append(
        svgIcon('check', 'button-icon'),
        el(
          'span',
          undefined,
          embedded
            ? 'Այս քայլն արդեն փորձել ես (կարող ես կրկնել)։'
            : 'Արդեն կատարել ես (կարող ես փորձել նորից)։',
        ),
      );
    } else {
      statusRow.className = 'lab-mission-status is-pending';
      statusRow.append(
        el(
          'span',
          undefined,
          embedded
            ? 'Փորձի՛ր և դիտարկիր՝ ինչ է փոխվում։'
            : 'Փորձիր ստանալ պահանջվող արդյունքը։',
        ),
      );
    }

    dots.replaceChildren();
    missions.forEach((item, idx) => {
      const dot = el(
        'button',
        `lab-mission-dot${idx === currentIndex ? ' is-current' : ''}${completedIds.has(item.id) ? ' is-done' : ''}`,
        String(idx + 1),
      );
      dot.type = 'button';
      dot.setAttribute('aria-label', embedded ? `Քայլ ${idx + 1}` : `Առաջադրանք ${idx + 1}`);
      dot.addEventListener('click', () => {
        currentIndex = idx;
        hintBox.hidden = true;
        renderMissionUI();
      });
      dots.append(dot);
    });

    prevBtn.disabled = currentIndex === 0;
    nextBtn.disabled = currentIndex >= missions.length - 1;
  };

  hintBtn.addEventListener('click', () => {
    hintBox.hidden = !hintBox.hidden;
  });
  prevBtn.addEventListener('click', () => {
    if (currentIndex > 0) {
      currentIndex -= 1;
      hintBox.hidden = true;
      renderMissionUI();
    }
  });
  nextBtn.addEventListener('click', () => {
    if (currentIndex < missions.length - 1) {
      currentIndex += 1;
      hintBox.hidden = true;
      renderMissionUI();
    }
  });

  renderMissionUI();

  return {
    element: card,
    evaluate: (snapshot) => {
      lastSnapshot = snapshot;
      renderMissionUI();
    },
  };
}
