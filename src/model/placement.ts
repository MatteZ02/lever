// Creating elements where the user clicks (EDT-2): sensible directions from
// the track under the cursor, and a refusal where an element cannot go.
import {DiagramElement, TurnoutType} from './elements';
import {
  Direction,
  directionBetween,
  expandPolyline,
  GridPoint,
  opposite,
  rotateDirection,
  samePoint,
  vector,
} from './geometry';
import {newId, StationView} from './project';
import {DEFAULT_SIGNAL_TYPE_ID} from './signalTypes';

export type PlaceKind =
  | 'turnout'
  | 'signal'
  | 'bufferStop'
  | 'virtualPoint'
  | 'connector'
  | 'accessory'
  | 'label'
  | 'platform'
  | 'screen';

export type PlaceOptions = {
  turnoutType?: TurnoutType;
  // Extra 45° steps the user added with "rotate" while placing.
  rotation?: number;
  labelText?: string;
  // A screen marker: the project's display it stands for.
  displayId?: string;
};

export type PlaceResult =
  | {ok: true; element: DiagramElement}
  | {ok: false; reason: 'notOnTrack' | 'notAtTrackEnd'};

// Directions in which drawn track leaves a grid point, and whether the point
// is an end of a track.
export const trackAt = (
  view: StationView,
  at: GridPoint,
): {directions: Direction[]; isEnd: boolean} => {
  const directions: Direction[] = [];
  let ends = 0;
  let throughs = 0;
  for (const element of view.elements) {
    if (element.kind !== 'track') {
      continue;
    }
    const points = expandPolyline(element.points);
    const index = points.findIndex((point) => samePoint(point, at));
    if (index < 0) {
      continue;
    }
    if (index > 0) {
      directions.push(directionBetween(at, points[index - 1])!);
    }
    if (index < points.length - 1) {
      directions.push(directionBetween(at, points[index + 1])!);
    }
    if (index === 0 || index === points.length - 1) {
      ends++;
    } else {
      throughs++;
    }
  }
  return {directions, isEnd: ends === 1 && throughs === 0};
};

// Prefer directions pointing right (east), then up, so new elements on a
// horizontal line face east by default.
const preferEastward = (direction: Direction): Direction => {
  const v = vector(direction);
  return v.x < 0 || (v.x === 0 && v.y > 0) ? opposite(direction) : direction;
};

export const placeElement = (
  view: StationView,
  kind: PlaceKind,
  at: GridPoint,
  options: PlaceOptions = {},
): PlaceResult => {
  const rotation = options.rotation ?? 0;
  const track = trackAt(view, at);
  const base = {name: '', at};
  switch (kind) {
    case 'turnout': {
      const along = track.directions[0];
      const orientation = rotateDirection(
        along ? preferEastward(along) : 'E',
        rotation,
      );
      return {
        ok: true,
        element: {
          ...base,
          kind: 'turnout',
          id: newId('turnout'),
          type: options.turnoutType ?? 'right',
          orientation,
          control: {kind: 'manual'},
        },
      };
    }
    case 'signal': {
      if (track.directions.length === 0) {
        return {ok: false, reason: 'notOnTrack'};
      }
      // Rotating cycles through the directions along the track.
      const choices = [
        ...new Set([
          preferEastward(track.directions[0]),
          ...track.directions.map(preferEastward),
          ...track.directions,
        ]),
      ];
      const facing =
        choices[
          ((rotation % choices.length) + choices.length) % choices.length
        ];
      return {
        ok: true,
        element: {
          ...base,
          kind: 'signal',
          id: newId('signal'),
          facing,
          side: 'right',
          signalTypeId: DEFAULT_SIGNAL_TYPE_ID,
          control: {kind: 'manual'},
        },
      };
    }
    case 'bufferStop':
    case 'connector': {
      if (!track.isEnd) {
        return {ok: false, reason: 'notAtTrackEnd'};
      }
      const intoTrack = track.directions[0];
      return {
        ok: true,
        element:
          kind === 'bufferStop'
            ? {...base, kind, id: newId('stop'), direction: intoTrack}
            : {
                ...base,
                kind,
                id: newId('connector'),
                direction: opposite(intoTrack),
              },
      };
    }
    case 'virtualPoint':
      if (track.directions.length === 0) {
        return {ok: false, reason: 'notOnTrack'};
      }
      return {ok: true, element: {...base, kind, id: newId('point')}};
    case 'accessory':
      return {
        ok: true,
        element: {
          ...base,
          kind,
          id: newId('accessory'),
          role: 'uncoupler',
          buttonType: 'momentary',
          control: {kind: 'manual'},
        },
      };
    case 'label':
      return {
        ok: true,
        element: {
          ...base,
          kind,
          id: newId('label'),
          text: options.labelText ?? 'Label',
          size: 'normal',
        },
      };
    case 'platform':
      return {
        ok: true,
        element: {...base, kind, id: newId('platform'), width: 6, height: 1},
      };
    case 'screen': {
      const trackId = nearestTrack(view, at, SCREEN_TRACK_DISTANCE);
      return {
        ok: true,
        element: {
          ...base,
          kind,
          id: newId('screen'),
          ...(options.displayId ? {displayId: options.displayId} : {}),
          ...(trackId ? {trackId} : {}),
        },
      };
    }
  }
};

