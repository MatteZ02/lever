// The guided screen remote: the screen's menu keys as named buttons, for
// entering messages with the screen in view. Each button sends one key
// press. Lever does not type by itself: a lost command would shift every
// later character, and only the operator can see the screen.
//
// The text to enter is shown with a position the operator moves along; the
// hint counts character up/down presses from a known start. The position
// is the operator's place in the text, not the screen's cursor.
import {useEffect, useState} from 'react';
import {
  ACTION_GROUPS,
  actionFunction,
  ActionGroup,
  ScreenAction,
} from '../../../model/smartScreen/actions';
import {
  charHint,
  hasTextErrors,
  validateMessage,
} from '../../../model/smartScreen/characters';
import {Display, SLOTS, Slot} from '../../../model/smartScreen/display';
import {getProfile} from '../../../model/smartScreen/profile';
import {markSlot} from '../../../model/smartScreen/status';
import {strings} from '../../../shared/strings';
import {sendCommand, useEngineStore} from '../store/engineStore';
import {edit} from '../store/projectStore';
import {SlotStatusText} from './MessagePanel';
import {ScreenPreview} from './ScreenPreview';

const text = strings.screenRemote;

// Groups shown for entering messages; the wizard uses the others.
const MESSAGE_GROUPS: ActionGroup[] = ['menu', 'slots', 'editor'];
const POWER_CYCLE_SECONDS = 5;

export const updateDisplay = (display: Display) =>
  edit((p) => ({
    ...p,
    displays: p.displays.map((d) => (d.id === display.id ? display : d)),
  }));

export const RemoteButtons = ({
  display,
  groups,
  address,
  onAction,
}: {
  display: Display;
  groups: ActionGroup[];
  address?: number;
  onAction?: (action: ScreenAction) => void;
}) => {
  const profile = getProfile(display.profileId);
  return (
    <div className="remote-groups">
      {groups.map((group) => (
        <fieldset key={group} className="remote-group">
          <legend>{text.groups[group]}</legend>
          {(ACTION_GROUPS[group] as readonly ScreenAction[]).map((action) => (
            <button
              key={action}
              type="button"
              className="button remote-key"
              onClick={() => {
                sendCommand({
                  type: 'screenAction',
                  displayId: display.id,
                  action,
                  ...(address !== undefined ? {address} : {}),
                });
                onAction?.(action);
              }}
            >
              <span className="remote-key-f">
                {text.key(actionFunction(profile, action))}
              </span>{' '}
              {text.actions[action]}
            </button>
          ))}
        </fieldset>
      ))}
    </div>
  );
};

export const PowerCycle = () => {
  const endsAt = useEngineStore((state) => state.screens.powerCycleEndsAt);
  const [confirming, setConfirming] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (endsAt === undefined) {
      return;
    }
    const timer = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(timer);
  }, [endsAt]);
  return (
    <section className="remote-recovery" aria-labelledby="remote-recovery">
      <h3 id="remote-recovery">{text.recoveryTitle}</h3>
      <p className="small">{text.recoveryText}</p>
      {endsAt !== undefined ? (
        <p className="small" role="status">
          {text.powerCycleRunning(
            Math.max(0, Math.ceil((endsAt - now) / 1000)),
          )}
        </p>
      ) : confirming ? (
        <div className="confirm-row">
          <p className="small">{text.powerCycleConfirm(POWER_CYCLE_SECONDS)}</p>
          <button
            type="button"
            className="button button--danger"
            onClick={() => {
              setConfirming(false);
              sendCommand({
                type: 'screenPowerCycle',
                seconds: POWER_CYCLE_SECONDS,
              });
            }}
          >
            {text.powerCycleYes(POWER_CYCLE_SECONDS)}
          </button>
          <button
            type="button"
            className="button"
            onClick={() => setConfirming(false)}
          >
            {text.cancel}
          </button>
        </div>
      ) : (
        <button
          type="button"
          className="button"
          onClick={() => setConfirming(true)}
        >
          {text.powerCycle(POWER_CYCLE_SECONDS)}
        </button>
      )}
    </section>
  );
};

// Opens a session for the screen while mounted: the engine keeps the clock,
// messages and rules away from it meanwhile.
export const useScreenSession = (displayId: string) => {
  useEffect(() => {
    sendCommand({type: 'screenSession', displayId, open: true});
    return () => sendCommand({type: 'screenSession', displayId, open: false});
  }, [displayId]);
};

