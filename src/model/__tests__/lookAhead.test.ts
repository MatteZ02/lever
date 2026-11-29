// The look-ahead walk shared by Level 3 protection and the driver's view
// (docs/driver-link.md 9.2). Given a layout and state, when a train looks
// ahead, then it sees this.
import {describe, expect, it} from 'vitest';
import {buildBlockGraph} from '../blockGraph';
import {DiagramElement, Signal} from '../elements';
import {LiveForReading, readLayout, signalTypesOf} from '../layoutReading';
import {lookAhead, LookAheadContext} from '../lookAhead';
import {AutomationLevel, Project} from '../project';
import {buildProjectTopology, nodeId} from '../topology';
import {bufferStop, projectWith, track, turnout} from './testLayouts';

const signal = (id: string, x: number): Signal => ({
  kind: 'signal',
  id,
  name: id,
  at: {x, y: 0},
  facing: 'E',
  side: 'right',
  signalTypeId: 'builtin:main2',
  control: {kind: 'manual'},
});

const blockTrack = (id: string, from: number, to: number): DiagramElement => ({
  ...track(`t${id}`, [from, 0], [to, 0]),
  blockId: id,
});

const withBlocks = (project: Project, ids: string[]): Project => ({
  ...project,
  blocks: ids.map((id) => ({id, name: `Block ${id}`, inputs: []})),
});

// Five blocks west to east, A [0..4] … E [16..20], then a buffer stop.
// Signal S1 at the end of A, S2 at the end of B, both facing east.
const ROW = ['A', 'B', 'C', 'D', 'E'];
const rowLayout = () =>
  withBlocks(
    projectWith(
      ...ROW.map((id, i) => blockTrack(id, i * 4, i * 4 + 4)),
      signal('S1', 4),
      signal('S2', 8),
      bufferStop('stop', [20, 0], 'W'),
    ),
    ROW,
  );

// A [0..2], right-hand turnout T at 3 (tip 2, straight 4, diverging (4,1)),
// B on the straight [4..10], S on the diverging leg to (10,2).
const junctionLayout = () =>
  withBlocks(
    projectWith(
      blockTrack('A', 0, 2),
      turnout('T', [3, 0]),
      blockTrack('B', 4, 10),
      {...track('tS', [4, 1], [5, 2], [10, 2]), blockId: 'S'} as DiagramElement,
    ),
    ['A', 'B', 'S'],
  );

type State = {
  occupied?: string[];
  atStop?: string[];
  positions?: Record<string, string>;
  levels?: Record<string, AutomationLevel>;
};

const contextFor = (project: Project, state: State = {}): LookAheadContext => ({
  graph: buildBlockGraph(project, buildProjectTopology(project)),
  position: (id) => state.positions?.[id],
  occupied: (id) => state.occupied?.includes(id) ?? false,
  signalAtStop: (id) => state.atStop?.includes(id) ?? false,
  levelOfBlock: (id) => state.levels?.[id] ?? 3,
});

const west = nodeId('v', {x: 0, y: 0});

