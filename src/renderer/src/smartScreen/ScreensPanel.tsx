// The Screens drawer: platform displays (Train-Tech Smart Screens). For the
// chosen screen: its message panel, the screen editor (settings, addresses,
// messages with checks and a preview), the guided screen remote and the
// address wizard. Edited in operating mode too, like locos (no edit
// password); read-only when the layout is open elsewhere.
import {useState} from 'react';
import {newId, Project} from '../../../model/project';
import {checkDisplayAddresses} from '../../../model/smartScreen/addresses';
import {
  applySubstitutes,
  lineLimit,
  TextIssue,
  validateMessage,
} from '../../../model/smartScreen/characters';
import {
  Display,
  displaySchema,
  DisplayMessage,
  SLOTS,
} from '../../../model/smartScreen/display';
import {getProfile, unverifiedValues} from '../../../model/smartScreen/profile';
import {strings} from '../../../shared/strings';
import {CheckField, NumberField, TextField} from '../editor/properties/fields';
import {sendCommand, useEngineStore} from '../store/engineStore';
import {edit, useProjectStore} from '../store/projectStore';
import {AddressWizard} from './AddressWizard';
import {MessagePanel, SlotStatusText, timeText} from './MessagePanel';
import {ScreenPreview} from './ScreenPreview';
import {ScreenRemote, updateDisplay} from './ScreenRemote';
import {useScreenUiStore} from './screenUiStore';

const text = strings.screens;

const markersOf = (project: Project, displayId: string) =>
  project.views.flatMap((view) =>
    view.elements.filter(
      (element) => element.kind === 'screen' && element.displayId === displayId,
    ),
  );

