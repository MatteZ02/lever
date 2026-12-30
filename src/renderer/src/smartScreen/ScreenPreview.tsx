// A preview of a message as a lit dot-matrix screen: the top line with the
// clock at its right, and the bottom line scrolling when it is wider than
// the screen. Widths come from the screen profile (and say so when they are
// not measured yet). It shows the text Lever holds, never what the screen
// shows.
import {CSSProperties, useEffect, useState} from 'react';
import {DisplayMessage} from '../../../model/smartScreen/display';
import {ScreenProfile} from '../../../model/smartScreen/profile';
import {strings} from '../../../shared/strings';

const text = strings.screens;

const clockText = (now: number) => {
  const date = new Date(now);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

const useMinuteClock = () => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 20_000);
    return () => window.clearInterval(timer);
  }, []);
  return now;
};

export const ScreenPreview = ({
  profile,
  message,
  compact = false,
}: {
  profile: ScreenProfile;
  message: Pick<DisplayMessage, 'top' | 'bottom' | 'clock'>;
  compact?: boolean;
}) => {
  const now = useMinuteClock();
  const width = profile.topWidth.value.withoutClock;
  const topWidth = message.clock
    ? profile.topWidth.value.withClock
    : profile.topWidth.value.withoutClock;
  const top = [...message.top].slice(0, topWidth).join('');
  const bottom = message.bottom;
  const scrolls = [...bottom].length > width;
  const style = {
    '--screen-width': `${width}ch`,
    '--screen-scroll-from': `${width}ch`,
    '--screen-scroll-to': `-${[...bottom].length}ch`,
    '--screen-scroll-time': `${Math.max(4, ([...bottom].length + width) * 0.18)}s`,
  } as CSSProperties;
  return (
    <div
      className={`screen-preview${compact ? ' screen-preview--compact' : ''}`}
      style={style}
      role="img"
      aria-label={text.previewLabel(message.top, message.bottom, message.clock)}
    >
      <div className="screen-line">
        <span className="screen-top">{top}</span>
        {message.clock && (
          <span className="screen-clock">{clockText(now)}</span>
        )}
      </div>
      <div className="screen-line screen-line--bottom">
        <span className={scrolls ? 'screen-scroll' : undefined}>{bottom}</span>
      </div>
    </div>
  );
};
