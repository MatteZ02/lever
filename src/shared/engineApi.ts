// The engine API (ARC-1): commands in, events out, as plain JSON-safe
// messages. Renderers use it over MessagePorts; the same messages can
// later be served over the network (Throttle integration, area ownership).
//
// Every message carries the API version `v`. Receivers validate messages
// with these schemas, because they cross a process boundary (STK-11).
import {z} from 'zod';
import {SCREEN_ACTIONS} from '../model/smartScreen/actions';
import {slotSchema} from '../model/smartScreen/display';
import {ENGINE_API_VERSION} from './apiVersion';
import {feedbackInputStateSchema, feedbackSourceSchema} from './feedback';
import {layoutLiveChangesSchema, layoutLiveSchema} from './liveState';

export {ENGINE_API_VERSION};

const version = z.literal(ENGINE_API_VERSION);
const fAdrSchema = z.number().int().min(0).max(2047);

// --- Commands (renderer → engine) -------------------------------------------

// DCC loco addresses (§4.1).
const locoAddressSchema = z.number().int().min(1).max(9999);
const screenGapSchema = z.number().int().min(50).max(5000);
export const screenKeySchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('function'),
    index: z.number().int().min(0).max(28),
    mode: z.enum(['on', 'off', 'toggle', 'press']),
  }),
  z.object({kind: z.literal('direction'), forward: z.boolean()}),
]);
export type ScreenKey = z.infer<typeof screenKeySchema>;

export const engineCommandSchema = z.discriminatedUnion('type', [
  // Global emergency stop (LAN_X_SET_STOP). Never queued (CON-6, LOAD-2).
  z.object({v: version, type: z.literal('emergencyStop')}),
  z.object({v: version, type: z.literal('setTrackPower'), on: z.boolean()}),
  z.object({
    v: version,
    type: z.literal('setProtocolLog'),
    enabled: z.boolean(),
  }),
  // Accessories, by function address (FAdr, spec §5). Converting the
  // project's displayed address and offset to FAdr is the model's job.
  // Queued (LOAD-2).
  z.object({
    v: version,
    type: z.literal('switchAccessory'),
    fAdr: fAdrSchema,
    output: z.union([z.literal(0), z.literal(1)]),
    pulseMs: z.number().int().positive().optional(),
    queued: z.boolean().optional(),
  }),
  z.object({v: version, type: z.literal('queryAccessory'), fAdr: fAdrSchema}),
  // Extended accessory (FW 1.40+). Refused when the firmware is known to be
  // older.
  z.object({
    v: version,
    type: z.literal('setExtAccessory'),
    rawAddress: z.number().int().min(4).max(2047),
    value: z.number().int().min(0).max(255),
  }),
  // Which feedback buses to subscribe to and query (LOAD-1, BLK-1).
  z.object({
    v: version,
    type: z.literal('setFeedbackSources'),
    sources: z.array(feedbackSourceSchema),
  }),
  // Operating the layout by element (Level 1+). The engine checks the
  // element's automation level, sends through the queue and confirms.
  z.object({
    v: version,
    type: z.literal('setTurnout'),
    elementId: z.string(),
    position: z.string(),
  }),
  z.object({
    v: version,
    type: z.literal('setSignal'),
    elementId: z.string(),
    aspectId: z.string(),
  }),
  z.object({
    v: version,
    type: z.literal('pressAccessory'),
    elementId: z.string(),
    on: z.boolean(),
  }),
  // The station view this window shows (null: none). The engine refreshes
  // the positions of what is on screen (positionRefreshMs).
  z.object({
    v: version,
    type: z.literal('showViews'),
    // Every station on screen in this window (several in the full view).
    viewIds: z.array(z.string()).max(500),
  }),
  // Train number label on a block with feedback (BLK-4); null clears it.
  z.object({
    v: version,
    type: z.literal('setTrainLabel'),
    blockId: z.string(),
    label: z.string().max(40).nullable(),
  }),
  // Routes (Level 2, RTE-1 – RTE-8). The engine finds the route itself
  // from the points; `key` picks one of several equally good routes (the
  // one the operator chose in the preview).
  z.object({
    v: version,
    type: z.literal('setRoute'),
    from: z.string(),
    to: z.string(),
    via: z.array(z.string()).max(20).default([]),
    key: z.string().max(10000).optional(),
    // The operator confirmed crossing another route in a crossing or slip.
    allowCrossing: z.boolean().default(false),
    // Level 3: the operator confirmed setting it over occupied blocks.
    override: z.boolean().default(false),
  }),
  z.object({v: version, type: z.literal('cancelRoute'), routeId: z.string()}),
  z.object({v: version, type: z.literal('releaseRoute'), routeId: z.string()}),
  z.object({v: version, type: z.literal('undoRoute')}),
  // Trains (Levels 3 and 4): the loco of a train (a project loco id).
  z.object({
    v: version,
    type: z.literal('assignTrainLoco'),
    trainId: z.string(),
    locoId: z.string().nullable(),
  }),
  // Level 4: drive a train to a block, or along a schedule; stop it.
  z.object({
    v: version,
    type: z.literal('driveTrain'),
    trainId: z.string(),
    blockId: z.string(),
  }),
  z.object({
    v: version,
    type: z.literal('runSchedule'),
    trainId: z.string(),
    scheduleId: z.string(),
  }),
  z.object({v: version, type: z.literal('stopTrain'), trainId: z.string()}),
  // Level 4: every automatic train stands (not STOP: track power stays).
  // Platform displays (Smart Screens): one raw key on any loco address,
  // through the screen queue (never the accessory queue). `press` = on, then
  // off. `direction` = speed 0 forward or backwards (selects message A/B).
  z.object({
    v: version,
    type: z.literal('screenKeypad'),
    address: locoAddressSchema,
    key: screenKeySchema,
    gapMs: screenGapSchema,
  }),
  // The operator's controls for the screen queue.
  z.object({
    v: version,
    type: z.literal('screenQueue'),
    action: z.enum(['pause', 'resume', 'abort']),
  }),
  // One named key of a screen's menu (the guided screen remote), on its
  // programming address, or on `address` (the address wizard trying an
  // address before the project has it).
  z.object({
    v: version,
    type: z.literal('screenAction'),
    displayId: z.string(),
    action: z.enum(SCREEN_ACTIONS),
    address: locoAddressSchema.optional(),
  }),
  // Shows a message on a screen's control address (or `address`, as above).
  // The typed command schedules and other rules will call later.
  z.object({
    v: version,
    type: z.literal('showMessage'),
    displayId: z.string(),
    slot: slotSchema,
    address: locoAddressSchema.optional(),
  }),
  // Sets the screen's clock from the PC's time now (on its clock address,
  // or `address`).
  z.object({
    v: version,
    type: z.literal('setScreenClock'),
    displayId: z.string(),
    address: locoAddressSchema.optional(),
  }),
  // The operator is (or stops) working in the screen's menus: no clock,
  // shown message or release rule is sent to it meanwhile.
  z.object({
    v: version,
    type: z.literal('screenSession'),
    displayId: z.string(),
    open: z.boolean(),
  }),
  // Recovery, after the operator confirmed it: track power off, and on again
  // after `seconds` (a screen leaves its menu without saving). Any STOP or
  // track power command meanwhile cancels the switch back on.
  z.object({
    v: version,
    type: z.literal('screenPowerCycle'),
    seconds: z.number().int().min(1).max(30),
  }),
  z.object({
    v: version,
    type: z.literal('setAutomationPaused'),
    paused: z.boolean(),
  }),
]);
export type EngineCommand = z.infer<typeof engineCommandSchema>;

