import { describe, expect, it } from 'vitest';
import { placeAt, proximity, ZONE_IDS, ZONES } from '../src/index';

describe('zones', () => {
  it('is symmetric and every place has a neighbour', () => {
    for (const a of ZONE_IDS) {
      expect(proximity(a, a)).toBe('same');
      expect(ZONE_IDS.some((b) => proximity(a, b) === 'next')).toBe(true);
      for (const b of ZONE_IDS) expect(proximity(a, b)).toBe(proximity(b, a));
    }
  });

  it('tells the two pits apart', () => {
    expect(proximity('dragon_pit', 'baron_pit')).toBe('far');
    expect(proximity('dragon_pit', 'bot_river')).toBe('next');
  });

  it('finds the place of any point', () => {
    for (const id of ZONE_IDS) expect(placeAt(ZONES[id].x + 2, ZONES[id].y - 2)).toBe(id);
  });

  it('names a whole lane, not only its corner', () => {
    expect(placeAt(6, 45)).toBe('top_lane');
    expect(placeAt(60, 7)).toBe('top_lane');
    expect(placeAt(94, 60)).toBe('bot_lane');
    expect(placeAt(45, 94)).toBe('bot_lane');
    expect(placeAt(35, 66)).toBe('mid_lane');
    expect(placeAt(15, 82)).toBe('our_base');
    expect(placeAt(88, 20)).toBe('their_base');
  });

  it('leaves room for a 44 px target between places on a 330 px map', () => {
    for (const a of ZONE_IDS)
      for (const b of ZONE_IDS) {
        if (a === b) continue;
        const gap = Math.hypot(ZONES[a].x - ZONES[b].x, ZONES[a].y - ZONES[b].y) * 3.3;
        expect(gap, `${a}–${b}`).toBeGreaterThanOrEqual(44);
      }
  });
});
