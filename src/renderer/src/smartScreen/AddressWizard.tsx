// The address wizard: moves a screen from its factory addresses (or
// whatever the project says) into the reserved range, through the screen's
// own menus. Control address first, then clock, then programming address
// last (the menu answers on it until the end). Each step is entered by the
// operator with the screen in view, tried on the new address, and only
// then written to the project.
import {useMemo, useState} from 'react';
import {Project} from '../../../model/project';
import {ActionGroup, ScreenAction} from '../../../model/smartScreen/actions';
import {
  AddressRole,
  displayAddress,
  proposeAddresses,
  refuseDisplayAddress,
} from '../../../model/smartScreen/addresses';
import {
  Display,
  FACTORY_CLOCK_ADDRESS,
  FACTORY_PROGRAM_ADDRESS,
} from '../../../model/smartScreen/display';
import {strings} from '../../../shared/strings';
import {sendCommand} from '../store/engineStore';
import {
  PowerCycle,
  RemoteButtons,
  updateDisplay,
  useScreenSession,
} from './ScreenRemote';

const text = strings.addressWizard;

const STEPS: AddressRole[] = ['control', 'clock', 'program'];

// The menu path to each address entry, as named keys.
const PATHS: Record<AddressRole, ScreenAction[]> = {
  control: ['openMenu', 'editControls', 'controlsLoco'],
  clock: [
    'openMenu',
    'editControls',
    'controlsSettings',
    'settingsClockAddress',
  ],
  program: [
    'openMenu',
    'editControls',
    'controlsSettings',
    'settingsProgramAddress',
  ],
};

const GROUPS: ActionGroup[] = ['menu', 'controls', 'settings', 'address'];

const withAddress = (
  display: Display,
  role: AddressRole,
  address: number,
): Display =>
  role === 'control'
    ? {...display, controlAddress: address}
    : role === 'clock'
      ? {...display, clockAddress: address}
      : {...display, programAddress: address};

export const AddressWizard = ({
  project,
  display,
  onClose,
}: {
  project: Project;
  display: Display;
  onClose: () => void;
}) => {
  useScreenSession(display.id);
  const proposed = useMemo(
    () => proposeAddresses(project, display.id),
    // Proposed once, when the wizard opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [display.id],
  );
  const [step, setStep] = useState(0);
  const [targets, setTargets] = useState<Record<AddressRole, string>>({
    control: proposed.control !== undefined ? String(proposed.control) : '',
    clock: proposed.clock !== undefined ? String(proposed.clock) : '',
    program: proposed.program !== undefined ? String(proposed.program) : '',
  });
  const [tried, setTried] = useState(false);
  const role = STEPS[step];
  if (role === undefined) {
    return (
      <section className="address-wizard" aria-labelledby="wizard-title">
        <h2 id="wizard-title">{text.title(display.name)}</h2>
        <p>{text.done}</p>
        <PowerCycle />
        <button type="button" className="button" onClick={onClose}>
          {text.close}
        </button>
      </section>
    );
  }
  const current = displayAddress(display, role);
  const target = Number(targets[role]);
  const valid = Number.isInteger(target) && target >= 1 && target <= 9999;
  const refusal = valid
    ? refuseDisplayAddress(project, display.id, role, target)
    : undefined;
  // Any refusal stops the step: an address this screen answers to now in
  // another role would take commands for both.
  const blocking = !valid || refusal !== undefined;
  const next = () => {
    setStep((s) => s + 1);
    setTried(false);
  };
  const tryIt = () => {
    setTried(true);
    if (role === 'control') {
      sendCommand({
        type: 'showMessage',
        displayId: display.id,
        slot: 'A',
        address: target,
      });
    } else if (role === 'clock') {
      sendCommand({
        type: 'setScreenClock',
        displayId: display.id,
        address: target,
      });
    } else {
      sendCommand({
        type: 'screenAction',
        displayId: display.id,
        action: 'openMenu',
        address: target,
      });
    }
  };
  const digits = valid ? String(target).padStart(4, '0').split('') : [];
  return (
    <section className="address-wizard" aria-labelledby="wizard-title">
      <h2 id="wizard-title">{text.title(display.name)}</h2>
      <p className="small">{text.intro}</p>
      <p className="small muted">
        {text.stepOf(step + 1, STEPS.length)} · {text.roles[role]}
      </p>
      <p className="small">
        {text.current(current)} · {text.programAddress(display.programAddress)}
      </p>
      <label className="field">
        <span>{text.target}</span>
        <input
          type="number"
          min={1}
          max={9999}
          value={targets[role]}
          onChange={(event) => {
            setTargets({...targets, [role]: event.target.value});
            setTried(false);
          }}
        />
      </label>
      {!valid && <p className="small screen-unknown">{text.invalid}</p>}
      {refusal && (
        <p className="small screen-unknown">{text.refusals[refusal.code]}</p>
      )}
      <ol className="small remote-steps">
        <li>
          {text.path(PATHS[role].map((a) => strings.screenRemote.actions[a]))}
        </li>
        <li>{text.enterDigits(digits.join(' '))}</li>
        <li>{text.entryUnknown}</li>
        <li>{text.tryStep[role]}</li>
      </ol>
      <RemoteButtons display={display} groups={GROUPS} />
      <div className="button-row">
        <button
          type="button"
          className="button"
          disabled={blocking}
          onClick={tryIt}
        >
          {text.tryButton[role]}
        </button>
        <button
          type="button"
          className="button"
          disabled={blocking || !tried}
          onClick={() => {
            updateDisplay(withAddress(display, role, target));
            next();
          }}
        >
          {text.confirm[role]}
        </button>
        <button type="button" className="button" onClick={next}>
          {text.skip}
        </button>
      </div>
      {role === 'program' && tried && (
        <p className="small">{text.programAfter}</p>
      )}
      <PowerCycle />
      <section aria-labelledby="wizard-reset">
        <h3 id="wizard-reset">{text.resetTitle}</h3>
        <p className="small">{text.resetText}</p>
        <button
          type="button"
          className="button"
          onClick={() =>
            updateDisplay({
              ...display,
              programAddress: FACTORY_PROGRAM_ADDRESS,
              clockAddress: FACTORY_CLOCK_ADDRESS,
            })
          }
        >
          {text.resetButton}
        </button>
      </section>
      <button type="button" className="button" onClick={onClose}>
        {text.close}
      </button>
    </section>
  );
};
