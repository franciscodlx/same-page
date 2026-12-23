import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { zstdCompressSync } from 'node:zlib';
import { FOXES, OWLS, syntheticFeed, type FeedOptions } from './feed';

/** A folder laid out like the official starter data, with invented matches. */
export function writeDataset(dir: string, series: readonly FeedOptions[]): void {
  mkdirSync(join(dir, 'lol'), { recursive: true });
  mkdirSync(join(dir, 'meta'), { recursive: true });
  const write = (file: string, lines: string[]) => {
    writeFileSync(join(dir, file), `${lines.join('\n')}\n`);
  };
  const ids = series.map((options, i) => ({ options, id: `900000${i + 1}` }));
  write('meta/teams.csv', [
    'title,team_id,name,other_names',
    'val,other,Harbor Foxes,',
    `lol,${FOXES},Harbor Foxes,"Old Foxes; Foxes, Harbor"`,
    `lol,${OWLS},Granite Owls,`,
    'lol,team-idle,Idle Herons,',
  ]);
  write('meta/games.csv', [
    'title,series_id,team1_id,team2_id',
    ...ids.map(({ id }) => `lol,${id},${FOXES},${OWLS}`),
    'lol,9999999,team-idle,team-idle',
  ]);
  write('lol/series.csv', [
    'series_id,event,stage,scheduled_start,teams,file',
    ...ids.map(
      ({ id }) =>
        `${id},Harbor Cup,Finals,2030-01-0${id.at(-1)}T20:00:00Z,Harbor Foxes vs Granite Owls,lol/events_${id}_grid.jsonl.zst`,
    ),
    '9999999,Idle Cup,Finals,2030-01-01T20:00:00Z,Idle Herons vs Idle Herons,lol/none.jsonl.zst',
  ]);
  for (const { id, options } of ids) {
    const lines = syntheticFeed({ ...options, seriesId: id }).map((envelope) => JSON.stringify(envelope));
    writeFileSync(join(dir, `lol/events_${id}_grid.jsonl.zst`), zstdCompressSync(lines.join('\n')));
  }
}
