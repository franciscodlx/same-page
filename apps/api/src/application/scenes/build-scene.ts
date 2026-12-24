import {
  OBJECTIVE_NAMES,
  placeAt,
  proximity,
  ROLES,
  type Actor,
  type ObjectiveKind,
  type Role,
  type ZoneId,
} from '@same-page/core';
import { type Opponent, type PracticeAnswer, type Scene } from '../../domain/room';
import { isDead, LEAD_SECONDS, type Moment } from './moments';
import { type GameTimeline, type Point, type Side, type TimelineTeam } from './timeline';

export interface TeamInGame {
  readonly team: TimelineTeam;
  readonly roles: ReadonlyMap<Role, string>;
}

export interface SceneInput {
  readonly game: GameTimeline;
  readonly moment: Moment;
  readonly ours: TeamInGame;
  readonly theirs: TeamInGame;
  /** Event and date, for the reveal. */
  readonly event: string;
  /** The name the opponent goes by today. The one it had in the match would give away the season. */
  readonly opponent: Opponent;
  /** Must say nothing about the match: the setup screen and the phones receive it. */
  readonly id: string;
}

const PITS: Record<ObjectiveKind, ZoneId> = {
  dragon: 'dragon_pit',
  elder: 'dragon_pit',
  herald: 'baron_pit',
  baron: 'baron_pit',
};
const OUR_HALF: readonly ZoneId[] = ['our_base', 'our_top_jungle', 'our_bot_jungle'];
/** Tokens at the very edge would be cut by the frame of the map. */
const EDGE = 2.5;

/** Fixed sentences with real numbers. Nothing about vision or minion waves: the feed has neither. */
export function buildScene({ game, moment, ours, theirs, event, opponent, id }: SceneInput): Scene {
  const { objective, frame } = moment;
  const name = OBJECTIVE_NAMES[objective.kind];
  const pit = PITS[objective.kind];
  const place = (id: string, at: Frame): Point =>
    toMap(at.positions.get(id) ?? game.bounds.min, game, ours.team.side);
  const actors = (side: Actor['side'], { roles }: TeamInGame): Actor[] =>
    ROLES.flatMap((role) => {
      const id = roles.get(role);
      return id ? [{ side, role, ...place(id, frame) }] : [];
    });

  const until = frame.t + LEAD_SECONDS;
  const zoneAfter = (id: string): ZoneId => {
    const { x, y } = place(id, lastFrameAlive(game, id, until) ?? frame);
    return placeAt(x, y);
  };
  const practice = Object.fromEntries(
    [...ours.roles].map(([role, id]) => [role, practiceAnswer(zoneAfter(id), pit)]),
  ) as Record<Role, PracticeAnswer>;
  const near = ({ roles }: TeamInGame) =>
    [...roles.values()].filter((id) => !isDead(game, id, until) && proximity(zoneAfter(id), pit) !== 'far')
      .length;

  return {
    kind: objective.kind,
    opponent,
    brief: {
      id,
      title: titleOf(moment, name),
      gameClock: clock(frame.t),
      situation: situation(game, moment, ours.team, theirs.team, name),
      question: `What do we do with the next ${LEAD_SECONDS} seconds?`,
      options: [
        { id: 'contest', label: `Set up and contest ${name}` },
        { id: 'trade', label: `Give ${name}, take something elsewhere` },
        { id: 'hold', label: `Give ${name}, defend or reset` },
      ],
      actors: [...actors('ours', ours), ...actors('theirs', theirs)],
      source: 'Real match, data by GRID. You see which one after the reveal.',
      spectator: true,
      mirrored: ours.team.side === 'red',
    },
    outcome: outcome(game, moment, ours.team, theirs.team, name, near(ours), near(theirs)),
    match: `${ours.team.name} vs ${theirs.team.name}, game ${game.gameNumber}. ${event}. Match data: GRID.`,
    practice,
  };
}

type Frame = Moment['frame'];

/**
 * Percentages from the top left, with our base at the bottom left. For red side the map is mirrored across
 * the river, which swaps the axes. Turning it around would put Baron where Dragon is and top where bot is.
 */
function toMap(point: Point, { bounds: { min, max } }: GameTimeline, side: Side): Point {
  const right = ((point.x - min.x) / (max.x - min.x)) * 100;
  const down = 100 - ((point.y - min.y) / (max.y - min.y)) * 100;
  const tidy = (value: number) => Math.round(Math.min(100 - EDGE, Math.max(EDGE, value)) * 10) / 10;
  return side === 'blue' ? { x: tidy(right), y: tidy(down) } : { x: tidy(down), y: tidy(right) };
}

