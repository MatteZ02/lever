// Scenario tests for platform displays in the engine (ScreenControl):
// named keys, showing messages, the clock, the release rule, sessions and
// the recovery power cycle. "given / when / then".
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {projectWith, track} from '../../model/__tests__/testLayouts';
import {DiagramElement} from '../../model/elements';
import {locoSchema} from '../../model/locos';
import {Project} from '../../model/project';
import {RoutePlan} from '../../model/routing';
import {DisplayInput, displaySchema} from '../../model/smartScreen/display';
import {EngineEventInput, TrackStatusValue} from '../../shared/engineApi';
import {CLOCK_TICK_MS, ScreenControl} from '../ScreenControl';

const screenAt = (
  id: string,
  trackId: string,
  displayId: string,
): DiagramElement => ({
  kind: 'screen',
  id,
  name: '',
  at: {x: 3, y: 1},
  displayId,
  trackId,
});

const moved: DisplayInput = {
  id: 'scr',
  name: 'Platform 1',
  programAddress: 9900,
  clockAddress: 9901,
  controlAddress: 9902,
  pacingMs: 400,
};

const makeProject = (
  displays: DisplayInput[] = [moved],
  extra: Partial<Project> = {},
): Project => ({
  ...projectWith(
    {...track('p1', [0, 0], [10, 0]), blockId: 'B1'} as DiagramElement,
    track('p2', [0, 2], [10, 2]),
    screenAt('m1', 'p1', 'scr'),
  ),
  displays: displays.map((display) => displaySchema.parse(display)),
  ...extra,
});

const setup = (
  options: {
    project?: Project;
    status?: TrackStatusValue;
    time?: {hours: number; minutes: number; seconds: number};
  } = {},
) => {
  let project = options.project ?? makeProject();
  let status: TrackStatusValue = options.status ?? 'normal';
  let connected = true;
  const events: EngineEventInput[] = [];
  const power: boolean[] = [];
  const queried: number[] = [];
  const control = new ScreenControl({
    sendDatasets: () => undefined,
    schedule: (ms, run) => {
      const timer = setTimeout(run, ms);
      return () => clearTimeout(timer);
    },
    now: () => Date.now(),
    connected: () => connected,
    trackStatus: () => status,
    broadcast: (event) => events.push(event),
    project: () => project,
    setTrackPower: (on) => power.push(on),
    queryLoco: (address) => queried.push(address),
    localTime: () => options.time ?? {hours: 9, minutes: 5, seconds: 10},
  });
  control.projectChanged();
  const sent = () =>
    events.flatMap((event) =>
      event.type === 'screenSent' ? [event.entry.step] : [],
    );
  const notices = () =>
    events.flatMap((event) => (event.type === 'notice' ? [event.notice] : []));
  const takeSent = () => {
    const steps = sent();
    for (let i = events.length - 1; i >= 0; i--) {
      if (events[i]?.type === 'screenSent') events.splice(i, 1);
    }
    return steps.map((step) =>
      step.kind === 'direction'
        ? `${step.address} ${step.forward ? 'forward' : 'backward'}`
        : `${step.address} F${step.index} ${step.state}`,
    );
  };
  return {
    control,
    events,
    power,
    queried,
    takeSent,
    notices,
    setStatus: (next: TrackStatusValue) => {
      status = next;
      control.trackStatusChanged(next);
    },
    setConnected: (next: boolean) => {
      connected = next;
      control.connectionChanged(next);
    },
    setProject: (next: Project) => {
      project = next;
      control.projectChanged();
    },
    live: () => control.screens().displays['scr'],
  };
};

