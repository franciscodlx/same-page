import { type Line } from './line';
import { type Role } from './roles';

export const OBJECTIVE_KINDS = ['dragon', 'elder', 'herald', 'baron'] as const;
export type ObjectiveKind = (typeof OBJECTIVE_KINDS)[number];

export interface CallOption {
  readonly id: string;
  readonly label: Line;
}

/** Someone drawn on the frozen map. An enemy out of vision is drawn where it was last seen. */
export interface Actor {
  readonly side: 'ours' | 'theirs';
  readonly role: Role;
  readonly x: number;
  readonly y: number;
  readonly lastSeenSecondsAgo?: number;
}

/** What players may see while they answer. What really happened is deliberately not part of it. */
export interface SceneBrief {
  readonly id: string;
  readonly title: Line;
  readonly gameClock: string;
  readonly situation: readonly Line[];
  readonly question: Line;
  readonly options: readonly CallOption[];
  readonly actors: readonly Actor[];
  /** Invented, or taken from licensed match data. */
  readonly source: 'practice' | 'match';
  /** Every player is drawn, including the ones the team could not see. Match data has no vision. */
  readonly spectator?: boolean;
  /** The team played red side, so the map was mirrored to put its base at the bottom left. */
  readonly mirrored?: boolean;
}
