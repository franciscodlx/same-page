import { type Role } from './roles';
import { proximity, type Proximity, type ZoneId } from './zones';

export type Confidence = 'sure' | 'unsure';

export interface Answer {
  readonly call: string;
  readonly spot: ZoneId;
  /** Where this player expects their assigned teammate to go. */
  readonly teammateSpot: ZoneId;
  readonly confidence: Confidence;
}

export type Answers = Partial<Record<Role, Answer>>;
/** Who guesses whom. Every participant is guessed exactly once. */
export type Pairing = Partial<Record<Role, Role>>;

export interface CallGroup {
  readonly call: string;
  readonly roles: readonly Role[];
}

export interface Read {
  readonly reader: Role;
  readonly teammate: Role;
  readonly expected: ZoneId;
  readonly actual: ZoneId;
  readonly proximity: Proximity;
}

/** together: nothing to discuss. close: one loose end. split: talk about it. incomplete: too few answers. */
export type AlignmentStatus = 'together' | 'close' | 'split' | 'incomplete';

export interface Alignment {
  readonly status: AlignmentStatus;
  readonly participants: number;
  readonly answered: number;
  readonly calls: readonly CallGroup[];
  readonly reads: readonly Read[];
  readonly missedReads: number;
  /** Two or more players were sure, and sure of different things. */
  readonly confidentConflict: boolean;
}

/** Pair the players in a ring whose step changes every scene, so everyone guesses everyone over time. */
export function pairUp(participants: readonly Role[], sceneIndex: number): Pairing {
  const n = participants.length;
  if (n < 2) return {};
  const step = 1 + (sceneIndex % (n - 1));
  return Object.fromEntries(participants.map((role, i) => [role, participants[(i + step) % n]]));
}

export function measureAlignment(
  participants: readonly Role[],
  pairing: Pairing,
  answers: Answers,
): Alignment {
  const given = participants.flatMap((role) => {
    const answer = answers[role];
    return answer ? [{ role, answer }] : [];
  });

  const calls = groupCalls(given);
  const reads = given.flatMap(({ role, answer }): Read[] => {
    const teammate = pairing[role];
    const actual = teammate && answers[teammate]?.spot;
    if (!teammate || !actual) return [];
    const expected = answer.teammateSpot;
    return [{ reader: role, teammate, expected, actual, proximity: proximity(expected, actual) }];
  });
  const missedReads = reads.filter((read) => read.proximity === 'far').length;
  const sureCalls = new Set(given.filter((g) => g.answer.confidence === 'sure').map((g) => g.answer.call));

  return {
    status: statusOf(participants.length, given.length, calls[0]?.roles.length ?? 0, missedReads),
    participants: participants.length,
    answered: given.length,
    calls,
    reads,
    missedReads,
    confidentConflict: sureCalls.size > 1,
  };
}

function groupCalls(given: readonly { role: Role; answer: Answer }[]): CallGroup[] {
  const groups = new Map<string, Role[]>();
  for (const { role, answer } of given) groups.set(answer.call, [...(groups.get(answer.call) ?? []), role]);
  return [...groups]
    .map(([call, roles]) => ({ call, roles }))
    .sort((a, b) => b.roles.length - a.roles.length);
}

/** Plain counts, no weights: a coach can recompute any status by hand (ADR 0003). */
function statusOf(
  participants: number,
  answered: number,
  largest: number,
  missedReads: number,
): AlignmentStatus {
  if (answered < 2 || participants - answered > 1) return 'incomplete';
  const dissent = answered - largest;
  if (dissent >= 2 || largest <= answered / 2 || missedReads >= 3) return 'split';
  if (dissent === 0 && missedReads <= 1 && answered === participants) return 'together';
  return 'close';
}

const STATUS_ORDER: Record<AlignmentStatus, number> = { split: 0, close: 1, incomplete: 2, together: 3 };

/** What to review first: splits, then confident conflicts, then wider dissent, then missed reads. */
export function reviewOrder<T extends { readonly alignment: Alignment }>(scenes: readonly T[]): T[] {
  const dissent = (a: Alignment) => a.answered - (a.calls[0]?.roles.length ?? 0);
  return [...scenes].sort(
    ({ alignment: a }, { alignment: b }) =>
      STATUS_ORDER[a.status] - STATUS_ORDER[b.status] ||
      Number(b.confidentConflict) - Number(a.confidentConflict) ||
      dissent(b) - dissent(a) ||
      b.missedReads - a.missedReads,
  );
}