// Distributes Omit over a union, so each command keeps its own fields.
type DistributiveOmit<T, K extends PropertyKey> = T extends unknown
  ? Omit<T, K>
  : never;
// A command as callers write it; the version is added when sending.
export type EngineCommandInput = DistributiveOmit<EngineCommand, 'v'>;

// --- State and events (engine → renderer) ------------------------------------

export const connectionStateSchema = z.enum([
  'disconnected',
  'connecting',
  'connected',
  'reconnecting',
]);
export type ConnectionStateValue = z.infer<typeof connectionStateSchema>;

export const trackStatusSchema = z.enum([
  'unknown',
  'normal',
  'emergencyStop',
  'powerOff',
  'shortCircuit',
  'programming',
]);
export type TrackStatusValue = z.infer<typeof trackStatusSchema>;

export const deviceInfoSchema = z.object({
  hardwareType: z.number().optional(),
  firmwareVersion: z.string().optional(),
  serialNumber: z.number().optional(),
  lockCode: z.number().optional(),
});
export type DeviceInfoValue = z.infer<typeof deviceInfoSchema>;

export const protocolLogEntrySchema = z.object({
  time: z.number(),
  direction: z.enum(['out', 'in', 'info']),
  text: z.string(),
});
export type ProtocolLogEntryValue = z.infer<typeof protocolLogEntrySchema>;

export const accessoryStateSchema = z.object({
  fAdr: z.number().int(),
  reported: z.enum(['unknown', 'notSwitched', 'output1', 'output2', 'invalid']),
  commanded: z.union([z.literal(0), z.literal(1), z.null()]),
  updatedAt: z.number(),
});
export type AccessoryStateValue = z.infer<typeof accessoryStateSchema>;

