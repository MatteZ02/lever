// What is known about a slot's content: entered by the operator (and not
// changed since), changed in Lever after it was entered, unknown
// (interrupted), or never entered with Lever. PURE.
import {textHash} from './characters';
import {Display, EMPTY_SLOT, Slot} from './display';

export type SlotStatus =
  | {kind: 'entered'; at: string}
  | {kind: 'changed'; at: string}
  | {kind: 'unknown'; at: string}
  | {kind: 'never'};

export const slotStatus = (display: Display, slot: Slot): SlotStatus => {
  const record = display.programmed[slot];
  if (!record) {
    return {kind: 'never'};
  }
  if (record.state === 'unknown') {
    return {kind: 'unknown', at: record.at};
  }
  const message = display.messages.find((m) => m.slot === slot);
  const same = message !== undefined && textHash(message) === record.hash;
  return same
    ? {kind: 'entered', at: record.at}
    : {kind: 'changed', at: record.at};
};

// The record to store when the operator confirms a slot (or says it is
// unknown).
export const markSlot = (
  display: Display,
  slot: Slot,
  state: 'programmed' | 'unknown',
  at: Date,
): Display => {
  const message = display.messages.find((m) => m.slot === slot);
  const iso = at.toISOString();
  return {
    ...display,
    programmed: {
      ...display.programmed,
      [slot]:
        state === 'programmed' && message
          ? {state, hash: textHash(message), at: iso}
          : {state: 'unknown', at: iso},
    },
  };
};

// The slots the operator can edit (J is the fixed empty message).
export const editableSlot = (slot: Slot): boolean => slot !== EMPTY_SLOT;
