import type { ArithmeticGridLab } from '../../types/schema';
import { el } from '../dom';
import { getMathGridMode, renderMathGrid } from '../MathGrid';

const defaultNote =
  'Յուրաքանչյուր վանդակում գրիր մեկ թվանշան կամ գործողության նշան։ Սլաքներով շարժվիր վանդակների միջև, իսկ Shift+սլաքներով կամ քաշելով ընտրիր վանդակների միջակայքը։ Ընտրիր նույն տողի վանդակները հորիզոնական գծի, նույն սյան վանդակները՝ ուղղահայաց գծի համար։';

export function renderArithmeticGrid(lab: ArithmeticGridLab): HTMLElement {
  const { initialRows, initialColumns, mode, aids } = lab.config;
  const resolvedMode = mode ? getMathGridMode(mode) : undefined;
  const noteParts = [defaultNote];
  if (mode && mode !== 'free') {
    noteParts.push(getMathGridMode(mode).notation);
  }
  const wrap = el('div', 'lab');
  wrap.append(
    el('p', 'lab-note', noteParts.join(' ')),
    renderMathGrid(
      {
        rows: Array.from({ length: initialRows }, () => ' '.repeat(initialColumns)),
      },
      {
        editable: true,
        ariaLabel: resolvedMode?.ariaLabel ?? 'Խմբագրվող վանդակավոր էջ',
        mode,
        aids,
      },
    ),
  );
  return wrap;
}