const TargetText = ({display, slot}: {display: Display; slot: Slot}) => {
  const profile = getProfile(display.profileId);
  const message = display.messages.find((m) => m.slot === slot);
  const top = [...(message?.top ?? '')];
  const bottom = [...(message?.bottom ?? '')];
  const all = [...top, ...bottom];
  // Starts at 0 for each slot (the component is keyed by slot).
  const [position, setPosition] = useState(0);
  const clamp = (value: number) => Math.max(0, Math.min(all.length, value));
  const char = all[position];
  const lineStart = position === 0 || position === top.length;
  const previous = lineStart ? undefined : all[position - 1];
  const hint =
    char === undefined ? undefined : charHint(profile, char, previous);
  const keyName = (key: 'charUp' | 'charDown') =>
    `${text.key(actionFunction(profile, key))} ${text.actions[key]}`;
  const renderLine = (chars: string[], offset: number) => (
    <span className="target-line">
      {chars.length === 0 && <span className="muted">{text.emptyLine}</span>}
      {chars.map((c, i) => (
        <span
          key={i}
          className={`target-char${offset + i === position ? ' target-char--here' : ''}`}
          aria-current={offset + i === position ? 'true' : undefined}
        >
          {c === ' ' ? '\u2423' : c}
        </span>
      ))}
    </span>
  );
  return (
    <div className="target-text">
      <div className="small muted">{text.top}</div>
      {renderLine(top, 0)}
      <div className="small muted">{text.bottom}</div>
      {renderLine(bottom, top.length)}
      <div className="target-nav">
        <button
          type="button"
          className="button"
          aria-label={text.positionBack}
          onClick={() => setPosition((p) => clamp(p - 1))}
        >
          ◀
        </button>
        <span className="small">{text.position(position + 1, all.length)}</span>
        <button
          type="button"
          className="button"
          aria-label={text.positionForward}
          onClick={() => setPosition((p) => clamp(p + 1))}
        >
          ▶
        </button>
      </div>
      <p className="small muted">{text.positionHelp}</p>
      <p className="small" role="status">
        {char === undefined
          ? position === top.length && top.length > 0 && bottom.length > 0
            ? text.toBottom
            : text.endOfText
          : hint
            ? [
                text.hintStart(
                  char === ' ' ? text.space : char,
                  profile.newPositionChar.value,
                  hint.fromStart.count,
                  keyName(hint.fromStart.key),
                ),
                hint.toggleCase ? text.hintCase : '',
                hint.fromPrevious
                  ? text.hintDuplicate(
                      hint.fromPrevious.count,
                      keyName(hint.fromPrevious.key),
                    )
                  : '',
                position === top.length - 1 && bottom.length > 0
                  ? text.lastOfTop
                  : '',
              ]
                .filter(Boolean)
                .join(' ')
            : text.hintNone}
      </p>
      {!profile.newPositionChar.verified && (
        <p className="small muted">{text.hintUnverified}</p>
      )}
      <RemoteNav
        onCursor={(delta) => setPosition((p) => clamp(p + delta))}
        display={display}
      />
    </div>
  );
};

// The editor keys with the position following the cursor keys.
const RemoteNav = ({
  display,
  onCursor,
}: {
  display: Display;
  onCursor: (delta: number) => void;
}) => (
  <RemoteButtons
    display={display}
    groups={MESSAGE_GROUPS}
    onAction={(action) => {
      if (action === 'cursorRight') onCursor(1);
      if (action === 'cursorLeft') onCursor(-1);
    }}
  />
);

export const ScreenRemote = ({
  display,
  onClose,
}: {
  display: Display;
  onClose: () => void;
}) => {
  useScreenSession(display.id);
  const profile = getProfile(display.profileId);
  const [slot, setSlot] = useState<Slot>('A');
  const message = display.messages.find((m) => m.slot === slot);
  const errors = message
    ? hasTextErrors(validateMessage(profile, message))
    : false;
  const slotIndex = SLOTS.indexOf(slot);
  return (
    <section className="screen-remote" aria-labelledby="screen-remote-title">
      <h2 id="screen-remote-title">{text.title(display.name)}</h2>
      <p className="small">{text.intro}</p>
      <p className="small muted">{text.address(display.programAddress)}</p>
      <label className="field">
        <span>{text.slot}</span>
        <select
          value={slot}
          onChange={(event) => setSlot(event.target.value as Slot)}
        >
          {SLOTS.map((s) => (
            <option key={s} value={s}>
              {s === 'J' ? text.slotJ : s}
            </option>
          ))}
        </select>
      </label>
      <SlotStatusText display={display} slot={slot} />
      <ol className="small remote-steps">
        {text.steps(slot, slotIndex, slot === 'J').map((step, i) => (
          <li key={i}>{step}</li>
        ))}
      </ol>
      {message && <ScreenPreview profile={profile} message={message} />}
      {slot === 'J' ? (
        <RemoteButtons display={display} groups={MESSAGE_GROUPS} />
      ) : (
        <TargetText key={slot} display={display} slot={slot} />
      )}
      {errors && <p className="small screen-unknown">{text.textErrors}</p>}
      <div className="button-row">
        <button
          type="button"
          className="button"
          disabled={errors}
          onClick={() =>
            updateDisplay(markSlot(display, slot, 'programmed', new Date()))
          }
        >
          {text.markEntered}
        </button>
        <button
          type="button"
          className="button"
          onClick={() =>
            updateDisplay(markSlot(display, slot, 'unknown', new Date()))
          }
        >
          {text.markUnknown}
        </button>
      </div>
      <PowerCycle />
      <button type="button" className="button" onClick={onClose}>
        {text.close}
      </button>
    </section>
  );
};
