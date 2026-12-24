import {
  placeAt,
  proximity,
  ROLES,
  type Actor,
  type Fact,
  type Line,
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

/** Facts with real numbers, never sentences. Nothing about vision or minion waves: the feed has neither. */
export function buildScene({ game, moment, ours, theirs, event, opponent, id }: SceneInput): Scene {
  const { objective, frame } = moment;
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
      title: titleOf(moment),
      gameClock: clock(frame.t),
      situation: situation(game, moment, ours.team, theirs.team),
      question: { fact: 'next_seconds', seconds: LEAD_SECONDS },
      options: (['contest', 'trade', 'hold'] as const).map((id) => ({
        id,
        label: { fact: id, objective: objective.kind },
      })),
      actors: [...actors('ours', ours), ...actors('theirs', theirs)],
      source: 'match',
      spectator: true,
      mirrored: ours.team.side === 'red',
    },
    outcome: outcome(game, moment, ours.team, theirs.team, near(ours), near(theirs)),
    match: { ours: ours.team.name, theirs: theirs.team.name, game: game.gameNumber, event },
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

const titleOf = ({ objective, frame }: Moment): Fact => ({
  fact: objective.due > frame.t ? 'about_to_spawn' : 'is_up',
  objective: objective.kind,
});

function situation(
  game: GameTimeline,
  { objective, frame }: Moment,
  ours: TimelineTeam,
  theirs: TimelineTeam,
): Fact[] {
  const wait = Math.round(objective.due - frame.t);
  const facts: Fact[] = [
    { fact: wait > 0 ? 'spawns_in' : 'up_for', objective: objective.kind, seconds: Math.abs(wait) },
  ];
  if (objective.kind === 'dragon') {
    const taken = (team: TimelineTeam) =>
      game.objectives.filter(
        (o) => o.kind === 'dragon' && o.taken && o.taken.t <= frame.t && o.taken.teamId === team.id,
      ).length;
    const [we, they] = [taken(ours), taken(theirs)];
    facts.push({ fact: 'dragons', ours: we, theirs: they });
    if (we === 3) facts.push({ fact: 'soul', side: 'ours' });
    if (they === 3) facts.push({ fact: 'soul', side: 'theirs' });
  }
  facts.push({ fact: 'gold', lead: roundGold(goldLead(frame, ours.id, theirs.id)) });
  const fallen = (lostBy: Side) =>
    game.towers.filter((tower) => tower.t <= frame.t && tower.lostBy === lostBy).length;
  facts.push({ fact: 'towers', ours: fallen(theirs.side), theirs: fallen(ours.side) });
  return facts;
}

/** Positive when our team has earned more. */
export const goldLead = (frame: Frame, ours: string, theirs: string): number =>
  (frame.gold.get(ours) ?? 0) - (frame.gold.get(theirs) ?? 0);

/** Hundreds are what a coach reads. The sign goes with the number, so half a hundred rounds the same both ways. */
export const roundGold = (difference: number): number =>
  Math.sign(difference) * Math.round(Math.abs(difference) / 100) * 100 || 0;

function outcome(
  game: GameTimeline,
  { objective, frame }: Moment,
  ours: TimelineTeam,
  theirs: TimelineTeam,
  oursNear: number,
  theirsNear: number,
): Line[] {
  const taken = objective.taken;
  if (!taken) throw new Error('A moment always has a taken objective');
  const until = Math.max(taken.t, frame.t + LEAD_SECONDS);
  const during = (t: number) => t > frame.t && t <= until;
  const deaths = (team: TimelineTeam) =>
    game.deaths.filter((d) => during(d.t) && team.players.some((p) => p.id === d.playerId)).length;
  const towers = (team: TimelineTeam) =>
    game.towers.filter((tower) => during(tower.t) && tower.lostBy !== team.side).length;
  const taker = taken.teamId === ours.id ? ours : theirs;
  const each = (count: (team: TimelineTeam) => number) => ({
    ours: { team: ours.name, count: count(ours) },
    theirs: { team: theirs.name, count: count(theirs) },
  });
  return [
    { fact: 'near', seconds: LEAD_SECONDS, ...each((team) => (team === ours ? oursNear : theirsNear)) },
    { fact: 'took', team: taker.name, objective: objective.kind, gameClock: clock(taken.t) },
    { fact: 'losses', ...each(deaths) },
    ...[ours, theirs].flatMap((team): Line[] =>
      towers(team) > 0 ? [{ fact: 'more_towers', team: team.name, count: towers(team) }] : [],
    ),
  ];
}

const clock = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t) % 60).padStart(2, '0')}`;
