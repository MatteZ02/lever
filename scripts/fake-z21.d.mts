// Types for scripts/fake-z21.mjs (test-only fake Z21), so TypeScript tests can
// start it directly.

export type FakeZ21Options = {
  host?: string;
  // 0 = any free port (see `port` on the result).
  port?: number;
  // Reported by LAN_GET_HWINFO / LAN_X_GET_FIRMWARE_VERSION. Default '1.33'
  // (the user's z21 start). Extended accessories need '1.40'+.
  firmware?: string;
  hardwareType?: number;
  // When LAN_X_TURNOUT_INFO is broadcast. Default 'activate' (as Z21Sim).
  turnoutInfoOn?: 'activate' | 'deactivate' | 'both';
  // Reply to unsupported X-Bus commands. Default 'unknown-command'.
  unsupported?: 'unknown-command' | 'silent';
  // Report for never-switched turnouts: 'output1' (z21 start, default) or
  // 'notSwitched' (ZZ=00, as the spec describes).
  neverSwitched?: 'output1' | 'notSwitched';
  log?: (line: string) => void;
  // Called for every loco function or drive command received.
  onLocoCommand?: (entry: FakeLocoCommand) => void;
};

// A loco command as the fake received it. `changed`: the stored state
// changed (a decoder that reacts to changes would see it).
export type FakeLocoCommand = {time: number; port: number; changed: boolean} & (
  | {
      kind: 'function';
      address: number;
      index: number;
      state: 'on' | 'off' | 'toggle';
      // The function's state after the command.
      on: boolean;
    }
  | {kind: 'drive'; address: number; forward: boolean; speed: number}
);

export type FakeZ21 = {
  port: number;
  clientCount(): number;
  // Every dataset received: client port, header, data as hex.
  received: {port: number; header: number; data: string}[];
  // Q=0 activates that arrived while another output was still active.
  violations: string[];
  // Loco function and drive commands received, in order.
  locoLog: FakeLocoCommand[];
  // F0–F28 of an address as the fake stores them.
  locoFunctions(address: number): boolean[];
  setTrackPower(on: boolean): void;
  shortCircuit(): void;
  setTurnout(fAdr: number, output: 0 | 1): void;
  setRbusInput(module: number, input: number, occupied: boolean): void;
  setLocoNetOccupancy(address: number, occupied: boolean): void;
  setLocoNetTransponder(address: number, loco: number, enters: boolean): void;
  setCanOccupancy(
    module: number,
    port: number,
    occupied: boolean,
    options?: {networkId?: number; overload?: number},
  ): void;
  setCanLocos(
    module: number,
    port: number,
    locos: {address: number; forward?: boolean}[],
    options?: {networkId?: number},
  ): void;
  close(): Promise<void>;
};

export function createFakeZ21(options?: FakeZ21Options): Promise<FakeZ21>;
