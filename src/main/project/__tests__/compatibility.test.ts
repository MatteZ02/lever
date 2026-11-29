// Backwards and forwards compatibility of project files (docs/driver-link.md
// section 10). The corpus holds real files from earlier schema versions
// (taken from git history), today's sample exactly as it is on `release`
// (v2-alppirata-3e4cad9), and files written by a pretend newer Lever: one
// readable (minReaderVersion 3, an unknown field in every object, unknown
// element kinds and lists) and one that is not.
import {readdirSync, readFileSync} from 'node:fs';
import {join} from 'node:path';
import {isLinkId} from '@lever/driver-link-protocol';
import {describe, expect, it} from 'vitest';
import {textColorSchema} from '../../../model/elements';
import {
  loadProject,
  MIGRATIONS,
  serializeProject,
} from '../../../model/migrations';
import {
  PROJECT_MIN_READER_VERSION,
  PROJECT_SCHEMA_VERSION,
} from '../../../model/project';
import {validateProject} from '../../../model/validation';

const CORPUS = join(__dirname, 'corpus');
const SAMPLE = join(
  __dirname,
  '..',
  '..',
  '..',
  '..',
  'samples',
  'alppirata.lever',
);
const read = (name: string) => readFileSync(join(CORPUS, name), 'utf8');
const readable = readdirSync(CORPUS).filter(
  (name) => name.endsWith('.lever') && !name.includes('unreadable'),
);

type Json = unknown;

// Every value in `original` is in `saved` (extra fields in `saved` are
// fine). Arrays of objects with ids are compared by id, because elements of
// unknown kinds are written back after the known ones.
const missingIn = (original: Json, saved: Json, path = ''): string[] => {
  if (Array.isArray(original)) {
    if (!Array.isArray(saved) || saved.length !== original.length) {
      return [`${path}: array length`];
    }
    const byId = original.every(
      (item) => item !== null && typeof item === 'object' && 'id' in item,
    );
    return original.flatMap((item, index) => {
      const other = byId
        ? saved.find(
            (s) => (s as {id?: unknown}).id === (item as {id: unknown}).id,
          )
        : saved[index];
      return missingIn(
        item,
        other,
        `${path}[${byId ? (item as {id: string}).id : index}]`,
      );
    });
  }
  if (original !== null && typeof original === 'object') {
    if (saved === null || typeof saved !== 'object') {
      return [`${path}: not an object`];
    }
    return Object.entries(original).flatMap(([key, value]) =>
      missingIn(value, (saved as Record<string, Json>)[key], `${path}.${key}`),
    );
  }
  // Older files' named text colours are normalised to hex on load (as
  // before version 3); compare them through the schema.
  const equal = path.endsWith('.textColor')
    ? textColorSchema.parse(original) === saved
    : Object.is(original, saved);
  return equal ? [] : [`${path}: ${String(original)} → ${String(saved)}`];
};

const without = (data: Record<string, Json>, keys: string[]) =>
  Object.fromEntries(
    Object.entries(data).filter(([key]) => !keys.includes(key)),
  );