export const extAccessoryStateSchema = z.object({
  rawAddress: z.number().int(),
  value: z.number().int().optional(),
  updatedAt: z.number(),
});
export type ExtAccessoryStateValue = z.infer<typeof extAccessoryStateSchema>;

// The screen queue (src/connection/ScreenQueue.ts) as the renderer sees it.
export const screenHaltReasonSchema = z.enum([
  'emergencyStop',
  'powerOff',
  'shortCircuit',
  'connectionLost',
  'aborted',
]);
export const screenQueueStateSchema = z.object({
  current: z
    .object({
      id: z.number().int(),
      tag: z.string().optional(),
      step: z.number().int(),
      steps: z.number().int(),
    })
    .optional(),
  pending: z.number().int(),
  paused: z.enum(['operator', 'interrupted']).nullable(),
  // The last time work was halted, and why.
  lastHalt: z
    .object({reason: screenHaltReasonSchema, time: z.number()})
    .optional(),
});
export type ScreenQueueStateValue = z.infer<typeof screenQueueStateSchema>;

export const screenStepSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('function'),
    address: z.number().int(),
    index: z.number().int(),
    state: z.enum(['on', 'off', 'toggle']),
  }),
  z.object({
    kind: z.literal('direction'),
    address: z.number().int(),
    forward: z.boolean(),
  }),
]);

// One command sent to a screen address (the keypad's log).
export const screenSentSchema = z.object({
  time: z.number(),
  jobId: z.number().int(),
  tag: z.string().optional(),
  step: screenStepSchema,
});
export type ScreenSentValue = z.infer<typeof screenSentSchema>;

// What the engine knows about each screen: only what it sent (open loop).
export const displayLiveSchema = z.object({
  // The message Lever last sent to show, and why.
  lastShown: z
    .object({
      slot: slotSchema,
      time: z.number(),
      cause: z.enum(['operator', 'releaseRule']),
    })
    .optional(),
  // The central unit reported a change on one of the screen's addresses
  // that Lever did not make (only when it reports such changes).
  otherChangeAt: z.number().optional(),
  // The operator is working in the screen's menus.
  sessionOpen: z.boolean(),
  clockSetAt: z.number().optional(),
});
export type DisplayLiveValue = z.infer<typeof displayLiveSchema>;

export const screensLiveSchema = z.object({
  displays: z.record(z.string(), displayLiveSchema),
  // A recovery power cycle is running: track power comes back on then.
  powerCycleEndsAt: z.number().optional(),
});
export type ScreensLiveValue = z.infer<typeof screensLiveSchema>;

// Things the operator should know that are not errors in Lever, e.g. a
// command the central unit cannot do. The renderer words them (strings.ts).
export const engineNoticeSchema = z.object({
  code: z.enum([
    'extAccessoryUnsupported',
    // An element command refused by its area's level.
    'refused',
    // Element not fully configured (e.g. no address).
    'incomplete',
    // No matching report after a retry.
    'failed',
    'labelNeedsFeedback',
    // Routes (Level 2).
    'routeRefused',
    'routeSet',
    'routeFailed',
    // Released: a turnout of the set route moved (reported or found by
    // asking the central unit).
    'routeReleasedMoved',
    // Cancelled because a new route conflicts with it.
    'routeCancelled',
    'routeUndone',
    // Trains (Levels 3 and 4).
    'trainHeld',
    'trainLost',
    'trainUnclear',
    'trainArrived',
    'automationPaused',
    // Platform displays: a screen command refused (`reason`: notConnected,
    // trackPower), or screen work halted (`reason`: a halt reason).
    'screenRefused',
    'screenHalted',
    // Another controller changed a screen address (`name`: the address).
    'screenOtherClient',
    // While asking a screen address before work: it is moving (`name`).
    'screenAddressBusy',
    // The recovery power cycle switched track power back on, or was
    // cancelled by a STOP or power command.
    'screenPowerRestored',
    'screenPowerCycleCancelled',
  ]),
  time: z.number(),
  elementId: z.string().optional(),
  blockId: z.string().optional(),
  reason: z.string().optional(),
  routeId: z.string().optional(),
  // routeCancelled: the cancelled route's end (`elementId`: its start).
  toElementId: z.string().optional(),
  // routeUndone: turnouts left alone (moved since), and manual turnouts to
  // put back by hand.
  skipped: z.array(z.string()).optional(),
  manualBack: z.array(z.string()).optional(),
  // Train notices: the train and its name; routeRefused (Level 3): what is
  // in the way.
  trainId: z.string().optional(),
  name: z.string().optional(),
  blockIds: z.array(z.string()).optional(),
  routeIds: z.array(z.string()).optional(),
  // routeSet: manual turnouts to throw by hand, with their positions.
  manualThrow: z
    .array(z.object({turnoutId: z.string(), position: z.string()}))
    .optional(),
});
export type EngineNotice = z.infer<typeof engineNoticeSchema>;

