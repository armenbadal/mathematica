import {
  computeStars,
  generateExercise,
  generateRandomExercise,
  isAnswerCorrect,
  registerAttempt,
  registerSolved,
  updateBestTestScore,
} from '../engine/templateGenerator';
import {
  LESSON_STAR_CAP,
  type GeneratedExercise,
  type LessonData,
  type LessonProgress,
  type ModuleMeta,
  type TestQuestion,
  type TheoryCallout,
  type TheoryCheckIn,
  type TheoryInteractiveBlock,
  type WorkedExample,
} from '../types/schema';
import { renderDiagram } from './DiagramRenderer';
import { renderLab } from './LabRenderer';
import { renderMascot } from './Mascot';
import { renderMathGrid } from './MathGrid';
import { el, starIcon, svgIcon, type IconName } from './dom';

export interface LessonViewOptions {
  module: ModuleMeta;
  lesson: LessonData;
  gradeTitle: string;
  progress: LessonProgress;
  onBack: () => void;
  onProgressChange: (updater: (progress: LessonProgress) => LessonProgress) => void;
}

type TabId = 'theory' | 'generator' | 'test';

const tabDefinitions: Array<{ id: TabId; label: string; icon: IconName }> = [
  { id: 'theory', label: 'Տեսություն', icon: 'theory' },
  { id: 'generator', label: 'Վարժություններ', icon: 'generator' },
  { id: 'test', label: 'Թեստ', icon: 'test' },
];

const interactiveKindLabels: Record<TheoryInteractiveBlock['kind'], string> = {
  'interactive-model': 'Ինտերակտիվ մոդել',
  exploration: 'Ուսումնասիրություն',
  'guided-experiment': 'Ուղղորդված փորձ',
  prediction: 'Կանխատեսում',
};

const optionLetters = ['Ա', 'Բ', 'Գ', 'Դ', 'Ե', 'Զ'];

const calloutDefaultTitles: Record<TheoryCallout['kind'], string> = {
  story: 'Առօրյա օրինակ',
  pitfall: 'Զգույշ եղիր՝ մի՛ շփոթիր',
  tip: 'Օգտակար հնարք',
};

function renderTheoryCallout(callout: TheoryCallout): HTMLElement {
  const box = el('div', `theory-callout is-${callout.kind}`);
  box.append(
    el('span', 'theory-callout-label', callout.title ?? calloutDefaultTitles[callout.kind]),
    el('p', 'theory-callout-text', callout.text),
  );
  return box;
}

function renderContextMascot(
  pose: 'book' | 'lightbulb' | 'ruler' | 'checklist' | 'pencil-thinking',
  size: 'small' | 'medium' = 'small',
): HTMLElement {
  return renderMascot({
    character: 'mathos',
    pose,
    size,
  });
}

function renderWorkedExample(example: WorkedExample): HTMLElement {
  const card = el('div', 'worked-example');
  const head = el('div', 'worked-example-head');
  head.append(
    el('span', 'worked-example-badge', 'Քայլ առ քայլ օրինակ'),
    el('h4', 'worked-example-title', example.title),
  );
  const problem = el('p', 'worked-example-problem', example.problem);
  const stepsHost = el('ol', 'worked-example-steps');
  const conclusion = el('div', 'worked-example-conclusion');
  conclusion.hidden = true;

  const actions = el('div', 'worked-example-actions');
  const nextStepBtn = el('button', 'btn btn-outline', 'Բացել առաջին քայլը');
  nextStepBtn.type = 'button';
  const showAllBtn = el('button', 'btn btn-ghost', 'Ցույց տալ բոլորը');
  showAllBtn.type = 'button';
  actions.append(nextStepBtn, showAllBtn);

  let revealed = 0;

  const appendStep = (index: number): void => {
    const step = example.steps[index];
    if (!step) {
      return;
    }
    const item = el('li', 'worked-example-step');
    if (step.label) {
      item.append(el('span', 'worked-step-label', step.label));
    }
    item.append(el('p', 'worked-step-text', step.text));
    if (step.grid) {
      item.append(
        renderMathGrid(step.grid, {
          ariaLabel: `Վանդակավոր օրինակ․ ${step.label ?? example.title}`,
        }),
      );
    }
    stepsHost.append(item);
  };

  const syncButtons = (): void => {
    const allStepsShown = revealed >= example.steps.length;
    if (allStepsShown) {
      if (example.conclusion) {
        conclusion.hidden = false;
        conclusion.replaceChildren(
          el('span', 'worked-conclusion-label', 'Եզրակացություն'),
          el('p', undefined, example.conclusion),
        );
      }
      nextStepBtn.disabled = true;
      nextStepBtn.textContent = 'Բոլոր քայլերը բացված են';
      showAllBtn.hidden = true;
    } else {
      nextStepBtn.textContent =
        revealed === 0 ? 'Բացել առաջին քայլը' : `Հաջորդ քայլը (${revealed + 1}/${example.steps.length})`;
    }
  };

  nextStepBtn.addEventListener('click', () => {
    if (revealed >= example.steps.length) {
      return;
    }
    appendStep(revealed);
    revealed += 1;
    syncButtons();
  });

  showAllBtn.addEventListener('click', () => {
    while (revealed < example.steps.length) {
      appendStep(revealed);
      revealed += 1;
    }
    syncButtons();
  });

  card.append(head, problem, stepsHost, conclusion, actions);
  return card;
}

