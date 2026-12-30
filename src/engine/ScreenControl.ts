// Platform displays (Smart Screens) in the engine: owns the screen queue
// and decides when screen work may run.
//
// Lever never types messages by itself: a command lost on the way (the
// DR5000 drops some) would shift every later character, and Lever cannot
// see the screen. The operator enters texts with the screen in view, one
// named key at a time (screenAction). Lever itself sends only single,
// self-contained commands: showing a message, and setting the clock.
//
// Rules (CLAUDE.md, smart-screen brief):
// - STOP, emergency stop, track power off, short circuit and a lost
//   connection halt all screen work at once; nothing resumes by itself.
// - An interrupted connection (replies missing) pauses the queue; the
//   operator resumes it.
// - Screen commands never go through the accessory queue and never ahead of
//   STOP or track power (those go straight to the connection).
// - While the operator works in a screen's menus (a session), Lever sends it
//   no clock, no message and no release rule.
// - Screen addresses are not subscribed, except one LAN_X_GET_LOCO_INFO when
//   a session opens (is anyone driving it? which functions are on?).
import {
  encodeScreenStep,
  HaltReason,
  ScreenQueue,
  ScreenStep,
} from '../connection/ScreenQueue';
import {RouteRemoval} from '../interlocking/routes';
import {Project} from '../model/project';
import {RoutePlan} from '../model/routing';
import {
  actionFunction,
  clockDigits,
  clockStartDelay,
  pressSteps,
  ScreenAction,
  showCommand,
} from '../model/smartScreen/actions';
import {
  AddressRole,
  displaySafeToDrive,
  refuseDisplayAddress,
} from '../model/smartScreen/addresses';
import {Display, Slot} from '../model/smartScreen/display';
import {getProfile, ScreenProfile} from '../model/smartScreen/profile';
import {
  DisplayLiveValue,
  EngineEventInput,
  EngineNotice,
  ScreenKey,
  ScreenQueueStateValue,
  ScreensLiveValue,
  TrackStatusValue,
} from '../shared/engineApi';

export type ScreenControlDeps = {
  sendDatasets: (datasets: Uint8Array[]) => void;
  schedule: (ms: number, run: () => void) => () => void;
  now: () => number;
  connected: () => boolean;
  trackStatus: () => TrackStatusValue;
  broadcast: (event: EngineEventInput) => void;
  project?: () => Project | null;
  // Track power, straight to the connection (the recovery power cycle).
  setTrackPower?: (on: boolean) => void;
  // One LAN_X_GET_LOCO_INFO (it subscribes the address; the engine keeps
  // its own subscriptions in order).
  queryLoco?: (address: number) => void;
  // The PC's local time of day.
  localTime?: (ms: number) => {hours: number; minutes: number; seconds: number};
};

// Track states in which no screen command may start (and any running one
// is halted).
const HALTING_STATUS: Partial<Record<TrackStatusValue, HaltReason>> = {
  emergencyStop: 'emergencyStop',
  powerOff: 'powerOff',
  shortCircuit: 'shortCircuit',
};

// A function or direction Lever sent less than this long ago may still be
// on its way back in a LAN_X_LOCO_INFO; only older ones are compared.
const ECHO_MS = 1500;
// How long a session's loco info question waits for its answer.
const QUERY_MS = 2000;
// How often the clock checks whether a resync is due.
export const CLOCK_TICK_MS = 15_000;
// The other-client notice at most this often per address.
const OTHER_NOTICE_MS = 10_000;
// Functions compared in loco info (the screen uses F0–F9).
const WATCHED_FUNCTIONS = 13;

