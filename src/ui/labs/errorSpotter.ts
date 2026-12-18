import type { ErrorSpotterLab, ErrorSpotterScenario, LabPreset } from '../../types/schema';
import { el, svgIcon } from '../dom';
import { renderMascot } from '../Mascot';
import { createMissionController, type LabRenderOptions } from './missionController';
import { createPresetBar, makeResultCard } from './shared';

function findInitialScenarioIndex(
  scenarios: ErrorSpotterScenario[],
  initialScenario?: string,
): number {
  if (!initialScenario) {
    return 0;
  }
  const index = scenarios.findIndex((scenario) => scenario.id === initialScenario);
  return index >= 0 ? index : 0;
}

export function renderErrorSpotter(lab: ErrorSpotterLab, options?: LabRenderOptions): HTMLElement {
  const { config } = lab;
  const scenarios = config.scenarios;
  let scenarioIndex = findInitialScenarioIndex(scenarios, config.initialScenario);
  let selectedStepId: string | null = null;

  const wrap = el('div', 'lab');
  const missionCtrl = createMissionController(lab.missions, options);
  if (missionCtrl.element) {
    wrap.append(missionCtrl.element);
  }

  const scenarioHeader = el('div', 'es-scenario');
  const scenarioTop = el('div', 'es-scenario-top');
  const scenarioTitle = el('h3', 'es-scenario-title');
  const scenarioCount = el('span', 'es-scenario-count');
  scenarioTop.append(scenarioTitle, scenarioCount);
  if (lab.mascot) {
    const mascot = renderMascot({ ...lab.mascot, size: 'small' });
    mascot.classList.add('es-mascot');
    scenarioTop.append(mascot);
  }
  const scenarioProblem = el('p', 'es-problem');
  const scenarioQuestion = el('p', 'es-question');
  scenarioHeader.append(scenarioTop, scenarioProblem, scenarioQuestion);

  let scenarioSelect: HTMLSelectElement | null = null;
  if (scenarios.length > 1) {
    const selectField = el('label', 'uc-select-field es-select-field');
    selectField.append(el('span', 'uc-select-label', 'Ընտրիր լուծումը'));
    scenarioSelect = el('select', 'uc-select');
    scenarioSelect.setAttribute('aria-label', 'Ընտրիր լուծումը');
    scenarios.forEach((scenario, index) => {
      const option = document.createElement('option');
      option.value = String(index);
      option.textContent = scenario.title;
      scenarioSelect?.append(option);
    });
    scenarioSelect.addEventListener('change', () => {
      scenarioIndex = Number(scenarioSelect?.value ?? 0);
      selectedStepId = null;
      render();
    });
    selectField.append(scenarioSelect);
    scenarioHeader.append(selectField);
  }

  const stepsHost = el('div', 'es-steps');
  const feedback = el('div', 'es-feedback');
  feedback.hidden = true;
  feedback.setAttribute('aria-live', 'polite');

  const results = el('div', 'lab-results');
  const selectedCard = makeResultCard('Ընտրված քայլ');
  const statusCard = makeResultCard('Կարգավիճակ');
  const totalCard = makeResultCard('Քայլերի քանակը');
  results.append(selectedCard.card, statusCard.card, totalCard.card);

  const actions = el('div', 'lab-actions');
  const resetButton = el('button', 'btn btn-ghost', 'Վերականգնել սկզբնական վիճակը');
  resetButton.type = 'button';
  actions.append(resetButton);

  const applyPreset = (preset: LabPreset): void => {
    if (preset.scenarioId) {
      const index = scenarios.findIndex((scenario) => scenario.id === preset.scenarioId);
      if (index >= 0) {
        scenarioIndex = index;
        selectedStepId = null;
      }
    }
    render();
  };
  const presetBar = createPresetBar(lab.presets, applyPreset);

  wrap.append(scenarioHeader, stepsHost, feedback, results, actions);
  if (presetBar) {
    wrap.insertBefore(presetBar, scenarioHeader);
  }

  function render(): void {
    const scenario = scenarios[scenarioIndex] ?? scenarios[0];
    if (!scenario) {
      return;
    }
    if (scenarioSelect) {
      scenarioSelect.value = String(scenarioIndex);
    }
    scenarioTitle.textContent = scenario.title;
    scenarioCount.textContent = `Լուծում ${scenarioIndex + 1} / ${scenarios.length}`;
    scenarioProblem.textContent = scenario.problem;
    scenarioQuestion.textContent = scenario.question;

    stepsHost.replaceChildren();
    scenario.steps.forEach((step, index) => {
      const isSelected = selectedStepId === step.id;
      const button = el(
        'button',
        `es-step${isSelected ? (step.correct ? ' is-correct' : ' is-error') : ''}`,
      );
      button.type = 'button';
      button.setAttribute('aria-pressed', String(isSelected));
      button.append(
        el('span', 'es-step-number', String(index + 1)),
        el('span', 'es-step-text', step.text),
      );
      button.addEventListener('click', () => {
        selectedStepId = step.id;
        render();
      });
      stepsHost.append(button);
    });

    const selectedStep = scenario.steps.find((step) => step.id === selectedStepId);
    feedback.hidden = selectedStep === undefined;
    if (selectedStep) {
      feedback.className = `es-feedback ${selectedStep.correct ? 'is-correct' : 'is-error'}`;
      feedback.replaceChildren(
        svgIcon(selectedStep.correct ? 'check' : 'hint', 'feedback-icon'),
        el(
          'span',
          undefined,
          `${selectedStep.correct ? 'Այս քայլը ճիշտ է։' : 'Գտար սխալ քայլը։'} ${selectedStep.explanation}`,
        ),
      );
    }

    selectedCard.value.textContent = selectedStep
      ? `Քայլ ${scenario.steps.indexOf(selectedStep) + 1}`
      : 'Դեռ չընտրված';
    statusCard.value.textContent = selectedStep
      ? selectedStep.correct
        ? 'Ճիշտ քայլ'
        : 'Սխալ քայլ'
      : 'Սպասում է';
    totalCard.value.textContent = `${scenario.steps.length} քայլ`;

    missionCtrl.evaluate({
      values: [],
      selectedStepId,
      scenarioIndex,
    });
  }

  resetButton.addEventListener('click', () => {
    scenarioIndex = findInitialScenarioIndex(scenarios, config.initialScenario);
    selectedStepId = null;
    render();
  });

  render();
  return wrap;
}
