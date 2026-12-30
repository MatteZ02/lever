// Platform displays (project data): Train-Tech Smart Screens driven only by
// DCC loco function commands. Lever can never read a screen back, so
// everything stored here is what Lever sent or programmed, never what the
// screen shows (open loop).
//
// The screen's behaviour (character set, widths, menu keys) is not here: it
// is in the screen profile (profile.ts and profiles/*.json).
import {z} from 'zod';
import {idSchema} from '../elements';

export const SLOTS = [
  'A',
  'B',
  'C',
  'D',
  'E',
  'F',
  'G',
  'H',
  'I',
  'J',
] as const;
export const slotSchema = z.enum(SLOTS);
export type Slot = z.infer<typeof slotSchema>;

// Message J is reserved as the empty message: Lever programs it blank, with
// no clock, and the operator cannot edit it.
export const EMPTY_SLOT: Slot = 'J';

// DCC loco addresses as the central unit takes them (§4.1: 1–9999). The
// screen's menus enter addresses as four digits.
export const displayAddressSchema = z.number().int().min(1).max(9999);

// The screen's factory addresses (Train-Tech manual). Shorting the L and C
// pads resets the screen to these.
export const FACTORY_PROGRAM_ADDRESS = 55;
export const FACTORY_CLOCK_ADDRESS = 56;

export const DEFAULT_DISPLAY_PACING_MS = 400;
export const DEFAULT_CLOCK_RESYNC_MIN = 60;

// Texts are limited by the profile (validation.ts); this bound only keeps
// files sane.
const MAX_STORED_TEXT = 300;

export const displayMessageSchema = z.object({
  slot: slotSchema,
  top: z.string().max(MAX_STORED_TEXT).default(''),
  bottom: z.string().max(MAX_STORED_TEXT).default(''),
  // The screen's real-time clock at the right of the top line.
  clock: z.boolean().default(false),
});
export type DisplayMessage = z.infer<typeof displayMessageSchema>;

const blankMessage = (slot: Slot): DisplayMessage => ({
  slot,
  top: '',
  bottom: '',
  clock: false,
});

// Always the ten slots A–J in order, whatever the file holds; J is forced
// blank.
const messagesSchema = z
  .array(displayMessageSchema)
  .max(SLOTS.length)
  .default([])
  .transform((messages) =>
    SLOTS.map((slot) =>
      slot === EMPTY_SLOT
        ? blankMessage(slot)
        : (messages.find((message) => message.slot === slot) ??
          blankMessage(slot)),
    ),
  );

// What is known about a slot's content. The operator enters messages with
// the guided screen remote and confirms each one: `programmed` records when,
// and `hash` (characters.ts textHash) the texts and clock flag confirmed, so
// a message changed afterwards is noticed. `unknown`: entering was
// interrupted, or the operator was not sure it was saved.
export const programmedSlotSchema = z.discriminatedUnion('state', [
  z.object({
    state: z.literal('programmed'),
    hash: z.string().min(1).max(64),
    at: z.iso.datetime(),
  }),
  z.object({state: z.literal('unknown'), at: z.iso.datetime()}),
]);
export type ProgrammedSlot = z.infer<typeof programmedSlotSchema>;

export const DISPLAY_TYPES = ['trainTechSmartScreen'] as const;

export const displaySchema = z.object({
  id: idSchema,
  name: z.string().min(1).max(100),
  type: z.enum(DISPLAY_TYPES).default('trainTechSmartScreen'),
  profileId: idSchema.default('train-tech-smart-screen'),
  // The addresses the screen answers to now. The address wizard moves them
  // from the factory values into the project's reserved range.
  programAddress: displayAddressSchema.default(FACTORY_PROGRAM_ADDRESS),
  clockAddress: displayAddressSchema.default(FACTORY_CLOCK_ADDRESS),
  // Unset until the wizard has set it in the screen's menu.
  controlAddress: displayAddressSchema.optional(),
  // Gap between two function commands to this screen.
  pacingMs: z
    .number()
    .int()
    .min(50)
    .max(5000)
    .default(DEFAULT_DISPLAY_PACING_MS),
  // Set the screen's clock from the PC when connecting, and again every
  // `clockResyncMin` minutes (0 = only on connect).
  clockOnConnect: z.boolean().default(true),
  clockResyncMin: z
    .number()
    .int()
    .min(0)
    .max(24 * 60)
    .default(DEFAULT_CLOCK_RESYNC_MIN),
  messages: messagesSchema,
  programmed: z.partialRecord(slotSchema, programmedSlotSchema).default({}),
  // Show J when a route is released that passes this screen's marker
  // (a `screen` element beside a track). Off by default.
  releaseRule: z.object({enabled: z.boolean().default(false)}).prefault({}),
});
export type Display = z.infer<typeof displaySchema>;
export type DisplayInput = z.input<typeof displaySchema>;

// Project setting: every screen address goes into this range, so it never
// meets a loco address.
export const DEFAULT_RESERVED_FROM = 9900;
export const DEFAULT_RESERVED_TO = 9999;

export const displaySettingsSchema = z
  .object({
    reservedFrom: displayAddressSchema.default(DEFAULT_RESERVED_FROM),
    reservedTo: displayAddressSchema.default(DEFAULT_RESERVED_TO),
  })
  .refine((range) => range.reservedFrom <= range.reservedTo, {
    message: 'reservedFrom must not be above reservedTo',
  });
export type DisplaySettings = z.infer<typeof displaySettingsSchema>;
