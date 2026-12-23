import { existsSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { placeAt, type Role } from '@same-page/core';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { findMoments } from '../src/application/scenes/moments';
import { inferRoles } from '../src/application/scenes/roles';
import { scenesFromGame, type IndexedScene } from '../src/application/scenes/scenes-from-game';
import { type GameTimeline } from '../src/application/scenes/timeline';
import { findSeries, UnknownTeam } from '../src/infrastructure/grid/catalogue';
import { readFeed } from '../src/infrastructure/grid/feed';
import {
  defaultScenesDir,
  fromRepository,
  INDEX_FILE,
  isInsideRepository,
  matchScenes,
  readSceneIndex,
  SCENES_PER_ROOM,
  writeSceneIndex,
} from '../src/infrastructure/grid/scene-index';
import { readGames } from '../src/infrastructure/grid/series-reader';
import { makeService } from './support';
import { writeDataset } from './synthetic/dataset';
import { FOXES, OWLS, plain, stream, syntheticFeed, type FeedOptions } from './synthetic/feed';

const read = async (options?: FeedOptions): Promise<GameTimeline> => {
  const [game] = await readGames(stream(syntheticFeed(options)));
  return game!;
};
const scenes = async (options?: FeedOptions): Promise<IndexedScene[]> =>
  scenesFromGame(await read(options), FOXES, 'Harbor Cup, 2030-01-01')!;

describe('reading a feed', () => {
  it('keeps what a partial state leaves out', async () => {
    const game = await read();
    const frame = game.frames.find((f) => f.t === 1460);
    expect(frame?.positions.size).toBe(10);
    expect(frame?.positions.get(`${OWLS}-top`)).toEqual({ x: 2000, y: 9200 });
  });

  it('undoes what a "!" event takes back', async () => {
    expect((await read()).towers).toEqual([{ t: 240, lostBy: 'red' }]);
  });

  it('times objectives by the countdown, not by the early spawn event', async () => {
    const { objectives } = await read();
    expect(objectives.map((o) => [o.kind, o.due, o.taken?.t, o.taken?.teamId])).toEqual([
      ['dragon', 300, 320, FOXES],
      ['herald', 900, 930, OWLS],
      ['baron', 1200, 1500, FOXES],
      ['dragon', 620, 640, OWLS],
    ]);
  });

  it('drops invalid sessions and games that were rolled back', async () => {
    expect(await readGames(stream(syntheticFeed({ valid: false })))).toEqual([]);
    const both = [...syntheticFeed({ valid: false }), ...syntheticFeed({ seriesId: '9000002' })];
    expect((await readGames(stream(both))).map((g) => g.seriesId)).toEqual(['9000002']);
    const undo = { ...plain('series-!started-game'), target: { type: 'game', id: '9000001-game-1' } };
    const feed = syntheticFeed();
    const rolledBack = [...feed.slice(0, -1), { seriesId: '9000001', events: [undo] }, ...feed.slice(-1)];
    expect(await readGames(stream(rolledBack))).toEqual([]);
  });
});

describe('roles', () => {
  it('are inferred from camps, the support item and positions', async () => {
    const game = await read();
    for (const team of game.teams)
      for (const [role, id] of inferRoles(game, team)!) expect(id).toBe(`${team.id}-${role}`);
  });

  it('leave the game out when there is any doubt', async () => {
    expect(scenesFromGame(await read({ doubtfulMid: true }), FOXES, '')).toBeNull();
    const game = await read();
    const [team] = game.teams;
    const change = (edit: (p: (typeof team & object)['players'][number]) => object) =>
      inferRoles(game, { ...team!, players: team!.players.map((p) => ({ ...p, ...edit(p) })) });
    expect(change(() => ({ camps: 10 }))).toBeNull();
    expect(change(() => ({ supportItem: true }))).toBeNull();
    expect(change(() => ({ supportItem: false }))).toBeNull();
    expect(inferRoles(game, { ...team!, players: team!.players.slice(1) })).toBeNull();
    expect(inferRoles({ ...game, frames: [] }, team!)).toBeNull();
    expect(scenesFromGame(game, 'nobody', '')).toBeNull();
  });
});

describe('moments', () => {
  it('are 40 seconds before the spawn, or before the take when nobody hurried', async () => {
    const found = findMoments(await read());
    expect(found.map((m) => [m.objective.kind, m.frame.t])).toEqual([
      ['dragon', 260],
      ['baron', 1460],
    ]);
  });

  it('leave out fights, missing players, gaps in the feed and objectives nobody took', async () => {
    const game = await read();
    const none = (change: Partial<GameTimeline>) => {
      expect(findMoments({ ...game, ...change })).toEqual([]);
    };
    none({ objectives: game.objectives.map((o) => ({ ...o, taken: null })) });
    none({ deaths: [{ t: 50, playerId: `${FOXES}-top` }], respawns: [] });
    none({ frames: game.frames.filter((f) => f.t < 200) });
    none({ deaths: [250, 1470].map((t) => ({ t, playerId: `${FOXES}-top` })) });
  });
});

describe('scenes', () => {
  it('describe the moment with real numbers and nothing the feed lacks', async () => {
    const [dragon, baron] = await scenes();
    expect(dragon?.scene.brief).toMatchObject({
      title: 'Dragon is about to spawn',
      gameClock: '4:20',
      situation: [
        'Dragon spawns in 40 seconds.',
        'Dragons so far: 0 for us, 0 for them.',
        'We are 300 gold ahead.',
        'Towers taken: 1 by us, 0 by them.',
      ],
      spectator: true,
      mirrored: false,
    });
    expect(dragon?.scene.outcome).toBe(
      '40 seconds later, 4 of Harbor Foxes and 4 of Granite Owls were in the pit or next to it. ' +
        'Harbor Foxes took Dragon at 5:20. Players lost by then: Harbor Foxes 0, Granite Owls 1.',
    );
    // Players must not learn from the text that someone is about to take it.
    expect(baron?.scene.brief.situation[0]).toBe('Baron has been up for 4 minutes.');
    for (const { scene } of [dragon!, baron!])
      expect(JSON.stringify(scene.brief)).not.toMatch(/vision|ward|wave|minion|last seen/i);
  });

  it('say when a dragon gives the soul', async () => {
    const game = await read();
    const earlier = [10, 20, 30].map(
      (t) => ({ kind: 'dragon', due: 0, taken: { t, teamId: OWLS } }) as const,
    );
    const soul = scenesFromGame({ ...game, objectives: [...earlier, ...game.objectives] }, FOXES, '')!;
    const lines = soul.flatMap(({ scene }) => scene.brief.situation);
    expect(lines).toContain('Dragons so far: 0 for us, 3 for them.');
    expect(lines).toContain('This one gives them the soul.');
  });

  it('practice teammates go where the real players went, and never claim to be sure', async () => {
    const [dragon] = await scenes();
    expect(dragon?.scene.practice).toEqual({
      top: { call: 'trade', spot: 'top_lane', confidence: 'unsure' },
      jungle: { call: 'contest', spot: 'dragon_pit', confidence: 'unsure' },
      mid: { call: 'contest', spot: 'mid_lane', confidence: 'unsure' },
      bot: { call: 'contest', spot: 'dragon_pit', confidence: 'unsure' },
      support: { call: 'contest', spot: 'dragon_pit', confidence: 'unsure' },
    });
  });
});

describe('red side', () => {
  it('mirrors the map: our base bottom left, and every lane and pit keeps its name', async () => {
    const [blue] = await scenes({ foxesSide: 'blue' });
    const [red] = await scenes({ foxesSide: 'red' });
    expect([blue?.scene.brief.mirrored, red?.scene.brief.mirrored]).toEqual([false, true]);
    // The synthetic teams stand symmetrically, so the same team sees the same picture from both sides.
    expect(red?.scene.brief.actors).toEqual(blue?.scene.brief.actors);
    expect(red?.scene.practice).toEqual(blue?.scene.practice);
    const lane: Partial<Record<Role, string>> = { top: 'top_lane', mid: 'mid_lane', bot: 'bot_lane' };
    for (const { role, x, y } of red!.scene.brief.actors)
      if (lane[role]) expect(placeAt(x, y)).toBe(lane[role]);
  });
});

describe('the index', () => {
  let dir: string;
  beforeAll(() => {
    dir = mkdtempSync(join(tmpdir(), 'same-page-test-'));
    writeDataset(join(dir, 'data'), [{ foxesSide: 'blue' }, { foxesSide: 'red' }]);
  });
  afterAll(() => {
    rmSync(dir, { recursive: true });
  });

  it('finds the series of a team by any of its names', () => {
    for (const name of ['harbor foxes', 'Old Foxes']) {
      const { teamId, series } = findSeries(join(dir, 'data'), name);
      expect(teamId).toBe(FOXES);
      expect(series.map((s) => [s.seriesId, s.event])).toEqual([
        ['9000001', 'Harbor Cup, 2030-01-01'],
        ['9000002', 'Harbor Cup, 2030-01-02'],
      ]);
    }
    expect(() => findSeries(join(dir, 'data'), 'Nobody')).toThrow(UnknownTeam);
  });

  it('goes from compressed feeds to a file and back', async () => {
    const built: IndexedScene[] = [];
    for (const { path, event } of findSeries(join(dir, 'data'), 'Harbor Foxes').series)
      for (const game of await readGames(readFeed(path))) built.push(...scenesFromGame(game, FOXES, event)!);
    expect(built).toHaveLength(4);
    const out = defaultScenesDir(join(dir, 'data'));
    expect(out).toBe(join(dir, 'same-page-scenes'));
    writeSceneIndex(out, 'Harbor Foxes', built);
    expect(readSceneIndex(out)).toEqual(built);
  });

  it('fails clearly without a feed or an index', async () => {
    await expect(readGames(readFeed(join(dir, 'missing.zst')))).rejects.toThrow('ENOENT');
    expect(() => readSceneIndex(join(dir, 'nowhere'))).toThrow('pnpm scenes:build');
    writeFileSync(join(dir, INDEX_FILE), '{"scenes":[]}');
    expect(() => readSceneIndex(dir)).toThrow();
  });

  it('never writes inside the repository, not even through a link', () => {
    const inside = fromRepository('docs/not-here');
    expect(isInsideRepository(inside)).toBe(true);
    expect(isInsideRepository(fromRepository('../same-page-scenes'))).toBe(false);
    symlinkSync(fromRepository('docs'), join(dir, 'link'));
    expect(() => writeSceneIndex(join(dir, 'link/sub'), 'x', [])).toThrow('inside the repository');
    expect(() => writeSceneIndex(inside, 'x', [])).toThrow('inside the repository');
    expect(existsSync(inside)).toBe(false);
  });
});

describe('match scenes in a room', () => {
  const index = async () => {
    const [dragon, baron] = await scenes({ foxesSide: 'red' });
    return Array.from({ length: 8 }, (_, i) => [
      { ...dragon!, seriesId: `s${i}` },
      { ...baron!, seriesId: `s${i}` },
    ]).flat();
  };

  it('come from different series and mix objectives', async () => {
    const items = await index();
    const picked = matchScenes(items, () => 0.5).scenes();
    expect(picked).toHaveLength(SCENES_PER_ROOM);
    expect(new Set(picked.map((s) => s.brief.title)).size).toBe(2);
    expect(matchScenes(items.slice(0, 2)).scenes()).toHaveLength(1);
  });

  it('blind answers: nobody can tell which match it is before the reveal', async () => {
    const { service } = makeService(matchScenes(await index()));
    const { code, coachToken } = service.create(null);
    const player = service.join(code, 'top', 'Ana').playerToken;
    service.fillWithPractice(code, coachToken);
    service.next(code, coachToken);
    const secrets = /Harbor|Granite|Owls|Cup|2030|9000001|took|outcome|teammateSpot|confidence|practice":\{/;
    for (const view of [service.look(code), service.player(code, player), service.coach(code, coachToken)]) {
      expect(JSON.stringify(view)).not.toMatch(secrets);
      expect(view.scene?.brief.mirrored).toBe(true);
    }
    const { scene } = service.reveal(code, coachToken);
    expect(scene?.reveal?.match).toBe(
      'Harbor Foxes vs Granite Owls, game 1. Harbor Cup, 2030-01-01. Match data: GRID.',
    );
  });
});