describe('lookAhead', () => {
  it('given free track, counts free blocks up to the limit', () => {
    const ahead = lookAhead('A', west, contextFor(rowLayout()), 3);
    expect(ahead).toMatchObject({freeAhead: 3, endsBy: 'limit'});
    expect(ahead.steps.map((s) => s.blockId)).toEqual(['B', 'C', 'D']);
    expect(ahead.firstSignal).toEqual({signalId: 'S1', blocksAhead: 1});
    expect(ahead.nearestOccupied).toBeUndefined();
  });

  it('given an occupied block, ends the count there', () => {
    const ahead = lookAhead(
      'A',
      west,
      contextFor(rowLayout(), {occupied: ['D']}),
      5,
    );
    expect(ahead).toMatchObject({
      freeAhead: 2,
      endsBy: 'occupied',
      nearestOccupied: {blockId: 'D', blocksAhead: 3},
    });
    expect(ahead.steps).toHaveLength(3);
  });

  it('given the signal at the end of the block at stop, nothing is free, but the walk looks on', () => {
    const ahead = lookAhead(
      'A',
      west,
      contextFor(rowLayout(), {atStop: ['S1'], occupied: ['C']}),
      5,
    );
    expect(ahead).toMatchObject({
      freeAhead: 0,
      endsBy: 'signalAtStop',
      firstSignal: {signalId: 'S1', blocksAhead: 1},
      nearestOccupied: {blockId: 'C', blocksAhead: 2},
    });
    expect(ahead.steps[0].signalAtStop).toBe(true);
  });

  it('given a signal at stop further on, counts the blocks before it', () => {
    const ahead = lookAhead(
      'A',
      west,
      contextFor(rowLayout(), {atStop: ['S2']}),
      5,
    );
    expect(ahead).toMatchObject({freeAhead: 1, endsBy: 'signalAtStop'});
  });

  it('given a block below the minimum level, ends with unprotectedArea', () => {
    const ahead = lookAhead(
      'A',
      west,
      contextFor(rowLayout(), {levels: {C: 2}}),
      5,
    );
    expect(ahead).toMatchObject({freeAhead: 1, endsBy: 'unprotectedArea'});
    expect(ahead.steps[1]).toMatchObject({blockId: 'C', protected: false});
    // At Level 1 and up, every block counts.
    expect(
      lookAhead('A', west, contextFor(rowLayout(), {levels: {C: 2}}), 5, 1),
    ).toMatchObject({freeAhead: 4, endsBy: 'endOfTrack'});
  });

  it('given the end of the track, ends with endOfTrack', () => {
    const ahead = lookAhead('A', west, contextFor(rowLayout()), 10);
    expect(ahead).toMatchObject({freeAhead: 4, endsBy: 'endOfTrack'});
    expect(ahead.steps[4].next.kind).toBe('end');
  });

  it('given a turnout set straight or diverging, follows it', () => {
    const project = junctionLayout();
    expect(
      lookAhead(
        'A',
        west,
        contextFor(project, {positions: {T: 'straight'}}),
        1,
      ).steps.map((s) => s.blockId),
    ).toEqual(['B']);
    expect(
      lookAhead(
        'A',
        west,
        contextFor(project, {positions: {T: 'diverging'}}),
        1,
      ).steps.map((s) => s.blockId),
    ).toEqual(['S']);
  });

  it('given a turnout whose position is not known, ends with turnoutUnknown', () => {
    expect(lookAhead('A', west, contextFor(junctionLayout()), 3)).toMatchObject(
      {freeAhead: 0, endsBy: 'turnoutUnknown'},
    );
  });

  it('given a turnout set against the train, ends with turnoutAgainst', () => {
    // A train in S running towards the tip, with T set straight.
    const fromSidingEnd = nodeId('v', {x: 10, y: 2});
    expect(
      lookAhead(
        'S',
        fromSidingEnd,
        contextFor(junctionLayout(), {positions: {T: 'straight'}}),
        3,
      ),
    ).toMatchObject({freeAhead: 0, endsBy: 'turnoutAgainst'});
  });

  it('given an unknown direction or a zero limit, claims nothing', () => {
    expect(lookAhead('A', undefined, contextFor(rowLayout()), 3)).toMatchObject(
      {freeAhead: 0, endsBy: 'turnoutUnknown'},
    );
    expect(lookAhead('A', west, contextFor(rowLayout()), 0)).toEqual({
      steps: [],
      freeAhead: 0,
      endsBy: 'limit',
    });
  });
});

describe('readLayout', () => {
  const project = rowLayout();
  let live: LiveForReading = {
    turnouts: {T: {position: 'straight', status: 'confirmed' as const}},
    signals: {
      S1: {aspect: 'stop', status: 'confirmed' as const},
      S2: {aspect: 'proceed', status: 'confirmed' as const},
    },
    blocks: {
      B: {
        occupied: true,
        releasing: false,
        locos: [],
        hasFeedback: true,
      },
    },
  };
  const reading = readLayout(() => live, signalTypesOf(project));

  it('reads positions, occupancy and stop aspects', () => {
    expect(reading.position('T')).toBe('straight');
    expect(reading.position('X')).toBeUndefined();
    expect(reading.occupied('B')).toBe(true);
    expect(reading.occupied('C')).toBe(false);
    expect(reading.signalAtStop('S1')).toBe(true);
    expect(reading.signalAtStop('S2')).toBe(false);
  });

  it('does not count a signal without an aspect or a type as stop', () => {
    expect(reading.signalAtStop('S3')).toBe(false);
    const untyped = readLayout(
      () => live,
      () => undefined,
    );
    expect(untyped.signalAtStop('S1')).toBe(false);
  });

  it('follows live state that is replaced', () => {
    live = {...live, blocks: {}};
    expect(reading.occupied('B')).toBe(false);
  });
});