const localTimeOf = (ms: number) => {
  const date = new Date(ms);
  return {
    hours: date.getHours(),
    minutes: date.getMinutes(),
    seconds: date.getSeconds() + date.getMilliseconds() / 1000,
  };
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

type AddressState = {
  functions: (boolean | undefined)[];
  functionAt: number[];
  forward?: boolean;
  forwardAt?: number;
};

const emptyAddressState = (): AddressState => ({functions: [], functionAt: []});

export class ScreenControl {
  private readonly queue: ScreenQueue;
  private lastHalt: ScreenQueueStateValue['lastHalt'];
  // What Lever sent (on the wire) per address, and what it will have sent
  // once the queue is through (used to plan the next press).
  private sent = new Map<number, AddressState>();
  private planned = new Map<number, AddressState>();
  private readonly live = new Map<string, DisplayLiveValue>();
  // Open sessions: display id → the window (port) that opened it.
  private readonly sessions = new Map<string, unknown>();
  // Addresses asked with LAN_X_GET_LOCO_INFO, until their answer is due.
  private readonly querying = new Map<number, number>();
  private readonly otherNoticeAt = new Map<number, number>();
  // Clock: when each clock address was last set; addresses waiting to be set.
  private readonly clockSetAt = new Map<number, number>();
  private readonly clockDue = new Set<number>();
  private readonly clockScheduled = new Map<number, () => void>();
  private cancelClockTick: (() => void) | null = null;
  private lastTrackStatus: TrackStatusValue = 'unknown';
  private powerCycle: {endsAt: number; cancel: () => void} | null = null;

  constructor(private readonly deps: ScreenControlDeps) {
    this.queue = new ScreenQueue({
      send: (step) => {
        if (this.deps.connected()) {
          this.deps.sendDatasets([encodeScreenStep(step)]);
          this.recordSent(step);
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

  screens(): ScreensLiveValue {
    const displays: Record<string, DisplayLiveValue> = {};
    for (const display of this.project()?.displays ?? []) {
      displays[display.id] = this.liveOf(display.id);
    }
    return {
      displays,
      ...(this.powerCycle ? {powerCycleEndsAt: this.powerCycle.endsAt} : {}),
    };
  }

  // --- commands ------------------------------------------------------------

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
    // Toggle leaves the state unknown to Lever.
    for (const step of stepsForKey(address, key)) {
      this.recordPlanned(step);
    }
  }

  // One named key of the screen's menus, on its programming address (or
  // `address`: the wizard trying a new one). Opens a session.
  action(
    displayId: string,
    action: ScreenAction,
    address: number | undefined,
    source: unknown,
  ): void {
    const target = this.resolve(displayId, 'program', address);
    if (!target) {
      return;
    }
    if (!this.sessions.has(displayId)) {
      this.openSession(displayId, source);
    }
    const {display, profile, address: to} = target;
    const index = actionFunction(profile, action);
    this.enqueueSteps(
      pressSteps(profile, to, index, this.plannedFunction(to, index)),
      display.pacingMs,
      'remote',
    );
  }

  // Shows a message (operator, or a rule). Refused while the operator works
  // in the screen's menus.
  showMessage(
    displayId: string,
    slot: Slot,
    cause: 'operator' | 'releaseRule',
    address?: number,
  ): void {
    const quiet = cause !== 'operator';
    if (this.sessions.has(displayId) && address === undefined) {
      if (!quiet) {
        this.refuse('menuOpen');
      }
      return;
    }
    const target = this.resolve(displayId, 'control', address, quiet);
    if (!target) {
      return;
    }
    const {display, profile, address: to} = target;
    const command = showCommand(profile, slot);
    const steps: ScreenStep[] =
      command.kind === 'direction'
        ? [{kind: 'direction', address: to, forward: command.forward}]
        : pressSteps(
            profile,
            to,
            command.index,
            this.plannedFunction(to, command.index),
          );
    this.enqueueSteps(steps, display.pacingMs, 'show', (done) => {
      if (done) {
        this.updateLive(displayId, {
          lastShown: {slot, time: this.deps.now(), cause},
        });
      }
    });
  }

  // Sets the clock now (operator, or the wizard trying a new address).
  setClock(displayId: string, address?: number): void {
    const target = this.resolve(displayId, 'clock', address);
    if (target) {
      this.sendClock(target.address, target.display.pacingMs, target.profile);
    }
  }

  openSession(displayId: string, source: unknown): void {
    const display = this.display(displayId);
    if (!display) {
      return;
    }
    this.sessions.set(displayId, source);
    this.updateLive(displayId, {sessionOpen: true});
    // Is anyone driving it, and which functions are on?
    if (this.deps.connected() && this.deps.queryLoco) {
      this.querying.set(display.programAddress, this.deps.now() + QUERY_MS);
      this.deps.queryLoco(display.programAddress);
    }
  }

  closeSession(displayId: string): void {
    if (this.sessions.delete(displayId)) {
      this.updateLive(displayId, {sessionOpen: false});
      this.checkClock();
    }
  }

  // A window closed: its sessions end.
  portClosed(source: unknown): void {
    for (const [displayId, owner] of [...this.sessions]) {
      if (owner === source) {
        this.closeSession(displayId);
      }
    }
  }

  // Recovery after interrupted menu work, confirmed by the operator: the
  // screen leaves its menu without saving when it loses power for ~5 s.
  powerCycleStart(seconds: number): void {
    if (!this.deps.connected() || !this.deps.setTrackPower) {
      this.refuse('notConnected');
      return;
    }
    this.cancelPowerCycle(false);
    this.deps.setTrackPower(false);
    this.halt('powerOff');
    const endsAt = this.deps.now() + seconds * 1000;
    const cancel = this.deps.schedule(seconds * 1000, () => {
      this.powerCycle = null;
      if (this.deps.connected()) {
        this.deps.setTrackPower?.(true);
        this.notice({code: 'screenPowerRestored', time: this.deps.now()});
      }
      this.broadcastScreens();
    });
    this.powerCycle = {endsAt, cancel};
    this.broadcastScreens();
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

  // A new project (or an edit): forget sessions of removed screens, and
  // check the clock.
  projectChanged(): void {
    const ids = new Set((this.project()?.displays ?? []).map((d) => d.id));
    for (const id of [...this.sessions.keys()]) {
      if (!ids.has(id)) {
        this.sessions.delete(id);
      }
    }
    this.startClockTick();
    this.broadcastScreens();
  }

  trackStatusChanged(status: TrackStatusValue): void {
    const before = this.lastTrackStatus;
    this.lastTrackStatus = status;
    const reason = HALTING_STATUS[status];
    if (reason) {
      this.halt(reason);
      return;
    }
    if (status === 'normal' && before !== 'normal') {
      // The screens have just been powered (or Lever just connected): their
      // clocks need setting, once they have started.
      this.clockAfterPowerOn();
    }
  }

  // This Lever sent STOP or switched track power: halt now, without waiting
  // for the central unit's report. Any such command cancels a recovery
  // power cycle (the operator has taken over track power).
  stopSent(reason: 'emergencyStop' | 'powerOff'): void {
    this.cancelPowerCycle(true);
    this.halt(reason);
  }

  trackPowerCommanded(): void {
    this.cancelPowerCycle(true);
  }

  connectionChanged(connected: boolean): void {
    if (!connected) {
      this.cancelPowerCycle(true);
      this.halt('connectionLost');
      this.lastTrackStatus = 'unknown';
      // What the central unit holds is unknown after a new login.
      this.sent.clear();
      this.planned.clear();
      this.querying.clear();
    }
  }

  interruptedChanged(interrupted: boolean): void {
    if (interrupted && this.queue.busy()) {
      this.queue.pause('interrupted');
    }
  }

  // LAN_X_LOCO_INFO for any address.
  locoInfo(info: {
    address: number;
    forward: boolean;
    speed: number;
    functions: boolean[];
  }): void {
    const now = this.deps.now();
    const asked = this.querying.get(info.address);
    if (asked !== undefined) {
      this.querying.delete(info.address);
      if (asked >= now) {
        this.adopt(info);
        if (info.speed > 0) {
          this.notice({
            code: 'screenAddressBusy',
            time: now,
            name: String(info.address),
          });
        }
        return;
      }
    }
    const displays = this.displaysAt(info.address);
    if (displays.length === 0) {
      return;
    }
    const known = this.sent.get(info.address);
    let other = false;
    if (known) {
      for (let i = 0; i < WATCHED_FUNCTIONS; i++) {
        const sentState = known.functions[i];
        const at = known.functionAt[i] ?? 0;
        if (
          sentState !== undefined &&
          now - at > ECHO_MS &&
          (info.functions[i] ?? false) !== sentState
        ) {
          other = true;
        }
      }
      if (
        known.forward !== undefined &&
        now - (known.forwardAt ?? 0) > ECHO_MS &&
        known.forward !== info.forward
      ) {
        other = true;
      }
    }
    this.adopt(info);
    if (!other) {
      return;
    }
    for (const display of displays) {
      this.updateLive(display.id, {otherChangeAt: now});
    }
    if (
      now - (this.otherNoticeAt.get(info.address) ?? -Infinity) >
      OTHER_NOTICE_MS
    ) {
      this.otherNoticeAt.set(info.address, now);
      this.notice({
        code: 'screenOtherClient',
        time: now,
        name: String(info.address),
      });
    }
  }

  // The release rule: a route released by the operator or Level 4, undone,
  // or released because a turnout moved, that ran past a screen's marker
  // shows that screen's empty message J. Never while its menus are in use.
  routeRemoved(
    route: {plan: RoutePlan; trackIds: string[]},
    how: RouteRemoval,
  ): void {
    if (how !== 'released' && how !== 'undone' && how !== 'moved') {
      return;
    }
    const project = this.project();
    if (!project) {
      return;
    }
    const trackIds = new Set(route.trackIds);
    const blockIds = new Set(route.plan.blockIds);
    const blockOfTrack = new Map<string, string | undefined>();
    for (const view of project.views) {
      for (const element of view.elements) {
        if (element.kind === 'track') {
          blockOfTrack.set(element.id, element.blockId);
        }
      }
    }
    const passed = new Set<string>();
    for (const view of project.views) {
      for (const element of view.elements) {
        if (
          element.kind !== 'screen' ||
          !element.displayId ||
          !element.trackId
        ) {
          continue;
        }
        const blockId = blockOfTrack.get(element.trackId);
        if (
          trackIds.has(element.trackId) ||
          (blockId !== undefined && blockIds.has(blockId))
        ) {
          passed.add(element.displayId);
        }
      }
    }
    for (const display of project.displays) {
      if (display.releaseRule.enabled && passed.has(display.id)) {
        this.showMessage(display.id, 'J', 'releaseRule');
      }
    }
  }

  dispose(): void {
    this.queue.dispose();
    this.cancelClockTick?.();
    this.cancelClockTick = null;
    for (const cancel of this.clockScheduled.values()) {
      cancel();
    }
    this.clockScheduled.clear();
    this.powerCycle?.cancel();
    this.powerCycle = null;
  }

  // --- the clock -----------------------------------------------------------

  private clockAfterPowerOn(): void {
    for (const address of this.clockGroups().keys()) {
      this.clockDue.add(address);
    }
    const delay = Math.max(
      0,
      ...[...this.clockGroups().values()].map(
        ({profile}) => profile.clock.value.bootDelayMs,
      ),
    );
    this.deps.schedule(delay, () => this.checkClock());
  }

  private startClockTick(): void {
    this.cancelClockTick?.();
    this.cancelClockTick = null;
    if (this.clockGroups().size === 0) {
      return;
    }
    const tick = () => {
      this.checkClock();
      this.cancelClockTick = this.deps.schedule(CLOCK_TICK_MS, tick);
    };
    this.cancelClockTick = this.deps.schedule(CLOCK_TICK_MS, tick);
  }

  // Clock addresses of screens that set their clock automatically, with the
  // shortest resync, the slowest pacing and a profile among them.
  private clockGroups(): Map<
    number,
    {resyncMin: number; pacingMs: number; profile: ScreenProfile; ids: string[]}
  > {
    const groups = new Map<
      number,
      {
        resyncMin: number;
        pacingMs: number;
        profile: ScreenProfile;
        ids: string[];
      }
    >();
    for (const display of this.project()?.displays ?? []) {
      if (!display.clockOnConnect) {
        continue;
      }
      const group = groups.get(display.clockAddress);
      const resync =
        display.clockResyncMin > 0 ? display.clockResyncMin : Infinity;
      if (group) {
        group.resyncMin = Math.min(group.resyncMin, resync);
        group.pacingMs = Math.max(group.pacingMs, display.pacingMs);
        group.ids.push(display.id);
      } else {
        groups.set(display.clockAddress, {
          resyncMin: resync,
          pacingMs: display.pacingMs,
          profile: getProfile(display.profileId),
          ids: [display.id],
        });
      }
    }
    return groups;
  }

  private checkClock(): void {
    if (!this.deps.connected() || this.deps.trackStatus() !== 'normal') {
      return;
    }
    const now = this.deps.now();
    for (const [address, group] of this.clockGroups()) {
      const last = this.clockSetAt.get(address);
      const due =
        this.clockDue.has(address) ||
        last === undefined ||
        now - last >= group.resyncMin * 60_000;
      if (!due || this.clockScheduled.has(address)) {
        continue;
      }
      // Never while the operator works in the menus of a screen that
      // listens to this clock address.
      if (group.ids.some((id) => this.sessions.has(id))) {
        continue;
      }
      if (!group.ids.every((id) => this.safe(id))) {
        continue;
      }
      this.sendClock(address, group.pacingMs, group.profile);
    }
  }

  // Sets the clock on `address`, so that all four digits land in the minute
  // they show.
  private sendClock(address: number, pacingMs: number, profile: ScreenProfile) {
    if (this.clockScheduled.has(address)) {
      return;
    }
    const localTime = this.deps.localTime ?? localTimeOf;
    const sendMs = 4 * 2 * pacingMs;
    const delay = clockStartDelay(localTime(this.deps.now()).seconds, sendMs);
    const cancel = this.deps.schedule(delay, () => {
      this.clockScheduled.delete(address);
      if (!this.mayStart(true)) {
        return;
      }
      const {hours, minutes} = localTime(this.deps.now());
      const steps = clockDigits(hours, minutes).flatMap((digit) =>
        pressSteps(
          profile,
          address,
          digit,
          this.plannedFunction(address, digit),
        ).map((step) => {
          this.recordPlanned(step);
          return step;
        }),
      );
      this.queue.enqueue({steps, gapMs: pacingMs, tag: 'clock'}, (outcome) => {
        if (outcome.outcome !== 'done') {
          this.resetPlanned();
          return;
        }
        const time = this.deps.now();
        this.clockSetAt.set(address, time);
        this.clockDue.delete(address);
        for (const display of this.displaysAt(address)) {
          if (display.clockAddress === address) {
            this.updateLive(display.id, {clockSetAt: time});
          }
        }
      });
    });
    this.clockScheduled.set(address, cancel);
  }

  // --- helpers -------------------------------------------------------------

  private project(): Project | null {
    return this.deps.project?.() ?? null;
  }

  private display(id: string): Display | undefined {
    return this.project()?.displays.find((display) => display.id === id);
  }

  private displaysAt(address: number): Display[] {
    return (this.project()?.displays ?? []).filter(
      (display) =>
        display.programAddress === address ||
        display.clockAddress === address ||
        display.controlAddress === address,
    );
  }

  private safe(displayId: string): boolean {
    const project = this.project();
    return project !== null && displaySafeToDrive(project, displayId);
  }

  // The display, its profile and the address to send to, or undefined (with
  // a notice unless `quiet`) when Lever may not send.
  private resolve(
    displayId: string,
    role: AddressRole,
    override: number | undefined,
    quiet = false,
  ): {display: Display; profile: ScreenProfile; address: number} | undefined {
    const project = this.project();
    const display = this.display(displayId);
    const refuse = (reason: string) => {
      if (!quiet) {
        this.refuse(reason);
      }
      return undefined;
    };
    if (!project || !display) {
      return refuse('unknownDisplay');
    }
    const address =
      override ??
      (role === 'program'
        ? display.programAddress
        : role === 'clock'
          ? display.clockAddress
          : display.controlAddress);
    if (address === undefined) {
      return refuse('noControlAddress');
    }
    if (!this.safe(displayId)) {
      return refuse('unsafeAddress');
    }
    if (override !== undefined) {
      const refusal = refuseDisplayAddress(project, displayId, role, override);
      if (
        refusal &&
        (refusal.code === 'locoAddress' || refusal.code === 'sharedWithDisplay')
      ) {
        return refuse('unsafeAddress');
      }
    }
    if (!this.mayStart(quiet)) {
      return undefined;
    }
    return {display, profile: getProfile(display.profileId), address};
  }

  private enqueueSteps(
    steps: ScreenStep[],
    gapMs: number,
    tag: string,
    done?: (completed: boolean) => void,
  ): void {
    for (const step of steps) {
      this.recordPlanned(step);
    }
    this.queue.enqueue({steps, gapMs, tag}, (outcome) => {
      if (outcome.outcome !== 'done') {
        this.resetPlanned();
      }
      done?.(outcome.outcome === 'done');
    });
  }

  private plannedFunction(address: number, index: number): boolean | undefined {
    return this.planned.get(address)?.functions[index];
  }

  private record(map: Map<number, AddressState>, step: ScreenStep): void {
    const state = map.get(step.address) ?? emptyAddressState();
    const now = this.deps.now();
    if (step.kind === 'direction') {
      state.forward = step.forward;
      state.forwardAt = now;
    } else {
      state.functions[step.index] =
        step.state === 'toggle' ? undefined : step.state === 'on';
      state.functionAt[step.index] = now;
    }
    map.set(step.address, state);
  }

  private recordSent(step: ScreenStep): void {
    this.record(this.sent, step);
  }

  private recordPlanned(step: ScreenStep): void {
    this.record(this.planned, step);
  }

  // Work was dropped: plan from what was actually sent.
  private resetPlanned(): void {
    this.planned = new Map(
      [...this.sent].map(([address, state]) => [
        address,
        {
          ...state,
          functions: [...state.functions],
          functionAt: [...state.functionAt],
        },
      ]),
    );
  }

  // The central unit's state of an address becomes Lever's (unless Lever
  // still has commands for it in the queue).
  private adopt(info: {
    address: number;
    forward: boolean;
    functions: boolean[];
  }) {
    const now = this.deps.now();
    const state: AddressState = {
      functions: info.functions.slice(0, WATCHED_FUNCTIONS),
      functionAt: new Array<number>(WATCHED_FUNCTIONS).fill(now - ECHO_MS),
      forward: info.forward,
      forwardAt: now - ECHO_MS,
    };
    this.sent.set(info.address, state);
    if (!this.queue.busy()) {
      this.resetPlanned();
    }
  }

  private liveOf(displayId: string): DisplayLiveValue {
    return this.live.get(displayId) ?? {sessionOpen: false};
  }

  private updateLive(
    displayId: string,
    change: Partial<DisplayLiveValue>,
  ): void {
    this.live.set(displayId, {...this.liveOf(displayId), ...change});
    this.broadcastScreens();
  }

  private broadcastScreens(): void {
    this.deps.broadcast({type: 'screens', state: this.screens()});
  }

  private cancelPowerCycle(announce: boolean): void {
    if (!this.powerCycle) {
      return;
    }
    this.powerCycle.cancel();
    this.powerCycle = null;
    if (announce) {
      this.notice({code: 'screenPowerCycleCancelled', time: this.deps.now()});
    }
    this.broadcastScreens();
  }

  private halt(reason: HaltReason): void {
    const busy = this.queue.busy() || this.queue.state().paused !== null;
    this.queue.halt(reason);
    this.resetPlanned();
    for (const cancel of this.clockScheduled.values()) {
      cancel();
    }
    this.clockScheduled.clear();
    if (!busy) {
      return;
    }
    this.lastHalt = {reason, time: this.deps.now()};
    this.deps.broadcast({type: 'screenQueue', state: this.state()});
    if (reason !== 'aborted') {
      this.notice({code: 'screenHalted', time: this.deps.now(), reason});
    }
  }

  private mayStart(quiet = false): boolean {
    if (!this.deps.connected()) {
      if (!quiet) {
        this.refuse('notConnected');
      }
      return false;
    }
    if (HALTING_STATUS[this.deps.trackStatus()] || this.powerCycle) {
      if (!quiet) {
        this.refuse('trackPower');
      }
      return false;
    }
    return true;
  }

  private refuse(reason: string): void {
    this.notice({code: 'screenRefused', time: this.deps.now(), reason});
  }

  private notice(notice: EngineNotice): void {
    this.deps.broadcast({type: 'notice', notice});
  }
}
