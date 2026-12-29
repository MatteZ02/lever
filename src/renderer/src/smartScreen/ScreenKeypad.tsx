// Raw keypad for platform displays (developer tools): sends any function
// F0–F12, on, off, toggle or a press (on, then off), or a direction, to any
// loco address, through the engine's screen queue. Used to measure the
// Smart Screen at the layout (docs/smart-screen-measurements.md).
//
// Open loop: "last sent" is what Lever sent, never what the screen shows.
import {create} from 'zustand';
import {Project} from '../../../model/project';
import {ScreenKey, ScreenSentValue} from '../../../shared/engineApi';
import {strings} from '../../../shared/strings';
import {sendCommand, useEngineStore} from '../store/engineStore';

const FUNCTION_KEYS = Array.from({length: 13}, (_, index) => index);
const MODES = ['press', 'on', 'off', 'toggle'] as const;
type Mode = (typeof MODES)[number];

// Kept while the drawer is closed, so a measurement session keeps its
// address and pause.
const useKeypadStore = create<{
  address: string;
  gap: string;
  mode: Mode;
  set: (patch: Partial<{address: string; gap: string; mode: Mode}>) => void;
}>()((set) => ({
  address: '55',
  gap: '400',
  mode: 'press',
  set: (patch) => set(patch),
}));

const parseInRange = (text: string, min: number, max: number) => {
  const value = Number(text);
  return Number.isInteger(value) && value >= min && value <= max
    ? value
    : undefined;
};

const timeOf = (time: number) => {
  const date = new Date(time);
  const pad = (n: number, width = 2) => String(n).padStart(width, '0');
  return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}.${pad(date.getMilliseconds(), 3)}`;
};

const describeSent = (entry: ScreenSentValue) =>
  entry.step.kind === 'function'
    ? strings.screenKeypad.sentFunction(
        entry.step.address,
        entry.step.index,
        strings.screenKeypad.states[entry.step.state],
      )
    : strings.screenKeypad.sentDirection(
        entry.step.address,
        entry.step.forward,
      );

export const ScreenKeypad = ({project}: {project: Project}) => {
  const {address: addressText, gap: gapText, mode, set} = useKeypadStore();
  const queue = useEngineStore((state) => state.screenQueue);
  const log = useEngineStore((state) => state.screenLog);
  const clearLog = useEngineStore((state) => state.clearScreenLog);
  const connected = useEngineStore(
    (state) => state.connection.state === 'connected',
  );
  const address = parseInRange(addressText, 1, 9999);
  const gapMs = parseInRange(gapText, 50, 5000);
  const loco = project.locos.find((candidate) => candidate.address === address);
  const canSend = connected && address !== undefined && gapMs !== undefined;

  const send = (key: ScreenKey) => {
    if (address !== undefined && gapMs !== undefined) {
      sendCommand({type: 'screenKeypad', address, key, gapMs});
    }
  };

  const lastState = (index: number) => {
    for (let i = log.length - 1; i >= 0; i--) {
      const {step} = log[i];
      if (
        step.kind === 'function' &&
        step.address === address &&
        step.index === index
      ) {
        return strings.screenKeypad.states[step.state];
      }
    }
    return undefined;
  };

  return (
    <section className="panel" aria-labelledby="screen-keypad-title">
      <h2 id="screen-keypad-title">{strings.screenKeypad.title}</h2>
      <p className="muted">{strings.screenKeypad.intro}</p>

      <fieldset>
        <label>
          {strings.screenKeypad.address}
          <input
            type="number"
            min={1}
            max={9999}
            value={addressText}
            onChange={(event) => set({address: event.target.value})}
          />
        </label>
        {address === undefined && (
          <p role="alert">{strings.screenKeypad.invalidAddress}</p>
        )}
        {loco && (
          <p role="alert">
            {strings.screenKeypad.locoAddress(loco.name || String(address))}
          </p>
        )}
        <label>
          {strings.screenKeypad.gap}
          <input
            type="number"
            min={50}
            max={5000}
            step={50}
            value={gapText}
            onChange={(event) => set({gap: event.target.value})}
          />
        </label>
        {gapMs === undefined && (
          <p role="alert">{strings.screenKeypad.invalidGap}</p>
        )}
        <label>
          {strings.screenKeypad.mode}
          <select
            value={mode}
            onChange={(event) => set({mode: event.target.value as Mode})}
          >
            {MODES.map((option) => (
              <option key={option} value={option}>
                {strings.screenKeypad.modes[option]}
              </option>
            ))}
          </select>
        </label>
      </fieldset>

      <div className="keypad-grid">
        {FUNCTION_KEYS.map((index) => {
          const last = lastState(index);
          return (
            <button
              key={index}
              type="button"
              className="button keypad-key"
              disabled={!canSend}
              onClick={() => send({kind: 'function', index, mode})}
            >
              <strong>{strings.screenKeypad.functionKey(index)}</strong>
              <small>
                {last
                  ? strings.screenKeypad.lastSent(last)
                  : strings.screenKeypad.notSent}
              </small>
            </button>
          );
        })}
      </div>

      <div className="button-row">
        <button
          type="button"
          className="button"
          disabled={!canSend}
          onClick={() => send({kind: 'direction', forward: true})}
        >
          {strings.screenKeypad.forward}
        </button>
        <button
          type="button"
          className="button"
          disabled={!canSend}
          onClick={() => send({kind: 'direction', forward: false})}
        >
          {strings.screenKeypad.backward}
        </button>
      </div>
      <p className="muted">{strings.screenKeypad.directionHint}</p>

      <p aria-live="polite">
        {queue.current
          ? strings.screenKeypad.queueBusy(
              queue.current.step,
              queue.current.steps,
              queue.pending,
            )
          : strings.screenKeypad.queueIdle}
        {queue.paused && ` ${strings.screenKeypad.paused[queue.paused]}`}
      </p>
      {queue.lastHalt && (
        <p className="muted">
          {strings.screenKeypad.lastHalt(
            queue.lastHalt.reason,
            timeOf(queue.lastHalt.time),
          )}
        </p>
      )}
      <div className="button-row">
        {queue.paused ? (
          <button
            type="button"
            className="button"
            onClick={() => sendCommand({type: 'screenQueue', action: 'resume'})}
          >
            {strings.screenKeypad.resume}
          </button>
        ) : (
          <button
            type="button"
            className="button"
            disabled={!queue.current && queue.pending === 0}
            onClick={() => sendCommand({type: 'screenQueue', action: 'pause'})}
          >
            {strings.screenKeypad.pause}
          </button>
        )}
        <button
          type="button"
          className="button"
          disabled={!queue.current && queue.pending === 0 && !queue.paused}
          onClick={() => sendCommand({type: 'screenQueue', action: 'abort'})}
        >
          {strings.screenKeypad.abort}
        </button>
      </div>

      <h3>{strings.screenKeypad.logHeading}</h3>
      {log.length === 0 ? (
        <p className="muted">{strings.screenKeypad.logEmpty}</p>
      ) : (
        <>
          <button type="button" className="button" onClick={clearLog}>
            {strings.screenKeypad.clearLog}
          </button>
          <ol className="plain-list screen-log" reversed>
            {[...log].reverse().map((entry, i) => (
              <li key={`${entry.time}-${entry.jobId}-${i}`}>
                <code>{timeOf(entry.time)}</code> {describeSent(entry)}
              </li>
            ))}
          </ol>
        </>
      )}
    </section>
  );
};
