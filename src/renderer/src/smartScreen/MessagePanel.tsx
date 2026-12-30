// The message panel of one screen: the ten slots with their text, a button
// to show each, and what Lever last sent. Open loop: Lever never knows what
// the screen shows, only what it sent and when.
import {Display, SLOTS, Slot} from '../../../model/smartScreen/display';
import {getProfile} from '../../../model/smartScreen/profile';
import {slotStatus} from '../../../model/smartScreen/status';
import {strings} from '../../../shared/strings';
import {sendCommand, useEngineStore} from '../store/engineStore';
import {ScreenPreview} from './ScreenPreview';

const text = strings.screens;

export const timeText = (time: number) => {
  const date = new Date(time);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
};

export const dateText = (iso: string) => {
  const date = new Date(iso);
  return `${date.toLocaleDateString()} ${timeText(date.getTime())}`;
};

export const SlotStatusText = ({
  display,
  slot,
}: {
  display: Display;
  slot: Slot;
}) => {
  const status = slotStatus(display, slot);
  return (
    <small className={status.kind === 'unknown' ? 'screen-unknown' : 'muted'}>
      {status.kind === 'never'
        ? text.status.never
        : status.kind === 'entered'
          ? text.status.entered(dateText(status.at))
          : status.kind === 'changed'
            ? text.status.changed(dateText(status.at))
            : text.status.unknown(dateText(status.at))}
    </small>
  );
};

export const MessagePanel = ({
  display,
  inWindow = false,
}: {
  display: Display;
  inWindow?: boolean;
}) => {
  const live = useEngineStore((state) => state.screens.displays[display.id]);
  const profile = getProfile(display.profileId);
  const show = (slot: Slot) =>
    sendCommand({type: 'showMessage', displayId: display.id, slot});
  const unknownSlots = SLOTS.filter(
    (slot) => slotStatus(display, slot).kind === 'unknown',
  );
  const blocked = display.controlAddress === undefined || live?.sessionOpen;
  return (
    <div className="message-panel">
      <p className="small" role="status">
        {live?.lastShown
          ? text.lastSent(
              live.lastShown.slot,
              timeText(live.lastShown.time),
              live.lastShown.cause === 'releaseRule',
            )
          : text.lastSentNone}
      </p>
      {display.controlAddress === undefined && (
        <p className="small screen-unknown">{text.noControl}</p>
      )}
      {live?.sessionOpen && (
        <p className="small screen-unknown">{text.sessionOpen}</p>
      )}
      {live?.otherChangeAt !== undefined && (
        <p className="small screen-unknown">
          {text.otherChange(timeText(live.otherChangeAt))}
        </p>
      )}
      {unknownSlots.length > 0 && (
        <p className="small screen-unknown">
          {text.unknownSlots(unknownSlots)}
        </p>
      )}
      <button
        type="button"
        className="button screen-empty-button"
        disabled={blocked}
        onClick={() => show('J')}
      >
        {text.emptyMessage}
      </button>
      <ul className="message-slots">
        {SLOTS.filter((slot) => slot !== 'J').map((slot) => {
          const message = display.messages.find((m) => m.slot === slot);
          const last = live?.lastShown?.slot === slot;
          return (
            <li key={slot} className="message-slot">
              <button
                type="button"
                className={`button${last ? ' button--active' : ''}`}
                aria-pressed={last}
                disabled={blocked}
                onClick={() => show(slot)}
              >
                {text.showSlot(slot)}
                {last && <span className="muted"> · {text.lastSentShort}</span>}
              </button>
              {message && (message.top || message.bottom) ? (
                <ScreenPreview profile={profile} message={message} compact />
              ) : (
                <span className="muted small">{text.blank}</span>
              )}
              <SlotStatusText display={display} slot={slot} />
            </li>
          );
        })}
      </ul>
      {!inWindow && (
        <button
          type="button"
          className="button"
          onClick={() => window.lever.window.open(`screen:${display.id}`)}
        >
          {text.openWindow}
        </button>
      )}
    </div>
  );
};
