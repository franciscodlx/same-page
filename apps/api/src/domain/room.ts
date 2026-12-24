import {
  measureAlignment,
  pairUp,
  ROLES,
  ZONE_IDS,
  type Alignment,
  type Answer,
  type Answers,
  type Line,
  type MatchLabel,
  type ObjectiveKind,
  type Pairing,
  type Role,
  type SceneBrief,
  type ZoneId,
} from '@same-page/core';

/** How a practice teammate answers, so one person can try a full room. */
export interface PracticeAnswer {
  readonly call: string;
  readonly spot: ZoneId;
  readonly confidence: Answer['confidence'];
  /** Teammates this player misjudges; every other guess is right. */
  readonly misreads?: Partial<Record<Role, ZoneId>>;
}

export interface Opponent {
  readonly id: string;
  readonly name: string;
}

export interface Scene {
  readonly kind: ObjectiveKind;
  readonly opponent: Opponent;
  readonly brief: SceneBrief;
  /** What the team in the match did. Shown after the reveal, as a fact and not as the right answer. */
  readonly outcome: readonly Line[];
  /** Which match it was. Hidden with the outcome: someone may remember how that match went. */
  readonly match?: MatchLabel;
  readonly practice: Record<Role, PracticeAnswer>;
}

export interface Seat {
  readonly name: string;
  /** null for a practice teammate: nobody can sign in as one. */
  readonly tokenHash: string | null;
}

export interface Round {
  readonly sceneIndex: number;
  /** Frozen when the scene opens: someone who sits down later plays from the next scene. */
  readonly participants: readonly Role[];
  /** Seats a practice teammate answered from. Missing in sessions saved before iteration 4. */
  readonly practice?: readonly Role[];
  readonly pairing: Pairing;
  readonly deadline: number | null;
  readonly answers: Answers;
  readonly revealed: boolean;
}

export interface Room {
  readonly code: string;
  readonly coachTokenHash: string;
  readonly createdAt: number;
  readonly secondsPerScene: number | null;
  readonly scenes: readonly Scene[];
  /** Only when the coach chose one. It may be named before the reveal; anything else about the match may not. */
  readonly opponent: Opponent | null;
  /** The teams are invented, and every screen that counts something must say so. */
  readonly fictional: boolean;
  readonly seats: Partial<Record<Role, Seat>>;
  readonly rounds: readonly Round[];
  readonly finished: boolean;
}

export type Phase = 'lobby' | 'answering' | 'revealed' | 'finished';

export type RoomErrorCode =
  | 'seat_taken'
  | 'need_two_players'
  | 'scene_open'
  | 'no_open_scene'
  | 'no_more_scenes'
  | 'not_in_scene'
  | 'too_late'
  | 'unknown_call'
  | 'unknown_place'
  | 'room_finished';

export class RoomError extends Error {
  constructor(readonly code: RoomErrorCode) {
    super(code);
  }
}

/** Slack for the network: an answer sent on the last second still counts. */
export const GRACE_MS = 1_500;

export const currentRound = (room: Room): Round | undefined => room.rounds.at(-1);

export function phaseOf(room: Room): Phase {
  if (room.finished) return 'finished';
  const round = currentRound(room);
  if (!round) return 'lobby';
  return round.revealed ? 'revealed' : 'answering';
}

export const seatedRoles = (room: Room): Role[] => ROLES.filter((role) => room.seats[role]);

export function sceneOf(room: Room, round: Round): Scene {
  const scene = room.scenes[round.sceneIndex];
  if (!scene) throw new RoomError('no_more_scenes');
  return scene;
}

/** A seat can change hands during a session, so this is asked of the round and not of the room. */
export const hadPractice = (room: Room, round: Round): boolean =>
  round.practice
    ? round.practice.length > 0
    : round.participants.some((role) => room.seats[role]?.tokenHash === null);

export const alignmentOf = (round: Round): Alignment =>
  measureAlignment(round.participants, round.pairing, round.answers);

export function takeSeat(room: Room, role: Role, seat: Seat): Room {
  if (room.finished) throw new RoomError('room_finished');
  if (room.seats[role]) throw new RoomError('seat_taken');
  return { ...room, seats: { ...room.seats, [role]: seat } };
}

/** For a phone that died. The answers already given stay. */
export function freeSeat(room: Room, role: Role): Room {
  return { ...room, seats: { ...room.seats, [role]: undefined } };
}

export function fillWithPractice(room: Room): Room {
  const empty = ROLES.filter((role) => !room.seats[role]);
  return empty.reduce((r, role) => takeSeat(r, role, { name: 'Practice', tokenHash: null }), room);
}

export function openNextScene(room: Room, now: number): Room {
  const phase = phaseOf(room);
  if (phase === 'finished') throw new RoomError('room_finished');
  if (phase === 'answering') throw new RoomError('scene_open');
  const participants = seatedRoles(room);
  if (participants.length < 2) throw new RoomError('need_two_players');
  const sceneIndex = room.rounds.length;
  const scene = room.scenes[sceneIndex];
  if (!scene) throw new RoomError('no_more_scenes');

  const pairing = pairUp(participants, sceneIndex);
  const practice = participants.filter((role) => room.seats[role]?.tokenHash === null);
  const answers = Object.fromEntries(
    practice.map((role) => [role, practiceAnswer(scene, role, pairing[role])]),
  );
  const deadline = room.secondsPerScene === null ? null : now + room.secondsPerScene * 1000;
  const round: Round = {
    sceneIndex,
    participants,
    practice,
    pairing,
    deadline,
    answers,
    revealed: false,
  };
  return { ...room, rounds: [...room.rounds, round] };
}

function practiceAnswer(scene: Scene, role: Role, teammate: Role | undefined): Answer {
  const { call, spot, confidence, misreads } = scene.practice[role];
  const teammateSpot = teammate ? (misreads?.[teammate] ?? scene.practice[teammate].spot) : spot;
  return { call, spot, confidence, teammateSpot };
}

export function submitAnswer(room: Room, role: Role, answer: Answer, now: number): Room {
  const round = currentRound(room);
  if (!round || phaseOf(room) !== 'answering') throw new RoomError('no_open_scene');
  if (!round.participants.includes(role)) throw new RoomError('not_in_scene');
  if (round.deadline !== null && now > round.deadline + GRACE_MS) throw new RoomError('too_late');
  if (!sceneOf(room, round).brief.options.some((option) => option.id === answer.call))
    throw new RoomError('unknown_call');
  if (!ZONE_IDS.includes(answer.spot) || !ZONE_IDS.includes(answer.teammateSpot))
    throw new RoomError('unknown_place');
  return replaceRound(room, { ...round, answers: { ...round.answers, [role]: answer } });
}

export function reveal(room: Room): Room {
  const round = currentRound(room);
  if (!round || phaseOf(room) !== 'answering') throw new RoomError('no_open_scene');
  return replaceRound(room, { ...round, revealed: true });
}

/** An open scene that nobody revealed is dropped: it was never discussed. */
export function finish(room: Room): Room {
  return { ...room, rounds: room.rounds.filter((round) => round.revealed), finished: true };
}

const replaceRound = (room: Room, round: Round): Room => ({
  ...room,
  rounds: [...room.rounds.slice(0, -1), round],
});
