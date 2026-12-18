import type { ClockTimeLab, LabPreset } from '../../types/schema';
import { el } from '../dom';
import { createMissionController, type LabRenderOptions } from './missionController';
import { createCounter, createPresetBar, makeResultCard } from './shared';

export function renderClockTime(lab: ClockTimeLab, options?: LabRenderOptions): HTMLElement {
  const { config } = lab;
  let hour = config.initialHour;
  let minute = config.initialMinute;
  const wrap = el('div', 'lab');
  const missionCtrl = createMissionController(lab.missions, options);
  if (missionCtrl.element) wrap.append(missionCtrl.element);

  const controls = el('div', 'frac-controls');
  const hourCtrl = createCounter('Ժամ', () => { hour = hour === 0 ? 23 : hour - 1; render(); }, () => { hour = (hour + 1) % 24; render(); });
  const minuteCtrl = createCounter('Րոպե', () => { if (minute === 0) { if (hour > 0) hour -= 1; minute = 59; } else minute -= 1; render(); }, () => { minute = (minute + 1) % 60; if (minute === 0) hour = (hour + 1) % 24; render(); });
  controls.append(hourCtrl.box, minuteCtrl.box);

  const clock = el('div', 'clock-face');
  const hourHand = el('span', 'clock-hand clock-hour');
  const minuteHand = el('span', 'clock-hand clock-minute');
  const pin = el('span', 'clock-pin');
  clock.append(hourHand, minuteHand, pin);

  const results = el('div', 'lab-results');
  const timeCard = makeResultCard('Ժամանակ');
  const minutesCard = makeResultCard('Օրվա րոպե');
  const nextHourCard = makeResultCard('Մինչև հաջորդ ժամը');
  results.append(timeCard.card, minutesCard.card, nextHourCard.card);
  const actions = el('div', 'lab-actions');
  const reset = el('button', 'btn btn-ghost', 'Վերականգնել սկզբնական վիճակը');
  reset.type = 'button';
  actions.append(reset);

  const applyPreset = (preset: LabPreset): void => {
    if (!preset.values || preset.values.length < 2) return;
    hour = Math.max(0, Math.min(23, Math.round(preset.values[0] as number)));
    minute = Math.max(0, Math.min(59, Math.round(preset.values[1] as number)));
    render();
  };
  const presetBar = createPresetBar(lab.presets, applyPreset);
  wrap.append(controls, clock, results, actions);
  if (presetBar) wrap.insertBefore(presetBar, controls);

  function render(): void {
    hourCtrl.val.textContent = String(hour).padStart(2, '0');
    minuteCtrl.val.textContent = String(minute).padStart(2, '0');
    hourHand.style.transform = `rotate(${(hour % 12) * 30 + minute * 0.5}deg)`;
    minuteHand.style.transform = `rotate(${minute * 6}deg)`;
    timeCard.value.textContent = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
    const totalMinutes = hour * 60 + minute;
    minutesCard.value.textContent = String(totalMinutes);
    nextHourCard.value.textContent = minute === 0 ? '0 րոպե' : `${60 - minute} րոպե`;
    missionCtrl.evaluate({ values: [hour, minute], composed: totalMinutes, result: totalMinutes });
  }

  reset.addEventListener('click', () => { hour = config.initialHour; minute = config.initialMinute; render(); });
  render();
  return wrap;
}
