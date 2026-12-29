// Schema v3 (platform displays) is additive: every v2 file opens unchanged,
// with no displays and the default reserved address range.
// alppirata-v2.lever is samples/alppirata.lever as it was on `release`
// before v3, kept frozen here.
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {describe, expect, it} from 'vitest';
import {loadProject, serializeProject} from '../../../model/migrations';
import {PROJECT_SCHEMA_VERSION} from '../../../model/project';

const V2_SAMPLE = readFileSync(join(__dirname, 'alppirata-v2.lever'), 'utf8');

describe('migration v2 → v3', () => {
  it('opens the v2 sample and reports the migration', () => {
    const result = loadProject(V2_SAMPLE);
    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }
    expect(result.migratedFrom).toBe(2);
    expect(result.project.schemaVersion).toBe(PROJECT_SCHEMA_VERSION);
    expect(result.project.displays).toEqual([]);
    expect(result.project.settings.displays).toEqual({
      reservedFrom: 9900,
      reservedTo: 9999,
    });
  });

  it('changes nothing else', () => {
    const raw = JSON.parse(V2_SAMPLE) as Record<string, unknown>;
    const result = loadProject(V2_SAMPLE);
    if (!result.ok) {
      throw new Error('did not load');
    }
    const {displays, schemaVersion, settings, ...rest} = result.project;
    const {displays: rangeSetting, ...otherSettings} = settings;
    expect(displays).toEqual([]);
    expect(rangeSetting).toBeDefined();
    expect(schemaVersion).toBe(3);
    // The same project loaded as v2 data with the v3 schema's defaults
    // applied gives the same result for everything that existed before.
    const asV2 = loadProject(
      JSON.stringify({...raw, schemaVersion: 3, displays: []}),
    );
    if (!asV2.ok) {
      throw new Error('v2 data does not fit v3');
    }
    const {
      displays: _d,
      schemaVersion: _v,
      settings: {displays: _r, ...v2Settings},
      ...v2Rest
    } = asV2.project;
    expect(rest).toEqual(v2Rest);
    expect(otherSettings).toEqual(v2Settings);
    expect(rest.views.map((view) => view.elements.length)).toEqual(
      (raw['views'] as {elements: unknown[]}[]).map(
        (view) => view.elements.length,
      ),
    );
  });

  it('saves and reloads as v3 without a migration', () => {
    const first = loadProject(V2_SAMPLE);
    if (!first.ok) {
      throw new Error('did not load');
    }
    const again = loadProject(serializeProject(first.project));
    expect(again).toEqual({ok: true, project: first.project});
  });
});

describe('displays in a v3 file', () => {
  const base = () => {
    const result = loadProject(V2_SAMPLE);
    if (!result.ok) {
      throw new Error('did not load');
    }
    return result.project;
  };

  it('always holds slots A–J in order, with J blank and without clock', () => {
    const project = {
      ...base(),
      displays: [
        {
          id: 'screen-1',
          name: 'Platform 1',
          messages: [
            {slot: 'C', top: 'Olten', bottom: 'Zug nach Basel', clock: true},
            {slot: 'J', top: 'not allowed', bottom: 'x', clock: true},
          ],
        },
      ],
    };
    const result = loadProject(JSON.stringify(project));
    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }
    const [display] = result.project.displays;
    expect(display.messages.map((m) => m.slot).join('')).toBe('ABCDEFGHIJ');
    expect(display.messages[2]).toEqual({
      slot: 'C',
      top: 'Olten',
      bottom: 'Zug nach Basel',
      clock: true,
    });
    expect(display.messages[9]).toEqual({
      slot: 'J',
      top: '',
      bottom: '',
      clock: false,
    });
    expect(display).toMatchObject({
      type: 'trainTechSmartScreen',
      programAddress: 55,
      clockAddress: 56,
      pacingMs: 400,
      clockOnConnect: true,
      clockResyncMin: 60,
      programmed: {},
      releaseRule: {enabled: false},
    });
    expect(display.controlAddress).toBeUndefined();
  });

  it('accepts a screen marker beside a track', () => {
    const project = base();
    const view = project.views[0];
    const withMarker = {
      ...project,
      views: [
        {
          ...view,
          elements: [
            ...view.elements,
            {kind: 'screen', id: 'marker-1', at: {x: 3, y: 2}},
          ],
        },
        ...project.views.slice(1),
      ],
    };
    const result = loadProject(JSON.stringify(withMarker));
    expect(result.ok).toBe(true);
  });

  it('refuses a reserved range that ends before it starts', () => {
    const project = base();
    const result = loadProject(
      JSON.stringify({
        ...project,
        settings: {
          ...project.settings,
          displays: {reservedFrom: 9999, reservedTo: 9900},
        },
      }),
    );
    expect(result.ok).toBe(false);
  });
});
