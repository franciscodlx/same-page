import { describe, expect, it } from 'vitest';
import { headline, shortHeadline, type Alignment } from '../src/index';

const options = [
  { id: 'a', label: 'Contest' },
  { id: 'b', label: 'Trade' },
];
const base: Alignment = {
  status: 'together',
  participants: 5,
  answered: 5,
  calls: [{ call: 'a', roles: ['top', 'jungle', 'mid', 'bot', 'support'] }],
  reads: [],
  missedReads: 0,
  confidentConflict: false,
};
const read = {
  reader: 'top',
  teammate: 'mid',
  expected: 'top_lane',
  actual: 'bot_lane',
  proximity: 'far',
} as const;

describe('headline', () => {
  it.each<[string, Partial<Alignment>]>([
    ['All 5 said “Contest”', {}],
    ['The 4 who answered said “Contest”', { status: 'close', answered: 4 }],
    ['Only 1 of 5 answered', { status: 'incomplete', answered: 1 }],
    [
      'All 5 said “Contest”, but 3 of 5 misplaced a teammate',
      { status: 'split', missedReads: 3, reads: [read, read, read, read, read] },
    ],
    [
      '3 for “Contest”, 2 for “Trade”',
      {
        status: 'split',
        calls: [
          { call: 'a', roles: ['top', 'mid', 'bot'] },
          { call: 'b', roles: ['jungle', 'support'] },
        ],
      },
    ],
    ['All 5 said “gone”', { calls: [{ call: 'gone', roles: ['top'] }] }],
  ])('%s', (text, over) => {
    expect(headline({ ...base, ...over }, options)).toBe(text);
  });
});

describe('shortHeadline', () => {
  it('gives only the sizes of a disagreement', () => {
    const calls = [
      { call: 'a', roles: ['top', 'mid', 'bot'] },
      { call: 'b', roles: ['jungle'] },
      { call: 'c', roles: ['support'] },
    ] as const;
    expect(shortHeadline({ ...base, status: 'split', calls }, options)).toBe(
      'Three different calls, 3 to 1 to 1',
    );
  });

  it('is the full sentence when there is one call or too few answers', () => {
    expect(shortHeadline(base, options)).toBe('All 5 said “Contest”');
    expect(shortHeadline({ ...base, status: 'incomplete', answered: 2 }, options)).toBe(
      'Only 2 of 5 answered',
    );
  });
});
