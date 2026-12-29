import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {
  JobOutcome,
  MIN_SCREEN_GAP_MS,
  ScreenQueue,
  ScreenQueueState,
  ScreenStep,
} from '../ScreenQueue';

const press = (index: number, address = 9900): ScreenStep[] => [
  {kind: 'function', address, index, state: 'on'},
  {kind: 'function', address, index, state: 'off'},
];

const setup = () => {
  const sent: {at: number; step: ScreenStep}[] = [];
  const states: ScreenQueueState[] = [];
  const start = Date.now();
  const queue = new ScreenQueue({
    send: (step) => sent.push({at: Date.now() - start, step}),
    schedule: (ms, run) => {
      const timer = setTimeout(run, ms);
      return () => clearTimeout(timer);
    },
    onChange: (state) => states.push(state),
  });
  return {queue, sent, states, times: () => sent.map((entry) => entry.at)};
};

describe('ScreenQueue', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('given two jobs, when run, then sends one step per gap, in order', () => {
    const {queue, sent, times} = setup();
    const done: JobOutcome[] = [];
    queue.enqueue({steps: press(1), gapMs: 400}, (o) => done.push(o));
    queue.enqueue({steps: press(2), gapMs: 400}, (o) => done.push(o));
    expect(sent).toHaveLength(1);
    vi.advanceTimersByTime(1200);
    expect(sent.map((entry) => entry.step)).toEqual([...press(1), ...press(2)]);
    expect(times()).toEqual([0, 400, 800, 1200]);
    expect(done).toEqual([{outcome: 'done'}, {outcome: 'done'}]);
  });

  it('keeps the gap after a finished job before the next one', () => {
    const {queue, times} = setup();
    queue.enqueue({steps: press(1).slice(0, 1), gapMs: 300});
    vi.advanceTimersByTime(100);
    queue.enqueue({steps: press(2).slice(0, 1), gapMs: 300});
    vi.advanceTimersByTime(1000);
    expect(times()).toEqual([0, 300]);
  });

  it('never goes below the minimum gap', () => {
    const {queue, times} = setup();
    queue.enqueue({steps: press(1), gapMs: 1});
    vi.advanceTimersByTime(1000);
    expect(times()).toEqual([0, MIN_SCREEN_GAP_MS]);
  });

  it('given a running job, when paused, then nothing goes out until resumed', () => {
    const {queue, sent, states} = setup();
    queue.enqueue({steps: [...press(1), ...press(2)], gapMs: 100});
    queue.pause('operator');
    vi.advanceTimersByTime(5000);
    expect(sent).toHaveLength(1);
    expect(states.at(-1)).toMatchObject({
      paused: 'operator',
      current: {step: 1, steps: 4},
    });
    queue.resume();
    expect(sent).toHaveLength(2);
    vi.advanceTimersByTime(1000);
    expect(sent).toHaveLength(4);
    expect(queue.busy()).toBe(false);
  });

  it('does not let an interruption replace an operator pause', () => {
    const {queue} = setup();
    queue.enqueue({steps: press(1), gapMs: 100});
    queue.pause('operator');
    queue.pause('interrupted');
    expect(queue.state().paused).toBe('operator');
  });

  it('given a running and a waiting job, when halted at STOP, then both end and nothing more is sent', () => {
    const {queue, sent} = setup();
    const done: JobOutcome[] = [];
    queue.enqueue({steps: [...press(1), ...press(2)], gapMs: 100}, (o) =>
      done.push(o),
    );
    queue.enqueue({steps: press(3), gapMs: 100}, (o) => done.push(o));
    vi.advanceTimersByTime(100);
    queue.halt('emergencyStop');
    vi.advanceTimersByTime(5000);
    expect(sent).toHaveLength(2);
    expect(done).toEqual([
      {outcome: 'halted', reason: 'emergencyStop', stepsSent: 2},
      {outcome: 'halted', reason: 'emergencyStop', stepsSent: 0},
    ]);
    expect(queue.state()).toEqual({pending: 0, paused: null});
  });

  it('given a paused job, when halted, then it ends and the pause is cleared', () => {
    const {queue, sent} = setup();
    const done: JobOutcome[] = [];
    queue.enqueue({steps: press(1), gapMs: 100}, (o) => done.push(o));
    queue.pause('interrupted');
    queue.halt('connectionLost');
    expect(done).toEqual([
      {outcome: 'halted', reason: 'connectionLost', stepsSent: 1},
    ]);
    queue.enqueue({steps: press(2), gapMs: 100});
    expect(sent).toHaveLength(2);
  });

  it('knows which tags are busy', () => {
    const {queue} = setup();
    queue.enqueue({steps: press(1), gapMs: 100, tag: 'program:s1'});
    queue.enqueue({steps: press(2), gapMs: 100, tag: 'clock:56'});
    expect(queue.hasTag('program:s1')).toBe(true);
    expect(queue.hasTag('clock:56')).toBe(true);
    vi.advanceTimersByTime(250);
    expect(queue.hasTag('program:s1')).toBe(false);
    expect(queue.hasTag('clock:56')).toBe(true);
  });
});
