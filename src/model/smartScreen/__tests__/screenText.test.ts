import {describe, expect, it} from 'vitest';
import {
  actionFunction,
  clockDigits,
  clockStartDelay,
  pressSteps,
  SCREEN_ACTIONS,
  showCommand,
} from '../actions';
import {
  applySubstitutes,
  baseOf,
  charHint,
  hasTextErrors,
  stepsBetween,
  textHash,
  validateMessage,
} from '../characters';
import {displaySchema} from '../display';
import {
  DEFAULT_PROFILE_ID,
  getProfile,
  ScreenProfile,
  unverifiedValues,
} from '../profile';
import {markSlot, slotStatus} from '../status';

const profile = getProfile(DEFAULT_PROFILE_ID);

const withProfile = (change: Partial<ScreenProfile>): ScreenProfile => ({
  ...profile,
  ...change,
});

describe('screen profile', () => {
  it('loads the Train-Tech profile with the measured character set', () => {
    expect(profile.id).toBe('train-tech-smart-screen');
    const chars = profile.charset.value.map((entry) => entry.char).join('');
    expect(chars.startsWith('ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÜß0123456789_')).toBe(
      true,
    );
    expect(chars.endsWith('@ ')).toBe(true);
    expect(profile.charset.verified).toBe(true);
  });

  it('falls back to the default profile for an unknown id', () => {
    expect(getProfile('from-a-newer-lever').id).toBe(DEFAULT_PROFILE_ID);
  });

  it('lists the values still to measure', () => {
    const open = unverifiedValues(profile);
    expect(open).toContain('topWidth');
    expect(open).toContain('lowerCase');
    expect(open).not.toContain('charset');
  });
});

describe('screen actions', () => {
  it('maps every named action to a function of the profile', () => {
    for (const action of SCREEN_ACTIONS) {
      const index = actionFunction(profile, action);
      expect(index).toBeGreaterThanOrEqual(0);
      expect(index).toBeLessThanOrEqual(28);
    }
    expect(actionFunction(profile, 'openMenu')).toBe(8);
    expect(actionFunction(profile, 'slotNext')).toBe(5);
    expect(actionFunction(profile, 'charUp')).toBe(4);
    expect(actionFunction(profile, 'clock')).toBe(0);
  });

  it('given every change counts, presses with one change from the last state', () => {
    expect(pressSteps(profile, 9900, 4, undefined)).toEqual([
      {kind: 'function', address: 9900, index: 4, state: 'on'},
    ]);
    expect(pressSteps(profile, 9900, 4, true)).toEqual([
      {kind: 'function', address: 9900, index: 4, state: 'off'},
    ]);
  });

  it('given only "on" counts, presses with on then off', () => {
    const onOnly = withProfile({
      trigger: {value: 'onOnly', verified: true},
    });
    expect(pressSteps(onOnly, 55, 8, false).map((s) => s.state)).toEqual([
      'on',
      'off',
    ]);
    expect(pressSteps(onOnly, 55, 8, true).map((s) => s.state)).toEqual([
      'off',
      'on',
      'off',
    ]);
  });

  it('shows A and B by direction and C–J by F1–F8', () => {
    expect(showCommand(profile, 'A')).toEqual({
      kind: 'direction',
      forward: true,
    });
    expect(showCommand(profile, 'B')).toEqual({
      kind: 'direction',
      forward: false,
    });
    expect(showCommand(profile, 'C')).toEqual({kind: 'function', index: 1});
    expect(showCommand(profile, 'J')).toEqual({kind: 'function', index: 8});
  });

  it('turns a time of day into four digits', () => {
    expect(clockDigits(9, 5)).toEqual([0, 9, 0, 5]);
    expect(clockDigits(23, 59)).toEqual([2, 3, 5, 9]);
  });

  it('waits for the next minute when the digits would not fit in this one', () => {
    expect(clockStartDelay(10, 1600)).toBe(0);
    expect(clockStartDelay(58, 1600)).toBe(2200);
  });
});

describe('screen characters', () => {
  it('reaches lower case from the upper-case letter, and knows what it cannot show', () => {
    expect(baseOf(profile, 'Ö')).toEqual({base: 'Ö', toggleCase: false});
    expect(baseOf(profile, 'ä')).toEqual({base: 'Ä', toggleCase: true});
    expect(baseOf(profile, 'ß')).toEqual({base: 'ß', toggleCase: false});
    expect(baseOf(profile, 'å')).toBeUndefined();
    expect(baseOf(profile, '?')).toBeUndefined();
  });

  it('takes the shorter way round the character set', () => {
    expect(stepsBetween(profile, 'A', 'C')).toEqual({key: 'charUp', count: 2});
    // A → space: one step down, wrapping.
    expect(stepsBetween(profile, 'A', ' ')).toEqual({
      key: 'charDown',
      count: 1,
    });
    // + is in the set twice: the nearer one counts.
    expect(stepsBetween(profile, '#', '+')).toEqual({key: 'charUp', count: 1});
  });

  it('without wrapping, never steps past the ends', () => {
    const noWrap = withProfile({charsetWraps: {value: false, verified: true}});
    expect(stepsBetween(noWrap, 'A', ' ')).toEqual({
      key: 'charUp',
      count: profile.charset.value.length - 1,
    });
  });

  it('hints from a new position, and from the previous character when Duplicate is shorter', () => {
    expect(charHint(profile, 'B')).toEqual({
      char: 'B',
      base: 'B',
      toggleCase: false,
      fromStart: {key: 'charUp', count: 1},
    });
    expect(charHint(profile, 'ö', 'Ö')).toEqual({
      char: 'ö',
      base: 'Ö',
      toggleCase: true,
      fromStart: {key: 'charUp', count: 27},
      fromPrevious: {key: 'charUp', count: 0, toggleCase: true},
    });
    expect(charHint(profile, '?')).toBeUndefined();
  });
});