function renderTheoryCheckIn(checkIn: TheoryCheckIn): HTMLElement {
  const box = el('div', 'theory-checkin');
  const promptRow = el('div', 'theory-checkin-prompt-row');
  promptRow.append(el('p', 'theory-checkin-prompt', checkIn.prompt));
  if (checkIn.mascot) {
    promptRow.append(renderMascot(checkIn.mascot));
  }
  box.append(el('span', 'theory-checkin-label', 'Մինի-ստուգում'), promptRow);
  const optionsRow = el('div', 'theory-checkin-options');
  const feedback = el('div', 'theory-checkin-feedback');
  feedback.hidden = true;
  feedback.setAttribute('aria-live', 'polite');

  const buttons: HTMLButtonElement[] = [];
  const options = [...checkIn.options];
  for (let index = options.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [options[index], options[swapIndex]] = [options[swapIndex]!, options[index]!];
  }

  options.forEach((option) => {
    const button = el('button', 'checkin-option', option.text);
    button.type = 'button';
    button.addEventListener('click', () => {
      buttons.forEach((btn) => {
        btn.classList.remove('is-selected', 'is-correct', 'is-wrong');
      });
      button.classList.add('is-selected', option.correct ? 'is-correct' : 'is-wrong');
      feedback.hidden = false;
      feedback.className = `theory-checkin-feedback ${option.correct ? 'is-correct' : 'is-wrong'}`;
      feedback.replaceChildren(
        svgIcon(option.correct ? 'check' : 'hint', 'feedback-icon'),
        el('span', undefined, option.feedback),
      );
    });
    buttons.push(button);
    optionsRow.append(button);
  });

  box.append(optionsRow, feedback);
  return box;
}

function makeStarRow(stars: number): HTMLElement {
  const row = el('span', 'earned-stars');
  for (let index = 0; index < 3; index += 1) {
    const star = starIcon('earned-star');
    if (index >= stars) {
      star.classList.add('is-muted');
    }
    row.append(star);
  }
  return row;
}

function renderTheoryInteractive(block: TheoryInteractiveBlock): HTMLElement {
  const card = el('div', `theory-interactive is-${block.kind}`);
  card.setAttribute('role', 'group');
  const head = el('div', 'theory-interactive-head');
  const kindLabel = el('span', 'interactive-kind', interactiveKindLabels[block.kind]);
  kindLabel.id = `interactive-kind-${block.id}`;
  head.append(kindLabel);
  if (block.lab.title) {
    const title = el('h4', 'interactive-title', block.lab.title);
    title.id = `interactive-title-${block.id}`;
    head.append(title);
    card.setAttribute('aria-labelledby', `${kindLabel.id} ${title.id}`);
  } else {
    card.setAttribute('aria-labelledby', kindLabel.id);
  }
  card.append(head);

  const goal = el('p', 'interactive-goal');
  goal.append(
    el('span', 'interactive-field-label', 'Նպատակ'),
    el('span', 'interactive-goal-text', block.goal),
  );
  card.append(goal);

  const instruction = el('p', 'interactive-instruction');
  instruction.append(
    el('span', 'interactive-field-label', 'Ինչ անել'),
    el('span', 'interactive-instruction-text', block.instruction),
  );
  card.append(instruction);

  const labHost = el('div', 'lab-host interactive-lab-host');
  try {
    renderLab(block.lab, labHost, { embedded: true });
  } catch (error) {
    console.error(error);
    labHost.append(
      el('p', 'lab-note', 'Փորձը ժամանակավորապես հասանելի չէ։ Փորձիր թարմացնել էջը։'),
    );
  }
  card.append(labHost);

  if (block.conclusion) {
    const conclusion = el('details', 'interactive-conclusion');
    conclusion.append(
      el('summary', undefined, 'Եզրակացություն'),
      el('p', 'interactive-conclusion-text', block.conclusion),
    );
    card.append(conclusion);
  }

  if (block.guidingQuestion) {
    const guiding = el('div', 'interactive-guiding');
    guiding.append(
      el('span', 'interactive-guiding-label', 'Մտածի՛ր'),
      el('p', 'interactive-guiding-text', block.guidingQuestion),
    );
    card.append(guiding);
  }

  return card;
}

