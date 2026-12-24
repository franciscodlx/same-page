import { OBJECTIVE_KINDS, type Evidence, type Line, type ObjectiveKind } from '@same-page/core';
import { type Opponent, type Scene } from '../domain/room';
import { roundGold } from './scenes/build-scene';

export const SCENES_PER_ROOM = 5;
/** Two moments of one game this close, in seconds: the outcome of the first would tell the second. */
const TOO_CLOSE = 120;

/** A scene and where it comes from. Only the scene goes into a room. */
export interface LibraryScene {
  readonly seriesId: string;
  readonly game: number;
  /** Game clock, in seconds. */
  readonly at: number;
  /** Positive when our team is ahead. */
  readonly gold: number;
  readonly scene: Scene;
}

export interface SceneFilter {
  readonly opponentId?: string | undefined;
  readonly kind?: ObjectiveKind | undefined;
}

export interface LibraryView {
  /** Invented teams: the screen must say so next to every count. */
  readonly fictional: boolean;
  readonly anyOpponent: Evidence;
  readonly opponents: readonly (Opponent & { readonly evidence: Evidence })[];
  /** For the chosen opponent. */
  readonly anyKind: Evidence;
  readonly kinds: readonly { readonly kind: ObjectiveKind; readonly evidence: Evidence }[];
}

/** What a coach may read while choosing. Never the outcome, the match or the opponent of a mixed set. */
export interface SceneChoice {
  readonly id: string;
  readonly title: Line;
  readonly gameClock: string;
  /** In hundreds, positive when our team is ahead. */
  readonly gold: number;
}

export const idOf = (item: LibraryScene): string => item.scene.brief.id;
const gameOf = (item: LibraryScene): string => `${item.seriesId}/${item.game}`;

export function evidenceOf(items: readonly LibraryScene[]): Evidence {
  return {
    scenes: items.length,
    games: new Set(items.map(gameOf)).size,
    series: new Set(items.map((item) => item.seriesId)).size,
  };
}

export const matching = (
  library: readonly LibraryScene[],
  { opponentId, kind }: SceneFilter,
): readonly LibraryScene[] =>
  library.filter(
    ({ scene }) => (!opponentId || scene.opponent.id === opponentId) && (!kind || scene.kind === kind),
  );

/** Every opponent with the most scenes first, and the objectives there are for the chosen one. */
export function libraryView(
  library: readonly LibraryScene[],
  fictional: boolean,
  opponentId?: string,
): LibraryView {
  const opponents = new Map(library.map(({ scene }) => [scene.opponent.id, scene.opponent]));
  const chosen = matching(library, { opponentId });
  return {
    fictional,
    anyOpponent: evidenceOf(library),
    opponents: [...opponents.values()]
      .map(({ id, name }) => ({ id, name, evidence: evidenceOf(matching(library, { opponentId: id })) }))
      .sort((a, b) => b.evidence.scenes - a.evidence.scenes || a.name.localeCompare(b.name)),
    anyKind: evidenceOf(chosen),
    kinds: OBJECTIVE_KINDS.map((kind) => ({ kind, evidence: evidenceOf(matching(chosen, { kind })) })).filter(
      ({ evidence }) => evidence.scenes > 0,
    ),
  };
}

export const choiceOf = ({ scene: { brief }, gold }: LibraryScene): SceneChoice => ({
  id: brief.id,
  title: brief.title,
  gameClock: brief.gameClock,
  gold: roundGold(gold),
});

/**
 * Up to `count` more scenes to go with `kept`. Different series first, then different games of a series,
 * then taking turns between objectives.
 */
export function suggest(
  candidates: readonly LibraryScene[],
  count: number,
  random: () => number,
  kept: readonly LibraryScene[] = [],
): LibraryScene[] {
  const pool = shuffle(candidates, random);
  const picked = [...kept];
  const added: LibraryScene[] = [];
  while (added.length < count) {
    const times = (same: (item: LibraryScene) => boolean) => picked.filter(same).length;
    const rank = (item: LibraryScene) => [
      times((p) => p.seriesId === item.seriesId),
      times((p) => gameOf(p) === gameOf(item)),
      times((p) => p.scene.kind === item.scene.kind),
    ];
    const [next] = pool
      .filter((item) => !picked.some((p) => tellsAbout(p, item)))
      .map((item) => ({ item, rank: rank(item) }))
      .sort((a, b) => a.rank.reduce((order, value, i) => order || value - (b.rank[i] ?? 0), 0));
    if (!next) break;
    picked.push(next.item);
    added.push(next.item);
  }
  return added;
}

const tellsAbout = (a: LibraryScene, b: LibraryScene): boolean =>
  gameOf(a) === gameOf(b) && Math.abs(a.at - b.at) < TOO_CLOSE;

/**
 * Scenes of one game go in the order they happened. The other way round, "Dragons so far" would tell
 * how an earlier moment ended before anyone answered it.
 */
export function inPlayOrder(items: readonly LibraryScene[]): LibraryScene[] {
  const waiting = [...items].sort((a, b) => a.at - b.at);
  return items.flatMap((item) => {
    const next = waiting.findIndex((other) => gameOf(other) === gameOf(item));
    return waiting.splice(next, 1);
  });
}

function shuffle<T>(items: readonly T[], random: () => number): T[] {
  return items
    .map((item) => ({ item, key: random() }))
    .sort((a, b) => a.key - b.key)
    .map(({ item }) => item);
}
