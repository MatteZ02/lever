// Toggles the view lock (operating mode: the mouse and touch do not move or
// zoom the diagram). In the main window's bar, and as a small button in the
// top right corner of a plain window's diagram (shown on hover, and always
// while locked, so the operator sees why the view does not move).
import {strings} from '../../../shared/strings';
import {setViewLocked, useProjectStore} from '../store/projectStore';

export const LockViewButton = ({corner = false}: {corner?: boolean}) => {
  const locked = useProjectStore((state) => state.viewLocked);
  const base = corner ? 'lock-view' : 'button lock-view-button';
  const active = corner ? ' lock-view--locked' : ' button--active';
  return (
    <button
      type="button"
      className={`${base}${locked ? active : ''}`}
      aria-pressed={locked}
      aria-label={strings.operate.lockView}
      title={`${strings.operate.lockView}: ${strings.operate.lockViewHelp}`}
      onClick={() => setViewLocked(!locked)}
    >
      <svg
        className="lock-icon"
        viewBox="0 0 24 24"
        aria-hidden
        focusable="false"
      >
        <rect x="5" y="11" width="14" height="10" rx="2" />
        {/* Closed shackle when locked, open (lifted to the side) when not. */}
        <path
          d={locked ? 'M8 11V7a4 4 0 0 1 8 0v4' : 'M8 11V7a4 4 0 0 1 8 0'}
        />
      </svg>
    </button>
  );
};
