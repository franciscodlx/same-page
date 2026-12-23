/**
 * The map as thirteen named places. A named place works the same by touch, keyboard and screen
 * reader, and "same place / next to it / somewhere else" needs no distance threshold (ADR 0003).
 * Coordinates are percentages of the map, from the top left. "Our" side is always bottom left.
 */
interface ZoneShape {
  readonly name: string;
  readonly x: number;
  readonly y: number;
}

export const ZONES = {
  our_base: { name: 'Our base', x: 11, y: 89 },
  their_base: { name: 'Their base', x: 89, y: 11 },
  top_lane: { name: 'Top lane', x: 11, y: 12 },
  mid_lane: { name: 'Mid lane', x: 50, y: 50 },
  bot_lane: { name: 'Bot lane', x: 89, y: 88 },
  top_river: { name: 'Top river', x: 23, y: 30 },
  bot_river: { name: 'Bot river', x: 77, y: 70 },
  baron_pit: { name: 'Baron pit', x: 38, y: 34 },
  dragon_pit: { name: 'Dragon pit', x: 62, y: 66 },
  our_top_jungle: { name: 'Our top jungle', x: 23, y: 55 },
  our_bot_jungle: { name: 'Our bot jungle', x: 46, y: 78 },
  their_top_jungle: { name: 'Their top jungle', x: 54, y: 22 },
  their_bot_jungle: { name: 'Their bot jungle', x: 77, y: 45 },
} as const satisfies Record<string, ZoneShape>;

export type ZoneId = keyof typeof ZONES;
export const ZONE_IDS = Object.keys(ZONES) as ZoneId[];

const BORDERS: readonly (readonly [ZoneId, ZoneId])[] = [
  ['our_base', 'our_top_jungle'],
  ['our_base', 'our_bot_jungle'],
  ['their_base', 'their_top_jungle'],
  ['their_base', 'their_bot_jungle'],
  ['top_lane', 'top_river'],
  ['top_lane', 'our_top_jungle'],
  ['top_lane', 'their_top_jungle'],
  ['bot_lane', 'bot_river'],
  ['bot_lane', 'our_bot_jungle'],
  ['bot_lane', 'their_bot_jungle'],
  ['mid_lane', 'baron_pit'],
  ['mid_lane', 'dragon_pit'],
  ['mid_lane', 'our_top_jungle'],
  ['mid_lane', 'our_bot_jungle'],
  ['mid_lane', 'their_top_jungle'],
  ['mid_lane', 'their_bot_jungle'],
  ['top_river', 'baron_pit'],
  ['top_river', 'our_top_jungle'],
  ['baron_pit', 'their_top_jungle'],
  ['bot_river', 'dragon_pit'],
  ['bot_river', 'their_bot_jungle'],
  ['dragon_pit', 'our_bot_jungle'],
];

export type Proximity = 'same' | 'next' | 'far';

export function proximity(a: ZoneId, b: ZoneId): Proximity {
  if (a === b) return 'same';
  const touching = BORDERS.some(([p, q]) => (p === a && q === b) || (p === b && q === a));
  return touching ? 'next' : 'far';
}

const BASE_RADIUS = 30;
const SIDE_LANE_WIDTH = 14;
const MID_LANE_HALF_WIDTH = 9;

/**
 * The named place of any point, such as a real player's position. Lanes are long, so the nearest
 * centre alone would call a top laner at their own tower "Top river".
 */
export function placeAt(x: number, y: number): ZoneId {
  if (Math.hypot(x, 100 - y) < BASE_RADIUS) return 'our_base';
  if (Math.hypot(100 - x, y) < BASE_RADIUS) return 'their_base';
  if (x < SIDE_LANE_WIDTH || y < SIDE_LANE_WIDTH) return 'top_lane';
  if (x > 100 - SIDE_LANE_WIDTH || y > 100 - SIDE_LANE_WIDTH) return 'bot_lane';
  if (Math.abs(x + y - 100) < MID_LANE_HALF_WIDTH) return 'mid_lane';
  return nearestCentre(x, y);
}

function nearestCentre(x: number, y: number): ZoneId {
  const distance = (id: ZoneId) => Math.hypot(ZONES[id].x - x, ZONES[id].y - y);
  return ZONE_IDS.reduce((best, id) => (distance(id) < distance(best) ? id : best));
}
