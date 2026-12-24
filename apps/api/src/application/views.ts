import {
  reviewOrder,
  ROLES,
  type Alignment,
  type Answer,
  type Answers,
  type Line,
  type MatchLabel,
  type ObjectiveKind,
  type Role,
  type SceneBrief,
} from '@same-page/core';
import {
  alignmentOf,
  currentRound,
  hadPractice,
  phaseOf,
  sceneOf,
  type Phase,
  type Room,
  type Round,
} from '../domain/room';

export interface SeatView {
  readonly role: Role;
  readonly name: string | null;
  readonly practice: boolean;
}

export interface RevealView {
  readonly answers: Answers;
  readonly alignment: Alignment;
  readonly outcome: readonly Line[];
  readonly match: MatchLabel | null;
}

export interface SceneView {
  readonly number: number;
  readonly brief: SceneBrief;
  readonly deadline: number | null;
  readonly participants: readonly Role[];
  /** Who has answered. What they answered is only in `reveal`. */
  readonly answeredRoles: readonly Role[];
  readonly reveal: RevealView | null;
}

export interface ReviewItem {
  readonly number: number;
  readonly kind: ObjectiveKind;
  readonly brief: SceneBrief;
  /** At least one of the answers was a practice teammate's. */
  readonly practice: boolean;
  readonly alignment: Alignment;
}

export interface RoomView {
  readonly code: string;
  readonly phase: Phase;
  /** How many, and nothing about the ones that have not been opened (ADR 0002). */
  readonly totalScenes: number;
  /** Only when the coach prepared for one. */
  readonly opponent: string | null;
  readonly fictional: boolean;
  readonly serverNow: number;
  readonly seats: readonly SeatView[];
  readonly scene: SceneView | null;
}

export interface CoachView extends RoomView {
  readonly createdAt: number;
  /** To prepare another session against the same opponent. */
  readonly opponentId: string | null;
  /** Revealed scenes, what to review first on top. */
  readonly review: readonly ReviewItem[];
}

export interface PlayerView extends RoomView {
  readonly role: Role;
  readonly teammate: Role | null;
  readonly myAnswer: Answer | null;
}

export function roomView(room: Room, now: number): RoomView {
  const round = currentRound(room);
  return {
    code: room.code,
    phase: phaseOf(room),
    totalScenes: room.scenes.length,
    opponent: room.opponent?.name ?? null,
    fictional: room.fictional,
    serverNow: now,
    seats: ROLES.map((role) => {
      const seat = room.seats[role];
      return { role, name: seat?.name ?? null, practice: seat?.tokenHash === null };
    }),
    scene: round && !room.finished ? sceneView(room, round) : null,
  };
}

function sceneView(room: Room, round: Round): SceneView {
  const scene = sceneOf(room, round);
  return {
    number: round.sceneIndex + 1,
    brief: scene.brief,
    deadline: round.deadline,
    participants: round.participants,
    answeredRoles: round.participants.filter((role) => round.answers[role]),
    reveal: round.revealed
      ? {
          answers: round.answers,
          alignment: alignmentOf(round),
          outcome: scene.outcome,
          match: scene.match ?? null,
        }
      : null,
  };
}

export function coachView(room: Room, now: number): CoachView {
  const review = room.rounds
    .filter((round) => round.revealed)
    .map((round) => {
      const { brief, kind } = sceneOf(room, round);
      return {
        number: round.sceneIndex + 1,
        kind,
        brief,
        practice: hadPractice(room, round),
        alignment: alignmentOf(round),
      };
    });
  return {
    ...roomView(room, now),
    createdAt: room.createdAt,
    opponentId: room.opponent?.id ?? null,
    review: reviewOrder(review),
  };
}

export function playerView(room: Room, role: Role, now: number): PlayerView {
  const round = room.finished ? undefined : currentRound(room);
  return {
    ...roomView(room, now),
    role,
    teammate: round?.pairing[role] ?? null,
    myAnswer: round?.answers[role] ?? null,
  };
}