describe('project file corpus', () => {
  it('has files of every earlier version and a newer one', () => {
    const versions = readable.map((name) =>
      Number(JSON.parse(read(name)).schemaVersion),
    );
    expect(new Set(versions)).toEqual(new Set([1, 2, 4]));
  });

  it.each(readable)(
    '%s loads, saves and reloads without losing data',
    (name) => {
      const text = read(name);
      const original = JSON.parse(text) as Record<string, Json>;
      const first = loadProject(text);
      if (!first.ok) {
        throw new Error(JSON.stringify(first.error));
      }
      const saved = serializeProject(first.project);
      const second = loadProject(saved);
      if (!second.ok) {
        throw new Error(JSON.stringify(second.error));
      }
      // A saved file reads back the same, and saves the same again.
      expect(second.migratedFrom).toBeUndefined();
      expect(second.project).toEqual(first.project);
      expect(serializeProject(second.project)).toBe(saved);

      const written = JSON.parse(saved) as Record<string, Json>;
      if (original['schemaVersion'] === 1) {
        // v1 → v2 rebuilt the layout views; everything else is kept.
        expect(
          missingIn(
            without(original, ['id', 'schemaVersion', 'arrangements']),
            written,
          ),
        ).toEqual([]);
      } else if (original['schemaVersion'] === 2) {
        expect(
          missingIn(without(original, ['id', 'schemaVersion']), written),
        ).toEqual([]);
      } else {
        expect(missingIn(original, written)).toEqual([]);
      }
    },
  );

  it.each(
    readable.filter((name) => name.startsWith('v1') || name.startsWith('v2')),
  )('%s gets a project id, keeping its old one', (name) => {
    const original = JSON.parse(read(name)) as {
      id: string;
      schemaVersion: number;
    };
    const result = loadProject(read(name));
    expect(result).toMatchObject({
      ok: true,
      migratedFrom: original.schemaVersion,
    });
    if (!result.ok) {
      return;
    }
    expect(isLinkId(result.project.id, 'prj')).toBe(true);
    expect(result.project.previousIds).toEqual([original.id]);
    expect(result.project.schemaVersion).toBe(PROJECT_SCHEMA_VERSION);
    expect(result.project.minReaderVersion).toBe(PROJECT_MIN_READER_VERSION);
  });

  it('today’s sample is the release file and migrates', () => {
    expect(readFileSync(SAMPLE, 'utf8')).toBe(
      read('v2-alppirata-3e4cad9.lever'),
    );
    const result = loadProject(readFileSync(SAMPLE, 'utf8'));
    expect(result).toMatchObject({
      ok: true,
      migratedFrom: 2,
      project: {previousIds: ['club-layout']},
    });
  });

  describe('a file from a newer Lever', () => {
    const text = read('v4-future-readable.lever');
    const result = loadProject(text);

    it('opens when its minReaderVersion allows, keeping its version', () => {
      expect(result).toMatchObject({ok: true, newerFormat: 4});
      const written = JSON.parse(
        serializeProject(result.ok ? result.project : ({} as never)),
      );
      expect(written.schemaVersion).toBe(4);
      expect(written.minReaderVersion).toBe(3);
      expect(written.timetables).toEqual(JSON.parse(text).timetables);
    });

    it('keeps elements of unknown kinds aside, out of the drawing', () => {
      if (!result.ok) {
        throw new Error('not loaded');
      }
      const [first, second] = result.project.views;
      expect(first.foreignElements?.map((e) => e.id)).toEqual([
        'turntable-1',
        'crossing-1',
      ]);
      expect(second.foreignElements?.map((e) => e.id)).toEqual(['turntable-2']);
      const kinds = new Set(
        result.project.views.flatMap((v) => v.elements.map((e) => e.kind)),
      );
      expect(kinds.has('turntable' as never)).toBe(false);
      const notes = validateProject(result.project).filter(
        (p) => p.code === 'foreignElements',
      );
      expect(notes.map((p) => [p.severity, p.params['count']])).toEqual([
        ['info', 2],
        ['info', 1],
      ]);
    });

    it('is refused when its minReaderVersion is higher', () => {
      expect(loadProject(read('v5-future-unreadable.lever'))).toEqual({
        ok: false,
        error: {code: 'newerVersion', version: 5},
      });
    });
  });

  it('an invalid element of a known kind is still an error', () => {
    const data = JSON.parse(read('v4-future-readable.lever'));
    data.views[0].elements.push({kind: 'turnout', id: 'broken'});
    expect(loadProject(JSON.stringify(data))).toMatchObject({
      ok: false,
      error: {code: 'invalid'},
    });
  });

  it('the migration takes its id from the context', () => {
    const result = loadProject(
      read('v2-alppirata-3e4cad9.lever'),
      MIGRATIONS,
      PROJECT_SCHEMA_VERSION,
      {
        newProjectId: () => 'prj-test-aaaaaaaa',
      },
    );
    expect(result).toMatchObject({
      ok: true,
      project: {id: 'prj-test-aaaaaaaa', previousIds: ['club-layout']},
    });
  });
});
