import { describe, expect, it } from 'vitest';
import { evidenceText, hasFewMatches } from '../src/evidence';

describe('evidence', () => {
  it('is said in counts', () => {
    expect(evidenceText({ scenes: 48, games: 30, series: 11 }, false)).toBe(
      '48 scenes from 30 games in 11 series',
    );
    expect(evidenceText({ scenes: 1, games: 1, series: 1 }, false)).toBe('1 scene from 1 game in 1 series');
  });

  it('never lets an invented match look like a real one', () => {
    expect(evidenceText({ scenes: 6, games: 5, series: 5 }, true)).toBe(
      '6 scenes from 5 games in 5 series. Fictional teams, sample data',
    );
  });

  it('warns under three series', () => {
    expect(hasFewMatches({ scenes: 9, games: 2, series: 2 })).toBe(true);
    expect(hasFewMatches({ scenes: 9, games: 3, series: 3 })).toBe(false);
    expect(hasFewMatches({ scenes: 0, games: 0, series: 0 })).toBe(false);
  });
});
