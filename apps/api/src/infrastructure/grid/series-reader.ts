import { type ObjectiveKind } from '@same-page/core';
import {
  type Frame,
  type GameTimeline,
  type Objective,
  type Point,
  type Side,
  type TimelineTeam,
} from '../../application/scenes/timeline';
import { type FeedEnvelope, type FeedEvent, type FeedGame } from './feed';

const SUPPORT_ITEMS = new Set(['World Atlas', 'Runic Compass', 'Bounty of Worlds']);
/** Starting purchases can still be undone before this. */
const ITEMS_SETTLED = 60;
/** The feed announces a spawn up to 20 seconds before its own countdown ends. */
const EARLY_SPAWN = 25;

/** Something that happened once and that the feed may take back with a "!" event. */
interface Happened {
  readonly type: string;
  readonly actorId: string;
  readonly targetId: string;
  readonly t: number;
}

class GameState {
  number = 1;
  t = 0;
  bounds: GameTimeline['bounds'] | undefined;
  readonly teams = new Map<string, { name: string; side: Side | undefined; players: Set<string> }>();
  readonly supportItem = new Set<string>();
  readonly countdowns: { npc: string; due: number }[] = [];
  readonly frames: Frame[] = [];
  readonly happened: Happened[] = [];
  private readonly positions = new Map<string, Point>();
  private readonly gold = new Map<string, number>();

  /** A field missing from a partial state has not changed, so whatever was known stays. */
  merge(game: FeedGame): void {
    this.number = game.sequenceNumber ?? this.number;
    this.t = game.clock?.currentSeconds ?? this.t;
    this.bounds = game.map?.bounds ?? this.bounds;
    for (const team of game.teams ?? []) {
      const known = this.teams.get(team.id) ?? { name: team.id, side: undefined, players: new Set() };
      known.name = team.name ?? known.name;
      if (team.side === 'blue' || team.side === 'red') known.side = team.side;
      this.teams.set(team.id, known);
      if (team.totalMoneyEarned !== undefined) this.gold.set(team.id, team.totalMoneyEarned);
      for (const player of team.players ?? []) {
        known.players.add(player.id);
        if (player.position) this.positions.set(player.id, player.position);
        const items = this.t > ITEMS_SETTLED ? (player.inventory?.items ?? []) : [];
        if (items.some((item) => SUPPORT_ITEMS.has(item.name ?? ''))) this.supportItem.add(player.id);
      }
    }
  }

  snapshot(): void {
    if (this.t <= 0) return;
    const frame = { t: this.t, positions: new Map(this.positions), gold: new Map(this.gold) };
    // Several envelopes share a second: the last one has the newest positions.
    if (this.frames.at(-1)?.t === this.t) this.frames.pop();
    this.frames.push(frame);
  }

  record(event: FeedEvent): void {
    if (event.type === 'game-set-npcRespawnClock') {
      for (const npc of event.actor.stateDelta?.nonPlayerCharacters ?? []) {
        const seconds = npc.respawnClock?.currentSeconds ?? 0;
        // The first clocks are set seconds before the game clock starts.
        if (seconds > 0) this.countdowns.push({ npc: npc.id, due: Math.max(0, this.t) + seconds });
      }
      return;
    }
    const entry = { type: event.type, actorId: event.actor.id, targetId: event.target.id, t: this.t };
    if (!event.type.includes('-!')) {
      this.happened.push(entry);
      return;
    }
    const type = event.type.replace('-!', '-');
    const undone = this.happened.findLastIndex(
      (e) => e.type === type && e.actorId === entry.actorId && e.targetId === entry.targetId,
    );
    if (undone >= 0) this.happened.splice(undone, 1);
  }

  timeline(seriesId: string): GameTimeline | null {
    if (!this.bounds) return null;
    const camps = (id: string) =>
      this.happened.filter((e) => e.type === 'player-killed-BTierNPC' && e.actorId === id).length;
    const teams: TimelineTeam[] = [];
    for (const [id, { name, side, players }] of this.teams) {
      if (!side) return null;
      const roster = [...players].map((player) => ({
        id: player,
        camps: camps(player),
        supportItem: this.supportItem.has(player),
      }));
      teams.push({ id, name, side, players: roster });
    }
    const of = (pattern: RegExp) => this.happened.filter((e) => pattern.test(e.type));
    return {
      seriesId,
      gameNumber: this.number,
      bounds: this.bounds,
      teams,
      frames: this.frames,
      objectives: this.objectives(),
      deaths: of(/-killed-player$/).map((e) => ({ t: e.t, playerId: e.targetId })),
      respawns: of(/^game-respawned-player$/).map((e) => ({ t: e.t, playerId: e.targetId })),
      towers: of(/-destroyed-tower$/).map((e) => ({
        t: e.t,
        lostBy: e.targetId.startsWith('blue') ? 'blue' : 'red',
      })),
    };
  }

  private objectives(): Objective[] {
    const kills = this.happened.filter((e) => /-killed-[AS]TierNPC$/.test(e.type));
    const teamOf = (actorId: string) =>
      this.teams.has(actorId) ? actorId : [...this.teams].find(([, team]) => team.players.has(actorId))?.[0];
    return this.countdowns.flatMap(({ npc, due }) => {
      const kind = kindOf(npc);
      if (!kind) return [];
      const kill = kills.find((e) => e.targetId === npc && e.t > due - EARLY_SPAWN);
      const teamId = kill && teamOf(kill.actorId);
      return [{ kind, due, taken: kill && teamId ? { t: kill.t, teamId } : null }];
    });
  }
}

/** Dragons change type between lives, so every drake is "dragon". Void grubs and Atakhan are not used. */
function kindOf(npc: string): ObjectiveKind | null {
  if (npc === 'baron') return 'baron';
  if (npc === 'riftHerald') return 'herald';
  if (npc === 'elderDragon') return 'elder';
  return npc.endsWith('Drake') ? 'dragon' : null;
}

/** Turns one series feed into its valid games. Sessions are kept apart and invalid ones are dropped. */
export async function readGames(feed: AsyncIterable<FeedEnvelope>): Promise<GameTimeline[]> {
  const done: GameTimeline[] = [];
  let seriesId = '';
  let valid = true;
  let games = new Map<string, GameState>();
  const closeSession = () => {
    if (valid)
      for (const game of games.values()) {
        const timeline = game.timeline(seriesId);
        if (timeline) done.push(timeline);
      }
    games = new Map();
    valid = true;
  };

  for await (const envelope of feed) {
    seriesId = envelope.seriesId;
    for (const event of envelope.events) {
      if (event.type === 'grid-started-feed') closeSession();
      if (event.type === 'series-!started-game') {
        games.delete(event.target.id);
        continue;
      }
      const { seriesState } = event;
      valid = seriesState?.valid ?? valid;
      for (const partial of seriesState?.games ?? []) {
        const game = games.get(partial.id) ?? new GameState();
        games.set(partial.id, game);
        game.merge(partial);
      }
      // Partial states carry the game in play. In a full state it is the last one.
      const current = games.get(seriesState?.games?.at(-1)?.id ?? '');
      current?.record(event);
      current?.snapshot();
    }
  }
  closeSession();
  return done;
}
