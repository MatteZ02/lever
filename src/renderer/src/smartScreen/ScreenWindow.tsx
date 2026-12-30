// A window showing only one screen's message panel (opened from the panel
// with "Open in new window"; reopened there next time).
import {useEffect} from 'react';
import {strings} from '../../../shared/strings';
import {useProjectStore} from '../store/projectStore';
import {MessagePanel} from './MessagePanel';

export const ScreenWindow = ({displayId}: {displayId: string}) => {
  const project = useProjectStore((state) => state.project);
  const display = project?.displays.find((d) => d.id === displayId);
  useEffect(() => {
    window.lever.window.setTarget(`screen:${displayId}`);
  }, [displayId]);
  useEffect(() => {
    window.document.title = display
      ? `${display.name} – ${strings.appName}`
      : strings.appName;
  }, [display]);
  if (!project) {
    return null;
  }
  return (
    <main className="screen-window panel">
      {display ? (
        <>
          <h2>{display.name}</h2>
          <MessagePanel display={display} inWindow />
        </>
      ) : (
        <p className="muted">{strings.screens.missing}</p>
      )}
    </main>
  );
};