// A screen marker stands beside its track: at most this many grid steps
// away (in any direction).
export const SCREEN_TRACK_DISTANCE = 2;

// The track nearest to `at`, within `distance` grid steps.
export const nearestTrack = (
  view: StationView,
  at: GridPoint,
  distance: number,
): string | undefined => {
  let best: {id: string; d: number} | undefined;
  for (const element of view.elements) {
    if (element.kind !== 'track') {
      continue;
    }
    for (const point of expandPolyline(element.points)) {
      const d = Math.max(Math.abs(point.x - at.x), Math.abs(point.y - at.y));
      if (d <= distance && (!best || d < best.d)) {
        best = {id: element.id, d};
      }
    }
  }
  return best?.id;
};

// --- replacing what is already there ----------------------------------------

// Elements that take up a spot: two of the same spot cannot share a point.
// Buffer stops and station exits both close a track end. Labels, platforms
// and accessories are free-standing and never replace anything.
const spotOf = (element: DiagramElement): string | undefined => {
  switch (element.kind) {
    case 'bufferStop':
    case 'connector':
      return 'trackEnd';
    case 'turnout':
      return 'turnout';
    case 'signal':
      // One signal per direction: a signal for the other direction may stay.
      return `signal:${element.facing}`;
    case 'virtualPoint':
      return 'virtualPoint';
    default:
      return undefined;
  }
};

// The elements a new element would replace when placed (EDT-2).
export const elementsReplacedBy = (
  view: StationView,
  element: DiagramElement,
): DiagramElement[] => {
  const spot = spotOf(element);
  if (!spot || !('at' in element)) {
    return [];
  }
  return view.elements.filter(
    (other) =>
      other.id !== element.id &&
      spotOf(other) === spot &&
      'at' in other &&
      samePoint(other.at, element.at),
  );
};

// Whether deleting the element loses something the user set up, so replacing
// it needs a confirmation. Turnouts and signals always count (type,
// direction, wiring); others only with a name, address, pairing or feedback.
export const holdsUserData = (element: DiagramElement): boolean => {
  if (element.kind === 'turnout' || element.kind === 'signal') {
    return true;
  }
  if (element.name.trim() !== '') {
    return true;
  }
  switch (element.kind) {
    case 'accessory':
      return element.control.kind !== 'manual';
    case 'connector':
      return element.pairedWith !== undefined;
    case 'screen':
      return element.displayId !== undefined;
    default:
      return false;
  }
};

// Whether a new element would be the same as an existing one in that spot
// (same kind, type and direction): placing it again then changes nothing.
export const sameAsExisting = (
  element: DiagramElement,
  existing: DiagramElement,
): boolean => {
  if (element.kind !== existing.kind) {
    return false;
  }
  switch (element.kind) {
    case 'turnout':
      return (
        existing.kind === 'turnout' &&
        existing.type === element.type &&
        existing.orientation === element.orientation
      );
    case 'signal':
      return existing.kind === 'signal' && existing.facing === element.facing;
    case 'bufferStop':
    case 'connector':
      return (
        (existing.kind === 'bufferStop' || existing.kind === 'connector') &&
        existing.direction === element.direction
      );
    default:
      return true;
  }
};
