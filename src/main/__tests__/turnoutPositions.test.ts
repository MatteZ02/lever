import {mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {afterEach, beforeEach, describe, expect, it} from 'vitest';
import {TurnoutPositionStore} from '../turnoutPositions';

let dir: string;

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'lever-positions-'));
});

afterEach(async () => {
  await rm(dir, {recursive: true, force: true});
});

describe('last known turnout positions (ACC-4)', () => {
  it('merges reports per project and reads them back after a restart', async () => {
    const path = join(dir, 'turnout-positions.json');
    const store = new TurnoutPositionStore(path);
    await store.load();
    store.update('p', {W1: 'straight', W2: 'diverging'});
    store.update('p', {W1: 'diverging'});
    store.update('q', {X: 'left'});
    await store.flush();

    const reopened = new TurnoutPositionStore(path);
    await reopened.load();
    expect(reopened.get('p')).toEqual({W1: 'diverging', W2: 'diverging'});
    expect(reopened.get('q')).toEqual({X: 'left'});
    expect(reopened.get('unknown')).toEqual({});
  });

  it('looks up a project’s earlier ids, the current id winning', async () => {
    const store = new TurnoutPositionStore(join(dir, 'turnout-positions.json'));
    store.update('club-layout', {W1: 'straight', W2: 'diverging'});
    store.update('prj-mi4r2k1c-q8zl0d3v7a', {W2: 'straight'});
    expect(store.get('prj-mi4r2k1c-q8zl0d3v7a', ['club-layout'])).toEqual({
      W1: 'straight',
      W2: 'straight',
    });
    expect(store.get('prj-mi4r2k1c-q8zl0d3v7a')).toEqual({W2: 'straight'});
  });

  it('copies the memory to a new id (Save as)', async () => {
    const store = new TurnoutPositionStore(join(dir, 'turnout-positions.json'));
    store.update('old', {W1: 'straight'});
    store.update('p', {W2: 'diverging'});
    store.copy('p', 'q', ['old']);
    store.copy('empty', 'r');
    expect(store.get('q')).toEqual({W1: 'straight', W2: 'diverging'});
    expect(store.get('r')).toEqual({});
    // The original keeps its own memory.
    store.update('q', {W1: 'diverging'});
    expect(store.get('p', ['old'])).toEqual({W1: 'straight', W2: 'diverging'});
    await store.flush();
  });

  it('ignores a broken file instead of failing', async () => {
    const path = join(dir, 'turnout-positions.json');
    await writeFile(path, '{not json', 'utf8');
    const store = new TurnoutPositionStore(path);
    await store.load();
    expect(store.get('p')).toEqual({});
  });

  it('does not write when nothing changed', async () => {
    const path = join(dir, 'turnout-positions.json');
    const store = new TurnoutPositionStore(path);
    await store.flush();
    await expect(readFile(path, 'utf8')).rejects.toThrow();
  });
});