const plan = (blockIds: string[] = []): RoutePlan => ({
  from: 'a',
  to: 'b',
  via: [],
  steps: [],
  turnouts: [],
  passedSignals: [],
  segments: [],
  areas: [],
  blockIds,
  cost: 0,
  key: '',
});

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('screen remote (named keys)', () => {
  it('given every change counts, sends one change per press on the programming address', () => {
    const {control, takeSent} = setup();
    control.action('scr', 'openMenu', undefined, 'w1');
    control.action('scr', 'charUp', undefined, 'w1');
    control.action('scr', 'charUp', undefined, 'w1');
    vi.advanceTimersByTime(2000);
    expect(takeSent()).toEqual(['9900 F8 on', '9900 F4 on', '9900 F4 off']);
  });

  it('opens a session: asks the address once, and adopts the functions the central unit holds', () => {
    const {control, queried, takeSent, live} = setup();
    control.openSession('scr', 'w1');
    expect(queried).toEqual([9900]);
    expect(live()?.sessionOpen).toBe(true);
    const functions = new Array<boolean>(29).fill(false);
    functions[8] = true;
    control.locoInfo({address: 9900, forward: true, speed: 0, functions});
    control.action('scr', 'openMenu', undefined, 'w1');
    expect(takeSent()).toEqual(['9900 F8 off']);
  });

  it('given the asked address is moving, warns that someone drives it', () => {
    const {control, notices} = setup();
    control.openSession('scr', 'w1');
    control.locoInfo({address: 9900, forward: true, speed: 5, functions: []});
    expect(notices()).toContainEqual(
      expect.objectContaining({code: 'screenAddressBusy', name: '9900'}),
    );
  });

  it('given a change Lever did not make, notes another controller', () => {
    const {control, notices, live} = setup();
    control.action('scr', 'openMenu', undefined, 'w1');
    vi.advanceTimersByTime(3000);
    // F8 reported off although Lever switched it on 3 s ago.
    control.locoInfo({address: 9900, forward: true, speed: 0, functions: []});
    expect(notices()).toContainEqual(
      expect.objectContaining({code: 'screenOtherClient', name: '9900'}),
    );
    expect(live()?.otherChangeAt).toBeDefined();
  });

  it('given the echo of Lever’s own command, notes nothing', () => {
    const {control, notices} = setup();
    control.action('scr', 'openMenu', undefined, 'w1');
    const functions = new Array<boolean>(29).fill(false);
    control.locoInfo({address: 9900, forward: true, speed: 0, functions});
    expect(notices()).toEqual([]);
  });

  it('given a screen address that is a loco’s, refuses', () => {
    const project = makeProject([moved], {
      locos: [locoSchema.parse({id: 'l', name: 'L', address: 9900})],
    });
    const {control, takeSent, notices} = setup({project});
    control.action('scr', 'openMenu', undefined, 'w1');
    expect(takeSent()).toEqual([]);
    expect(notices()).toContainEqual(
      expect.objectContaining({code: 'screenRefused', reason: 'unsafeAddress'}),
    );
  });

  it('given a wizard address that is a loco’s, refuses it', () => {
    const project = makeProject([{...moved, controlAddress: undefined}], {
      locos: [locoSchema.parse({id: 'l', name: 'L', address: 9950})],
    });
    const {control, takeSent} = setup({project});
    control.showMessage('scr', 'A', 'operator', 9950);
    expect(takeSent()).toEqual([]);
    control.showMessage('scr', 'A', 'operator', 9902);
    expect(takeSent()).toEqual(['9902 forward']);
  });

  it('when the window closes, its session ends', () => {
    const {control, live} = setup();
    control.action('scr', 'openMenu', undefined, 'w1');
    expect(live()?.sessionOpen).toBe(true);
    control.portClosed('w1');
    expect(live()?.sessionOpen).toBe(false);
  });
});

