import { describe, expect, it } from 'vitest';
import {
  measureAlignment,
  pairUp,
  reviewOrder,
  ROLES,
  type Alignment,
  type Answer,
  type Answers,
  type ZoneId,
} from '../src/index';

const pairing = pairUp(ROLES, 0);

/** Everyone goes to dragon pit and expects it of others, unless told otherwise. */
const answer = (over: Partial<Answer> = {}): Answer => ({
  call: 'contest',
  spot: 'dragon_pit',
  teammateSpot: 'dragon_pit',
  confidence: 'unsure',
  ...over,
});
const everyone = (over: Answers = {}): Answers => ({
  top: answer(),
  jungle: answer(),
  mid: answer(),
  bot: answer(),
  support: answer(),
  ...over,
});
const measure = (answers: Answers) => measureAlignment(ROLES, pairing, answers);
const lost: ZoneId = 'top_lane';

describe('pairUp', () => {
  it.each([0, 1, 2, 3, 4, 9])('gives everyone one teammate and never themselves (scene %i)', (index) => {
    const pairs = pairUp(ROLES, index);
    expect(new Set(Object.values(pairs)).size).toBe(5);
    for (const role of ROLES) expect(pairs[role]).not.toBe(role);
  });

  it('covers every teammate over four scenes', () => {
    const guessed = new Set([0, 1, 2, 3].map((index) => pairUp(ROLES, index).mid));
    expect(guessed.size).toBe(4);
  });

  it('works for two players and has nothing to pair for one', () => {
    expect(pairUp(['mid', 'bot'], 3)).toEqual({ mid: 'bot', bot: 'mid' });
    expect(pairUp(['mid'], 0)).toEqual({});
  });
});

describe('measureAlignment', () => {
  it('is together when calls and reads match', () => {
    expect(measure(everyone())).toMatchObject({ status: 'together', answered: 5, missedReads: 0 });
  });

  it('is close with one dissenting call', () => {
    expect(measure(everyone({ top: answer({ call: 'trade' }) })).status).toBe('close');
  });

  it('is split at three against two, largest group first', () => {
    const result = measure(everyone({ top: answer({ call: 'trade' }), mid: answer({ call: 'trade' }) }));
    expect(result.status).toBe('split');
    expect(result.calls).toEqual([
      { call: 'contest', roles: ['jungle', 'bot', 'support'] },
      { call: 'trade', roles: ['top', 'mid'] },
    ]);
  });

  it('is split when all say the same but three misread a teammate', () => {
    const result = measure(
      everyone({
        top: answer({ teammateSpot: lost }),
        jungle: answer({ teammateSpot: lost }),
        mid: answer({ teammateSpot: lost }),
      }),
    );
    expect(result).toMatchObject({ status: 'split', missedReads: 3 });
    expect(result.calls).toHaveLength(1);
  });

  it('counts a neighbouring place as a good read', () => {
    const result = measure(everyone({ top: answer({ teammateSpot: 'bot_river' }) }));
    expect(result.reads[0]).toMatchObject({ reader: 'top', teammate: 'jungle', proximity: 'next' });
    expect(result.missedReads).toBe(0);
  });

  it('never counts silence as agreement', () => {
    expect(measure(everyone({ top: undefined })).status).toBe('close');
    expect(measure(everyone({ top: undefined, mid: undefined })).status).toBe('incomplete');
    expect(measure({})).toMatchObject({ status: 'incomplete', answered: 0, calls: [] });
  });

  it('skips the read of a teammate who did not answer', () => {
    expect(measure(everyone({ jungle: undefined })).reads.map((r) => r.reader)).toEqual([
      'mid',
      'bot',
      'support',
    ]);
  });

  it('flags a conflict only between players who are sure', () => {
    const top = (confidence: 'sure' | 'unsure') => answer({ call: 'trade', confidence });
    const mid = answer({ confidence: 'sure' });
    expect(measure(everyone({ top: top('sure'), mid })).confidentConflict).toBe(true);
    expect(measure(everyone({ top: top('unsure'), mid })).confidentConflict).toBe(false);
  });

  it('calls one against one a split', () => {
    const duo = measureAlignment(['mid', 'bot'], pairUp(['mid', 'bot'], 0), {
      mid: answer(),
      bot: answer({ call: 'trade' }),
    });
    expect(duo.status).toBe('split');
  });
});

describe('reviewOrder', () => {
  const scene = (id: string, over: Partial<Alignment>) => ({
    id,
    alignment: { ...measure(everyone()), ...over },
  });

  it('puts splits first and confident splits before hesitant ones', () => {
    const ordered = reviewOrder([
      scene('fine', {}),
      scene('silent', { status: 'incomplete' }),
      scene('close', { status: 'close' }),
      scene('split', { status: 'split' }),
      scene('split-more-misses', { status: 'split', missedReads: 4 }),
      scene('split-sure', { status: 'split', confidentConflict: true }),
    ]);
    expect(ordered.map((s) => s.id)).toEqual([
      'split-sure',
      'split-more-misses',
      'split',
      'close',
      'silent',
      'fine',
    ]);
  });
});
