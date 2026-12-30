// Texts for a screen: which characters the profile can produce, checks
// before the operator enters a message, and hints for reaching a character
// with character up/down. PURE.
//
// The hints are counted from a known starting character (a new position, or
// the previous character after Duplicate). They are advice: Lever cannot
// see the screen, and the operator follows the screen, not the count.
import {DisplayMessage} from './display';
import {ScreenProfile} from './profile';

export type Line = 'top' | 'bottom';

const charsetChars = (profile: ScreenProfile): string[] =>
  profile.charset.value.map((entry) => entry.char);

// The character set entry a character is entered from, and whether case has
// to be switched after it. Undefined: the screen cannot show it.
export const baseOf = (
  profile: ScreenProfile,
  char: string,
): {base: string; toggleCase: boolean} | undefined => {
  const chars = charsetChars(profile);
  if (chars.includes(char)) {
    return {base: char, toggleCase: false};
  }
  if (profile.lowerCase.value.includes(char)) {
    const upper = char.toUpperCase();
    if (upper.length === 1 && chars.includes(upper)) {
      return {base: upper, toggleCase: true};
    }
  }
  return undefined;
};

export const canShow = (profile: ScreenProfile, char: string): boolean =>
  baseOf(profile, char) !== undefined;

export type StepHint = {key: 'charUp' | 'charDown'; count: number};

// The fewest presses from one character set entry to another (a character
// may be in the set twice: the nearest counts).
export const stepsBetween = (
  profile: ScreenProfile,
  from: string,
  to: string,
): StepHint | undefined => {
  const chars = charsetChars(profile);
  const n = chars.length;
  const wraps = profile.charsetWraps.value;
  const indexes = (char: string) =>
    chars.flatMap((c, index) => (c === char ? [index] : []));
  let best: StepHint | undefined;
  for (const f of indexes(from)) {
    for (const t of indexes(to)) {
      const up = wraps ? (t - f + n) % n : t >= f ? t - f : Infinity;
      const down = wraps ? (f - t + n) % n : f >= t ? f - t : Infinity;
      const hint: StepHint =
        up <= down
          ? {key: 'charUp', count: up}
          : {key: 'charDown', count: down};
      if (Number.isFinite(hint.count) && (!best || hint.count < best.count)) {
        best = hint;
      }
    }
  }
  return best;
};

export type CharHint = {
  char: string;
  base: string;
  toggleCase: boolean;
  // From the character a new position starts at.
  fromStart: StepHint;
  // From the previous character, after Duplicate copies it (when that is
  // shorter than starting from a new position).
  fromPrevious?: StepHint & {toggleCase: boolean};
};

export const charHint = (
  profile: ScreenProfile,
  char: string,
  previous?: string,
): CharHint | undefined => {
  const target = baseOf(profile, char);
  const start = profile.newPositionChar.value;
  const fromStart = target && stepsBetween(profile, start, target.base);
  if (!target || !fromStart) {
    return undefined;
  }
  const hint: CharHint = {
    char,
    base: target.base,
    toggleCase: target.toggleCase,
    fromStart,
  };
  const before = previous === undefined ? undefined : baseOf(profile, previous);
  if (before) {
    const steps = stepsBetween(profile, before.base, target.base);
    if (steps && steps.count < fromStart.count) {
      hint.fromPrevious = {
        ...steps,
        toggleCase: before.toggleCase !== target.toggleCase,
      };
    }
  }
  return hint;
};

export const lineLimit = (
  profile: ScreenProfile,
  line: Line,
  clock: boolean,
): number =>
  line === 'bottom'
    ? profile.bottomMax.value
    : clock
      ? profile.topWidth.value.withClock
      : profile.topWidth.value.withoutClock;