describe('showing a message', () => {
  it('shows A/B by direction and C–J by one change of F1–F8, and records it as last sent', () => {
    const {control, takeSent, live} = setup();
    control.showMessage('scr', 'B', 'operator');
    control.showMessage('scr', 'C', 'operator');
    control.showMessage('scr', 'C', 'operator');
    vi.advanceTimersByTime(2000);
    expect(takeSent()).toEqual(['9902 backward', '9902 F1 on', '9902 F1 off']);
    expect(live()?.lastShown).toMatchObject({slot: 'C', cause: 'operator'});
  });

  it('given no control address yet, refuses with a notice', () => {
    const {control, notices} = setup({
      project: makeProject([{...moved, controlAddress: undefined}]),
    });
    control.showMessage('scr', 'A', 'operator');
    expect(notices()).toContainEqual(
      expect.objectContaining({reason: 'noControlAddress'}),
    );
  });

  it('given the screen’s menus in use, refuses', () => {
    const {control, takeSent, notices} = setup();
    control.openSession('scr', 'w1');
    control.showMessage('scr', 'A', 'operator');
    expect(takeSent()).toEqual([]);
    expect(notices()).toContainEqual(
      expect.objectContaining({reason: 'menuOpen'}),
    );
  });

  it('given track power off, refuses', () => {
    const {control, takeSent} = setup({status: 'powerOff'});
    control.showMessage('scr', 'A', 'operator');
    expect(takeSent()).toEqual([]);
  });
});

describe('release rule: show J when a route past the marker ends', () => {
  const ruleOn = makeProject([{...moved, releaseRule: {enabled: true}}]);

  it('given the rule on, a route released over the marker’s track shows J', () => {
    const {control, takeSent, live} = setup({project: ruleOn});
    control.routeRemoved({plan: plan(), trackIds: ['p1']}, 'released');
    vi.advanceTimersByTime(1000);
    expect(takeSent()).toEqual(['9902 F8 on']);
    expect(live()?.lastShown).toMatchObject({slot: 'J', cause: 'releaseRule'});
  });

  it('also for undo, a moved turnout, and a route through the marker’s block', () => {
    for (const how of ['undone', 'moved'] as const) {
      const {control, takeSent} = setup({project: ruleOn});
      control.routeRemoved({plan: plan(), trackIds: ['p1']}, how);
      expect(takeSent()).toHaveLength(1);
    }
    const {control, takeSent} = setup({project: ruleOn});
    control.routeRemoved({plan: plan(['B1']), trackIds: []}, 'released');
    expect(takeSent()).toHaveLength(1);
  });

  it('not for a cancelled route, another track, the rule off, or menus in use', () => {
    const cases: [Project, string[], 'released' | 'cancelled' | 'conflict'][] =
      [
        [ruleOn, ['p1'], 'cancelled'],
        [ruleOn, ['p1'], 'conflict'],
        [ruleOn, ['p2'], 'released'],
        [makeProject(), ['p1'], 'released'],
      ];
    for (const [project, trackIds, how] of cases) {
      const {control, takeSent} = setup({project});
      control.routeRemoved({plan: plan(), trackIds}, how);
      expect(takeSent()).toEqual([]);
    }
    const {control, takeSent, notices} = setup({project: ruleOn});
    control.openSession('scr', 'w1');
    control.routeRemoved({plan: plan(), trackIds: ['p1']}, 'released');
    expect(takeSent()).toEqual([]);
    // Quietly: a rule is not the operator's command.
    expect(notices()).toEqual([]);
  });
});

