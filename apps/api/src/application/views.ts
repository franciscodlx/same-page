import {
  reviewOrder,
  ROLES,
  type Alignment,
  type Answer,
  type Answers,
  type Role,
  type SceneBrief,
} from '@same-page/core';
import {
  alignmentOf,
  currentRound,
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
  readonly outcome: string;
  readonly match: string | null;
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
  readonly brief: SceneBrief;
  readonly alignment: Alignment;
}

export interface RoomView {
  readonly code: string;
  readonly phase: Phase;
  readonly totalScenes: number;
  readonly serverNow: number;
  readonly seats: readonly SeatView[];
  readonly scene: SceneView | null;
}

export interface CoachView extends RoomView {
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
    .map((round) => ({
      number: round.sceneIndex + 1,
      brief: sceneOf(room, round).brief,
      alignment: alignmentOf(round),
    }));
  return { ...roomView(room, now), review: reviewOrder(review) };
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
