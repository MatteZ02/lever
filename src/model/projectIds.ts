// Project and instance ids in the driver link format (docs/driver-link.md
// section 3): `prj-…` for every new project (New, Save as, every import
// that creates a project, migration of older files), `lvr-…` once per
// installation. The random part comes from Web Crypto, which Node, Electron
// and browsers all provide as `globalThis.crypto`; tests may pass their own.
import {newLinkId} from '@lever/driver-link-protocol';
import type {RandomBytes} from '@lever/driver-link-protocol';

export const cryptoRandomBytes: RandomBytes = (length) =>
  globalThis.crypto.getRandomValues(new Uint8Array(length));

export const newProjectId = (
  now: number = Date.now(),
  randomBytes: RandomBytes = cryptoRandomBytes,
): string => newLinkId('prj', now, randomBytes);

export const newInstanceId = (
  now: number = Date.now(),
  randomBytes: RandomBytes = cryptoRandomBytes,
): string => newLinkId('lvr', now, randomBytes);
