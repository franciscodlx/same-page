import { existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { dirname, isAbsolute, join, relative, resolve } from 'node:path';
import { ROLES, ZONE_IDS } from '@same-page/core';
import { z } from 'zod';
import { type SceneSource } from '../../application/ports';
import { type IndexedScene } from '../../application/scenes/scenes-from-game';
import { type Scene } from '../../domain/room';

/** `.gitignore` and `pnpm data:guard` look for this ending. */
export const INDEX_FILE = 'match.scenes.json';
export const SCENES_PER_ROOM = 5;
const REPOSITORY = resolve(import.meta.dirname, '../../../../..');

const role = z.enum(ROLES);
const zone = z.enum(ZONE_IDS);
const sceneSchema = z.object({
  brief: z.object({
    id: z.string(),
    title: z.string(),
    gameClock: z.string(),
    situation: z.array(z.string()),
    question: z.string(),
    options: z.array(z.object({ id: z.string(), label: z.string() })),
    actors: z.array(z.object({ side: z.enum(['ours', 'theirs']), role, x: z.number(), y: z.number() })),
    source: z.string(),
    spectator: z.boolean(),
    mirrored: z.boolean(),
  }),
  outcome: z.string(),
  match: z.string(),
  practice: z.record(
    role,
    z.object({ call: z.string(), spot: zone, confidence: z.enum(['sure', 'unsure']) }),
  ),
});
const indexSchema = z.object({
  team: z.string(),
  notice: z.string(),
  scenes: z
    .array(
      z.object({
        seriesId: z.string(),
        kind: z.enum(['dragon', 'elder', 'herald', 'baron']),
        scene: sceneSchema,
      }),
    )
    .min(1),
});

/** A relative path in `.env` is relative to the repository, whatever folder the command runs from. */
export const fromRepository = (path: string) => resolve(REPOSITORY, path);
/** Next to the data, so it never sits inside this repository or the data's own. */
export const defaultScenesDir = (dataDir: string) => join(dirname(dataDir), 'same-page-scenes');

/** Follows links before comparing, and works for a folder that does not exist yet. */
export function isInsideRepository(path: string): boolean {
  let existing = path;
  while (!existsSync(existing)) existing = dirname(existing);
  const real = join(realpathSync(existing), relative(existing, path));
  const way = relative(realpathSync(REPOSITORY), real);
  return !way.startsWith('..') && !isAbsolute(way);
}

export function writeSceneIndex(dir: string, team: string, scenes: readonly IndexedScene[]): string {
  if (isInsideRepository(dir))
    throw new Error(`${dir} is inside the repository. Licensed match data must stay outside (ADR 0005).`);
  mkdirSync(dir, { recursive: true });
  const path = join(dir, INDEX_FILE);
  const notice = 'Built from licensed GRID match data. Do not publish, share or commit.';
  writeFileSync(path, JSON.stringify({ team, notice, scenes }));
  return path;
}

export function readSceneIndex(dir: string): IndexedScene[] {
  const path = join(dir, INDEX_FILE);
  if (!existsSync(path))
    throw new Error(`STL_DATA_DIR is set but ${path} does not exist. Run: pnpm scenes:build --team "<team>"`);
  return indexSchema.parse(JSON.parse(readFileSync(path, 'utf8'))).scenes;
}

/** Each room gets a few scenes from different series, taking turns between objectives. */
export function matchScenes(index: readonly IndexedScene[], random: () => number = Math.random): SceneSource {
  return {
    scenes: () => {
      const pool = shuffle(index, random);
      const picked: IndexedScene[] = [];
      while (picked.length < SCENES_PER_ROOM) {
        const fresh = pool.filter((item) => !picked.some((p) => p.seriesId === item.seriesId));
        const used = (item: IndexedScene) => picked.filter((p) => p.kind === item.kind).length;
        const [next] = fresh.sort((a, b) => used(a) - used(b));
        if (!next) break;
        picked.push(next);
      }
      return picked.map(({ scene }, i) => anonymous(scene, i));
    },
  };
}

/** The index names scenes by series. Players must not be able to tell which match they are looking at. */
const anonymous = (scene: Scene, i: number): Scene => ({
  ...scene,
  brief: { ...scene.brief, id: `match-scene-${i + 1}` },
});

function shuffle<T>(items: readonly T[], random: () => number): T[] {
  return items
    .map((item) => ({ item, key: random() }))
    .sort((a, b) => a.key - b.key)
    .map(({ item }) => item);
}
