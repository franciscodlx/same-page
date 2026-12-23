import { type FeedEnvelope, type FeedEvent, type FeedGame } from '../../src/infrastructure/grid/feed';

/**
 * A small match written by hand in the shape of a GRID feed. The teams, players and numbers are invented:
 * no line of the licensed data is copied here (ADR 0005).
 */
export const FOXES = 'team-fox';
export const OWLS = 'team-owl';
const NAMES: Record<string, string> = { [FOXES]: 'Harbor Foxes', [OWLS]: 'Granite Owls' };
const ROLES = ['top', 'jungle', 'mid', 'bot', 'support'] as const;
type Role = (typeof ROLES)[number];
type Spot = readonly [x: number, y: number];
type Color = 'blue' | 'red';

const LANES: Record<Color, Record<Role, Spot>> = {
  blue: { top: [800, 8000], jungle: [3500, 6000], mid: [4600, 4600], bot: [8000, 800], support: [8200, 900] },
  red: {
    top: [2000, 9200],
    jungle: [4000, 6500],
    mid: [5400, 5400],
    bot: [9200, 2000],
    support: [9100, 1800],
  },
};
const DRAGON: Spot = [6500, 3300];
const BARON: Spot = [3500, 6700];

export interface FeedOptions {
  readonly seriesId?: string;
  readonly foxesSide?: Color;
  readonly valid?: boolean;
  /** Bot stands in mid all the time, so nobody can tell who plays mid. */
  readonly doubtfulMid?: boolean;
}

export function syntheticFeed({
  seriesId = '9000001',
  foxesSide = 'blue',
  valid = true,
  doubtfulMid = false,
}: FeedOptions = {}): FeedEnvelope[] {
  const side = (team: string): Color => ((team === FOXES) === (foxesSide === 'blue') ? 'blue' : 'red');
  const envelopes: FeedEnvelope[] = [];
  const gameId = `${seriesId}-game-1`;

  const spot = (team: string, role: Role, t: number): Spot => {
    if (t >= 285 && t <= 330 && role !== 'top' && role !== 'mid') return DRAGON;
    if (t >= 1480 && t <= 1520 && team === FOXES) return BARON;
    if (doubtfulMid && role === 'bot') return LANES[side(team)].mid;
    return LANES[side(team)][role];
  };
  const state = (t: number, full = false, omit?: string): FeedGame => ({
    id: gameId,
    sequenceNumber: 1,
    clock: { currentSeconds: t },
    ...(full ? { map: { bounds: { min: { x: 0, y: 0 }, max: { x: 10_000, y: 10_000 } } } } : {}),
    teams: [FOXES, OWLS].map((team) => ({
      id: team,
      totalMoneyEarned: team === FOXES ? 2500 + t * 10 : 2500 + t * 9,
      ...(full ? { name: NAMES[team], side: side(team) } : {}),
      players: ROLES.map((role) => ({ role, id: `${team}-${role}` }))
        .filter(({ id }) => id !== omit)
        .map(({ role, id }) => {
          const [x, y] = spot(team, role, t);
          const items = [{ name: role === 'support' ? 'World Atlas' : 'Health Potion' }];
          return { id, position: { x, y }, ...(full ? { inventory: { items } } : {}) };
        }),
    })),
  });
  const send = (t: number, event: Omit<FeedEvent, 'seriesState'>, game: FeedGame = state(t)) =>
    envelopes.push({ seriesId, events: [{ ...event, seriesState: { games: [game] } }] });
  const does = (t: number, actor: string, action: string, targetType: string, target: string) => {
    const actorType = actor === gameId ? 'game' : actor.split('-').length === 3 ? 'player' : 'team';
    send(t, {
      type: `${actorType}-${action}-${targetType}`,
      actor: { type: actorType, id: actor },
      target: { type: targetType, id: target },
    });
  };
  const countdown = (t: number, npc: string, seconds: number) => {
    send(t, {
      type: 'game-set-npcRespawnClock',
      actor: {
        type: 'game',
        id: gameId,
        stateDelta: { nonPlayerCharacters: [{ id: npc, respawnClock: { currentSeconds: seconds } }] },
      },
      target: { type: 'npcRespawnClock', id: `clock-${npc}` },
    });
  };
  const script: Record<number, () => void> = {
    0: () => {
      countdown(-4, 'oceanDrake', 300);
      countdown(-4, 'riftHerald', 900);
      countdown(-4, 'baron', 1200);
      countdown(-4, 'voidGrub1', 480);
    },
    // The tower fall is taken back: it must not be counted.
    200: () => {
      does(200, `${OWLS}-mid`, 'destroyed', 'tower', `${side(FOXES)}-turret-mid-1`);
      does(200, `${OWLS}-mid`, '!destroyed', 'tower', `${side(FOXES)}-turret-mid-1`);
    },
    240: () => {
      does(240, `${FOXES}-top`, 'destroyed', 'tower', `${side(OWLS)}-turret-top-1`);
    },
    // The feed announces the spawn early and then sets a negative clock.
    295: () => {
      countdown(295, 'oceanDrake', -300);
    },
    315: () => {
      does(315, `${FOXES}-jungle`, 'killed', 'player', `${OWLS}-bot`);
    },
    // First dragon, on time.
    320: () => {
      does(320, `${FOXES}-jungle`, 'killed', 'ATierNPC', 'oceanDrake');
      countdown(320, 'cloudDrake', 300);
    },
    340: () => {
      does(340, gameId, 'respawned', 'player', `${OWLS}-bot`);
    },
    // Someone is dead 40 seconds before the second dragon.
    550: () => {
      does(550, OWLS, 'killed', 'player', `${FOXES}-mid`);
    },
    600: () => {
      does(600, gameId, 'respawned', 'player', `${FOXES}-mid`);
    },
    640: () => {
      does(640, `${OWLS}-jungle`, 'killed', 'ATierNPC', 'cloudDrake');
    },
    // A fight right after the frame before Herald.
    870: () => {
      does(870, `${OWLS}-top`, 'killed', 'player', `${FOXES}-top`);
    },
    890: () => {
      does(890, gameId, 'respawned', 'player', `${FOXES}-top`);
    },
    930: () => {
      does(930, `${OWLS}-jungle`, 'killed', 'ATierNPC', 'riftHerald');
    },
    // Baron waits five minutes before anyone takes it.
    1500: () => {
      does(1500, `${FOXES}-jungle`, 'killed', 'STierNPC', 'baron');
    },
  };

  envelopes.push({ seriesId, events: [plain('grid-started-feed')] });
  for (let t = 0; t <= 1600; t += 5) {
    script[t]?.();
    const jungler = t % 10 === 0 ? FOXES : OWLS;
    if (t > 90 && t < 600) does(t, `${jungler}-jungle`, 'killed', 'BTierNPC', 'camp');
    // One player is missing from this partial state, which does not mean they left the map.
    else
      send(t, plain('player-used-ability'), state(t, t % 100 === 0, t === 1460 ? `${OWLS}-top` : undefined));
  }
  envelopes.push({ seriesId, events: [{ ...plain('grid-ended-feed'), seriesState: { valid } }] });
  return envelopes;
}

export const plain = (type: string): FeedEvent => ({
  type,
  actor: { type: 'x', id: 'x' },
  target: { type: 'x', id: 'x' },
});

// eslint-disable-next-line @typescript-eslint/require-await
export async function* stream(envelopes: readonly FeedEnvelope[]): AsyncGenerator<FeedEnvelope> {
  yield* envelopes;
}