/** Where someone was at `until`, or where they were just before dying on the way. */
function lastFrameAlive(game: GameTimeline, id: string, until: number): Frame | undefined {
  const death = game.deaths.find((d) => d.playerId === id && d.t > until - LEAD_SECONDS && d.t <= until);
  const end = death?.t ?? until;
  return game.frames.findLast((frame) => frame.t <= end);
}

/** The place is real. The call is read from it, so nobody is "sure": the feed does not know what they thought. */
function practiceAnswer(spot: ZoneId, pit: ZoneId): PracticeAnswer {
  const call = proximity(spot, pit) !== 'far' ? 'contest' : OUR_HALF.includes(spot) ? 'hold' : 'trade';
  return { call, spot, confidence: 'unsure' };
}

function titleOf({ objective, frame }: Moment, name: string): string {
  return objective.due > frame.t ? `${name} is about to spawn` : `${name} is up`;
}

function situation(
  game: GameTimeline,
  { objective, frame }: Moment,
  ours: TimelineTeam,
  theirs: TimelineTeam,
  name: string,
): string[] {
  const wait = Math.round(objective.due - frame.t);
  const lines = [
    wait > 0 ? `${name} spawns in ${plural(wait, 'second')}.` : `${name} has been up for ${duration(-wait)}.`,
  ];
  if (objective.kind === 'dragon') {
    const taken = (team: TimelineTeam) =>
      game.objectives.filter(
        (o) => o.kind === 'dragon' && o.taken && o.taken.t <= frame.t && o.taken.teamId === team.id,
      ).length;
    const [we, they] = [taken(ours), taken(theirs)];
    lines.push(`Dragons so far: ${we} for us, ${they} for them.`);
    if (we === 3) lines.push('This one gives us the soul.');
    if (they === 3) lines.push('This one gives them the soul.');
  }
  lines.push(goldLine(goldLead(frame, ours.id, theirs.id)));
  const fallen = (lostBy: Side) =>
    game.towers.filter((tower) => tower.t <= frame.t && tower.lostBy === lostBy).length;
  lines.push(`Towers taken: ${fallen(theirs.side)} by us, ${fallen(ours.side)} by them.`);
  return lines;
}

/** Positive when our team has earned more. */
export const goldLead = (frame: Frame, ours: string, theirs: string): number =>
  (frame.gold.get(ours) ?? 0) - (frame.gold.get(theirs) ?? 0);

export function goldLine(difference: number): string {
  const rounded = Math.round(Math.abs(difference) / 100) * 100;
  if (rounded === 0) return 'Gold is even.';
  return `We are ${rounded.toLocaleString('en-US')} gold ${difference > 0 ? 'ahead' : 'behind'}.`;
}

function outcome(
  game: GameTimeline,
  { objective, frame }: Moment,
  ours: TimelineTeam,
  theirs: TimelineTeam,
  name: string,
  oursNear: number,
  theirsNear: number,
): string {
  const taken = objective.taken;
  if (!taken) throw new Error('A moment always has a taken objective');
  const until = Math.max(taken.t, frame.t + LEAD_SECONDS);
  const during = (t: number) => t > frame.t && t <= until;
  const deaths = (team: TimelineTeam) =>
    game.deaths.filter((d) => during(d.t) && team.players.some((p) => p.id === d.playerId)).length;
  const towers = (team: TimelineTeam) =>
    game.towers.filter((tower) => during(tower.t) && tower.lostBy !== team.side).length;
  const taker = taken.teamId === ours.id ? ours : theirs;
  const lines = [
    `${LEAD_SECONDS} seconds later, ${oursNear} of ${ours.name} and ${theirsNear} of ${theirs.name} were in the pit or next to it.`,
    `${taker.name} took ${name} at ${clock(taken.t)}.`,
    `Players lost by then: ${ours.name} ${deaths(ours)}, ${theirs.name} ${deaths(theirs)}.`,
  ];
  for (const team of [ours, theirs])
    if (towers(team) > 0) lines.push(`${team.name} also took ${plural(towers(team), 'tower')}.`);
  return lines.join(' ');
}

const plural = (count: number, noun: string) => `${count} ${noun}${count === 1 ? '' : 's'}`;
const duration = (seconds: number) =>
  seconds < 60 ? plural(seconds, 'second') : plural(Math.floor(seconds / 60), 'minute');
const clock = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t) % 60).padStart(2, '0')}`;
