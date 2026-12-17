import type {
  ArithmeticGridAidId,
  ArithmeticGridAids,
  ArithmeticGridModeId,
} from '../types/schema';

export type MathGridModeId = ArithmeticGridModeId;
export type MathGridAidId = ArithmeticGridAidId;
export type MathGridAids = ArithmeticGridAids;

export type MathGridLayoutConvention =
  | 'free'
  | 'right-aligned'
  | 'long-division'
  | 'stacked';

export interface MathGridMode {
  id: MathGridModeId;
  label: string;
  /** Single-character pattern accepted in editable cells and pasted content. */
  allowedCharacters: RegExp;
  /** Child-facing description of the allowed characters, used in messages. */
  allowedHint: string;
  /** Short description of the notation this mode is designed for. */
  notation: string;
  /** Layout convention advertised to callers and used for mode styling. */
  layout: MathGridLayoutConvention;
  /** Accessible name used when the caller does not provide one. */
  ariaLabel: string;
  /** Visual aids that fit this mode. Aids remain opt-in through options.aids. */
  recommendedAids: MathGridAidId[];
}

const MATH_GRID_MODES: Record<MathGridModeId, MathGridMode> = {
  free: {
    id: 'free',
    label: 'Ազատ գրառում',
    allowedCharacters: /^[0-9+\-−*×·/÷=():]$/u,
    allowedHint: 'թվանշաններն ու գործողության նշանները',
    notation: 'Թվանշաններ, գործողության նշաններ և փակագծեր։',
    layout: 'free',
    ariaLabel: 'Վանդակավոր թվաբանական գրառում',
    recommendedAids: [],
  },
  addition: {
    id: 'addition',
    label: 'Գումարում',
    allowedCharacters: /^[0-9+]$/u,
    allowedHint: 'թվանշանները և + նշանը',
    notation: 'Թվանշաններ և + նշան՝ սյունակով գումարման համար։',
    layout: 'right-aligned',
    ariaLabel: 'Սյունակով գումարման վանդակավոր գրառում',
    recommendedAids: ['placeValueAlignment', 'activeColumn', 'carryMarks'],
  },
  subtraction: {
    id: 'subtraction',
    label: 'Հանում',
    allowedCharacters: /^[0-9\-−]$/u,
    allowedHint: 'թվանշանները և − նշանը',
    notation: 'Թվանշաններ և − կամ - նշան՝ սյունակով հանման համար։',
    layout: 'right-aligned',
    ariaLabel: 'Սյունակով հանման վանդակավոր գրառում',
    recommendedAids: ['placeValueAlignment', 'activeColumn', 'borrowMarks'],
  },
  multiplication: {
    id: 'multiplication',
    label: 'Բազմապատկում',
    allowedCharacters: /^[0-9*×·]$/u,
    allowedHint: 'թվանշանները և × նշանը',
    notation: 'Թվանշաններ և ×, * կամ · նշան՝ սյունակով բազմապատկման համար։',
    layout: 'right-aligned',
    ariaLabel: 'Սյունակով բազմապատկման վանդակավոր գրառում',
    recommendedAids: ['placeValueAlignment', 'activeColumn', 'partialProducts'],
  },
  division: {
    id: 'division',
    label: 'Բաժանում',
    allowedCharacters: /^[0-9:/÷)\-−]$/u,
    allowedHint: 'թվանշանները, : կամ ÷ նշանը, ) փակագիծը և − նշանը',
    notation: 'Թվանշաններ, : կամ ÷ նշան, ) փակագիծ և − նշան՝ անկյունով բաժանման համար։',
    layout: 'long-division',
    ariaLabel: 'Անկյունով բաժանման վանդակավոր գրառում',
    recommendedAids: ['division', 'activeColumn'],
  },
  fraction: {
    id: 'fraction',
    label: 'Կոտորակ',
    allowedCharacters: /^[0-9/:÷\-−]$/u,
    allowedHint: 'թվանշանները և /, : կամ ÷ նշանները',
    notation: 'Թվանշաններ և կոտորակի գծի կամ բաժանման նշաններ։',
    layout: 'stacked',
    ariaLabel: 'Կոտորակի վանդակավոր գրառում',
    recommendedAids: ['fractionBar'],
  },
};

export function getMathGridMode(mode: MathGridModeId = 'free'): MathGridMode {
  return MATH_GRID_MODES[mode] ?? MATH_GRID_MODES.free;
}

export function resolveMathGridMode(
  mode: MathGridModeId | MathGridMode | undefined,
): MathGridMode {
  if (!mode) return MATH_GRID_MODES.free;
  if (typeof mode === 'string') return getMathGridMode(mode);
  return mode;
}

export function isMathGridCharacterAllowed(mode: MathGridMode, character: string): boolean {
  if (Array.from(character).length !== 1) return false;
  return mode.allowedCharacters.test(character);
}
