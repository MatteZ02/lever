// How live state is read for train protection and for the driver's view
// (docs/driver-link.md 9.2: the phone can never disagree with the brakes).
// The interlocking and the link service both build their readings here.
import type {LayoutLive} from '../shared/liveState';
import {Project} from './project';
import {findSignalType, SignalType} from './signalTypes';

export type LayoutReading = {
  // The turnout's position as last known (undefined: not known).
  position: (turnoutId: string) => string | undefined;
  // Occupied by anything (a train, or unlabelled occupancy).
  occupied: (blockId: string) => boolean;
  // Shows its type's stop aspect. A signal without a reported aspect, or of
  // an unknown type, does not count as stop (it does not stop trains).
  signalAtStop: (signalId: string) => boolean;
};

export type LiveForReading = Pick<
  LayoutLive,
  'turnouts' | 'signals' | 'blocks'
>;

// `live` is a getter, so a reading follows state that is replaced as it
// changes.
export const readLayout = (
  live: () => LiveForReading,
  signalTypeOf: (signalId: string) => SignalType | undefined,
): LayoutReading => ({
  position: (turnoutId) => live().turnouts[turnoutId]?.position,
  occupied: (blockId) => live().blocks[blockId]?.occupied ?? false,
  signalAtStop: (signalId) => {
    const type = signalTypeOf(signalId);
    const aspect = live().signals[signalId]?.aspect;
    return (
      type !== undefined && aspect !== undefined && aspect === type.stopAspectId
    );
  },
});

// Each signal's type, from the project (built-in types first).
export const signalTypesOf = (
  project: Project,
): ((signalId: string) => SignalType | undefined) => {
  const types = new Map<string, SignalType | undefined>();
  for (const view of project.views) {
    for (const element of view.elements) {
      if (element.kind === 'signal') {
        types.set(
          element.id,
          findSignalType(project.signalTypes, element.signalTypeId),
        );
      }
    }
  }
  return (signalId) => types.get(signalId);
};
