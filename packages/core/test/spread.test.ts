import { describe, expect, it } from 'vitest';
import { labelSide, spreadOut } from '../src/index';

describe('spreadOut', () => {
  it('leaves markers alone when they can be read', () => {
    const far = [
      { x: 10, y: 10 },
      { x: 60, y: 60 },
    ];
    expect(spreadOut(far, 7)).toEqual(far);
  });

  it('separates a crowd, even on one spot or in a corner', () => {
    for (const at of [50, 3]) {
      const moved = spreadOut(
        Array.from({ length: 10 }, (_, id) => ({ id, x: at, y: at })),
        7,
      );
      expect(moved.map((m) => m.id)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
      for (const a of moved)
        for (const b of moved) if (a.id < b.id) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(5);
    }
  });
});

describe('labelSide', () => {
  const marker = { x: 50, y: 50 };
  const below = { x: 56, y: 60 };
  const above = { x: 48, y: 40 };
  const right = { x: 65, y: 50 };
  const left = { x: 35, y: 50 };
  it('takes the first side that nobody covers', () => {
    expect(labelSide(marker, [marker])).toBe('below');
    expect(labelSide(marker, [marker, below])).toBe('above');
    expect(labelSide(marker, [marker, below, above])).toBe('right');
    expect(labelSide(marker, [marker, below, above, right])).toBe('left');
    expect(labelSide(marker, [marker, below, above, right, left])).toBe('below');
  });
  it('stays inside the map', () => {
    expect(labelSide({ x: 50, y: 96 }, [])).toBe('above');
    const corner = { x: 97, y: 50 };
    expect(labelSide(corner, [corner])).toBe('left');
  });
});
