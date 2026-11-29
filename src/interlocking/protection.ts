// Level 3, train protection (section 9): pure decisions, used by the
// interlocking.
//
// Automatic train stop. A train in, or about to enter, a Level 3+ area is
// held (Lever brakes its loco to 0 at its braking rate, never an emergency
// stop) while what lies ahead of its front block is not clear:
// - the signal at the end of its block shows stop;
// - fewer than `clearAhead` blocks ahead are free (block aspect signalling:
//   per block, else the project default; 0 lets it run into an occupied
//   block, and it is stopped there once it has, see trains.ts);
// - the track ends, or a turnout ahead lies another way or is not known.
// Blocks in areas below Level 3 are not checked (MIX-5: protection applies
// to trains in or entering a protected area, not after they leave it).
// Only a train whose direction is known can be protected, and only while
// its loco is set to run ahead: a driver reversing out is not held.
//
// Route checks before setting (and the override the operator may confirm)
// are in model/routeChecks.ts (the route preview uses them too).
import {BlockGraph} from '../model/blockGraph';
import {lookAhead} from '../model/lookAhead';
import {AutomationLevel} from '../model/project';
import {Train} from './trains';

export type HoldReason =
  | 'signalAtStop'
  | 'occupiedAhead'
  | 'enteredOccupied'
  | 'endOfTrack'
  | 'turnoutAgainst'
  | 'turnoutUnknown';

export type ProtectionContext = {
  graph: BlockGraph;
  position: (turnoutId: string) => string | undefined;
  // Occupied by anything (a train, or unlabelled occupancy).
  occupied: (blockId: string) => boolean;
  levelOfBlock: (blockId: string) => AutomationLevel;
  clearAhead: (blockId: string) => number;
  // A signal showing its stop aspect (known; signals without a reported
  // aspect do not stop trains).
  signalAtStop: (signalId: string) => boolean;
  // The DCC direction the train's loco is set to, if known.
  locoForward: (locoId: string) => boolean | undefined;
};

// Why the train must be held now, or undefined when it may run.
export const holdReason = (
  train: Train,
  context: ProtectionContext,
): HoldReason | undefined => {
  const front = train.blocks[0];
  if (!front || front.entryNode === undefined || !train.locoId) {
    return undefined;
  }
  const forward = context.locoForward(train.locoId);
  if (
    forward !== undefined &&
    train.aheadIsForward !== undefined &&
    forward !== train.aheadIsForward
  ) {
    return undefined; // set to run backwards: not held
  }
  // One walk, shared with the driver's view (model/lookAhead.ts). The
  // decisions below read it in the same order as before the walk was shared.
  const needed = context.clearAhead(front.blockId);
  const ahead = lookAhead(
    front.blockId,
    front.entryNode,
    context,
    Math.max(needed, 1),
  );
  const first = ahead.steps[0];
  const protectedHere = context.levelOfBlock(front.blockId) >= 3;
  const protectedAhead = first.next.kind === 'block' && first.protected;
  if (!protectedHere && !protectedAhead) {
    return undefined;
  }
  if (train.enteredOccupied && protectedHere) {
    return 'enteredOccupied';
  }
  if (first.next.kind === 'unknown') {
    return 'turnoutUnknown';
  }
  if (first.next.kind === 'blocked') {
    return 'turnoutAgainst';
  }
  // Only the signal at the end of the train's own block holds it.
  if (first.signalAtStop) {
    return 'signalAtStop';
  }
  if (needed === 0) {
    return undefined;
  }
  // `needed` blocks ahead must be free, as far as they lie in protected
  // areas. The walk stops where this decides.
  for (const [index, step] of ahead.steps.entries()) {
    if (step.next.kind === 'end') {
      return index === 0 ? 'endOfTrack' : undefined;
    }
    if (step.next.kind !== 'block') {
      return step.next.kind === 'blocked' ? 'turnoutAgainst' : 'turnoutUnknown';
    }
    if (!step.protected) {
      return undefined;
    }
    if (step.occupied) {
      return 'occupiedAhead';
    }
  }
  return undefined;
};
