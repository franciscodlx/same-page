import { describe, expect, it } from 'vitest';
import {
  objectiveTrends,
  trendText,
  type AlignmentStatus,
  type ObjectiveKind,
  type PlayedSession,
} from '../src/index';

let next = 0;
const scene = (kind: ObjectiveKind, status: AlignmentStatus, id = `s${next++}`, practice = false) => ({
  id,
  kind,
  status,
  practice,
});
const session = (code: string, createdAt: number, ...scenes: PlayedSession['scenes'][number][]) => ({
  code,
  createdAt,
  opponent: null,
  scenes,
});

describe('the same objective over time', () => {
  it('puts sessions side by side, oldest first, whatever order they arrive in', () => {
    const late = session(
      'LATE',
      20,
      scene('dragon', 'together'),
      scene('dragon', 'close'),
      scene('dragon', 'together'),
    );
    const early = session(
      'EARLY',
      10,
      scene('dragon', 'split'),
      scene('dragon', 'close'),
      scene('dragon', 'split'),
    );
    const [dragon, ...others] = objectiveTrends([late, early]);
    expect(others).toEqual([]);
    expect(dragon?.rows.map((row) => row.code)).toEqual(['EARLY', 'LATE']);
    expect(dragon?.rows[0]?.statuses).toEqual(['split', 'close', 'split']);
    expect(dragon?.fewScenes).toBe(false);
    expect(trendText(dragon!)).toBe('Same page on 0 of 3 in the first session, 2 of 3 in the latest.');
  });

  it('never compares one objective with another', () => {
    const sessions = [session('A', 1, scene('dragon', 'split')), session('B', 2, scene('baron', 'together'))];
    expect(objectiveTrends(sessions)).toEqual([]);
  });

  it('needs two sessions, and says when they are small', () => {
    const one = session('A', 1, scene('herald', 'split'), scene('herald', 'together'));
    expect(objectiveTrends([one])).toEqual([]);
    const two = session('B', 2, ...Array.from({ length: 5 }, () => scene('herald', 'together')));
    expect(objectiveTrends([one, two])[0]?.fewScenes).toBe(true);
  });

  it('shows a scene without enough answers and leaves it out of the count', () => {
    const a = session('A', 1, scene('baron', 'incomplete'), scene('baron', 'together'));
    const b = session('B', 2, scene('baron', 'split'));
    const empty = session('C', 3, scene('baron', 'incomplete'));
    const [baron] = objectiveTrends([a, b, empty]);
    expect(baron?.rows).toHaveLength(2);
    expect(baron?.rows[0]).toMatchObject({ statuses: ['incomplete', 'together'], together: 1, measured: 1 });
  });

  it('points out practice teammates and scenes the players had already seen', () => {
    const a = session('A', 1, scene('dragon', 'split', 'x'), scene('baron', 'split', 'y', true));
    const b = session('B', 2, scene('dragon', 'together', 'x'), scene('baron', 'together', 'z'));
    const [dragon, baron] = objectiveTrends([b, a]);
    expect(dragon?.rows.map((row) => row.repeated)).toEqual([0, 1]);
    expect(dragon?.rows.map((row) => row.practice)).toEqual([false, false]);
    expect(baron?.rows.map((row) => row.practice)).toEqual([true, false]);
  });
});
