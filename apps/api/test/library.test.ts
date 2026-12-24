import { describe, expect, it } from 'vitest';
import {
  evidenceOf,
  idOf,
  inPlayOrder,
  libraryView,
  matching,
  suggest,
  type LibraryScene,
} from '../src/application/library';
import { UnknownScene } from '../src/application/room-service';
import { matchScenes } from '../src/infrastructure/grid/scene-index';
import { practiceScenes } from '../src/infrastructure/practice-scenes';
import { libraryScene, makeService } from './support';

const still = () => 0.5;
const ids = (items: readonly LibraryScene[]) => items.map(idOf);

const library = [
  ...Array.from({ length: 6 }, (_, i) => [
    libraryScene(`owl-dragon-${i}`, 'owls', `o${i}`, { at: 600 }),
    libraryScene(`owl-baron-${i}`, 'owls', `o${i}`, { at: 1500, game: 2, kind: 'baron' }),
  ]).flat(),
  // One series, two games: the smallest opponent there is in the real data.
  libraryScene('heron-1', 'herons', 'h1', { game: 1, at: 300 }),
  libraryScene('heron-2', 'herons', 'h1', { game: 1, at: 900, kind: 'herald' }),
  libraryScene('heron-3', 'herons', 'h1', { game: 1, at: 960 }),
  libraryScene('heron-4', 'herons', 'h1', { game: 2, at: 700 }),
];

describe('the library', () => {
  it('lists opponents with their scenes, games and series, most scenes first', () => {
    const view = libraryView(library, false);
    expect(view.anyOpponent).toEqual({ scenes: 16, games: 14, series: 7 });
    expect(view.opponents).toEqual([
      { id: 'owls', name: 'owls', evidence: { scenes: 12, games: 12, series: 6 } },
      { id: 'herons', name: 'herons', evidence: { scenes: 4, games: 2, series: 1 } },
    ]);
  });

  it('counts each objective for the chosen opponent, and leaves out the ones without scenes', () => {
    expect(libraryView(library, false, 'herons').kinds).toEqual([
      { kind: 'dragon', evidence: { scenes: 3, games: 2, series: 1 } },
      { kind: 'herald', evidence: { scenes: 1, games: 1, series: 1 } },
    ]);
  });

  it('is empty, and does not fail, when nothing matches', () => {
    const nothing = matching(library, { opponentId: 'herons', kind: 'baron' });
    expect(evidenceOf(nothing)).toEqual({ scenes: 0, games: 0, series: 0 });
    expect(suggest(nothing, 5, still)).toEqual([]);
    const { service } = makeService(matchScenes(library, still));
    expect(service.suggest({ kind: 'elder', count: 5, keep: [], avoid: [] })).toEqual([]);
    expect(() => service.create({ secondsPerScene: null, kind: 'elder' })).toThrow(UnknownScene);
  });
});

describe('suggestions', () => {
  it('come from different series and take turns between objectives', () => {
    const picked = suggest(library, 5, still);
    expect(new Set(picked.map((item) => item.seriesId)).size).toBe(5);
    expect(new Set(picked.map((item) => item.scene.kind))).toEqual(new Set(['dragon', 'baron', 'herald']));
  });

  it('use the same series only when there is no other, and never two moments that tell each other', () => {
    const picked = ids(suggest(matching(library, { opponentId: 'herons' }), 5, still));
    expect(picked).toHaveLength(3);
    // heron-2 and heron-3 are a minute apart in one game.
    expect(picked).not.toEqual(expect.arrayContaining(['heron-2', 'heron-3']));
  });

  it('fill the gap without repeating what stays or what was turned down', () => {
    const { service } = makeService(matchScenes(library, still));
    const keep = ['owl-dragon-0', 'owl-dragon-1', 'owl-dragon-2', 'owl-dragon-3'];
    const [next, ...more] = service.suggest({ opponentId: 'owls', count: 1, keep, avoid: ['owl-baron-4'] });
    expect(more).toEqual([]);
    expect(next?.id).toBe('owl-baron-5');
  });

  it('are played in match order inside one game, so no scene tells how an earlier one ended', () => {
    const [late, other, early] = [library[13]!, library[0]!, library[12]!];
    expect(ids(inPlayOrder([late, other, early]))).toEqual(['heron-1', 'owl-dragon-0', 'heron-2']);
  });
});

describe('a room from chosen scenes', () => {
  it('plays exactly those', () => {
    const { service } = makeService(matchScenes(library, still));
    const { code, coachToken } = service.create({
      secondsPerScene: null,
      opponentId: 'herons',
      sceneIds: ['heron-2', 'heron-1'],
    });
    service.fillWithPractice(code, coachToken);
    expect(service.look(code)).toMatchObject({ totalScenes: 2, opponent: 'herons', fictional: false });
    expect(service.next(code, coachToken).scene?.brief.id).toBe('heron-1');
  });

  it('refuses scenes that are gone or belong to someone else', () => {
    const { service } = makeService(matchScenes(library, still));
    for (const sceneIds of [['gone'], ['owl-dragon-1']])
      expect(() => service.create({ secondsPerScene: null, opponentId: 'herons', sceneIds })).toThrow(
        UnknownScene,
      );
  });
});

describe('the practice library', () => {
  it('has two invented opponents, one of them with few matches, and says they are invented', () => {
    const view = makeService().service.library();
    expect(view.fictional).toBe(true);
    expect(view.opponents.map(({ name, evidence }) => [name, evidence.series])).toEqual([
      ['Granite Owls', 5],
      ['Idle Herons', 2],
    ]);
  });

  it('only offers answers that exist, for every practice teammate', () => {
    for (const { scene } of practiceScenes.scenes())
      for (const { call } of Object.values(scene.practice))
        expect(scene.brief.options.map((option) => option.id)).toContain(call);
  });
});
