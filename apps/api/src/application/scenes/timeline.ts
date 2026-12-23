/** One finished game, free of any feed format. Every time is the game clock, in seconds. */
export type Side = 'blue' | 'red';
export type ObjectiveKind = 'dragon' | 'elder' | 'herald' | 'baron';

export interface Point {
  readonly x: number;
  readonly y: number;
}

export interface TimelinePlayer {
  readonly id: string;
  /** Jungle camps killed in the whole game. */
  readonly camps: number;
  /** Owned the item only supports buy. */
  readonly supportItem: boolean;
}

export interface TimelineTeam {
  readonly id: string;
  readonly name: string;
  readonly side: Side;
  readonly players: readonly TimelinePlayer[];
}

export interface Frame {
  readonly t: number;
  readonly positions: ReadonlyMap<string, Point>;
  /** Total gold earned, by team. */
  readonly gold: ReadonlyMap<string, number>;
}

/** One life of an objective: when it is due on the map, and who took it. */
export interface Objective {
  readonly kind: ObjectiveKind;
  readonly due: number;
  readonly taken: { readonly t: number; readonly teamId: string } | null;
}

export interface GameTimeline {
  readonly seriesId: string;
  readonly gameNumber: number;
  readonly bounds: { readonly min: Point; readonly max: Point };
  readonly teams: readonly TimelineTeam[];
  readonly frames: readonly Frame[];
  readonly objectives: readonly Objective[];
  readonly deaths: readonly { readonly t: number; readonly playerId: string }[];
  readonly respawns: readonly { readonly t: number; readonly playerId: string }[];
  /** Towers that fell, by the side that lost them. */
  readonly towers: readonly { readonly t: number; readonly lostBy: Side }[];
}