describe('screen clock', () => {
  it('when track power comes on, sets the clock after the screen has started, then every resync', () => {
    const {setStatus, takeSent} = setup({status: 'powerOff'});
    setStatus('normal');
    vi.advanceTimersByTime(2999);
    expect(takeSent()).toEqual([]);
    vi.advanceTimersByTime(1 + 4 * 400);
    // 09:05 → digits 0 9 0 5; F0 twice: on, then off.
    expect(takeSent()).toEqual([
      '9901 F0 on',
      '9901 F9 on',
      '9901 F0 off',
      '9901 F5 on',
    ]);
    vi.advanceTimersByTime(59 * 60_000);
    expect(takeSent()).toEqual([]);
    vi.advanceTimersByTime(60_000 + CLOCK_TICK_MS);
    expect(takeSent()).toHaveLength(4);
  });

  it('never sends F5 four times after the time', () => {
    const {setStatus, takeSent} = setup({
      status: 'powerOff',
      time: {hours: 15, minutes: 55, seconds: 0},
    });
    setStatus('normal');
    vi.advanceTimersByTime(10_000);
    const sent = takeSent();
    expect(sent).toHaveLength(4);
  });

  it('waits for the next minute when the digits would not fit', () => {
    const {setStatus, takeSent} = setup({
      status: 'powerOff',
      time: {hours: 9, minutes: 5, seconds: 58.5},
    });
    setStatus('normal');
    vi.advanceTimersByTime(3000);
    expect(takeSent()).toEqual([]);
    vi.advanceTimersByTime(2000 + 1600);
    expect(takeSent()).toHaveLength(4);
  });

  it('waits while the menus of a screen on the same clock address are in use', () => {
    const second: DisplayInput = {
      id: 'scr2',
      name: 'Platform 2',
      programAddress: 9910,
      clockAddress: 9901,
      controlAddress: 9912,
    };
    const {control, setStatus, takeSent} = setup({
      status: 'powerOff',
      project: makeProject([moved, second]),
    });
    control.openSession('scr2', 'w1');
    setStatus('normal');
    vi.advanceTimersByTime(10_000);
    expect(takeSent()).toEqual([]);
    control.closeSession('scr2');
    vi.advanceTimersByTime(5000);
    // One clock command sets both screens.
    expect(takeSent()).toHaveLength(4);
    expect(control.screens().displays['scr2']?.clockSetAt).toBeDefined();
    expect(control.screens().displays['scr']?.clockSetAt).toBeDefined();
  });

  it('given automatic clock off, does nothing by itself', () => {
    const {setStatus, takeSent} = setup({
      status: 'powerOff',
      project: makeProject([{...moved, clockOnConnect: false}]),
    });
    setStatus('normal');
    vi.advanceTimersByTime(60 * 60_000);
    expect(takeSent()).toEqual([]);
  });
});

describe('halting and the recovery power cycle', () => {
  it('given STOP while the clock is being set, drops the rest', () => {
    const {control, setStatus, takeSent} = setup({status: 'powerOff'});
    setStatus('normal');
    vi.advanceTimersByTime(3001);
    expect(takeSent()).toHaveLength(1);
    control.stopSent('emergencyStop');
    vi.advanceTimersByTime(5000);
    expect(takeSent()).toEqual([]);
  });

  it('switches track power off, and on again after the given time', () => {
    const {control, power, notices} = setup();
    control.powerCycleStart(5);
    expect(power).toEqual([false]);
    expect(control.screens().powerCycleEndsAt).toBeDefined();
    vi.advanceTimersByTime(5000);
    expect(power).toEqual([false, true]);
    expect(notices()).toContainEqual(
      expect.objectContaining({code: 'screenPowerRestored'}),
    );
    expect(control.screens().powerCycleEndsAt).toBeUndefined();
  });

  it('given the operator switches power or presses STOP meanwhile, never switches it back on', () => {
    for (const interrupt of ['stop', 'power', 'lost'] as const) {
      const {control, power, setConnected} = setup();
      control.powerCycleStart(5);
      if (interrupt === 'stop') control.stopSent('emergencyStop');
      if (interrupt === 'power') control.trackPowerCommanded();
      if (interrupt === 'lost') setConnected(false);
      vi.advanceTimersByTime(10_000);
      expect(power).toEqual([false]);
    }
  });

  it('refuses screen commands while the power cycle runs', () => {
    const {control, takeSent} = setup();
    control.powerCycleStart(5);
    control.showMessage('scr', 'A', 'operator');
    expect(takeSent()).toEqual([]);
  });
});
