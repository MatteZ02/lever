// The queue for platform display (Smart Screen) commands: DCC loco function
// and direction commands to the screen's addresses, one at a time with a
// gap, so the screen's decoder sees every key press.
//
// It is separate from the accessory queue (LOAD-2) and shares nothing with
// it. STOP and track power go straight to the connection and never wait
// for this queue; the engine halts it at once on STOP, emergency stop,
// track power off, short circuit and a lost connection. A halted job is
// gone: nothing here resumes by itself. `pause` keeps the job and waits for
// `resume` (the operator, or the engine for an operator's command).
//
// Pure: no timers of its own (injected `schedule`), no Node imports.
import {lanXSetLocoDrive, lanXSetLocoFunction} from '@lever/z21-protocol';

export type FunctionState = 'on' | 'off' | 'toggle';

export type ScreenStep =
  // LAN_X_SET_LOCO_FUNCTION.
  | {kind: 'function'; address: number; index: number; state: FunctionState}
  // LAN_X_SET_LOCO_DRIVE, speed 0, 128 steps: selects message A or B.
  | {kind: 'direction'; address: number; forward: boolean};

export type ScreenJob = {
  steps: ScreenStep[];
  // Gap after every step (the screen's pacing).
  gapMs: number;
  // Opaque to the queue: who asked (keypad, programming run, clock, …).
  tag?: string;
};

export type HaltReason =
  'emergencyStop' | 'powerOff' | 'shortCircuit' | 'connectionLost' | 'aborted';

export type PauseReason = 'operator' | 'interrupted';

export type JobOutcome =
  | {outcome: 'done'}
  | {outcome: 'halted'; reason: HaltReason; stepsSent: number};

export type ScreenQueueState = {
  current?: {id: number; tag?: string; step: number; steps: number};
  pending: number;
  paused: PauseReason | null;
};

export type ScreenQueueDeps = {
  send: (step: ScreenStep) => void;
  schedule: (ms: number, run: () => void) => () => void;
  // A step went out (for the log and progress).
  onSent?: (step: ScreenStep, job: {id: number; tag?: string}) => void;
  onChange?: (state: ScreenQueueState) => void;
};

// Limits, so a typo cannot flood the central unit.
export const MIN_SCREEN_GAP_MS = 50;
export const MAX_SCREEN_GAP_MS = 5000;

type Entry = {
  id: number;
  job: ScreenJob;
  sent: number;
  onDone?: (outcome: JobOutcome) => void;
};

export class ScreenQueue {
  private pending: Entry[] = [];
  private current: Entry | null = null;
  private paused: PauseReason | null = null;
  private cancelTimer: (() => void) | null = null;
  private nextId = 1;

  constructor(private readonly deps: ScreenQueueDeps) {}

  enqueue(job: ScreenJob, onDone?: (outcome: JobOutcome) => void): number {
    const id = this.nextId++;
    const gapMs = Math.min(
      MAX_SCREEN_GAP_MS,
      Math.max(MIN_SCREEN_GAP_MS, Math.round(job.gapMs)),
    );
    this.pending.push({id, job: {...job, gapMs}, sent: 0, onDone});
    this.changed();
    this.pump();
    return id;
  }

  // Waits after the step on the wire; nothing more goes out until resume().
  pause(reason: PauseReason): void {
    if (this.paused === reason) {
      return;
    }
    // An operator's pause is not overwritten by an interruption.
    if (this.paused !== 'operator') {
      this.paused = reason;
    }
    this.changed();
  }

  resume(): void {
    if (this.paused === null) {
      return;
    }
    this.paused = null;
    this.changed();
    this.pump();
  }

  // Ends the current job and drops every waiting one.
  halt(reason: HaltReason): void {
    this.cancelTimer?.();
    this.cancelTimer = null;
    const entries = [...(this.current ? [this.current] : []), ...this.pending];
    const hadWork = entries.length > 0 || this.paused !== null;
    this.current = null;
    this.pending = [];
    this.paused = null;
    for (const entry of entries) {
      entry.onDone?.({outcome: 'halted', reason, stepsSent: entry.sent});
    }
    if (hadWork) {
      this.changed();
    }
  }

  busy(): boolean {
    return this.current !== null || this.pending.length > 0;
  }

  // True while a job with this tag is running or waiting.
  hasTag(tag: string): boolean {
    return (
      this.current?.job.tag === tag ||
      this.pending.some((entry) => entry.job.tag === tag)
    );
  }

  state(): ScreenQueueState {
    return {
      ...(this.current
        ? {
            current: {
              id: this.current.id,
              ...(this.current.job.tag !== undefined
                ? {tag: this.current.job.tag}
                : {}),
              step: this.current.sent,
              steps: this.current.job.steps.length,
            },
          }
        : {}),
      pending: this.pending.length,
      paused: this.paused,
    };
  }

  dispose(): void {
    this.cancelTimer?.();
    this.cancelTimer = null;
    this.pending = [];
    this.current = null;
  }

  // Sends the next step unless a gap is running or the queue is paused.
  private pump(): void {
    if (this.cancelTimer || this.paused !== null) {
      return;
    }
    if (!this.current) {
      const next = this.pending.shift();
      if (!next) {
        return;
      }
      this.current = next;
    }
    const entry = this.current;
    if (entry.sent >= entry.job.steps.length) {
      // A job without steps.
      this.finish(entry);
      this.pump();
      return;
    }
    const step = entry.job.steps[entry.sent];
    this.deps.send(step);
    entry.sent += 1;
    this.deps.onSent?.(step, {id: entry.id, tag: entry.job.tag});
    if (entry.sent >= entry.job.steps.length) {
      this.finish(entry);
    }
    this.changed();
    this.cancelTimer = this.deps.schedule(entry.job.gapMs, () => {
      this.cancelTimer = null;
      this.pump();
    });
  }

  private finish(entry: Entry): void {
    if (this.current === entry) {
      this.current = null;
    }
    entry.onDone?.({outcome: 'done'});
  }

  private changed(): void {
    this.deps.onChange?.(this.state());
  }
}

// The datagram for a step. A direction step is speed 0 in 128 steps: it
// moves nothing, it only tells the screen which way the "loco" faces.
export const encodeScreenStep = (step: ScreenStep): Uint8Array =>
  step.kind === 'function'
    ? lanXSetLocoFunction(step.address, step.index, step.state)
    : lanXSetLocoDrive({
        address: step.address,
        steps: 128,
        speed: 0,
        forward: step.forward,
        emergencyStop: false,
      });
