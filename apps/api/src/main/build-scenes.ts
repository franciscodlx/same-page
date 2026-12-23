import { parseArgs } from 'node:util';
import { scenesFromGame, type IndexedScene } from '../application/scenes/scenes-from-game';
import { findSeries } from '../infrastructure/grid/catalogue';
import { readFeed } from '../infrastructure/grid/feed';
import { defaultScenesDir, fromRepository, writeSceneIndex } from '../infrastructure/grid/scene-index';
import { readGames } from '../infrastructure/grid/series-reader';

const say = (line: string) => process.stdout.write(`${line}\n`);

async function build(): Promise<void> {
  const { values } = parseArgs({ options: { team: { type: 'string' }, out: { type: 'string' } } });
  const data = process.env['STL_DATA_DIR'];
  if (!values.team) throw new Error('Say which team: pnpm scenes:build --team "Cloud9 Kia"');
  if (!data) throw new Error('Set STL_DATA_DIR to the folder with the official GRID starter data.');
  const dataDir = fromRepository(data);
  const out = values.out ?? process.env['SCENES_DIR'];
  const outDir = out ? fromRepository(out) : defaultScenesDir(dataDir);

  const { teamId, series } = findSeries(dataDir, values.team);
  const scenes: IndexedScene[] = [];
  let games = 0;
  let doubtful = 0;
  let invalid = 0;
  for (const { path, event } of series) {
    const timelines = await readGames(readFeed(path));
    if (timelines.length === 0) invalid++;
    for (const game of timelines) {
      games++;
      const found = scenesFromGame(game, teamId, event);
      if (found) scenes.push(...found);
      else doubtful++;
    }
  }
  if (scenes.length === 0) throw new Error(`No usable scene in ${series.length} series.`);
  const path = writeSceneIndex(outDir, values.team, scenes);
  say(`${series.length} series (${invalid} without a valid game), ${games} games.`);
  say(`${doubtful} games left out because a role was doubtful.`);
  const kinds = new Map<string, number>();
  for (const { kind } of scenes) kinds.set(kind, (kinds.get(kind) ?? 0) + 1);
  say(`${scenes.length} scenes: ${[...kinds].map(([kind, count]) => `${count} ${kind}`).join(', ')}.`);
  say(`Saved in ${path}. It contains licensed data: do not share it.`);
}

build().catch((error: unknown) => {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
});