describe('screen text validation', () => {
  it('given a message the screen can show, reports nothing', () => {
    expect(
      validateMessage(profile, {
        top: 'RAIDE 2',
        bottom: 'JUNA SAAPUU',
        clock: true,
      }),
    ).toEqual([]);
  });

  it('lists every character it cannot show, with a replacement when there is one', () => {
    const issues = validateMessage(profile, {
      top: 'ÅBO?',
      bottom: '50% / 2',
      clock: false,
    });
    expect(issues).toEqual([
      {kind: 'unsupported', line: 'top', char: 'Å', count: 1, substitute: 'A'},
      {kind: 'unsupported', line: 'top', char: '?', count: 1, substitute: '.'},
      {kind: 'unsupported', line: 'bottom', char: '%', count: 1},
      {
        kind: 'unsupported',
        line: 'bottom',
        char: '/',
        count: 1,
        substitute: '-',
      },
    ]);
    expect(hasTextErrors(issues)).toBe(true);
    expect(applySubstitutes(profile, 'ÅBO?')).toBe('ABO.');
    // Never dropped: a character with no replacement stays.
    expect(applySubstitutes(profile, '50%')).toBe('50%');
  });

  it('limits the top line by the clock, and the bottom line by its maximum', () => {
    const {withClock, withoutClock} = profile.topWidth.value;
    const exact = 'A'.repeat(withClock);
    expect(
      validateMessage(profile, {top: exact, bottom: '', clock: true}),
    ).toEqual([]);
    expect(
      validateMessage(profile, {top: exact + 'A', bottom: '', clock: true}),
    ).toEqual([
      {kind: 'tooLong', line: 'top', length: withClock + 1, max: withClock},
    ]);
    expect(
      validateMessage(profile, {
        top: 'A'.repeat(withoutClock),
        bottom: '',
        clock: false,
      }),
    ).toEqual([]);
    expect(
      validateMessage(profile, {
        top: '',
        bottom: 'Ä'.repeat(138),
        clock: false,
      }),
    ).toEqual([{kind: 'tooLong', line: 'bottom', length: 138, max: 137}]);
  });

  it('warns, without an error, that lower case is not measured yet', () => {
    const issues = validateMessage(profile, {
      top: 'Hämeenlinna',
      bottom: '',
      clock: false,
    });
    expect(issues).toEqual([{kind: 'lowerCaseUnverified', line: 'top'}]);
    expect(hasTextErrors(issues)).toBe(false);
  });

  it('hashes texts and the clock flag', () => {
    const a = textHash({top: 'A', bottom: 'B', clock: false});
    expect(a).toMatch(/^[0-9a-f]{8}$/);
    expect(textHash({top: 'A', bottom: 'B', clock: true})).not.toBe(a);
    expect(textHash({top: 'AB', bottom: '', clock: false})).not.toBe(a);
    expect(textHash({top: 'A', bottom: 'B', clock: false})).toBe(a);
  });
});

describe('slot status', () => {
  const display = displaySchema.parse({
    id: 's',
    name: 'S',
    messages: [{slot: 'A', top: 'RAIDE 1', bottom: '', clock: false}],
  });

  it('given nothing entered, says so', () => {
    expect(slotStatus(display, 'A')).toEqual({kind: 'never'});
  });

  it('given a slot marked entered, then changed in Lever, notices the change', () => {
    const at = new Date('2026-01-02T10:00:00Z');
    const marked = markSlot(display, 'A', 'programmed', at);
    expect(slotStatus(marked, 'A')).toEqual({
      kind: 'entered',
      at: '2026-01-02T10:00:00.000Z',
    });
    const changed = {
      ...marked,
      messages: marked.messages.map((m) =>
        m.slot === 'A' ? {...m, top: 'RAIDE 2'} : m,
      ),
    };
    expect(slotStatus(changed, 'A').kind).toBe('changed');
  });

  it('given a slot marked unknown, says unknown', () => {
    const marked = markSlot(display, 'B', 'unknown', new Date(0));
    expect(slotStatus(marked, 'B')).toEqual({
      kind: 'unknown',
      at: '1970-01-01T00:00:00.000Z',
    });
  });
});
