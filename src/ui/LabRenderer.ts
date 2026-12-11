import type {
  AreaGridLab,
  DiagramTone,
  EqualizerLab,
  FractionBuilderLab,
  LabConfig,
  LabMission,
  LabMissionRule,
  NumberLineLab,
  PathBuilderLab,
  PlaceValueLab,
} from '../types/schema';
import { el, svgIcon } from './dom';

const fallbackTones: DiagramTone[] = ['a', 'b', 'c'];

interface LabSnapshot {
  values: number[];
  composed?: number;
  fraction?: { numerator: number; denominator: number };
  rect?: { width: number; height: number };
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function randomStepValue(min: number, max: number, step: number): number {
  const steps = Math.floor((max - min) / step);
  return min + Math.floor(Math.random() * (steps + 1)) * step;
}

function formatValue(value: number, unit?: string): string {
  return unit ? `${value} ${unit}` : String(value);
}

function formatGroupedNumber(value: number): string {
  return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

function makeResultCard(labelText: string, wide = false): { card: HTMLElement; value: HTMLElement } {
  const card = el('div', `lab-result${wide ? ' lab-result-wide' : ''}`);
  const label = el('span', 'lab-result-label', labelText);
  const value = el('strong', 'lab-result-value', '0');
  card.append(label, value);
  return { card, value };
}

function matchesRule(rule: LabMissionRule, snapshot: LabSnapshot): boolean {
  const { values } = snapshot;
  switch (rule.type) {
    case 'totalEquals':
      return values.reduce((sum, item) => sum + item, 0) === rule.target;
    case 'allEqual':
      return values.length > 0 && values.every((item) => item === values[0]);
    case 'diffEquals':
      return values.length > 0 && Math.max(...values) - Math.min(...values) === rule.target;
    case 'valueEquals':
      return values[rule.index] === rule.target;
    case 'valueAtLeast':
      return (values[rule.index] ?? -Infinity) >= rule.target;
    case 'valueAtMost':
      return (values[rule.index] ?? Infinity) <= rule.target;
    case 'strictlyIncreasing':
      for (let i = 1; i < values.length; i += 1) {
        if ((values[i] ?? 0) <= (values[i - 1] ?? 0)) {
          return false;
        }
      }
      return values.length > 1;
    case 'uniqueExtreme': {
      const targetValue = values[rule.index];
      if (targetValue === undefined) {
        return false;
      }
      return values.every((value, idx) =>
        idx === rule.index
          ? true
          : rule.which === 'max'
            ? value < targetValue
            : value > targetValue,
      );
    }
    case 'composedEquals':
      return snapshot.composed === rule.target;
    case 'fractionEquals':
      return (
        snapshot.fraction !== undefined &&
        snapshot.fraction.numerator * rule.denominator ===
          rule.numerator * snapshot.fraction.denominator
      );
    case 'rectMeasures': {
      if (!snapshot.rect) {
        return false;
      }
      const area = snapshot.rect.width * snapshot.rect.height;
      const perimeter = 2 * (snapshot.rect.width + snapshot.rect.height);
      return (
        (rule.area === undefined || area === rule.area) &&
        (rule.perimeter === undefined || perimeter === rule.perimeter)
      );
    }
  }
}

function createMissionController(missions?: LabMission[]): {
  element: HTMLElement | null;
  evaluate: (snapshot: LabSnapshot) => void;
} {
  if (!missions || missions.length === 0) {
    return { element: null, evaluate: () => {} };
  }

  let currentIndex = 0;
  let lastSnapshot: LabSnapshot | null = null;
  const completedIds = new Set<string>();

  const card = el('div', 'lab-missions');
  const top = el('div', 'lab-missions-top');
  const titleBadge = el('span', 'lab-missions-badge');
  const dots = el('div', 'lab-missions-dots');
  const countLabel = el('span', 'lab-missions-count');
  top.append(titleBadge, dots, countLabel);

  const promptEl = el('p', 'lab-mission-prompt');
  const statusRow = el('div', 'lab-mission-status');
  const hintBox = el('p', 'lab-mission-hint');
  hintBox.hidden = true;

  const nav = el('div', 'lab-mission-nav');
  const hintBtn = el('button', 'btn btn-hint lab-mission-hint-btn');
  hintBtn.type = 'button';
  hintBtn.append(svgIcon('hint', 'button-icon'), el('span', undefined, 'Հուշում'));
  const prevBtn = el('button', 'btn btn-ghost', 'Նախորդ');
  prevBtn.type = 'button';
  const nextBtn = el('button', 'btn btn-outline', 'Հաջորդ առաջադրանքը');
  nextBtn.type = 'button';
  nav.append(hintBtn, prevBtn, nextBtn);

  card.append(top, promptEl, statusRow, hintBox, nav);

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
    titleBadge.textContent = `Առաջադրանք ${currentIndex + 1} / ${missions.length}`;
    countLabel.textContent = `Կատարված՝ ${completedIds.size} / ${missions.length}`;
    promptEl.textContent = mission.prompt;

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
      statusRow.append(svgIcon('check', 'button-icon'), el('span', undefined, 'Հրաշալի է՝ կատարվեց։'));
    } else if (alreadyCompleted) {
      statusRow.className = 'lab-mission-status is-past';
      statusRow.append(
        svgIcon('check', 'button-icon'),
        el('span', undefined, 'Արդեն կատարել ես (կարող ես փորձել նորից)։'),
      );
    } else {
      statusRow.className = 'lab-mission-status is-pending';
      statusRow.append(el('span', undefined, 'Փորձիր ստանալ պահանջվող արդյունքը։'));
    }

    dots.replaceChildren();
    missions.forEach((item, idx) => {
      const dot = el(
        'button',
        `lab-mission-dot${idx === currentIndex ? ' is-current' : ''}${completedIds.has(item.id) ? ' is-done' : ''}`,
        String(idx + 1),
      );
      dot.type = 'button';
      dot.setAttribute('aria-label', `Առաջադրանք ${idx + 1}`);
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

function createSlider(
  labelText: string,
  value: number,
  min: number,
  max: number,
  step: number,
  onStepChange?: () => void,
): {
  field: HTMLElement;
  input: HTMLInputElement;
  output: HTMLOutputElement;
  syncStepButtons: () => void;
} {
  const field = el('div', 'lab-slider');
  const head = el('div', 'lab-slider-head');
  const label = el('span', 'lab-slider-label', labelText);
  const output = el('output', 'lab-slider-value', String(value));
  head.append(label, output);

  const row = el('div', 'lab-slider-row');
  const decBtn = el('button', 'lab-step-btn', '−');
  decBtn.type = 'button';
  decBtn.setAttribute('aria-label', `${labelText}՝ պակասեցնել ${step}-ով`);

  const input = el('input', 'lab-range');
  input.type = 'range';
  input.min = String(min);
  input.max = String(max);
  input.step = String(step);
  input.value = String(value);
  input.setAttribute('aria-label', labelText);

  const incBtn = el('button', 'lab-step-btn', '+');
  incBtn.type = 'button';
  incBtn.setAttribute('aria-label', `${labelText}՝ ավելացնել ${step}-ով`);

  const syncStepButtons = (): void => {
    const current = Number(input.value);
    decBtn.disabled = current - step < min;
    incBtn.disabled = current + step > max;
  };

  decBtn.addEventListener('click', () => {
    const next = clamp(Number(input.value) - step, min, max);
    input.value = String(next);
    onStepChange?.();
  });
  incBtn.addEventListener('click', () => {
    const next = clamp(Number(input.value) + step, min, max);
    input.value = String(next);
    onStepChange?.();
  });

  row.append(decBtn, input, incBtn);
  field.append(head, row);
  syncStepButtons();
  return { field, input, output, syncStepButtons };
}

function renderEqualizer(lab: EqualizerLab): HTMLElement {
  const { config } = lab;
  const step = config.step ?? 1;
  const initialA = clamp(config.initial[0], config.min, config.max);
  const initialB = clamp(config.initial[1], config.min, config.max);
  const wrap = el('div', 'lab');
  const missionCtrl = createMissionController(lab.missions);
  if (missionCtrl.element) {
    wrap.append(missionCtrl.element);
  }

  let transferSteps = 0;

  const controls = el('div', 'lab-controls');
  const first = createSlider(config.labels[0], initialA, config.min, config.max, step, () =>
    render(),
  );
  const second = createSlider(config.labels[1], initialB, config.min, config.max, step, () =>
    render(),
  );
  controls.append(first.field, second.field);

  const transferBar = el('div', 'lab-transfer-bar');
  const transferToFirst = el('button', 'btn btn-outline lab-transfer-btn', `← Տեղափոխել ${step}`);
  transferToFirst.type = 'button';
  const transferCounter = el('span', 'lab-transfer-count', 'Տեղափոխման քայլեր՝ 0');
  const transferToSecond = el('button', 'btn btn-outline lab-transfer-btn', `Տեղափոխել ${step} →`);
  transferToSecond.type = 'button';
  transferBar.append(transferToFirst, transferCounter, transferToSecond);

  const visual = el('div', 'lab-visual');
  const bar = el('div', 'lab-bar');
  bar.setAttribute('role', 'img');
  const segmentA = el('div', 'lab-segment lab-segment-a');
  const segmentB = el('div', 'lab-segment lab-segment-b');
  const labelA = el('span', 'lab-segment-label');
  const labelB = el('span', 'lab-segment-label');
  segmentA.append(labelA);
  segmentB.append(labelB);
  bar.append(segmentA, segmentB);
  const story = el('p', 'lab-story');
  story.setAttribute('aria-live', 'polite');
  visual.append(bar, story);

  const results = el('div', 'lab-results');
  const totalResult = makeResultCard('Ամբողջը');
  const diffResult = makeResultCard('Տարբերությունը');
  const equalizeResult = makeResultCard('Հավասարեցում', true);
  results.append(totalResult.card, diffResult.card, equalizeResult.card);

  const actions = el('div', 'lab-actions');
  const equalizeButton = el('button', 'btn btn-primary', 'Ավտոմատ հավասարեցնել');
  equalizeButton.type = 'button';
  const randomButton = el('button', 'btn btn-ghost', 'Պատահական արժեքներ');
  randomButton.type = 'button';
  const resetButton = el('button', 'btn btn-ghost', 'Սկզբնականը');
  resetButton.type = 'button';
  actions.append(equalizeButton, randomButton, resetButton);

  const note = el('p', 'lab-note');
  note.setAttribute('aria-live', 'polite');

  wrap.append(controls, transferBar, visual, results, actions, note);

  function render(): void {
    const a = Number(first.input.value);
    const b = Number(second.input.value);
    const total = a + b;
    const diff = Math.abs(a - b);
    const average = (a + b) / 2;
    const canEqualize =
      diff > 0 && diff % 2 === 0 && (average - config.min) % step === 0;

    first.output.textContent = String(a);
    second.output.textContent = String(b);
    first.syncStepButtons();
    second.syncStepButtons();

    transferToFirst.disabled = b - step < config.min || a + step > config.max;
    transferToSecond.disabled = a - step < config.min || b + step > config.max;
    transferCounter.textContent = `Տեղափոխման քայլեր՝ ${transferSteps}`;

    if (total === 0) {
      segmentA.style.width = '50%';
      segmentB.style.width = '50%';
      bar.classList.add('is-empty');
    } else {
      segmentA.style.width = `${(a / total) * 100}%`;
      segmentB.style.width = `${(b / total) * 100}%`;
      bar.classList.remove('is-empty');
    }

    labelA.textContent = a > 0 ? String(a) : '';
    labelB.textContent = b > 0 ? String(b) : '';
    labelA.style.opacity = total > 0 && a / total >= 0.14 ? '1' : '0';
    labelB.style.opacity = total > 0 && b / total >= 0.14 ? '1' : '0';
    bar.setAttribute(
      'aria-label',
      total === 0
        ? 'Մոդելը դատարկ է'
        : `${config.labels[0]}՝ ${a}, ${config.labels[1]}՝ ${b}, ամբողջը՝ ${total}`,
    );

    story.textContent =
      total === 0
        ? 'Երկու մասերն էլ դատարկ են։ Շարժիր սահիչները, որ մոդելը կենդանանա։'
        : `${config.labels[0]}ը ${formatValue(a, config.unit)} է, ${config.labels[1]}ը՝ ${formatValue(
            b,
            config.unit,
          )}։ Միասին՝ ${a} + ${b} = ${formatValue(total, config.unit)}։`;

    totalResult.value.textContent = formatValue(total, config.unit);
    diffResult.value.textContent = formatValue(diff, config.unit);

    if (diff === 0) {
      equalizeResult.value.textContent = 'Արդեն հավասար են';
      equalizeButton.disabled = true;
      note.textContent = 'Մասերը հավասար են, տեղափոխելու բան չկա։';
    } else if (canEqualize) {
      equalizeResult.value.textContent = `Տեղափոխիր ${formatValue(diff / 2, config.unit)}`;
      equalizeButton.disabled = false;
      note.textContent = `Փորձիր կոճակներով տեղափոխել ${step}-ական, մինչև երկուսն էլ դառնան ${formatValue(average, config.unit)}։`;
    } else {
      equalizeResult.value.textContent = 'Ոչ ամբողջ քանակ';
      equalizeButton.disabled = true;
      note.textContent =
        diff % 2 !== 0
          ? 'Տարբերությունը կենտ է․ ամբողջ միավորներով հավասարեցնել հնարավոր չէ։ Փոխիր արժեքներից մեկը։'
          : 'Ընտրված քայլով հավասարեցումը ամբողջ թիվ չի ստացվում։ Փոխիր արժեքները։';
    }

    missionCtrl.evaluate({ values: [a, b] });
  }

  first.input.addEventListener('input', render);
  second.input.addEventListener('input', render);
  transferToFirst.addEventListener('click', () => {
    const a = Number(first.input.value);
    const b = Number(second.input.value);
    if (b - step >= config.min && a + step <= config.max) {
      first.input.value = String(a + step);
      second.input.value = String(b - step);
      transferSteps += 1;
      render();
    }
  });
  transferToSecond.addEventListener('click', () => {
    const a = Number(first.input.value);
    const b = Number(second.input.value);
    if (a - step >= config.min && b + step <= config.max) {
      first.input.value = String(a - step);
      second.input.value = String(b + step);
      transferSteps += 1;
      render();
    }
  });
  equalizeButton.addEventListener('click', () => {
    const a = Number(first.input.value);
    const b = Number(second.input.value);
    const average = (a + b) / 2;
    first.input.value = String(average);
    second.input.value = String(average);
    render();
  });
  randomButton.addEventListener('click', () => {
    first.input.value = String(randomStepValue(config.min, config.max, step));
    second.input.value = String(randomStepValue(config.min, config.max, step));
    transferSteps = 0;
    render();
  });
  resetButton.addEventListener('click', () => {
    first.input.value = String(initialA);
    second.input.value = String(initialB);
    transferSteps = 0;
    render();
  });

  render();
  return wrap;
}

function renderPathBuilder(lab: PathBuilderLab): HTMLElement {
  const { config } = lab;
  const step = config.step ?? 1;
  const wrap = el('div', 'lab');
  const missionCtrl = createMissionController(lab.missions);
  if (missionCtrl.element) {
    wrap.append(missionCtrl.element);
  }

  const controls = el(
    'div',
    `lab-controls ${config.segments.length > 2 ? 'lab-controls-many' : ''}`,
  );
  const sliders = config.segments.map((segment, index) =>
    createSlider(
      segment.label,
      clamp(config.initial[index] ?? config.min, config.min, config.max),
      config.min,
      config.max,
      step,
      () => render(),
    ),
  );
  for (const slider of sliders) {
    controls.append(slider.field);
  }

  const visual = el('div', 'lab-visual');
  const bar = el('div', 'lab-bar');
  bar.setAttribute('role', 'img');
  const segments = sliders.map((_slider, index) => {
    const tone = config.segments[index]?.tone ?? fallbackTones[index % fallbackTones.length] ?? 'a';
    const segment = el('div', `lab-segment lab-segment-${tone}`);
    const label = el('span', 'lab-segment-label');
    segment.append(label);
    bar.append(segment);
    return { segment, label };
  });
  const story = el('p', 'lab-story');
  story.setAttribute('aria-live', 'polite');
  visual.append(bar, story);

  const results = el('div', 'lab-results');
  const totalResult = makeResultCard(config.totalLabel ?? 'Ամբողջը');
  const largestResult = makeResultCard('Ամենամեծ մասը');
  const diffResult = makeResultCard('Տարբերությունը');
  results.append(totalResult.card, largestResult.card, diffResult.card);

  const actions = el('div', 'lab-actions');
  const randomButton = el('button', 'btn btn-primary', 'Պատահական արժեքներ');
  randomButton.type = 'button';
  const resetButton = el('button', 'btn btn-ghost', 'Վերականգնել սկզբնականը');
  resetButton.type = 'button';
  actions.append(randomButton, resetButton);

  const note = el('p', 'lab-note');
  note.setAttribute('aria-live', 'polite');

  wrap.append(controls, visual, results, actions, note);

  function render(): void {
    const values = sliders.map((slider) => Number(slider.input.value));
    const total = values.reduce((sum, value) => sum + value, 0);
    const largestIndex = values.reduce(
      (best, value, index) => (value > (values[best] ?? 0) ? index : best),
      0,
    );
    const smallestIndex = values.reduce(
      (best, value, index) => (value < (values[best] ?? 0) ? index : best),
      0,
    );
    const largest = values[largestIndex] ?? 0;
    const smallest = values[smallestIndex] ?? 0;

    sliders.forEach((slider, index) => {
      slider.output.textContent = String(values[index]);
      slider.syncStepButtons();
      const segment = segments[index];
      const value = values[index] ?? 0;
      if (!segment) {
        return;
      }
      if (total === 0) {
        segment.segment.style.width = `${100 / values.length}%`;
        bar.classList.add('is-empty');
      } else {
        const percent = (value / total) * 100;
        segment.segment.style.width = `${percent}%`;
        segment.label.style.opacity = percent >= 14 ? '1' : '0';
        bar.classList.remove('is-empty');
      }
      segment.label.textContent = value > 0 ? String(value) : '';
      segment.segment.title = `${config.segments[index]?.label ?? ''}՝ ${formatValue(
        value,
        config.unit,
      )}`;
    });

    if (total === 0) {
      bar.classList.add('is-empty');
    }

    bar.setAttribute(
      'aria-label',
      config.segments
        .map((segment, index) => `${segment.label}՝ ${values[index] ?? 0}`)
        .join(', '),
    );

    story.textContent = `${config.segments
      .map((segment, index) => `${segment.label}՝ ${formatValue(values[index] ?? 0, config.unit)}`)
      .join(' · ')}։ Միասին՝ ${formatValue(total, config.unit)}։`;

    totalResult.value.textContent = formatValue(total, config.unit);
    largestResult.value.textContent = `${formatValue(largest, config.unit)} (${
      config.segments[largestIndex]?.label ?? ''
    })`;
    diffResult.value.textContent = formatValue(largest - smallest, config.unit);

    if (total === 0) {
      note.textContent = 'Բոլոր հատվածները դատարկ են։ Շարժիր սահիչները։';
    } else if (largest === smallest) {
      note.textContent = 'Բոլոր հատվածները հավասար են։';
    } else {
      note.textContent = `Ամենամեծ մասը ${formatValue(
        largest,
        config.unit,
      )} է, ամենափոքրից ${formatValue(largest - smallest, config.unit)}-ով ավելի։`;
    }

    missionCtrl.evaluate({ values });
  }

  for (const slider of sliders) {
    slider.input.addEventListener('input', render);
  }
  randomButton.addEventListener('click', () => {
    for (const slider of sliders) {
      slider.input.value = String(randomStepValue(config.min, config.max, step));
    }
    render();
  });
  resetButton.addEventListener('click', () => {
    sliders.forEach((slider, index) => {
      slider.input.value = String(
        clamp(config.initial[index] ?? config.min, config.min, config.max),
      );
    });
    render();
  });

  render();
  return wrap;
}

function renderPlaceValue(lab: PlaceValueLab): HTMLElement {
  const { config } = lab;
  const digits = [...config.initialDigits];
  const wrap = el('div', 'lab');
  const missionCtrl = createMissionController(lab.missions);
  if (missionCtrl.element) {
    wrap.append(missionCtrl.element);
  }

  const columnsGrid = el('div', 'pv-grid');
  const columnViews = config.places.map((place, index) => {
    const tone = place.tone ?? fallbackTones[index % fallbackTones.length] ?? 'a';
    const card = el('div', `pv-column tone-${tone}`);
    card.append(el('span', 'pv-label', place.label));

    const controls = el('div', 'pv-controls');
    const incBtn = el('button', 'pv-btn', '▲');
    incBtn.type = 'button';
    incBtn.setAttribute('aria-label', `${place.label}՝ մեծացնել`);
    const digitBox = el('div', 'pv-digit', String(digits[index] ?? 0));
    const decBtn = el('button', 'pv-btn', '▼');
    decBtn.type = 'button';
    decBtn.setAttribute('aria-label', `${place.label}՝ փոքրացնել`);
    controls.append(incBtn, digitBox, decBtn);

    const contribution = el('span', 'pv-contribution');
    card.append(controls, contribution);
    columnsGrid.append(card);

    incBtn.addEventListener('click', () => {
      digits[index] = ((digits[index] ?? 0) + 1) % 10;
      render();
    });
    decBtn.addEventListener('click', () => {
      digits[index] = ((digits[index] ?? 0) + 9) % 10;
      render();
    });

    return { digitBox, contribution };
  });

  const summary = el('div', 'pv-summary');
  const composedCard = makeResultCard('Ստացված թիվը');
  const expandedCard = makeResultCard('Կարգային գումարելիներով', true);
  summary.append(composedCard.card, expandedCard.card);

  const actions = el('div', 'lab-actions');
  const randomButton = el('button', 'btn btn-primary', 'Պատահական թիվ');
  randomButton.type = 'button';
  const resetButton = el('button', 'btn btn-ghost', 'Վերականգնել սկզբնականը');
  resetButton.type = 'button';
  actions.append(randomButton, resetButton);

  wrap.append(columnsGrid, summary, actions);

  function render(): void {
    const contributions = config.places.map(
      (place, index) => (digits[index] ?? 0) * place.multiplier,
    );
    const total = contributions.reduce((sum, value) => sum + value, 0);

    config.places.forEach((place, index) => {
      const view = columnViews[index];
      const digit = digits[index] ?? 0;
      if (!view) {
        return;
      }
      view.digitBox.textContent = String(digit);
      view.contribution.textContent = `${digit} × ${formatGroupedNumber(place.multiplier)} = ${formatGroupedNumber(digit * place.multiplier)}`;
    });

    composedCard.value.textContent = formatGroupedNumber(total);
    const nonZeroTerms = contributions
      .filter((value) => value > 0)
      .map((value) => formatGroupedNumber(value));
    expandedCard.value.textContent = nonZeroTerms.length > 0 ? nonZeroTerms.join(' + ') : '0';

    missionCtrl.evaluate({ values: [...digits], composed: total });
  }

  randomButton.addEventListener('click', () => {
    digits.forEach((_d, index) => {
      digits[index] = index === 0 ? randomStepValue(1, 9, 1) : randomStepValue(0, 9, 1);
    });
    render();
  });
  resetButton.addEventListener('click', () => {
    config.initialDigits.forEach((digit, index) => {
      digits[index] = digit;
    });
    render();
  });

  render();
  return wrap;
}

function renderNumberLine(lab: NumberLineLab): HTMLElement {
  const { config } = lab;
  const step = config.step ?? 1;
  const majorStep = config.majorStep ?? step * 5;
  let current = clamp(config.initial, config.min, config.max);

  const wrap = el('div', 'lab');
  const missionCtrl = createMissionController(lab.missions);
  if (missionCtrl.element) {
    wrap.append(missionCtrl.element);
  }

  const lineBox = el('div', 'nl-box');
  const track = el('div', 'nl-track');
  const roundBracket = el('div', 'nl-round-zone');
  const comparePin = el('div', 'nl-pin is-compare');
  const currentPin = el('div', 'nl-pin is-current');
  const currentBadge = el('span', 'nl-pin-badge');
  currentPin.append(currentBadge);
  track.append(roundBracket, comparePin, currentPin);

  const ticksHost = el('div', 'nl-ticks');
  const tickCount = Math.floor((config.max - config.min) / step);
  const labelEvery = Math.max(1, Math.round(tickCount / 10));

  for (let i = 0; i <= tickCount; i += 1) {
    const val = config.min + i * step;
    const percent = ((val - config.min) / (config.max - config.min)) * 100;
    const isMajor = (val - config.min) % majorStep === 0 || i === 0 || i === tickCount;
    const tickBtn = el('button', `nl-tick${isMajor ? ' is-major' : ''}`);
    tickBtn.type = 'button';
    tickBtn.style.left = `${percent}%`;
    tickBtn.setAttribute('aria-label', String(val));
    if (i % labelEvery === 0 || i === tickCount) {
      tickBtn.append(el('span', 'nl-tick-label', String(val)));
    }
    tickBtn.addEventListener('click', () => {
      current = val;
      render();
    });
    ticksHost.append(tickBtn);
  }

  lineBox.append(track, ticksHost);

  const jumpRow = el('div', 'nl-jumps');
  const jumpValues = [-majorStep, -step, step, majorStep];
  const jumpButtons = jumpValues.map((delta) => {
    const btn = el('button', 'btn btn-outline', delta > 0 ? `+${delta}` : String(delta));
    btn.type = 'button';
    btn.addEventListener('click', () => {
      current = clamp(current + delta, config.min, config.max);
      render();
    });
    jumpRow.append(btn);
    return { btn, delta };
  });

  const results = el('div', 'lab-results');
  const currentResult = makeResultCard(config.label ?? 'Ընտրված կետը');
  const secondResult = makeResultCard(
    config.roundTo
      ? `Կլորացում (${config.roundTo}-ի)`
      : config.compareTo !== undefined
        ? 'Համեմատություն'
        : 'Սկզբից հեռավորությունը',
  );
  const thirdResult = makeResultCard(
    config.roundTo
      ? 'Մոտակա սահմանները'
      : config.compareTo !== undefined
        ? 'Տարբերությունը'
        : 'Մինչև վերջ',
  );
  results.append(currentResult.card, secondResult.card, thirdResult.card);

  const note = el('p', 'lab-note');
  note.setAttribute('aria-live', 'polite');

  const actions = el('div', 'lab-actions');
  const randomBtn = el('button', 'btn btn-primary', 'Պատահական կետ');
  randomBtn.type = 'button';
  const resetBtn = el('button', 'btn btn-ghost', 'Վերականգնել սկզբնականը');
  resetBtn.type = 'button';
  actions.append(randomBtn, resetBtn);

  wrap.append(lineBox, jumpRow, results, note, actions);

  function render(): void {
    const span = config.max - config.min;
    const pct = ((current - config.min) / span) * 100;
    currentPin.style.left = `${pct}%`;
    currentBadge.textContent = formatValue(current, config.unit);

    jumpButtons.forEach(({ btn, delta }) => {
      btn.disabled = current + delta < config.min || current + delta > config.max;
    });

    currentResult.value.textContent = formatValue(current, config.unit);

    if (config.compareTo !== undefined) {
      const comparePct = ((config.compareTo - config.min) / span) * 100;
      comparePin.hidden = false;
      comparePin.style.left = `${comparePct}%`;
      comparePin.textContent = String(config.compareTo);
      const sign = current < config.compareTo ? '<' : current > config.compareTo ? '>' : '=';
      secondResult.value.textContent = `${current} ${sign} ${config.compareTo}`;
      thirdResult.value.textContent = formatValue(Math.abs(current - config.compareTo), config.unit);
      note.textContent =
        sign === '='
          ? `Կետերը համընկնում են՝ ${current} = ${config.compareTo}։`
          : sign === '>'
            ? `${current}-ը ճառագայթի վրա ավելի աջ է՝ մեծ է ${config.compareTo}-ից։`
            : `${current}-ը ճառագայթի վրա ավելի ձախ է՝ փոքր է ${config.compareTo}-ից։`;
    } else {
      comparePin.hidden = true;
    }

    if (config.roundTo) {
      const base = Math.floor(current / config.roundTo) * config.roundTo;
      const upper = base + config.roundTo;
      const distDown = current - base;
      const distUp = upper - current;
      const rounded = distUp <= distDown ? upper : base;
      const leftZone = clamp(((base - config.min) / span) * 100, 0, 100);
      const rightZone = clamp(((upper - config.min) / span) * 100, 0, 100);
      roundBracket.hidden = false;
      roundBracket.style.left = `${leftZone}%`;
      roundBracket.style.width = `${Math.max(0, rightZone - leftZone)}%`;

      secondResult.value.textContent = String(rounded);
      thirdResult.value.textContent = `${base} ↔ ${upper}`;
      note.textContent = `${current}-ը գտնվում է ${base}-ի և ${upper}-ի միջև (${base}-ից հեռու է ${distDown}-ով, ${upper}-ից՝ ${distUp}-ով)։ Ավելի մոտ է՝ ${rounded}։`;
    } else {
      roundBracket.hidden = true;
      if (config.compareTo === undefined) {
        secondResult.value.textContent = formatValue(current - config.min, config.unit);
        thirdResult.value.textContent = formatValue(config.max - current, config.unit);
        note.textContent = 'Սեղմիր ճառագայթի կետերի կամ քայլերի կոճակների վրա։';
      }
    }

    missionCtrl.evaluate({ values: [current], composed: current });
  }

  randomBtn.addEventListener('click', () => {
    current = randomStepValue(config.min, config.max, step);
    render();
  });
  resetBtn.addEventListener('click', () => {
    current = clamp(config.initial, config.min, config.max);
    render();
  });

  render();
  return wrap;
}

function renderFractionBuilder(lab: FractionBuilderLab): HTMLElement {
  const { config } = lab;
  let denominator = config.initialDenominator;
  let numerator = clamp(config.initialNumerator, 0, denominator);
  let shape: 'bar' | 'circle' = config.shape ?? 'bar';

  const wrap = el('div', 'lab');
  const missionCtrl = createMissionController(lab.missions);
  if (missionCtrl.element) {
    wrap.append(missionCtrl.element);
  }

  const topControls = el('div', 'frac-controls');
  const makeCounter = (label: string, onDec: () => void, onInc: () => void) => {
    const box = el('div', 'frac-counter');
    box.append(el('span', 'frac-counter-label', label));
    const row = el('div', 'frac-counter-row');
    const dec = el('button', 'lab-step-btn', '−');
    dec.type = 'button';
    const val = el('strong', 'frac-counter-val', '0');
    const inc = el('button', 'lab-step-btn', '+');
    inc.type = 'button';
    dec.addEventListener('click', onDec);
    inc.addEventListener('click', onInc);
    row.append(dec, val, inc);
    box.append(row);
    return { box, dec, inc, val };
  };

  const numCtrl = makeCounter(
    'Համարիչ (վերցրած մասեր)',
    () => {
      if (numerator > 0) {
        numerator -= 1;
        render();
      }
    },
    () => {
      if (numerator < denominator) {
        numerator += 1;
        render();
      }
    },
  );
  const denCtrl = makeCounter(
    'Հայտարար (ընդամենը մաս)',
    () => {
      if (denominator > 2) {
        denominator -= 1;
        numerator = Math.min(numerator, denominator);
        render();
      }
    },
    () => {
      if (denominator < config.maxDenominator) {
        denominator += 1;
        render();
      }
    },
  );

  const shapeToggle = el('div', 'frac-shape-toggle');
  const barModeBtn = el('button', 'btn btn-outline', 'Շերտ');
  barModeBtn.type = 'button';
  const circleModeBtn = el('button', 'btn btn-outline', 'Շրջան');
  circleModeBtn.type = 'button';
  shapeToggle.append(barModeBtn, circleModeBtn);
  topControls.append(numCtrl.box, denCtrl.box, shapeToggle);

  const visualHost = el('div', 'frac-visual-host');
  const results = el('div', 'lab-results');
  const fractionCard = makeResultCard('Կոտորակը');
  const remainingCard = makeResultCard('Մնացած մասը');
  const halfCompareCard = makeResultCard('Համեմատում կեսի հետ');
  results.append(fractionCard.card, remainingCard.card, halfCompareCard.card);

  const note = el('p', 'lab-note', 'Սեղմիր մասերի վրա՝ ներկելու կամ մաքրելու համար։');

  wrap.append(topControls, visualHost, results, note);

  const renderBarPieces = (): HTMLElement => {
    const grid = el('div', 'frac-bar');
    for (let i = 0; i < denominator; i += 1) {
      const filled = i < numerator;
      const cell = el('button', `frac-slice${filled ? ' is-filled' : ''}`, String(i + 1));
      cell.type = 'button';
      cell.setAttribute('aria-pressed', String(filled));
      cell.addEventListener('click', () => {
        numerator = i + 1 === numerator ? i : i + 1;
        render();
      });
      grid.append(cell);
    }
    return grid;
  };

  const renderCirclePieces = (): HTMLElement => {
    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('viewBox', '0 0 220 220');
    svg.setAttribute('class', 'frac-circle-svg');
    const cx = 110;
    const cy = 110;
    const r = 92;

    for (let i = 0; i < denominator; i += 1) {
      const startAngle = (i / denominator) * Math.PI * 2 - Math.PI / 2;
      const endAngle = ((i + 1) / denominator) * Math.PI * 2 - Math.PI / 2;
      const x1 = cx + r * Math.cos(startAngle);
      const y1 = cy + r * Math.sin(startAngle);
      const x2 = cx + r * Math.cos(endAngle);
      const y2 = cy + r * Math.sin(endAngle);
      const largeArc = endAngle - startAngle > Math.PI ? 1 : 0;

      const path = document.createElementNS(svgNS, 'path');
      path.setAttribute(
        'd',
        `M ${cx} ${cy} L ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z`,
      );
      path.setAttribute('class', `frac-pie-slice${i < numerator ? ' is-filled' : ''}`);
      path.addEventListener('click', () => {
        numerator = i + 1 === numerator ? i : i + 1;
        render();
      });
      svg.append(path);
    }
    return svg as unknown as HTMLElement;
  };

  function render(): void {
    numCtrl.val.textContent = String(numerator);
    numCtrl.dec.disabled = numerator <= 0;
    numCtrl.inc.disabled = numerator >= denominator;

    denCtrl.val.textContent = String(denominator);
    denCtrl.dec.disabled = denominator <= 2;
    denCtrl.inc.disabled = denominator >= config.maxDenominator;

    barModeBtn.classList.toggle('is-active', shape === 'bar');
    circleModeBtn.classList.toggle('is-active', shape === 'circle');

    visualHost.replaceChildren(shape === 'circle' ? renderCirclePieces() : renderBarPieces());

    fractionCard.value.textContent = `${numerator} / ${denominator}`;
    remainingCard.value.textContent = `${denominator - numerator} / ${denominator}`;
    const doubleNum = numerator * 2;
    halfCompareCard.value.textContent =
      doubleNum === denominator ? '= 1/2 (ուղիղ կեսը)' : doubleNum < denominator ? '< 1/2' : '> 1/2';

    missionCtrl.evaluate({
      values: [numerator, denominator],
      fraction: { numerator, denominator },
    });
  }

  barModeBtn.addEventListener('click', () => {
    shape = 'bar';
    render();
  });
  circleModeBtn.addEventListener('click', () => {
    shape = 'circle';
    render();
  });

  render();
  return wrap;
}

function renderAreaGrid(lab: AreaGridLab): HTMLElement {
  const { config } = lab;
  let width = config.initialWidth;
  let height = config.initialHeight;
  const unit = config.unit ?? 'միավոր';

  const wrap = el('div', 'lab');
  const missionCtrl = createMissionController(lab.missions);
  if (missionCtrl.element) {
    wrap.append(missionCtrl.element);
  }

  const controls = el('div', 'frac-controls');
  const makeDim = (label: string, onDec: () => void, onInc: () => void) => {
    const box = el('div', 'frac-counter');
    box.append(el('span', 'frac-counter-label', label));
    const row = el('div', 'frac-counter-row');
    const dec = el('button', 'lab-step-btn', '−');
    dec.type = 'button';
    const val = el('strong', 'frac-counter-val', '0');
    const inc = el('button', 'lab-step-btn', '+');
    inc.type = 'button';
    dec.addEventListener('click', onDec);
    inc.addEventListener('click', onInc);
    row.append(dec, val, inc);
    box.append(row);
    return { box, dec, inc, val };
  };

  const wCtrl = makeDim(
    `Լայնություն (${unit})`,
    () => {
      if (width > 1) {
        width -= 1;
        render();
      }
    },
    () => {
      if (width < config.maxWidth) {
        width += 1;
        render();
      }
    },
  );
  const hCtrl = makeDim(
    `Բարձրություն (${unit})`,
    () => {
      if (height > 1) {
        height -= 1;
        render();
      }
    },
    () => {
      if (height < config.maxHeight) {
        height += 1;
        render();
      }
    },
  );
  controls.append(wCtrl.box, hCtrl.box);

  const grid = el('div', 'area-grid');
  grid.style.gridTemplateColumns = `repeat(${config.maxWidth}, minmax(0, 1fr))`;

  const cells: HTMLButtonElement[][] = [];
  for (let r = 1; r <= config.maxHeight; r += 1) {
    const rowCells: HTMLButtonElement[] = [];
    for (let c = 1; c <= config.maxWidth; c += 1) {
      const cell = el('button', 'area-cell');
      cell.type = 'button';
      cell.setAttribute('aria-label', `${c} × ${r}`);
      cell.addEventListener('click', () => {
        width = c;
        height = r;
        render();
      });
      grid.append(cell);
      rowCells.push(cell);
    }
    cells.push(rowCells);
  }

  const results = el('div', 'lab-results');
  const dimsCard = makeResultCard('Կողմերը');
  const areaCard = makeResultCard('Մակերեսը');
  const perimeterCard = makeResultCard('Պարագիծը');
  results.append(dimsCard.card, areaCard.card, perimeterCard.card);

  const note = el('p', 'lab-note');
  wrap.append(controls, grid, results, note);

  function render(): void {
    wCtrl.val.textContent = String(width);
    wCtrl.dec.disabled = width <= 1;
    wCtrl.inc.disabled = width >= config.maxWidth;

    hCtrl.val.textContent = String(height);
    hCtrl.dec.disabled = height <= 1;
    hCtrl.inc.disabled = height >= config.maxHeight;

    for (let r = 1; r <= config.maxHeight; r += 1) {
      for (let c = 1; c <= config.maxWidth; c += 1) {
        const cell = cells[r - 1]?.[c - 1];
        if (!cell) {
          continue;
        }
        cell.classList.toggle('is-active', c <= width && r <= height);
      }
    }

    const area = width * height;
    const perimeter = 2 * (width + height);
    dimsCard.value.textContent = `${width} × ${height} ${unit}`;
    areaCard.value.textContent = `${area} քառ. ${unit}`;
    perimeterCard.value.textContent = `${perimeter} ${unit}`;
    note.textContent = `Սեղմիր ցանցի որևէ վանդակի վրա․ մակերեսը = ${width} × ${height} = ${area}, պարագիծը = 2 × (${width} + ${height}) = ${perimeter}։`;

    missionCtrl.evaluate({ values: [width, height], rect: { width, height } });
  }

  render();
  return wrap;
}

export function renderLab(lab: LabConfig, container: HTMLElement): void {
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
  }
}
