// Screen profiles: what Lever knows about how a screen model behaves (menu
// keys, character set, widths, pacing). One versioned JSON file per model in
// profiles/. Every value that has to be measured on a real screen carries
// `verified`; the UI shows unverified values as such.
//
// Lever never types a message by itself: a lost command would shift every
// character after it, and Lever cannot see the screen. The operator enters
// texts with the screen in view, pressing one named key at a time; the
// profile gives the keys and the hints (characters.ts).
import {z} from 'zod';
import {slotSchema} from './display';
import trainTechSmartScreen from './profiles/train-tech-smart-screen.json';

const measured = <T extends z.ZodType>(value: T) =>
  z.object({
    value,
    verified: z.boolean(),
    note: z.string().optional(),
  });

const functionIndex = z.number().int().min(0).max(28);

// The screen's keys by menu: the same function means different things in
// different menus, so every action has its own name.
export const keysSchema = z.object({
  menu: z.object({
    openMenu: functionIndex,
    editMessage: functionIndex,
    editControls: functionIndex,
  }),
  slots: z.object({
    slotPrevious: functionIndex,
    slotNext: functionIndex,
    slotOpen: functionIndex,
  }),
  editor: z.object({
    cursorRight: functionIndex,
    cursorLeft: functionIndex,
    charDown: functionIndex,
    charUp: functionIndex,
    toggleCase: functionIndex,
    duplicate: functionIndex,
    delete: functionIndex,
    save: functionIndex,
    erase: functionIndex,
    clock: functionIndex,
  }),
  controls: z.object({
    controlsLoco: functionIndex,
    controlsSettings: functionIndex,
  }),
  settings: z.object({
    settingsClockAddress: functionIndex,
    settingsProgramAddress: functionIndex,
  }),
  address: z.object({
    digitUp: functionIndex,
    nextDigit: functionIndex,
    digitSave: functionIndex,
  }),
});

export const screenProfileSchema = z.object({
  id: z.string().min(1),
  profileVersion: z.number().int().min(1),
  name: z.string().min(1),
  // everyChange: switching a function on or off is one key press.
  // onOnly: only switching it on is; a press is on, then off.
  trigger: measured(z.enum(['everyChange', 'onOnly'])),
  keys: keysSchema,
  slotSelection: measured(
    z.object({
      startsAt: slotSchema,
      forwardKey: z.enum(['slotNext', 'slotPrevious']),
      wraps: z.boolean().nullable(),
    }),
  ),
  // In the order character up (F4) steps through them.
  charset: measured(
    z
      .array(
        z.object({char: z.string().length(1), note: z.string().optional()}),
      )
      .min(1),
  ),
  charsetWraps: measured(z.boolean()),
  // Characters reached by switching case from their upper-case letter.
  lowerCase: measured(z.string()),
  newPositionChar: measured(z.string().length(1)),
  duplicate: measured(
    z.object({
      inserts: z.literal('copyOfCurrent'),
      cursorAfter: z.enum(['onCopy', 'afterCopy']),
    }),
  ),
  topWidth: measured(
    z.object({
      withClock: z.number().int().min(1),
      withoutClock: z.number().int().min(1),
    }),
  ),
  bottomMax: measured(z.number().int().min(1)),
  toBottomLine: measured(z.literal('cursorPastEnd')),
  control: measured(
    z.object({
      directionA: z.enum(['forward', 'backward']),
      showKeys: z.partialRecord(slotSchema, functionIndex),
    }),
  ),
  clock: measured(z.object({bootDelayMs: z.number().int().min(0)})),
  pacing: measured(
    z.object({
      defaultMs: z.number().int().min(50),
      minMs: z.number().int().min(50),
    }),
  ),
});
export type ScreenProfile = z.infer<typeof screenProfileSchema>;

export const DEFAULT_PROFILE_ID = 'train-tech-smart-screen';

const PROFILES: ReadonlyMap<string, ScreenProfile> = new Map(
  [trainTechSmartScreen].map((data) => {
    const profile = screenProfileSchema.parse(data);
    return [profile.id, profile];
  }),
);

// An unknown id (a newer Lever's profile) falls back to the default, so a
// project still opens; the screen editor says which profile is in use.
export const getProfile = (id: string): ScreenProfile =>
  PROFILES.get(id) ?? (PROFILES.get(DEFAULT_PROFILE_ID) as ScreenProfile);

export const hasProfile = (id: string): boolean => PROFILES.has(id);

// The profile's values not yet measured on a real screen, by name.
export const unverifiedValues = (profile: ScreenProfile): string[] =>
  Object.entries(profile).flatMap(([name, value]) =>
    typeof value === 'object' &&
    value !== null &&
    'verified' in value &&
    value.verified === false
      ? [name]
      : [],
  );
