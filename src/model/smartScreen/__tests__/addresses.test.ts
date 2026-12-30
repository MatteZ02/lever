import {describe, expect, it} from 'vitest';
import {projectWith} from '../../__tests__/testLayouts';
import {locoSchema} from '../../locos';
import {Project} from '../../project';
import {
  checkDisplayAddresses,
  displaySafeToDrive,
  proposeAddresses,
  refuseDisplayAddress,
} from '../addresses';
import {displaySchema, DisplayInput} from '../display';

const project = (
  displays: DisplayInput[],
  locoAddresses: number[] = [],
): Project => ({
  ...projectWith(),
  displays: displays.map((display) => displaySchema.parse(display)),
  locos: locoAddresses.map((address, i) =>
    locoSchema.parse({id: `loco-${i}`, name: `Loco ${i}`, address}),
  ),
});

const moved = (id: string, base: number): DisplayInput => ({
  id,
  name: id,
  programAddress: base,
  clockAddress: base + 1,
  controlAddress: base + 2,
});

describe('screen address checks', () => {
  it('given a new screen at the factory addresses, reports them as info only', () => {
    const issues = checkDisplayAddresses(project([{id: 's', name: 'Screen'}]));
    expect(issues.map((issue) => [issue.severity, issue.code])).toEqual([
      ['info', 'factoryAddress'],
      ['info', 'factoryAddress'],
      ['info', 'controlNotSet'],
    ]);
  });

  it('given moved addresses in the range and no locos there, reports nothing', () => {
    expect(checkDisplayAddresses(project([moved('s', 9900)]))).toEqual([]);
  });

  it('given a screen address that a loco uses, reports an error and refuses to drive it', () => {
    const p = project([moved('s', 9900)], [9901]);
    expect(checkDisplayAddresses(p)).toEqual([
      {
        severity: 'error',
        code: 'locoAddress',
        displayId: 's',
        role: 'clock',
        address: 9901,
        locoId: 'loco-0',
      },
      {
        severity: 'warning',
        code: 'locoInReserved',
        locoId: 'loco-0',
        address: 9901,
      },
    ]);
    expect(displaySafeToDrive(p, 's')).toBe(false);
  });

  it('given the factory programming address is a loco, refuses it as well', () => {
    const p = project([{id: 's', name: 'Screen'}], [55]);
    expect(
      checkDisplayAddresses(p).find((issue) => issue.code === 'locoAddress'),
    ).toMatchObject({role: 'program', address: 55});
    expect(displaySafeToDrive(p, 's')).toBe(false);
  });

  it('warns about a moved address outside the reserved range', () => {
    const issues = checkDisplayAddresses(
      project([{...moved('s', 9900), controlAddress: 300}]),
    );
    expect(issues).toEqual([
      {
        severity: 'warning',
        code: 'outsideReserved',
        displayId: 's',
        role: 'control',
        address: 300,
      },
    ]);
  });

  it('refuses one address for two roles of a screen', () => {
    const p = project([{...moved('s', 9900), controlAddress: 9900}]);
    expect(checkDisplayAddresses(p)).toEqual([
      {
        severity: 'error',
        code: 'sameAddressTwice',
        displayId: 's',
        roles: ['program', 'control'],
        address: 9900,
      },
    ]);
  });

  it('lets two screens share a clock address, but nothing else', () => {
    const shared = project([
      moved('a', 9900),
      {...moved('b', 9910), clockAddress: 9901},
    ]);
    expect(checkDisplayAddresses(shared)).toEqual([]);
    const clash = project([
      moved('a', 9900),
      {...moved('b', 9910), controlAddress: 9902},
    ]);
    expect(checkDisplayAddresses(clash)).toEqual([
      {
        severity: 'error',
        code: 'sharedWithDisplay',
        displayId: 'b',
        role: 'control',
        address: 9902,
        otherDisplayId: 'a',
      },
    ]);
    expect(displaySafeToDrive(clash, 'a')).toBe(false);
    expect(displaySafeToDrive(clash, 'b')).toBe(false);
  });

  it('honours a changed reserved range', () => {
    const p = project([moved('s', 9900)]);
    const narrowed = {
      ...p,
      settings: {
        ...p.settings,
        displays: {reservedFrom: 9950, reservedTo: 9999},
      },
    };
    expect(checkDisplayAddresses(narrowed).map((issue) => issue.code)).toEqual([
      'outsideReserved',
      'outsideReserved',
      'outsideReserved',
    ]);
  });
});

describe('refusing an address in the editor or wizard', () => {
  const p = project([moved('a', 9900), {id: 'b', name: 'B'}], [9950]);

  it('refuses a loco address', () => {
    expect(refuseDisplayAddress(p, 'b', 'control', 9950)).toEqual({
      code: 'locoAddress',
      locoId: 'loco-0',
    });
  });

  it('refuses an address outside the reserved range', () => {
    expect(refuseDisplayAddress(p, 'b', 'control', 300)).toEqual({
      code: 'outsideReserved',
    });
  });

  it('refuses an address the screen already uses for another role', () => {
    expect(refuseDisplayAddress(p, 'a', 'control', 9901)).toEqual({
      code: 'sameAddressTwice',
      role: 'clock',
    });
  });

  it('refuses another screen’s address, except a shared clock address', () => {
    expect(refuseDisplayAddress(p, 'b', 'program', 9902)).toEqual({
      code: 'sharedWithDisplay',
      displayId: 'a',
      role: 'control',
    });
    expect(refuseDisplayAddress(p, 'b', 'clock', 9901)).toBeUndefined();
    expect(refuseDisplayAddress(p, 'b', 'control', 9920)).toBeUndefined();
  });
});

describe('address wizard proposals', () => {
  it('given a new screen and an empty range, proposes control, clock and program in order', () => {
    expect(proposeAddresses(project([{id: 's', name: 'Screen'}]), 's')).toEqual(
      {control: 9900, clock: 9901, program: 9902},
    );
  });

  it('given locos and another screen in the range, skips them and shares its clock address', () => {
    const p = project([moved('a', 9900), {id: 'b', name: 'B'}], [9903]);
    expect(proposeAddresses(p, 'b')).toEqual({
      control: 9904,
      clock: 9901,
      program: 9905,
    });
  });

  it('given a screen already moved into the range, keeps its addresses', () => {
    expect(proposeAddresses(project([moved('s', 9900)]), 's')).toEqual({
      control: 9902,
      clock: 9901,
      program: 9900,
    });
  });

  it('never proposes an address the screen answers to now in another role', () => {
    // Programming address already in the range, the others at the factory
    // values: the control address must not be 9900.
    const p = project([{id: 's', name: 'S', programAddress: 9900}]);
    expect(proposeAddresses(p, 's')).toEqual({
      control: 9901,
      clock: 9902,
      program: 9900,
    });
  });

  it('given a full range, proposes nothing for the roles that do not fit', () => {
    const p: Project = {
      ...project([{id: 's', name: 'Screen'}]),
    };
    p.settings = {
      ...p.settings,
      displays: {reservedFrom: 9900, reservedTo: 9901},
    };
    expect(proposeAddresses(p, 's')).toEqual({
      control: 9900,
      clock: 9901,
      program: undefined,
    });
  });
});
