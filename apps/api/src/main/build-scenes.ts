import { randomBytes } from 'node:crypto';
import { parseArgs } from 'node:util';
import { evidenceText } from '@same-page/core';
import { libraryView, type LibraryScene } from '../application/library';
import { scenesFromGame } from '../application/scenes/scenes-from-game';
import { findSeries } from '../infrastructure/grid/catalogue';
import { readFeed } from '../infrastructure/grid/feed';
import { defaultScenesDir, writeSceneIndex } from '../infrastructure/grid/scene-index';
import { readGames } from '../infrastructure/grid/series-reader';
import { fromRepository } from '../infrastructure/repository-path';

const say = (line: string) => process.stdout.write(`${line}\n`);

async function build(): Promise<void> {
  const { values } = parseArgs({ options: { team: { type: 'string' }, out: { type: 'string' } } });
  const data = process.env['STL_DATA_DIR'];
  if (!values.team) throw new Error('Say which team: pnpm scenes:build --team "Cloud9 Kia"');
  if (!data) throw new Error('Set STL_DATA_DIR to the folder with the official GRID starter data.');
  const dataDir = fromRepository(data);
  const out = values.out ?? process.env['SCENES_DIR'];
  const outDir = out ? fromRepository(out) : defaultScenesDir(dataDir);

  const { teamId, series, names } = findSeries(dataDir, values.team);
  const scenes: LibraryScene[] = [];
  const context = {
    teamId,
    nameOf: (id: string) => names.get(id),
    // Random: an ID with the series in it would name the match on the setup screen.
    newId: () => randomBytes(8).toString('base64url'),
  };
  let games = 0;
  let doubtful = 0;
  let invalid = 0;
  for (const { path, event } of series) {
    const timelines = await readGames(readFeed(path));
    if (timelines.length === 0) invalid++;
    for (const game of timelines) {
      games++;
      const found = scenesFromGame(game, { ...context, event });
      if (found) scenes.push(...found);
      else doubtful++;
    }
  }
  if (scenes.length === 0) throw new Error(`No usable scene in ${series.length} series.`);
  const path = writeSceneIndex(outDir, values.team, scenes);
  say(`${series.length} series (${invalid} without a valid game), ${games} games.`);
  say(`${doubtful} games left out because a role was doubtful.`);
  const { anyOpponent, opponents, kinds } = libraryView(scenes, false);
  say(`${evidenceText(anyOpponent, false)}.`);
  say(`${kinds.map(({ kind, evidence }) => `${evidence.scenes} ${kind}`).join(', ')}.`);
  for (const { name, evidence } of opponents) say(`  ${name}: ${evidenceText(evidence, false)}`);
  say(`Saved in ${path}. It contains licensed data: do not share it.`);
}

build().catch((error: unknown) => {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
});
