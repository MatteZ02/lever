// Screen actions: the named keys of the screen's menus, showing a message,
// and setting the clock, as function or direction commands. PURE.
//
// One action is one key press. With the profile's `everyChange` trigger a
// press is one change of the function (on if it was off, off if it was on),
// so a press is a single command; with `onOnly` it is on, then off.
import {Slot} from './display';
import {ScreenProfile} from './profile';

export const ACTION_GROUPS = {
  menu: ['openMenu', 'editMessage', 'editControls'],
  slots: ['slotPrevious', 'slotNext', 'slotOpen'],
  editor: [
    'cursorLeft',
    'cursorRight',
    'charDown',
    'charUp',
    'toggleCase',
    'duplicate',
    'delete',
    'erase',
    'clock',
    'save',
  ],
  controls: ['controlsLoco', 'controlsSettings'],
  settings: ['settingsClockAddress', 'settingsProgramAddress'],
  address: ['digitUp', 'nextDigit', 'digitSave'],
} as const;

export type ActionGroup = keyof typeof ACTION_GROUPS;
export type ScreenAction = (typeof ACTION_GROUPS)[ActionGroup][number];

export const SCREEN_ACTIONS = Object.values(ACTION_GROUPS).flat() as [
  ScreenAction,
  ...ScreenAction[],
];

export const actionGroup = (action: ScreenAction): ActionGroup =>
  (Object.keys(ACTION_GROUPS) as ActionGroup[]).find((group) =>
    (ACTION_GROUPS[group] as readonly string[]).includes(action),
  ) as ActionGroup;

// The function the action presses (on the programming address).
export const actionFunction = (
  profile: ScreenProfile,
  action: ScreenAction,
): number => {
  const keys = profile.keys[actionGroup(action)] as Record<string, number>;
  return keys[action] as number;
};

export type FunctionStep = {
  kind: 'function';
  address: number;
  index: number;
  state: 'on' | 'off';
};
export type DirectionStep = {
  kind: 'direction';
  address: number;
  forward: boolean;
};
export type ActionStep = FunctionStep | DirectionStep;

// The commands for one press of function `index`, given the state Lever last
// sent or saw for it (undefined: never; a central unit starts with every
// function off). A press whose "on" finds the function already on (changed
// by someone else unseen) does nothing; the operator sees that on the
// screen and presses again.
export const pressSteps = (
  profile: ScreenProfile,
  address: number,
  index: number,
  current: boolean | undefined,
): FunctionStep[] => {
  const step = (state: 'on' | 'off'): FunctionStep => ({
    kind: 'function',
    address,
    index,
    state,
  });
  if (profile.trigger.value === 'everyChange') {
    return [step(current ? 'off' : 'on')];
  }
  return current
    ? [step('off'), step('on'), step('off')]
    : [step('on'), step('off')];
};

// Showing a message on the control address: A/B by direction, C–J by a
// function press (whose steps depend on the function's state: pressSteps).
export type ShowCommand =
  {kind: 'direction'; forward: boolean} | {kind: 'function'; index: number};

export const showCommand = (
  profile: ScreenProfile,
  slot: Slot,
): ShowCommand => {
  const {directionA, showKeys} = profile.control.value;
  if (slot === 'A' || slot === 'B') {
    const forwardIsA = directionA === 'forward';
    return {
      kind: 'direction',
      forward: slot === 'A' ? forwardIsA : !forwardIsA,
    };
  }
  return {kind: 'function', index: showKeys[slot] as number};
};

// The four digits the clock address takes for a time of day (24 h); digit d
// is pressed as function Fd.
export const clockDigits = (hours: number, minutes: number): number[] => [
  Math.floor(hours / 10),
  hours % 10,
  Math.floor(minutes / 10),
  minutes % 10,
];

// When to start setting the clock so that all four digits land within the
// minute they show: now if they fit, else just after the next minute starts.
// Returns the delay in milliseconds.
export const clockStartDelay = (
  secondsIntoMinute: number,
  sendMs: number,
): number => {
  const marginMs = 1000;
  const leftMs = (60 - secondsIntoMinute) * 1000;
  return leftMs - sendMs > marginMs ? 0 : Math.ceil(leftMs) + 200;
};
