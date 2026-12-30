// Address safety for platform displays. A screen is driven with loco
// function commands, so a screen address that is also a loco's address
// would switch that loco's functions (and a loco driver could corrupt the
// screen while it is being programmed). Pure.
//
// - A screen address that is in the project's loco list is refused.
// - A loco in the reserved range gets a warning.
// - Screen addresses belong in the reserved range; the factory addresses
//   (55/56) are allowed until the address wizard has moved them.
// - Several screens may share a clock address (one command sets them all);
//   no other address may be shared.
import {Project} from '../project';
import {
  Display,
  FACTORY_CLOCK_ADDRESS,
  FACTORY_PROGRAM_ADDRESS,
} from './display';

export type AddressRole = 'program' | 'clock' | 'control';
export const ADDRESS_ROLES: readonly AddressRole[] = [
  'program',
  'clock',
  'control',
];

export const displayAddress = (
  display: Display,
  role: AddressRole,
): number | undefined =>
  role === 'program'
    ? display.programAddress
    : role === 'clock'
      ? display.clockAddress
      : display.controlAddress;

const FACTORY: Partial<Record<AddressRole, number>> = {
  program: FACTORY_PROGRAM_ADDRESS,
  clock: FACTORY_CLOCK_ADDRESS,
};

export type DisplayAddressIssue =
  | {
      severity: 'error';
      code: 'locoAddress';
      displayId: string;
      role: AddressRole;
      address: number;
      locoId: string;
    }
  | {
      severity: 'error';
      code: 'sameAddressTwice';
      displayId: string;
      roles: AddressRole[];
      address: number;
    }
  | {
      severity: 'error';
      code: 'sharedWithDisplay';
      displayId: string;
      role: AddressRole;
      address: number;
      otherDisplayId: string;
    }
  | {
      severity: 'warning';
      code: 'outsideReserved';
      displayId: string;
      role: AddressRole;
      address: number;
    }
  | {
      severity: 'info';
      code: 'factoryAddress';
      displayId: string;
      role: AddressRole;
      address: number;
    }
  | {severity: 'info'; code: 'controlNotSet'; displayId: string}
  | {
      severity: 'warning';
      code: 'locoInReserved';
      locoId: string;
      address: number;
    };

export const inReservedRange = (project: Project, address: number): boolean =>
  address >= project.settings.displays.reservedFrom &&
  address <= project.settings.displays.reservedTo;

// Why `address` cannot be given to `role` of display `displayId` (in the
// editor and the address wizard), or undefined if it can.
export type AddressRefusal =
  | {code: 'locoAddress'; locoId: string}
  | {code: 'outsideReserved'}
  | {code: 'sameAddressTwice'; role: AddressRole}
  | {code: 'sharedWithDisplay'; displayId: string; role: AddressRole};

export const refuseDisplayAddress = (
  project: Project,
  displayId: string,
  role: AddressRole,
  address: number,
): AddressRefusal | undefined => {
  const loco = project.locos.find((candidate) => candidate.address === address);
  if (loco) {
    return {code: 'locoAddress', locoId: loco.id};
  }
  if (!inReservedRange(project, address)) {
    return {code: 'outsideReserved'};
  }
  const display = project.displays.find(
    (candidate) => candidate.id === displayId,
  );
  for (const other of ADDRESS_ROLES) {
    if (
      other !== role &&
      display &&
      displayAddress(display, other) === address
    ) {
      return {code: 'sameAddressTwice', role: other};
    }
  }
  for (const otherDisplay of project.displays) {
    if (otherDisplay.id === displayId) {
      continue;
    }
    for (const other of ADDRESS_ROLES) {
      const shareable = role === 'clock' && other === 'clock';
      if (!shareable && displayAddress(otherDisplay, other) === address) {
        return {
          code: 'sharedWithDisplay',
          displayId: otherDisplay.id,
          role: other,
        };
      }
    }
  }
  return undefined;
};