// Replacements offered for characters the screen cannot show. Only offered
// when the replacement itself can be shown; never applied without the
// operator choosing it.
const SUBSTITUTES: Record<string, string> = {
  å: 'a',
  Å: 'A',
  é: 'e',
  è: 'e',
  ê: 'e',
  É: 'E',
  È: 'E',
  à: 'a',
  á: 'a',
  â: 'a',
  À: 'A',
  Á: 'A',
  ó: 'o',
  ò: 'o',
  Ó: 'O',
  ú: 'u',
  Ú: 'U',
  í: 'i',
  Í: 'I',
  ç: 'c',
  Ç: 'C',
  ñ: 'n',
  Ñ: 'N',
  '/': '-',
  '?': '.',
  '*': '•',
  '–': '-',
  '—': '-',
  '"': "'",
  '’': "'",
  '‘': "'",
  '\t': ' ',
};

export const substituteFor = (
  profile: ScreenProfile,
  char: string,
): string | undefined => {
  const candidates = [
    SUBSTITUTES[char],
    char.toUpperCase(),
    char.toLowerCase(),
  ];
  return candidates.find(
    (candidate) =>
      candidate !== undefined &&
      candidate !== char &&
      candidate.length === 1 &&
      canShow(profile, candidate),
  );
};

export type TextIssue =
  | {
      kind: 'unsupported';
      line: Line;
      char: string;
      count: number;
      substitute?: string;
    }
  | {kind: 'tooLong'; line: Line; length: number; max: number}
  // Lower-case letters are used, and the profile has not measured them.
  | {kind: 'lowerCaseUnverified'; line: Line};

const lineIssues = (
  profile: ScreenProfile,
  line: Line,
  text: string,
  clock: boolean,
): TextIssue[] => {
  const issues: TextIssue[] = [];
  const chars = [...text];
  const unsupported = new Map<string, number>();
  let lower = false;
  for (const char of chars) {
    const base = baseOf(profile, char);
    if (!base) {
      unsupported.set(char, (unsupported.get(char) ?? 0) + 1);
    } else if (base.toggleCase) {
      lower = true;
    }
  }
  for (const [char, count] of unsupported) {
    const substitute = substituteFor(profile, char);
    issues.push({
      kind: 'unsupported',
      line,
      char,
      count,
      ...(substitute !== undefined ? {substitute} : {}),
    });
  }
  const max = lineLimit(profile, line, clock);
  if (chars.length > max) {
    issues.push({kind: 'tooLong', line, length: chars.length, max});
  }
  if (lower && !profile.lowerCase.verified) {
    issues.push({kind: 'lowerCaseUnverified', line});
  }
  return issues;
};

// Every problem with a message before it is entered: characters the screen
// cannot show (never dropped silently: each is listed, with a replacement
// when there is one) and lines that are too long.
export const validateMessage = (
  profile: ScreenProfile,
  message: Pick<DisplayMessage, 'top' | 'bottom' | 'clock'>,
): TextIssue[] => [
  ...lineIssues(profile, 'top', message.top, message.clock),
  ...lineIssues(profile, 'bottom', message.bottom, false),
];

// Errors stop "mark as entered"; lowerCaseUnverified is only a warning.
export const hasTextErrors = (issues: TextIssue[]): boolean =>
  issues.some((issue) => issue.kind !== 'lowerCaseUnverified');

// Replaces every character that has a substitute; others stay (and stay
// listed by validateMessage).
export const applySubstitutes = (
  profile: ScreenProfile,
  text: string,
): string =>
  [...text]
    .map((char) =>
      canShow(profile, char) ? char : (substituteFor(profile, char) ?? char),
    )
    .join('');

// Identifies a message's content (texts and clock), so a message changed
// after it was entered is noticed. FNV-1a, 32 bits, as hex.
export const textHash = (
  message: Pick<DisplayMessage, 'top' | 'bottom' | 'clock'>,
): string => {
  const text = `${message.top}\u0000${message.bottom}\u0000${message.clock ? 1 : 0}`;
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, '0');
};
