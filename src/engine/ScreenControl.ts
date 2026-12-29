// Platform displays (Smart Screens) in the engine: owns the screen queue
// and decides when screen work may run. Programming runs, the clock and
// showing messages are added on top of this (later phases); this part sends
// raw keys and stops everything when it must.
//
// Rules (CLAUDE.md, smart-screen brief):
// - STOP, emergency stop, track power off, short circuit and a lost
//   connection halt all screen work at once; nothing resumes by itself.
// - An interrupted connection (replies missing) pauses the queue; the
//   operator resumes it.
// - Screen commands never go through the accessory queue and never ahead of
//   STOP or track power (those go straight to the connection).
import {
  encodeScreenStep,
  HaltReason,
  ScreenQueue,
  ScreenStep,
} from '../connection/ScreenQueue';
import {
  EngineEventInput,
  EngineNotice,
  ScreenKey,
  ScreenQueueStateValue,
  TrackStatusValue,
} from '../shared/engineApi';

export type ScreenControlDeps = {
  sendDatasets: (datasets: Uint8Array[]) => void;
  schedule: (ms: number, run: () => void) => () => void;
  now: () => number;
  connected: () => boolean;
  trackStatus: () => TrackStatusValue;
  broadcast: (event: EngineEventInput) => void;
};

// Track states in which no screen command may start (and any running one
// is halted).
const HALTING_STATUS: Partial<Record<TrackStatusValue, HaltReason>> = {
  emergencyStop: 'emergencyStop',
  powerOff: 'powerOff',
  shortCircuit: 'shortCircuit',
};

export const stepsForKey = (address: number, key: ScreenKey): ScreenStep[] => {
  if (key.kind === 'direction') {
    return [{kind: 'direction', address, forward: key.forward}];
  }
  const {index} = key;
  return key.mode === 'press'
    ? [
        {kind: 'function', address, index, state: 'on'},
        {kind: 'function', address, index, state: 'off'},
      ]
    : [{kind: 'function', address, index, state: key.mode}];
};

export class ScreenControl {
  private readonly queue: ScreenQueue;
  private lastHalt: ScreenQueueStateValue['lastHalt'];

  constructor(private readonly deps: ScreenControlDeps) {
    this.queue = new ScreenQueue({
      send: (step) => {
        if (this.deps.connected()) {
          this.deps.sendDatasets([encodeScreenStep(step)]);
        }
      },
      schedule: deps.schedule,
      onSent: (step, job) =>
        this.deps.broadcast({
          type: 'screenSent',
          entry: {
            time: this.deps.now(),
            jobId: job.id,
            ...(job.tag !== undefined ? {tag: job.tag} : {}),
            step,
          },
        }),
      onChange: () =>
        this.deps.broadcast({type: 'screenQueue', state: this.state()}),
    });
  }

  state(): ScreenQueueStateValue {
    return {
      ...this.queue.state(),
      ...(this.lastHalt ? {lastHalt: this.lastHalt} : {}),
    };
  }

  // The raw keypad: one key on any address.
  keypad(address: number, key: ScreenKey, gapMs: number): void {
    if (!this.mayStart()) {
      return;
    }
    this.queue.enqueue({
      steps: stepsForKey(address, key),
      gapMs,
      tag: 'keypad',
    });
  }

  pause(): void {
    this.queue.pause('operator');
  }

  resume(): void {
    this.queue.resume();
  }

  abort(): void {
    this.halt('aborted');
  }

  // --- events from the engine ---------------------------------------------

  trackStatusChanged(status: TrackStatusValue): void {
    const reason = HALTING_STATUS[status];
    if (reason) {
      this.halt(reason);
    }
  }

  // This Lever sent STOP or switched track power off: halt now, without
  // waiting for the central unit's report.
  stopSent(reason: 'emergencyStop' | 'powerOff'): void {
    this.halt(reason);
  }

  connectionChanged(connected: boolean): void {
    if (!connected) {
      this.halt('connectionLost');
    }
  }

  interruptedChanged(interrupted: boolean): void {
    if (interrupted && this.queue.busy()) {
      this.queue.pause('interrupted');
    }
  }

  dispose(): void {
    this.queue.dispose();
  }

  private halt(reason: HaltReason): void {
    const busy = this.queue.busy() || this.queue.state().paused !== null;
    this.queue.halt(reason);
    if (!busy) {
      return;
    }
    this.lastHalt = {reason, time: this.deps.now()};
    this.deps.broadcast({type: 'screenQueue', state: this.state()});
    if (reason !== 'aborted') {
      this.notice({code: 'screenHalted', time: this.deps.now(), reason});
    }
  }

  private mayStart(): boolean {
    if (!this.deps.connected()) {
      this.notice({
        code: 'screenRefused',
        time: this.deps.now(),
        reason: 'notConnected',
      });
      return false;
    }
    if (HALTING_STATUS[this.deps.trackStatus()]) {
      this.notice({
        code: 'screenRefused',
        time: this.deps.now(),
        reason: 'trackPower',
      });
      return false;
    }
    return true;
  }

  private notice(notice: EngineNotice): void {
    this.deps.broadcast({type: 'notice', notice});
  }
}