export const checkDisplayAddresses = (
  project: Project,
): DisplayAddressIssue[] => {
  const issues: DisplayAddressIssue[] = [];
  const locoAt = new Map(project.locos.map((loco) => [loco.address, loco]));
  for (const display of project.displays) {
    const byAddress = new Map<number, AddressRole[]>();
    for (const role of ADDRESS_ROLES) {
      const address = displayAddress(display, role);
      if (address === undefined) {
        if (role === 'control') {
          issues.push({
            severity: 'info',
            code: 'controlNotSet',
            displayId: display.id,
          });
        }
        continue;
      }
      byAddress.set(address, [...(byAddress.get(address) ?? []), role]);
      const loco = locoAt.get(address);
      if (loco) {
        issues.push({
          severity: 'error',
          code: 'locoAddress',
          displayId: display.id,
          role,
          address,
          locoId: loco.id,
        });
      }
      if (!inReservedRange(project, address)) {
        issues.push(
          FACTORY[role] === address
            ? {
                severity: 'info',
                code: 'factoryAddress',
                displayId: display.id,
                role,
                address,
              }
            : {
                severity: 'warning',
                code: 'outsideReserved',
                displayId: display.id,
                role,
                address,
              },
        );
      }
      // Each pair of displays is reported once, on the later display.
      for (const other of project.displays) {
        if (other.id === display.id) {
          break;
        }
        for (const otherRole of ADDRESS_ROLES) {
          const shareable = role === 'clock' && otherRole === 'clock';
          if (!shareable && displayAddress(other, otherRole) === address) {
            issues.push({
              severity: 'error',
              code: 'sharedWithDisplay',
              displayId: display.id,
              role,
              address,
              otherDisplayId: other.id,
            });
          }
        }
      }
    }
    for (const [address, roles] of byAddress) {
      if (roles.length > 1) {
        issues.push({
          severity: 'error',
          code: 'sameAddressTwice',
          displayId: display.id,
          roles,
          address,
        });
      }
    }
  }
  for (const loco of project.locos) {
    if (inReservedRange(project, loco.address)) {
      issues.push({
        severity: 'warning',
        code: 'locoInReserved',
        locoId: loco.id,
        address: loco.address,
      });
    }
  }
  return issues;
};

// True when Lever may send to this display's addresses: no address is a
// loco's, and none is used twice (the engine checks this before any run).
export const displaySafeToDrive = (
  project: Project,
  displayId: string,
): boolean =>
  !checkDisplayAddresses(project).some(
    (issue) =>
      issue.severity === 'error' &&
      'displayId' in issue &&
      (issue.displayId === displayId ||
        (issue.code === 'sharedWithDisplay' &&
          issue.otherDisplayId === displayId)),
  );

// Addresses the address wizard proposes: the lowest free ones in the
// reserved range, the control address first. A clock address another
// screen already uses in the range is proposed again (one clock command
// then sets both). Undefined for a role when the range is full.
export const proposeAddresses = (
  project: Project,
  displayId: string,
): Record<AddressRole, number | undefined> => {
  const {reservedFrom, reservedTo} = project.settings.displays;
  const taken = new Set<number>();
  const pick = (role: AddressRole): number | undefined => {
    for (let address = reservedFrom; address <= reservedTo; address++) {
      if (taken.has(address)) {
        continue;
      }
      const refusal = refuseDisplayAddress(project, displayId, role, address);
      // The display's own current address in another role is about to move.
      if (!refusal || refusal.code === 'sameAddressTwice') {
        taken.add(address);
        return address;
      }
    }
    return undefined;
  };
  const control = pick('control');
  const sharedClock = project.displays.find(
    (other) =>
      other.id !== displayId && inReservedRange(project, other.clockAddress),
  )?.clockAddress;
  if (sharedClock !== undefined) {
    taken.add(sharedClock);
  }
  const clock = sharedClock ?? pick('clock');
  const program = pick('program');
  return {control, clock, program};
};