export function renderLessonView(root: HTMLElement, options: LessonViewOptions): void {
  let lessonProgress = options.progress;
  const { module, lesson } = options;

  const page = el('main', 'module-page');
  page.style.setProperty('--module-accent', module.accent);
  page.style.setProperty('--module-accent-soft', module.accentSoft);

  const topbar = el('div', 'module-topbar');
  const backButton = el('button', 'btn btn-ghost btn-back');
  backButton.type = 'button';
  backButton.append(svgIcon('back', 'button-icon'), el('span', undefined, 'Հիմնական էջ'));
  backButton.addEventListener('click', options.onBack);
  const saveNote = el('span', 'autosave-note');
  saveNote.append(el('span', 'autosave-dot'), el('span', undefined, 'Ավտոմատ պահպանվում է'));
  topbar.append(backButton, saveNote);

  const header = el('header', 'module-header');
  const headerMain = el('div', 'module-header-main');
  const emblem = el('div', 'module-emblem', String(lesson.order).padStart(2, '0'));
  const heading = el('div', 'module-heading');
  heading.append(
    el(
      'span',
      'eyebrow',
      `Թեմա ${module.order} · Դաս ${lesson.order} · ${module.shortTitle}`,
    ),
  );
  heading.append(el('h1', 'module-title', lesson.title));
  heading.append(el('p', 'module-lead', lesson.description));
  headerMain.append(emblem, heading);

  const headerSide = el('div', 'module-header-side');
  headerSide.append(el('span', 'module-side-label', 'Քո առաջընթացը'));
  const heroStars = el('div', 'module-hero-stars');
  const heroStarsValue = el('strong', undefined, '0');
  heroStars.append(starIcon('hero-star'), heroStarsValue, el('span', undefined, `/ ${LESSON_STAR_CAP}`));
  const heroTrack = el('div', 'progress-track');
  const heroFill = el('span', 'progress-fill');
  heroTrack.append(heroFill);
  const heroMeta = el('span', 'module-hero-meta', 'Լուծված՝ 0 · Թեստ՝ 0%');
  headerSide.append(heroStars, heroTrack, heroMeta);
  header.append(headerMain, headerSide);

  const tablist = el('nav', 'tabs');
  tablist.setAttribute('role', 'tablist');
  tablist.setAttribute('aria-label', 'Դասի բաժիններ');

  const tabButtons = {} as Record<TabId, HTMLButtonElement>;
  const panels = {} as Record<TabId, HTMLElement>;

  for (const definition of tabDefinitions) {
    const panel = el('section', 'tab-panel');
    panel.id = `panel-${definition.id}`;
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', `tab-${definition.id}`);
    panels[definition.id] = panel;

    const button = el('button', 'tab-button');
    button.type = 'button';
    button.id = `tab-${definition.id}`;
    button.setAttribute('role', 'tab');
    button.setAttribute('aria-controls', `panel-${definition.id}`);
    button.append(svgIcon(definition.icon, 'tab-icon'), el('span', undefined, definition.label));
    tabButtons[definition.id] = button;
    tablist.append(button);
  }

  const activateTab = (activeId: TabId): void => {
    for (const definition of tabDefinitions) {
      const isActive = definition.id === activeId;
      const button = tabButtons[definition.id];
      const panel = panels[definition.id];
      button.classList.toggle('is-active', isActive);
      button.setAttribute('aria-selected', isActive ? 'true' : 'false');
      button.tabIndex = isActive ? 0 : -1;
      panel.hidden = !isActive;
    }
  };

  for (const definition of tabDefinitions) {
    tabButtons[definition.id].addEventListener('click', () => activateTab(definition.id));
  }

  tablist.addEventListener('keydown', (event) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) {
      return;
    }
    event.preventDefault();
    const currentIndex = tabDefinitions.findIndex(
      (definition) => tabButtons[definition.id].getAttribute('aria-selected') === 'true',
    );
    let nextIndex = currentIndex;
    if (event.key === 'ArrowLeft') {
      nextIndex = (currentIndex - 1 + tabDefinitions.length) % tabDefinitions.length;
    } else if (event.key === 'ArrowRight') {
      nextIndex = (currentIndex + 1) % tabDefinitions.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = tabDefinitions.length - 1;
    }
    const nextDefinition = tabDefinitions[nextIndex];
    if (nextDefinition) {
      activateTab(nextDefinition.id);
      tabButtons[nextDefinition.id].focus();
    }
  });

  const updateProgressDisplay = (): void => {
    heroStarsValue.textContent = String(lessonProgress.stars);
    heroFill.style.width = `${Math.min(
      100,
      (lessonProgress.stars / LESSON_STAR_CAP) * 100,
    )}%`;
    heroMeta.textContent = `Լուծված՝ ${lessonProgress.solved} · Թեստ՝ ${lessonProgress.bestTestScore}%`;
  };

  const mutateProgress = (
    updater: (progress: LessonProgress) => LessonProgress,
  ): LessonProgress => {
    lessonProgress = updater(lessonProgress);
    options.onProgressChange(updater);
    updateProgressDisplay();
    return lessonProgress;
  };

  const theoryPanel = panels.theory;
  const theoryIntro = el('div', 'panel-intro');
  const theoryIntroCopy = el('div', 'theory-intro-copy');
  theoryIntroCopy.append(el('span', 'eyebrow', 'Քայլ 1 · Տեսություն'));
  theoryIntroCopy.append(el('h2', 'panel-title', 'Սովորիր'));
  theoryIntroCopy.append(
    el(
      'p',
      'panel-lead',
      'Կարդա՛ բացատրությունները, նայի՛ր գծագրերին և ինտերակտիվ մոդելներին, փորձարկիր և ուշադրություն դարձրու կանոններին։ Այստեղ շտապել պետք չէ․ հասկանալը ամենակարևոր քայլն է։',
    ),
  );
  theoryIntro.append(theoryIntroCopy);
  theoryIntro.classList.add('theory-intro-with-mascot');
  theoryIntro.append(
    renderMascot(
      lesson.mascot ?? {
        character: 'mathos',
        pose: 'book',
        size: 'medium',
      },
    ),
  );
  theoryPanel.append(theoryIntro);

  if (lesson.objectives && lesson.objectives.length > 0) {
    const objectives = el('div', 'objectives-card');
    objectives.append(el('span', 'objectives-label', 'Ինչ կսովորես'));
    const list = el('ul', 'objectives-list');
    for (const objective of lesson.objectives) {
      list.append(el('li', undefined, objective));
    }
    objectives.append(list);
    theoryPanel.append(objectives);
  }

  lesson.theory.forEach((section, index) => {
    const card = el('article', 'theory-card');
    const cardHead = el('div', 'theory-card-head');
    cardHead.append(
      el('span', 'theory-number', String(index + 1).padStart(2, '0')),
      el('h3', 'theory-title', section.title),
    );
    card.append(cardHead);

    for (const paragraph of section.paragraphs) {
      card.append(el('p', 'theory-paragraph', paragraph));
    }

    for (const diagram of section.diagrams ?? []) {
      const host = el('div', 'diagram-host');
      renderDiagram(diagram, host);
      card.append(host);
    }

    if (section.callout) {
      card.append(renderTheoryCallout(section.callout));
    }

    if (section.bullets && section.bullets.length > 0) {
      const list = el('ul', 'theory-list');
      for (const bullet of section.bullets) {
        list.append(el('li', undefined, bullet));
      }
      card.append(list);
    }

    for (const interactiveBlock of section.interactive ?? []) {
      card.append(renderTheoryInteractive(interactiveBlock));
    }

    if (section.workedExample) {
      card.append(renderWorkedExample(section.workedExample));
    }

    if (section.rule) {
      const rule = el('div', 'rule-callout');
      const ruleCopy = el('div', 'rule-callout-copy');
      ruleCopy.append(el('span', 'rule-label', 'Կարևոր կանոն'));
      ruleCopy.append(el('p', 'rule-text', section.rule));
      rule.append(renderContextMascot('lightbulb', 'small'), ruleCopy);
      card.append(rule);
    }

    if (section.checkIn) {
      card.append(renderTheoryCheckIn(section.checkIn));
    }

    theoryPanel.append(card);
  });

  const hasEmbeddedInteractive = lesson.theory.some(
    (section) => (section.interactive?.length ?? 0) > 0,
  );
  if (!hasEmbeddedInteractive && lesson.lab) {
    const legacyLab = lesson.lab;
    const legacyCard = el('article', 'theory-card theory-card-interactive-legacy');
    legacyCard.append(
      renderTheoryInteractive({
        id: 'legacy-interactive',
        kind: 'exploration',
        goal:
          legacyLab.description ??
          'Փորձարկիր դասի ինտերակտիվ մոդելը և դիտարկիր՝ ինչպես են փոխվում արդյունքները։',
        instruction: 'Փոխիր արժեքները, սեղմիր կոճակները և հետևիր արդյունքին։',
        lab: legacyLab,
      }),
    );
    theoryPanel.append(legacyCard);
  }

  const generatorPanel = panels.generator;
  const generatorIntro = el('div', 'panel-intro generator-intro');
  const generatorIntroText = el('div', 'generator-intro-text');
  generatorIntroText.append(el('span', 'eyebrow', 'Քայլ 2 · Փորձիր ինքդ'));
  generatorIntroText.append(el('h2', 'panel-title', 'Վարժություններ'));
  generatorIntroText.append(
    el(
      'p',
      'panel-lead',
      lesson.generator.intro ??
        'Ընտրիր վարժության տեսակը կամ թող խառը լինի։ Հուշումները բացվում են հերթականությամբ։',
    ),
  );

  const generatorToolbar = el('div', 'generator-toolbar');
  const selectField = el('label', 'select-field');
  selectField.append(el('span', 'select-label', 'Վարժության տեսակը'));
  const generatorSelect = el('select', 'select-input');
  generatorSelect.setAttribute('aria-label', 'Վարժության տեսակը');
  const mixedOption = el('option', undefined, 'Խառը վարժություններ');
  mixedOption.value = 'mixed';
  generatorSelect.append(mixedOption);
  for (const template of lesson.generator.templates) {
    const option = el('option', undefined, template.label);
    option.value = template.id;
    generatorSelect.append(option);
  }
  selectField.append(generatorSelect);

  const newExerciseButton = el('button', 'btn btn-primary');
  newExerciseButton.type = 'button';
  newExerciseButton.append(svgIcon('generator', 'button-icon'), el('span', undefined, 'Նոր վարժություն'));
  generatorToolbar.append(selectField, newExerciseButton);
  generatorIntro.append(generatorIntroText, generatorToolbar);

  const generatorDescription = el('p', 'generator-description');
  const exerciseHost = el('div', 'exercise-host');
  const sessionNote = el('p', 'session-note', 'Այս այցի ընթացքում՝ 0 վարժություն, 0 աստղ։');
  generatorPanel.append(generatorIntro, generatorDescription, exerciseHost, sessionNote);

  let currentExercise: GeneratedExercise | null = null;
  let attempts = 0;
  let hintsUsed = 0;
  let solutionShown = false;
  let sessionSolved = 0;
  let sessionStars = 0;

  const updateGeneratorDescription = (): void => {
    const selectedId = generatorSelect.value;
    if (selectedId === 'mixed') {
      generatorDescription.textContent =
        'Երբ ընտրված է «Խառը վարժություններ», ամեն նոր վարժություն տարբեր տեսակից է։';
      return;
    }
    const template = lesson.generator.templates.find((item) => item.id === selectedId);
    generatorDescription.textContent = template?.description ?? '';
  };

  const renderExercise = (): void => {
    exerciseHost.replaceChildren();
    const exercise = currentExercise;
    if (!exercise) {
      return;
    }

    const card = el('article', 'exercise-card');
    const head = el('div', 'exercise-head');
    head.append(
      el('span', 'exercise-type', exercise.templateLabel),
      el('span', 'exercise-level', options.gradeTitle),
    );

    const problemRow = el('div', 'exercise-problem-row');
    problemRow.append(
      el('p', 'exercise-prompt', exercise.prompt),
      exercise.mascot
        ? renderMascot(exercise.mascot)
        : renderContextMascot('pencil-thinking', 'small'),
    );
    card.append(head, problemRow);

    if (exercise.diagram) {
      const diagramHost = el('div', 'exercise-diagram-host');
      renderDiagram(exercise.diagram, diagramHost);
      card.append(diagramHost);
    }

    const feedback = el('div', 'exercise-feedback');
    feedback.hidden = true;
    feedback.setAttribute('aria-live', 'polite');

    const hintArea = el('div', 'hint-area');
    const hintActions = el('div', 'hint-actions');
    const hintOne = el('button', 'btn btn-hint');
    hintOne.type = 'button';
    hintOne.append(svgIcon('hint', 'button-icon'), el('span', undefined, 'Հուշում 1'));
    const hintTwo = el('button', 'btn btn-hint');
    hintTwo.type = 'button';
    hintTwo.append(svgIcon('hint', 'button-icon'), el('span', undefined, 'Հուշում 2'));
    const solutionButton = el('button', 'btn btn-ghost btn-solution');
    solutionButton.type = 'button';
    solutionButton.append(el('span', undefined, 'Ցույց տալ լուծումը'));
    hintTwo.disabled = true;
    solutionButton.disabled = true;
    hintActions.append(hintOne, hintTwo, solutionButton);
    const hintNote = el(
      'p',
      'hint-note',
      'Հուշումները բացվում են հերթականությամբ։ Լուծումը բացելիս առավելագույն արդյունքը կլինի 1 աստղ։',
    );
    hintArea.append(hintActions, hintNote);

    let solved = false;
    let disableInteraction = (): void => {};

    const addHintCard = (index: 0 | 1): void => {
      if (hintArea.querySelector(`[data-hint="${index}"]`)) {
        return;
      }
      const hintCard = el('div', 'hint-card');
      hintCard.dataset.hint = String(index);
      hintCard.append(el('span', 'hint-label', `Հուշում ${index + 1}`));
      hintCard.append(el('p', undefined, exercise.hints[index]));
      hintArea.append(hintCard);
    };

    const addSolution = (): void => {
      if (hintArea.querySelector('[data-solution="true"]')) {
        return;
      }
      const solutionCard = el('div', 'solution-card');
      solutionCard.dataset.solution = 'true';
      solutionCard.append(el('span', 'solution-label', 'Լուծում'));
      const list = el('ol', 'solution-steps');
      for (const step of exercise.solutionSteps) {
        list.append(el('li', undefined, step));
      }
      solutionCard.append(list);
      hintArea.append(solutionCard);
    };

    const updateHintButtons = (): void => {
      hintOne.disabled = solved || hintsUsed >= 1;
      hintTwo.disabled = solved || hintsUsed < 1 || hintsUsed >= 2;
      solutionButton.disabled = solved || hintsUsed < 2 || solutionShown;
    };

    hintOne.addEventListener('click', () => {
      if (hintsUsed >= 1) {
        return;
      }
      hintsUsed = 1;
      addHintCard(0);
      updateHintButtons();
    });
    hintTwo.addEventListener('click', () => {
      if (hintsUsed < 1 || hintsUsed >= 2) {
        return;
      }
      hintsUsed = 2;
      addHintCard(1);
      updateHintButtons();
    });
    solutionButton.addEventListener('click', () => {
      if (hintsUsed < 2 || solved) {
        return;
      }
      solutionShown = true;
      addSolution();
      updateHintButtons();
    });

    const showWrongFeedback = (customMessage?: string): void => {
      mutateProgress(registerAttempt);
      feedback.hidden = false;
      feedback.className = 'exercise-feedback is-wrong';
      const headNode = el('div', 'feedback-head');
      headNode.append(svgIcon('hint', 'feedback-icon'), el('strong', undefined, 'Դեռ ճիշտ չէ'));
      feedback.replaceChildren(headNode);
      feedback.append(
        el(
          'p',
          undefined,
          customMessage ??
            (attempts >= 2
              ? 'Կարդա՛ պայմանը ևս մեկ անգամ։ Կարող ես բացել առաջին հուշումը։'
              : 'Ստուգի՛ր հաշվարկդ և համոզվի՛ր, որ պատասխանում ես հենց տրված հարցին։'),
        ),
      );
    };

    const completeExercise = (customMessage?: string): void => {
      solved = true;
      const earnedStars = computeStars(attempts, hintsUsed, solutionShown);
      sessionSolved += 1;
      sessionStars += earnedStars;
      mutateProgress((progress) => registerSolved(registerAttempt(progress), earnedStars));
      solutionShown = true;
      addSolution();
      updateHintButtons();
      disableInteraction();

      feedback.hidden = false;
      feedback.className = 'exercise-feedback is-correct';
      const feedbackHead = el('div', 'feedback-head');
      feedbackHead.append(
        svgIcon('check', 'feedback-icon'),
        el('strong', undefined, 'Ճիշտ է։'),
        makeStarRow(earnedStars),
      );
      feedback.replaceChildren(feedbackHead);
      feedback.append(
        el(
          'p',
          undefined,
          customMessage ??
            (earnedStars === 3
              ? 'Գերազանց․ պատասխանել ես առաջին փորձից և առանց հուշումների։'
              : earnedStars === 2
                ? 'Լավ արդյունք։ Հաջորդ անգամ փորձիր հասնել երեք աստղի։'
                : 'Այժմ փորձիր լուծել նմանատիպ խնդիր ինքնուրույն՝ առանց լուծումը բացելու։'),
        ),
      );

      const footer = el('div', 'exercise-footer');
      footer.append(el('span', 'exercise-footer-note', 'Պատրա՞ստ ես հաջորդին։'));
      const nextButton = el('button', 'btn btn-primary');
      nextButton.type = 'button';
      nextButton.append(el('span', undefined, 'Հաջորդ վարժություն'), svgIcon('arrow', 'button-icon'));
      nextButton.addEventListener('click', startExercise);
      footer.append(nextButton);
      card.append(footer);

      sessionNote.textContent = `Այս այցի ընթացքում՝ ${sessionSolved} վարժություն, ${sessionStars} աստղ։`;
    };

    if (exercise.kind === 'compare' && exercise.compare) {
      const compareWrap = el('div', 'compare-exercise');
      const board = el('div', 'compare-board');
      const leftCard = el('div', 'compare-side', exercise.compare.leftLabel);
      const slot = el('div', 'compare-slot', '?');
      const rightCard = el('div', 'compare-side', exercise.compare.rightLabel);
      board.append(leftCard, slot, rightCard);

      const operators: Array<'<' | '=' | '>'> = ['<', '=', '>'];
      const operatorLabels: Record<'<' | '=' | '>', string> = {
        '<': 'փոքր է',
        '=': 'հավասար է',
        '>': 'մեծ է',
      };
      const actions = el('div', 'compare-actions');
      const opButtons: HTMLButtonElement[] = [];

      disableInteraction = () => {
        opButtons.forEach((btn) => {
          btn.disabled = true;
        });
      };

      operators.forEach((operator) => {
        const button = el('button', 'compare-btn');
        button.type = 'button';
        button.setAttribute('aria-label', `${operator} (${operatorLabels[operator]})`);
        button.append(
          el('span', 'compare-symbol', operator),
          el('span', 'compare-word', operatorLabels[operator]),
        );
        button.addEventListener('click', () => {
          if (solved) {
            return;
          }
          attempts += 1;
          slot.textContent = operator;
          if (!isAnswerCorrect(exercise, operator)) {
            button.classList.add('is-wrong');
            button.disabled = true;
            slot.classList.add('is-wrong');
            showWrongFeedback('Հաշվի՛ր երկու կողմերի արժեքները առանձին-առանձին և նորից համեմատիր։');
            return;
          }
          slot.classList.remove('is-wrong');
          slot.classList.add('is-correct');
          button.classList.add('is-correct');
          completeExercise();
        });
        opButtons.push(button);
        actions.append(button);
      });

      compareWrap.append(board, actions);
      card.append(compareWrap);
    } else if (exercise.kind === 'choice' && exercise.choices) {
      const choiceList = el('div', 'exercise-choices');
      const choiceButtons: HTMLButtonElement[] = [];

      disableInteraction = () => {
        choiceButtons.forEach((btn) => {
          btn.disabled = true;
        });
      };

      exercise.choices.forEach((choice, index) => {
        const button = el('button', 'exercise-choice');
        button.type = 'button';
        button.append(
          el('span', 'option-letter', optionLetters[index] ?? String(index + 1)),
          el('span', 'option-text', choice.text),
        );
        button.addEventListener('click', () => {
          if (solved) {
            return;
          }
          attempts += 1;
          if (!isAnswerCorrect(exercise, choice.id)) {
            button.classList.add('is-wrong');
            button.disabled = true;
            showWrongFeedback(choice.feedback);
            return;
          }
          button.classList.add('is-correct');
          completeExercise(choice.feedback);
        });
        choiceButtons.push(button);
        choiceList.append(button);
      });

      card.append(choiceList);
    } else {
      const form = el('form', 'answer-form');
      const input = el('input', 'answer-input');
      input.type = 'text';
      input.inputMode = exercise.answerType === 'number' ? 'numeric' : 'text';
      input.autocomplete = 'off';
      input.placeholder = exercise.equation ? '?' : 'Քո պատասխանը';
      input.setAttribute('aria-label', 'Քո պատասխանը');
      const submitButton = el('button', 'btn btn-primary');
      submitButton.type = 'submit';
      submitButton.append(svgIcon('check', 'button-icon'), el('span', undefined, 'Ստուգել'));

      if (exercise.equation) {
        form.classList.add('answer-form-equation');
        const board = el('div', 'equation-board');
        const [before, ...rest] = exercise.equation.split('?');
        const after = rest.join('?');
        if (before) {
          board.append(el('span', 'equation-part', before.trimEnd()));
        }
        const blankBox = el('span', 'equation-blank');
        input.classList.add('equation-input');
        blankBox.append(input);
        board.append(blankBox);
        if (after) {
          board.append(el('span', 'equation-part', after.trimStart()));
        }
        if (exercise.unit) {
          board.append(el('span', 'answer-unit', exercise.unit));
        }
        form.append(board, submitButton);
      } else {
        const field = el('div', 'answer-field');
        const unit = el('span', 'answer-unit', exercise.unit ?? '');
        field.append(input, unit);
        form.append(field, submitButton);
      }

      disableInteraction = () => {
        input.disabled = true;
        submitButton.disabled = true;
      };

      form.addEventListener('submit', (event) => {
        event.preventDefault();
        if (solved) {
          return;
        }
        const raw = input.value;
        if (raw.trim().length === 0) {
          feedback.hidden = false;
          feedback.className = 'exercise-feedback is-note';
          feedback.replaceChildren(
            svgIcon('hint', 'feedback-icon'),
            el('span', undefined, 'Նախ գրի՛ր պատասխանդ, ապա ստուգիր։'),
          );
          input.focus();
          return;
        }

        attempts += 1;
        if (!isAnswerCorrect(exercise, raw)) {
          showWrongFeedback();
          input.select();
          input.focus();
          return;
        }

        completeExercise();
      });

      card.append(form);
    }

    card.append(feedback, hintArea);
    exerciseHost.append(card);
  };

  function startExercise(): void {
    const selectedId = generatorSelect.value;
    try {
      currentExercise =
        selectedId === 'mixed'
          ? generateRandomExercise(lesson)
          : generateExercise(lesson, selectedId);
      attempts = 0;
      hintsUsed = 0;
      solutionShown = false;
      renderExercise();
    } catch (error) {
      console.error(error);
      currentExercise = null;
      exerciseHost.replaceChildren();
      const box = el('div', 'exercise-error');
      box.append(el('strong', undefined, 'Վարժությունը ժամանակավորապես հասանելի չէ։'));
      box.append(el('p', undefined, 'Փորձիր նորից կամ ընտրիր այլ վարժության տեսակ։'));
      exerciseHost.append(box);
    }
  }

  generatorSelect.addEventListener('change', () => {
    updateGeneratorDescription();
    startExercise();
  });
  newExerciseButton.addEventListener('click', startExercise);

  const testPanel = panels.test;
  const testIntro = el('div', 'panel-intro panel-intro-with-mascot');
  const testIntroCopy = el('div', 'panel-intro-copy');
  testIntroCopy.append(el('span', 'eyebrow', 'Քայլ 3 · Ինքնաստուգում'));
  testIntroCopy.append(el('h2', 'panel-title', 'Ստուգիր ինքդ քեզ'));
  testIntroCopy.append(
    el(
      'p',
      'panel-lead',
      'Պատասխանիր հարցերին և անմիջապես տես բացատրությունը։ Թեստը կարող ես անցնել նորից․ լավագույն արդյունքը պահվում է։',
    ),
  );
  testIntro.append(
    testIntroCopy,
    renderContextMascot('checklist', 'small'),
  );

  const testSummary = el('div', 'test-summary');
  const testSummaryTop = el('div', 'test-summary-top');
  const answeredLabel = el('span', 'test-answered', `Պատասխանված՝ 0 / ${lesson.test.length}`);
  const bestLabel = el(
    'span',
    'test-best',
    `Լավագույն արդյունք՝ ${lessonProgress.bestTestScore}%`,
  );
  testSummaryTop.append(answeredLabel, bestLabel);
  const testTrack = el('div', 'progress-track');
  const testFill = el('span', 'progress-fill');
  testTrack.append(testFill);
  testSummary.append(testSummaryTop, testTrack);

  const quizHost = el('div', 'test-list');
  const resultHost = el('div', 'test-result');
  testPanel.append(testIntro, testSummary, quizHost, resultHost);

  let selectedAnswers = new Map<string, number>();
  let correctCount = 0;

  const updateTestSummary = (): void => {
    answeredLabel.textContent = `Պատասխանված՝ ${selectedAnswers.size} / ${lesson.test.length}`;
    bestLabel.textContent = `Լավագույն արդյունք՝ ${lessonProgress.bestTestScore}%`;
    testFill.style.width = `${(selectedAnswers.size / lesson.test.length) * 100}%`;
  };

  const renderTestResult = (percent: number): void => {
    resultHost.replaceChildren();
    const card = el(
      'div',
      `test-result-card ${percent >= 70 ? 'is-good' : percent >= 50 ? 'is-ok' : 'is-low'}`,
    );
    const scoreBadge = el('div', 'result-score', `${percent}%`);
    const text = el('div', 'result-text');
    text.append(el('h3', undefined, `Արդյունք՝ ${correctCount} / ${lesson.test.length}`));
    const message =
      percent >= 90
        ? 'Գերազանց արդյունք։ Դասը լավ յուրացրել ես։'
        : percent >= 70
          ? 'Լավ արդյունք։ Մի փոքր կրկնություն և այն կդառնա գերազանց։'
          : percent >= 50
            ? 'Բավարար։ Կրկնիր տեսությունն ու լուծման քայլերը, ապա փորձիր նորից։'
            : 'Մի՛ հուսահատվիր։ Վերադարձիր տեսությանն ու վարժություններին, հետո նորից փորձիր թեստը։';
    text.append(el('p', undefined, message));
    text.append(el('span', 'result-best', `Լավագույն արդյունք՝ ${lessonProgress.bestTestScore}%`));
    const resetButton = el('button', 'btn btn-outline');
    resetButton.type = 'button';
    resetButton.append(el('span', undefined, 'Կրկին փորձել'), svgIcon('arrow', 'button-icon'));
    resetButton.addEventListener('click', () => renderQuiz());
    text.append(resetButton);
    card.append(scoreBadge, text);
    resultHost.append(card);
  };

  const finishTest = (): void => {
    const percent = Math.round((correctCount / lesson.test.length) * 100);
    mutateProgress((progress) => updateBestTestScore(progress, percent));
    updateTestSummary();
    renderTestResult(percent);
  };

  const answerQuestion = (
    question: TestQuestion,
    chosenIndex: number,
    feedback: HTMLElement,
    optionButtons: HTMLButtonElement[],
  ): void => {
    if (selectedAnswers.has(question.id)) {
      return;
    }
    const chosen = question.options[chosenIndex];
    const correctIndex = question.options.findIndex((option) => option.correct);
    const correctOption = question.options[correctIndex];
    if (!chosen || !correctOption) {
      return;
    }

    selectedAnswers.set(question.id, chosenIndex);
    if (chosen.correct) {
      correctCount += 1;
    }

    optionButtons.forEach((button, index) => {
      button.disabled = true;
      if (index === correctIndex) {
        button.classList.add('is-correct');
      }
      if (index === chosenIndex && !chosen.correct) {
        button.classList.add('is-wrong');
      }
    });

    feedback.hidden = false;
    feedback.className = `test-feedback ${chosen.correct ? 'is-correct' : 'is-wrong'}`;
    const head = el('div', 'test-feedback-head');
    head.append(
      chosen.correct ? svgIcon('check', 'feedback-icon') : svgIcon('hint', 'feedback-icon'),
      el('strong', undefined, chosen.correct ? 'Ճիշտ է։' : 'Ոչ ճիշտ։'),
    );
    feedback.replaceChildren(head);
    feedback.append(el('p', undefined, chosen.explanation));
    if (!chosen.correct) {
      const correctBox = el('div', 'correct-answer');
      correctBox.append(el('span', 'correct-answer-label', 'Ճիշտ պատասխան'));
      correctBox.append(el('p', undefined, `${correctOption.text}։ ${correctOption.explanation}`));
      feedback.append(correctBox);
    }

    updateTestSummary();
    if (selectedAnswers.size === lesson.test.length) {
      finishTest();
    }
  };

  function renderQuiz(): void {
    selectedAnswers = new Map<string, number>();
    correctCount = 0;
    resultHost.replaceChildren();
    quizHost.replaceChildren();

    lesson.test.forEach((question, questionIndex) => {
      const card = el('article', 'test-card');
      const head = el('div', 'test-question-head');
      head.append(
        el('span', 'test-number', String(questionIndex + 1)),
        el('p', 'test-prompt', question.prompt),
      );

      const options = el('div', 'test-options');
      const optionButtons: HTMLButtonElement[] = [];
      const feedback = el('div', 'test-feedback');
      feedback.hidden = true;
      feedback.setAttribute('aria-live', 'polite');

      question.options.forEach((option, optionIndex) => {
        const button = el('button', 'test-option');
        button.type = 'button';
        button.append(
          el('span', 'option-letter', optionLetters[optionIndex] ?? String(optionIndex + 1)),
          el('span', 'option-text', option.text),
        );
        button.addEventListener('click', () =>
          answerQuestion(question, optionIndex, feedback, optionButtons),
        );
        optionButtons.push(button);
        options.append(button);
      });

      card.append(head);

      if (question.hint) {
        const hintWrap = el('div', 'test-hint-wrap');
        const hintBtn = el('button', 'btn btn-hint test-hint-btn');
        hintBtn.type = 'button';
        hintBtn.append(svgIcon('hint', 'button-icon'), el('span', undefined, 'Հուշում'));
        const hintBox = el('div', 'test-hint-box', question.hint);
        hintBox.hidden = true;
        hintBtn.addEventListener('click', () => {
          hintBox.hidden = !hintBox.hidden;
        });
        hintWrap.append(hintBtn, hintBox);
        card.append(hintWrap);
      }

      card.append(options, feedback);
      quizHost.append(card);
    });

    updateTestSummary();
  }

  updateGeneratorDescription();
  startExercise();
  renderQuiz();
  updateProgressDisplay();
  activateTab('theory');

  const shell = el('div', 'module-shell');
  shell.append(topbar, header, tablist, panels.theory, panels.generator, panels.test);
  page.append(shell);
  root.replaceChildren(page);
}
