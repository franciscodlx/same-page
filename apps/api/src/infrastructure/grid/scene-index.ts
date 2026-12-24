import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { OBJECTIVE_KINDS, ROLES, ZONE_IDS, type Fact } from '@same-page/core';
import { z } from 'zod';
import { type LibraryScene } from '../../application/library';
import { type SceneSource } from '../../application/ports';
import { isInsideRepository } from '../repository-path';

/** `.gitignore` and `pnpm data:guard` look for this ending. */
export const INDEX_FILE = 'match.scenes.json';
/** Goes up when a scene changes shape. Format 2 had English sentences where there are facts now (ADR 0011). */
const FORMAT = 3;

const role = z.enum(ROLES);
const zone = z.enum(ZONE_IDS);
const objective = z.enum(OBJECTIVE_KINDS);
const count = z.number().int();
const teamCount = z.object({ team: z.string(), count });
const factSchema: z.ZodType<Fact> = z.discriminatedUnion('fact', [
  z.object({
    fact: z.enum(['about_to_spawn', 'is_up', 'contest', 'trade', 'hold']),
    objective,
  }),
  z.object({ fact: z.enum(['spawns_in', 'up_for']), objective, seconds: count }),
  z.object({ fact: z.enum(['dragons', 'towers']), ours: count, theirs: count }),
  z.object({ fact: z.literal('soul'), side: z.enum(['ours', 'theirs']) }),
  z.object({ fact: z.literal('gold'), lead: count }),
  z.object({ fact: z.literal('next_seconds'), seconds: count }),
  z.object({ fact: z.literal('near'), seconds: count, ours: teamCount, theirs: teamCount }),
  z.object({ fact: z.literal('took'), team: z.string(), objective, gameClock: z.string() }),
  z.object({ fact: z.literal('losses'), ours: teamCount, theirs: teamCount }),
  z.object({ fact: z.literal('more_towers'), team: z.string(), count }),
]);
const sceneSchema = z.object({
  kind: objective,
  opponent: z.object({ id: z.string(), name: z.string() }),
  brief: z.object({
    id: z.string(),
    title: factSchema,
    gameClock: z.string(),
    situation: z.array(factSchema),
    question: factSchema,
    options: z.array(z.object({ id: z.string(), label: factSchema })),
    actors: z.array(z.object({ side: z.enum(['ours', 'theirs']), role, x: z.number(), y: z.number() })),
    source: z.literal('match'),
    spectator: z.boolean(),
    mirrored: z.boolean(),
  }),
  outcome: z.array(factSchema),
  match: z.object({ ours: z.string(), theirs: z.string(), game: count, event: z.string() }),
  practice: z.record(
    role,
    z.object({ call: z.string(), spot: zone, confidence: z.enum(['sure', 'unsure']) }),
  ),
});
const indexSchema = z.object({
  format: z.literal(FORMAT),
  team: z.string(),
  notice: z.string(),
  scenes: z
    .array(
      z.object({
        seriesId: z.string(),
        game: z.number(),
        at: z.number(),
        gold: z.number(),
        scene: sceneSchema,
      }),
    )
    .min(1),
});

const headerSchema = z.object({ format: z.number().optional(), team: z.string() });

/** Next to the data, so it never sits inside this repository or the data's own. */
export const defaultScenesDir = (dataDir: string) => join(dirname(dataDir), 'same-page-scenes');

export function writeSceneIndex(dir: string, team: string, scenes: readonly LibraryScene[]): string {
  if (isInsideRepository(dir))
    throw new Error(`${dir} is inside the repository. Licensed match data must stay outside (ADR 0005).`);
  mkdirSync(dir, { recursive: true });
  const path = join(dir, INDEX_FILE);
  const notice = 'Built from licensed GRID match data. Do not publish, share or commit.';
  writeFileSync(path, JSON.stringify({ format: FORMAT, team, notice, scenes }));
  return path;
}

export function readSceneIndex(dir: string): LibraryScene[] {
  const path = join(dir, INDEX_FILE);
  if (!existsSync(path))
    throw new Error(`STL_DATA_DIR is set but ${path} does not exist. Run: pnpm scenes:build --team "<team>"`);
  const index: unknown = JSON.parse(readFileSync(path, 'utf8'));
  const { format, team } = headerSchema.parse(index);
  if (format !== FORMAT)
    throw new Error(
      `${path} was built by another version of Same Page. Run again: pnpm scenes:build --team "${team}"`,
    );
  return indexSchema.parse(index).scenes;
}

export const matchScenes = (
  scenes: readonly LibraryScene[],
  random: () => number = Math.random,
): SceneSource => ({ fictional: false, scenes: () => scenes, random });
