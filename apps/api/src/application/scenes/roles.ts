import { type Role } from '@same-page/core';
import { type GameTimeline, type Point, type TimelineTeam } from './timeline';

/** Laning phase: after everyone reaches a lane, before the map opens up. */
const FROM = 90;
const UNTIL = 600;
const MIN_FRAMES = 20;
/** The chosen player must lead the next one by this share of the frames, or the game is left out. */
const MIN_LEAD = 0.15;
const BESIDE = 0.13;

/**
 * The feed leaves roles empty, so they are inferred (ADR 0007). Jungle has at least twice the camps of
 * anyone else, support has the support item, mid stands in the mid lane, and bot stands beside the support.
 * That last rule survives lane swaps. Any doubt returns null: a wrong role would ruin the scene.
 */
export function inferRoles(game: GameTimeline, team: TimelineTeam): ReadonlyMap<Role, string> | null {
  if (team.players.length !== 5) return null;
  const supports = team.players.filter((player) => player.supportItem);
  const [first, second] = [...team.players].sort((a, b) => b.camps - a.camps);
  const [support] = supports;
  if (!support || supports.length > 1 || !first || !second) return null;
  if (first.id === support.id || first.camps === 0 || first.camps < 2 * second.camps) return null;

  const frames = game.frames.filter((frame) => frame.t > FROM && frame.t < UNTIL);
  if (frames.length < MIN_FRAMES) return null;
  const width = game.bounds.max.x - game.bounds.min.x;
  const height = game.bounds.max.y - game.bounds.min.y;
  const share = (id: string, test: (at: Point, support: Point) => boolean) =>
    frames.filter((frame) => {
      const at = frame.positions.get(id);
      const beside = frame.positions.get(support.id);
      return at && beside && test(at, beside);
    }).length / frames.length;
  const inMid = (at: Point) => {
    const u = (at.x - game.bounds.min.x) / width;
    const v = (at.y - game.bounds.min.y) / height;
    return Math.abs(u - v) < 0.12 && u > 0.23 && u < 0.77;
  };
  const besideSupport = (at: Point, other: Point) =>
    Math.hypot(at.x - other.x, at.y - other.y) < BESIDE * width;

  const lanes = team.players.map((p) => p.id).filter((id) => id !== first.id && id !== support.id);
  const mid = clearLeader(lanes, (id) => share(id, inMid));
  if (!mid) return null;
  const sides = lanes.filter((id) => id !== mid);
  const bot = clearLeader(sides, (id) => share(id, besideSupport));
  const top = sides.find((id) => id !== bot);
  if (!bot || !top) return null;
  return new Map<Role, string>([
    ['top', top],
    ['jungle', first.id],
    ['mid', mid],
    ['bot', bot],
    ['support', support.id],
  ]);
}

function clearLeader(ids: readonly string[], measure: (id: string) => number): string | null {
  const [best, next] = ids.map((id) => ({ id, value: measure(id) })).sort((a, b) => b.value - a.value);
  return best && next && best.value - next.value >= MIN_LEAD ? best.id : null;
}
