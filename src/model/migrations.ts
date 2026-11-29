// Loading project files: format check, migration of older schema versions,
// validation (PRJ-5). The original file is backed up by the caller before a
// migrated project is saved over it.
import {FrameTransform, transformBounds} from './arrangement';
import {
  newId,
  PROJECT_FORMAT,
  PROJECT_MIN_READER_VERSION,
  PROJECT_SCHEMA_VERSION,
  Project,
  projectSchema,
  StationView,
  stationViewSchema,
} from './project';
import {newProjectId} from './projectIds';

// What a migration may need from outside (kept as a parameter so migrations
// stay pure and testable).
export type MigrationContext = {newProjectId: () => string};

// A migration turns a version-N object into a version-N+1 object. Plain
// objects in, plain objects out; validation happens after the last step.
export type Migration = (
  data: Record<string, unknown>,
  context: MigrationContext,
) => Record<string, unknown>;

// Key = the version migrated FROM. Add one entry per schema change, with a
// test using a real file of the old version.
export const MIGRATIONS: Record<number, Migration> = {
  1: (data) => ({...data, arrangements: migrateArrangementsV1(data)}),
  2: (data, context) => migrateIdsV2(data, context),
};

const defaultContext: MigrationContext = {
  newProjectId: () => newProjectId(),
};

// v2 → v3 (docs/driver-link.md section 10): a new-format project id, the
// old one kept in `previousIds` (turnout memory is looked up through them),
// and `minReaderVersion`.
const migrateIdsV2 = (
  data: Record<string, unknown>,
  context: MigrationContext,
): Record<string, unknown> => {
  const old = typeof data['id'] === 'string' ? data['id'] : undefined;
  const previous = Array.isArray(data['previousIds'])
    ? data['previousIds'].filter((id): id is string => typeof id === 'string')
    : [];
  return {
    ...data,
    id: context.newProjectId(),
    previousIds:
      old !== undefined && !previous.includes(old)
        ? [...previous, old]
        : previous,
    minReaderVersion: PROJECT_MIN_READER_VERSION,
  };
};

type ArrangementV1 = {
  id: string;
  name: string;
  panels?: (FrameTransform & {viewId: string})[];
  showConnectorLines?: boolean;
};

// v1 → v2: a full-layout arrangement placed every station
// with a scale, and could draw lines between linked exits. Now a view holds
// frames and drawn lines: each panel becomes a frame around exactly what it
// showed (so it looks the same), and each automatic line becomes a drawn
// one between the two exits.
const migrateArrangementsV1 = (data: Record<string, unknown>): unknown => {
  const arrangements = data['arrangements'];
  if (!Array.isArray(arrangements)) {
    return arrangements;
  }
  const views = new Map<string, StationView>();
  for (const raw of Array.isArray(data['views']) ? data['views'] : []) {
    const parsed = stationViewSchema.safeParse(raw);
    if (parsed.success) {
      views.set(parsed.data.id, parsed.data);
    }
  }
  return (arrangements as ArrangementV1[]).map((old) => {
    const frameOfView = new Map<string, string>();
    const frames = (old.panels ?? []).flatMap((panel) => {
      const view = views.get(panel.viewId);
      if (!view || frameOfView.has(panel.viewId)) {
        return [];
      }
      const id = newId('frame');
      frameOfView.set(panel.viewId, id);
      const rect = transformBounds(
        {...panel, rotation: panel.rotation ?? 0},
        view,
      );
      return [
        {id, viewId: panel.viewId, rotation: panel.rotation ?? 0, ...rect},
      ];
    });
    const lines: unknown[] = [];
    if (old.showConnectorLines !== false) {
      const drawn = new Set<string>();
      for (const view of views.values()) {
        for (const element of view.elements) {
          const partner =
            element.kind === 'connector' ? element.pairedWith : undefined;
          const from = frameOfView.get(view.id);
          const to = partner && frameOfView.get(partner.viewId);
          if (!partner || !from || !to || drawn.has(element.id)) {
            continue;
          }
          drawn.add(partner.connectorId);
          lines.push({
            id: newId('line'),
            points: [
              {frameId: from, connectorId: element.id},
              {frameId: to, connectorId: partner.connectorId},
            ],
          });
        }
      }
    }
    return {id: old.id, name: old.name, frames, lines};
  });
};

export type LoadResult =
  // `newerFormat`: written by a newer Lever whose minReaderVersion allows
  // this one to read it; it keeps its own schemaVersion.
  | {ok: true; project: Project; migratedFrom?: number; newerFormat?: number}
  | {ok: false; error: LoadError};

export type LoadError =
  | {code: 'notJson'}
  | {code: 'notAProject'}
  | {code: 'newerVersion'; version: number}
  | {code: 'missingMigration'; version: number}
  | {code: 'invalid'; details: string};

export const loadProject = (
  text: string,
  migrations: Record<number, Migration> = MIGRATIONS,
  currentVersion: number = PROJECT_SCHEMA_VERSION,
  context: MigrationContext = defaultContext,
): LoadResult => {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return {ok: false, error: {code: 'notJson'}};
  }
  if (
    typeof data !== 'object' ||
    data === null ||
    (data as {format?: unknown}).format !== PROJECT_FORMAT
  ) {
    return {ok: false, error: {code: 'notAProject'}};
  }
  let current = data as Record<string, unknown>;
  const version = Number(current['schemaVersion']);
  if (!Number.isInteger(version) || version < 1) {
    return {ok: false, error: {code: 'notAProject'}};
  }
  if (version > currentVersion) {
    const minReader = Number(current['minReaderVersion']);
    if (!Number.isInteger(minReader) || minReader > currentVersion) {
      return {ok: false, error: {code: 'newerVersion', version}};
    }
  }
  for (let from = version; from < currentVersion; from++) {
    const migrate = migrations[from];
    if (!migrate) {
      return {ok: false, error: {code: 'missingMigration', version: from}};
    }
    current = {...migrate(current, context), schemaVersion: from + 1};
  }
  const parsed = projectSchema.safeParse(current);
  if (!parsed.success) {
    return {
      ok: false,
      error: {code: 'invalid', details: parsed.error.message.slice(0, 2000)},
    };
  }
  if (version < currentVersion) {
    return {ok: true, project: parsed.data, migratedFrom: version};
  }
  return version > currentVersion
    ? {ok: true, project: parsed.data, newerFormat: version}
    : {ok: true, project: parsed.data};
};

// The project as written to the file: elements of unknown kinds go back
// into their views (after the known ones).
export const toFileData = (project: Project): Record<string, unknown> => ({
  ...project,
  views: project.views.map(({foreignElements, ...view}) =>
    foreignElements && foreignElements.length > 0
      ? {...view, elements: [...view.elements, ...foreignElements]}
      : view,
  ),
});

// Pretty-printed with a trailing newline: readable and diffable (STK-3).
export const serializeProject = (project: Project): string =>
  `${JSON.stringify(toFileData(project), null, 2)}\n`;
