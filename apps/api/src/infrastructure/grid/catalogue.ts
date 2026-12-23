import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export interface SeriesEntry {
  readonly seriesId: string;
  readonly path: string;
  readonly event: string;
}

export class UnknownTeam extends Error {}

/** Which League of Legends series a team played, from the index files. No feed is opened. */
export function findSeries(dataDir: string, teamName: string): { teamId: string; series: SeriesEntry[] } {
  const wanted = teamName.trim().toLowerCase();
  const teams = readCsv(join(dataDir, 'meta/teams.csv')).filter((row) => row['title'] === 'lol');
  const team = teams.find((row) =>
    [row['name'], ...(row['other_names'] ?? '').split(';')].some(
      (name) => name?.trim().toLowerCase() === wanted,
    ),
  );
  const teamId = team?.['team_id'];
  if (!teamId) throw new UnknownTeam(`There is no League of Legends team called "${teamName}".`);
  const played = new Set(
    readCsv(join(dataDir, 'meta/games.csv'))
      .filter((row) => row['title'] === 'lol' && [row['team1_id'], row['team2_id']].includes(teamId))
      .map((row) => row['series_id']),
  );
  const series = readCsv(join(dataDir, 'lol/series.csv')).flatMap((row) => {
    const { series_id: seriesId, file, event, scheduled_start: start } = row;
    if (!seriesId || !file || !played.has(seriesId)) return [];
    return [
      { seriesId, path: join(dataDir, file), event: [event, start?.slice(0, 10)].filter(Boolean).join(', ') },
    ];
  });
  return { teamId, series };
}

function readCsv(path: string): Record<string, string>[] {
  const [header = [], ...rows] = readFileSync(path, 'utf8')
    .split(/\r?\n/)
    .filter((line) => line !== '')
    .map(splitLine);
  return rows.map((cells) => Object.fromEntries(header.map((name, i) => [name, cells[i] ?? ''])));
}

function splitLine(line: string): string[] {
  return [...line.matchAll(/(?:^|,)(?:"((?:[^"]|"")*)"|([^,]*))/g)].map(
    ([, quoted, plain]) => quoted?.replaceAll('""', '"') ?? plain ?? '',
  );
}