export const ScreensPanel = ({project}: {project: Project}) => {
  const readOnly = useProjectStore((state) => state.document?.readOnly ?? true);
  const selectedId = useScreenUiStore((state) => state.displayId);
  const select = useScreenUiStore((state) => state.select);
  const [mode, setMode] = useState<'panel' | 'remote' | 'wizard'>('panel');
  const display =
    project.displays.find((d) => d.id === selectedId) ?? project.displays[0];
  if (display && mode === 'remote') {
    return (
      <section className="panel screens-panel">
        <ScreenRemote display={display} onClose={() => setMode('panel')} />
      </section>
    );
  }
  if (display && mode === 'wizard') {
    return (
      <section className="panel screens-panel">
        <AddressWizard
          project={project}
          display={display}
          onClose={() => setMode('panel')}
        />
      </section>
    );
  }
  return (
    <section className="panel screens-panel" aria-labelledby="screens-title">
      <h2 id="screens-title">{text.title}</h2>
      <p className="muted small">{text.help}</p>
      {readOnly && <p className="muted small">{strings.modes.readOnly}</p>}
      {project.displays.length === 0 && (
        <p className="muted small">{text.empty}</p>
      )}
      {project.displays.length > 1 && (
        <label className="field">
          <span>{text.select}</span>
          <select
            value={display?.id ?? ''}
            onChange={(event) => select(event.target.value)}
          >
            {project.displays.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </label>
      )}
      {display && (
        <>
          <h3>{display.name}</h3>
          <MessagePanel display={display} />
          <div className="button-row">
            <button
              type="button"
              className="button"
              disabled={readOnly}
              onClick={() => setMode('remote')}
            >
              {text.remote}
            </button>
            <button
              type="button"
              className="button"
              disabled={readOnly}
              onClick={() => setMode('wizard')}
            >
              {text.wizard}
            </button>
          </div>
          <DisplaySettings
            project={project}
            display={display}
            disabled={readOnly}
          />
          <MessagesEditor display={display} disabled={readOnly} />
        </>
      )}
      <button
        type="button"
        className="button"
        disabled={readOnly}
        onClick={() => {
          const id = newId('display');
          edit((p) => ({
            ...p,
            displays: [
              ...p.displays,
              displaySchema.parse({id, name: text.newName}),
            ],
          }));
          select(id);
        }}
      >
        {text.add}
      </button>
    </section>
  );
};

const DisplaySettings = ({
  project,
  display,
  disabled,
}: {
  project: Project;
  display: Display;
  disabled: boolean;
}) => {
  const live = useEngineStore((state) => state.screens.displays[display.id]);
  const profile = getProfile(display.profileId);
  const update = (change: Partial<Display>) =>
    updateDisplay({...display, ...change});
  const issues = checkDisplayAddresses(project).filter(
    (issue) => 'displayId' in issue && issue.displayId === display.id,
  );
  const markers = markersOf(project, display.id).length;
  const open = unverifiedValues(profile);
  return (
    <details className="screen-settings">
      <summary>{text.settingsTitle}</summary>
      <TextField
        label={text.name}
        value={display.name}
        disabled={disabled}
        onCommit={(name) => name.trim() && update({name: name.trim()})}
      />
      <h4>{text.addresses}</h4>
      <dl className="screen-addresses small">
        <dt>{text.programAddress}</dt>
        <dd>{display.programAddress}</dd>
        <dt>{text.clockAddress}</dt>
        <dd>{display.clockAddress}</dd>
        <dt>{text.controlAddress}</dt>
        <dd>{display.controlAddress ?? text.notSet}</dd>
      </dl>
      <p className="small muted">{text.addressHelp}</p>
      {issues.length > 0 && (
        <ul className="small">
          {issues.map((issue, i) => (
            <li
              key={i}
              className={issue.severity === 'info' ? 'muted' : 'screen-unknown'}
            >
              {text.severity[issue.severity]}: {text.addressIssue(issue)}
            </li>
          ))}
        </ul>
      )}
      <NumberField
        label={text.pacing}
        value={display.pacingMs}
        min={50}
        max={5000}
        disabled={disabled}
        help={text.pacingHelp(
          profile.pacing.value.minMs,
          profile.pacing.verified,
        )}
        onCommit={(pacingMs) => pacingMs && update({pacingMs})}
      />
      <h4>{text.clockTitle}</h4>
      <CheckField
        label={text.clockOnConnect}
        value={display.clockOnConnect}
        disabled={disabled}
        onCommit={(clockOnConnect) => update({clockOnConnect})}
      />
      <NumberField
        label={text.clockResync}
        value={display.clockResyncMin}
        min={0}
        max={1440}
        disabled={disabled}
        onCommit={(clockResyncMin) =>
          clockResyncMin !== undefined && update({clockResyncMin})
        }
      />
      <p className="small muted">
        {live?.clockSetAt !== undefined
          ? text.clockSet(timeText(live.clockSetAt))
          : text.clockNotSet}
      </p>
      <button
        type="button"
        className="button"
        onClick={() =>
          sendCommand({type: 'setScreenClock', displayId: display.id})
        }
      >
        {text.clockNow}
      </button>
      <h4>{text.releaseTitle}</h4>
      <CheckField
        label={text.releaseRule}
        value={display.releaseRule.enabled}
        disabled={disabled}
        onCommit={(enabled) => update({releaseRule: {enabled}})}
      />
      <p className="small muted">{text.releaseRuleHelp}</p>
      <p className={`small${markers === 0 ? ' screen-unknown' : ' muted'}`}>
        {text.markers(markers)}
      </p>
      <p className="small muted">
        {text.profile(profile.name, profile.profileVersion)}
      </p>
      {open.length > 0 && (
        <p className="small muted">{text.unverified(open)}</p>
      )}
      <button
        type="button"
        className="button"
        disabled={disabled}
        onClick={() =>
          edit((p) => ({
            ...p,
            displays: p.displays.filter((d) => d.id !== display.id),
            // Its markers stay, without a screen (shown in Problems).
            views: p.views.map((view) => ({
              ...view,
              elements: view.elements.map((element) =>
                element.kind === 'screen' && element.displayId === display.id
                  ? {...element, displayId: undefined}
                  : element,
              ),
            })),
          }))
        }
      >
        {text.remove}
      </button>
    </details>
  );
};

const IssueList = ({
  issues,
  onSubstitute,
}: {
  issues: TextIssue[];
  onSubstitute: (line: 'top' | 'bottom') => void;
}) => (
  <ul className="small text-issues">
    {issues.map((issue, i) => (
      <li
        key={i}
        className={
          issue.kind === 'lowerCaseUnverified' ? 'muted' : 'screen-unknown'
        }
      >
        {issue.kind === 'unsupported' ? (
          <>
            {text.unsupported(issue.char, issue.count, text.lines[issue.line])}{' '}
            {issue.substitute !== undefined ? (
              <button
                type="button"
                className="button button--small"
                onClick={() => onSubstitute(issue.line)}
              >
                {text.substitute(issue.substitute)}
              </button>
            ) : (
              text.noSubstitute
            )}
          </>
        ) : issue.kind === 'tooLong' ? (
          text.tooLong(text.lines[issue.line], issue.length, issue.max)
        ) : (
          text.lowerCaseUnverified
        )}
      </li>
    ))}
  </ul>
);

const MessageEditor = ({
  display,
  message,
  disabled,
}: {
  display: Display;
  message: DisplayMessage;
  disabled: boolean;
}) => {
  const profile = getProfile(display.profileId);
  const issues = validateMessage(profile, message);
  const update = (change: Partial<DisplayMessage>) =>
    updateDisplay({
      ...display,
      messages: display.messages.map((m) =>
        m.slot === message.slot ? {...m, ...change} : m,
      ),
    });
  const count = (line: 'top' | 'bottom') =>
    text.chars(
      [...message[line]].length,
      lineLimit(profile, line, message.clock),
      line === 'top' ? !profile.topWidth.verified : !profile.bottomMax.verified,
    );
  return (
    <details className="message-editor">
      <summary>
        <strong>{message.slot}</strong>{' '}
        <span className="muted">
          {message.top || message.bottom
            ? `${message.top} ${message.bottom}`.trim().slice(0, 30)
            : text.blank}
        </span>
        {issues.some((i) => i.kind !== 'lowerCaseUnverified') && (
          <span className="screen-unknown"> · {text.hasProblems}</span>
        )}
      </summary>
      <TextField
        label={text.top}
        value={message.top}
        disabled={disabled}
        help={count('top')}
        onCommit={(top) => update({top})}
      />
      <TextField
        label={text.bottom}
        value={message.bottom}
        disabled={disabled}
        help={count('bottom')}
        onCommit={(bottom) => update({bottom})}
      />
      <CheckField
        label={text.clock}
        value={message.clock}
        disabled={disabled}
        onCommit={(clock) => update({clock})}
      />
      {issues.length > 0 && (
        <IssueList
          issues={issues}
          onSubstitute={(line) =>
            update({[line]: applySubstitutes(profile, message[line])})
          }
        />
      )}
      <ScreenPreview profile={profile} message={message} />
      <SlotStatusText display={display} slot={message.slot} />
    </details>
  );
};

const MessagesEditor = ({
  display,
  disabled,
}: {
  display: Display;
  disabled: boolean;
}) => (
  <details className="screen-messages">
    <summary>{text.messagesTitle}</summary>
    <p className="small muted">{text.messagesHelp}</p>
    {SLOTS.filter((slot) => slot !== 'J').map((slot) => {
      const message = display.messages.find((m) => m.slot === slot);
      return message ? (
        <MessageEditor
          key={slot}
          display={display}
          message={message}
          disabled={disabled}
        />
      ) : null;
    })}
    <p className="small muted">{text.jLocked}</p>
  </details>
);
