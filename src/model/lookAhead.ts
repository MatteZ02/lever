// What lies ahead of a train (Levels 3 and 4): one walk, block by block,
// with the turnouts as they are. Level 3 protection (holdReason) and the
// driver's view (docs/driver-link.md 9.2) both read it, so a phone can never
// disagree with the brakes. Pure.
//
// The walk leaves the train's block through the open exit, then each next
// block in turn, and stops at the first step that is not a free block in a
// protected area (Level `minLevel`+), or after `limit` blocks. Signals are
// recorded on every step; a signal at stop does not stop the walk (Level 3
// checks only the signal at the end of the train's own block, and still
// looks at the blocks beyond it), but it ends the free count.
import {BlockGraph, NextBlock, nextBlock} from './blockGraph';
import {AutomationLevel} from './project';
import {NodeId} from './topology';

export type LookAheadContext = {
  graph: BlockGraph;
  position: (turnoutId: string) => string | undefined;
  occupied: (blockId: string) => boolean;
  levelOfBlock: (blockId: string) => AutomationLevel;
  signalAtStop: (signalId: string) => boolean;
};

// Leaving the previous block (the train's own, for the first step).
export type LookAheadStep = {
  next: NextBlock;
  // Signals facing the train on the way into the next block (none when the
  // way is blocked or unknown).
  signals: string[];
  signalAtStop: boolean;
  // When the next thing is a block.
  blockId?: string;
  protected?: boolean;
  occupied?: boolean;
};

// What ends the free count (the contract's `endsBy`).
export type LookAheadEnd =
  | 'occupied'
  | 'signalAtStop'
  | 'endOfTrack'
  | 'turnoutAgainst'
  | 'turnoutUnknown'
  | 'unprotectedArea'
  | 'limit';

export type LookAhead = {
  steps: LookAheadStep[];
  // Free blocks in protected areas ahead, before anything ends the count.
  freeAhead: number;
  endsBy: LookAheadEnd;
  // 1 = at the end of the train's own block.
  firstSignal?: {signalId: string; blocksAhead: number};
  nearestOccupied?: {blockId: string; blocksAhead: number};
};

export const lookAhead = (
  blockId: string,
  entryNode: NodeId | undefined,
  context: LookAheadContext,
  limit: number,
  minLevel: AutomationLevel = 3,
): LookAhead => {
  const steps: LookAheadStep[] = [];
  let block = blockId;
  let entry = entryNode;
  for (let n = 1; n <= limit; n++) {
    const next = nextBlock(context.graph, block, entry, context.position);
    const signals =
      next.kind === 'block' || next.kind === 'end' ? next.exit.signals : [];
    const step: LookAheadStep = {
      next,
      signals,
      signalAtStop: signals.some(context.signalAtStop),
    };
    steps.push(step);
    if (next.kind !== 'block' || next.exit.to === null) {
      break;
    }
    const to = next.exit.to;
    step.blockId = to;
    step.protected = context.levelOfBlock(to) >= minLevel;
    step.occupied = context.occupied(to);
    if (!step.protected || step.occupied) {
      break;
    }
    block = to;
    entry = next.exit.entryNode;
  }
  return {steps, ...summarise(steps)};
};

const summarise = (steps: LookAheadStep[]): Omit<LookAhead, 'steps'> => {
  let freeAhead = 0;
  let endsBy: LookAheadEnd = 'limit';
  for (const step of steps) {
    const end = stepEnd(step);
    if (end !== undefined) {
      endsBy = end;
      break;
    }
    freeAhead++;
  }
  const signalIndex = steps.findIndex((step) => step.signals.length > 0);
  const occupiedIndex = steps.findIndex((step) => step.occupied === true);
  return {
    freeAhead,
    endsBy,
    ...(signalIndex >= 0 && {
      firstSignal: {
        signalId: steps[signalIndex].signals[0],
        blocksAhead: signalIndex + 1,
      },
    }),
    ...(occupiedIndex >= 0 && {
      nearestOccupied: {
        blockId: steps[occupiedIndex].blockId!,
        blocksAhead: occupiedIndex + 1,
      },
    }),
  };
};

// Why this step ends the free count, or undefined if it is a free block.
const stepEnd = (step: LookAheadStep): LookAheadEnd | undefined => {
  if (step.signalAtStop) {
    return 'signalAtStop';
  }
  switch (step.next.kind) {
    case 'unknown':
      return 'turnoutUnknown';
    case 'blocked':
      return 'turnoutAgainst';
    case 'end':
      return 'endOfTrack';
    case 'block':
      if (!step.protected) {
        return 'unprotectedArea';
      }
      return step.occupied ? 'occupied' : undefined;
  }
};