export const engineSnapshotSchema = z.object({
  connection: z.object({
    state: connectionStateSchema,
    // Connected, but the central unit has not answered for a moment.
    interrupted: z.boolean(),
    host: z.string(),
    port: z.number(),
  }),
  trackStatus: trackStatusSchema,
  deviceInfo: deviceInfoSchema,
  protocolLog: z.boolean(),
  accessories: z.array(accessoryStateSchema),
  extAccessories: z.array(extAccessoryStateSchema),
  feedbackSources: z.array(feedbackSourceSchema),
  feedbackInputs: z.array(feedbackInputStateSchema),
  // Accessory commands waiting in the queue.
  accessoryQueueLength: z.number().int(),
  // Live state of the loaded layout's elements and blocks.
  layout: layoutLiveSchema,
  screenQueue: screenQueueStateSchema,
  screens: screensLiveSchema,
});
export type EngineSnapshot = z.infer<typeof engineSnapshotSchema>;

export const engineEventSchema = z.discriminatedUnion('type', [
  // Full state; sent when a port is attached, so a new window starts in sync.
  z.object({
    v: version,
    type: z.literal('snapshot'),
    snapshot: engineSnapshotSchema,
  }),
  z.object({
    v: version,
    type: z.literal('connection'),
    state: connectionStateSchema,
    // Connected, but the central unit has not answered for a moment.
    interrupted: z.boolean(),
    host: z.string(),
    port: z.number(),
  }),
  z.object({
    v: version,
    type: z.literal('trackStatus'),
    status: trackStatusSchema,
  }),
  z.object({
    v: version,
    type: z.literal('deviceInfo'),
    deviceInfo: deviceInfoSchema,
  }),
  z.object({
    v: version,
    type: z.literal('log'),
    entry: protocolLogEntrySchema,
  }),
  z.object({
    v: version,
    type: z.literal('accessory'),
    state: accessoryStateSchema,
  }),
  z.object({
    v: version,
    type: z.literal('extAccessory'),
    state: extAccessoryStateSchema,
  }),
  // Only inputs that changed.
  z.object({
    v: version,
    type: z.literal('feedback'),
    changes: z.array(feedbackInputStateSchema),
  }),
  z.object({
    v: version,
    type: z.literal('accessoryQueue'),
    length: z.number().int(),
  }),
  z.object({v: version, type: z.literal('notice'), notice: engineNoticeSchema}),
  z.object({
    v: version,
    type: z.literal('screenQueue'),
    state: screenQueueStateSchema,
  }),
  z.object({
    v: version,
    type: z.literal('screenSent'),
    entry: screenSentSchema,
  }),
  z.object({
    v: version,
    type: z.literal('screens'),
    state: screensLiveSchema,
  }),
  // Changed elements and blocks only.
  z.object({
    v: version,
    type: z.literal('layout'),
    changes: layoutLiveChangesSchema,
  }),
]);
export type EngineEvent = z.infer<typeof engineEventSchema>;
export type EngineEventInput = DistributiveOmit<EngineEvent, 'v'>;

// --- Control messages (main process → engine, over parentPort) ---------------

export const engineControlSchema = z.discriminatedUnion('type', [
  // A renderer's MessagePort is attached with this message (in `ports`).
  z.object({type: z.literal('attachPort')}),
  z.object({
    type: z.literal('connect'),
    host: z.string(),
    port: z.number().int().min(1).max(65535),
  }),
  // Applied before connecting, so the log includes the connect sequence.
  z.object({type: z.literal('setProtocolLog'), enabled: z.boolean()}),
  // The open project (validated by the engine). Its central-unit profile
  // sets the accessory gap and feedback sources (LOAD-1, LOAD-2).
  z.object({type: z.literal('loadLayout'), project: z.unknown()}),
  // ACC-4: command these turnout positions (element id → position) once,
  // after the next connection (or now, if connected). Sent by main once per
  // opened project, when the project setting is on.
  z.object({
    type: z.literal('restoreTurnouts'),
    projectId: z.string(),
    positions: z.record(z.string(), z.string()),
  }),
  // Log off cleanly and exit.
  z.object({type: z.literal('shutdown')}),
]);
export type EngineControl = z.infer<typeof engineControlSchema>;

// --- Reports (engine → main process, over parentPort) ------------------------

export const engineReportSchema = z.discriminatedUnion('type', [
  // Turnout positions the central unit confirmed (seen switching), for the
  // last-known positions of ACC-4. Only changed turnouts are listed.
  z.object({
    type: z.literal('turnoutPositions'),
    projectId: z.string(),
    positions: z.record(z.string(), z.string()),
  }),
]);
export type EngineReport = z.infer<typeof engineReportSchema>;
