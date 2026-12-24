import { type AlignmentStatus } from './alignment';
import { OBJECTIVE_KINDS, type ObjectiveKind } from './scene';

export interface PlayedScene {
  readonly id: string;
  readonly kind: ObjectiveKind;
  readonly status: AlignmentStatus;
  /** At least one answer came from a practice teammate, so it says nothing about the team. */
  readonly practice: boolean;
}

export interface PlayedSession {
  readonly code: string;
  readonly createdAt: number;
  readonly opponent: string | null;
  /** In the order they were played. */
  readonly scenes: readonly PlayedScene[];
}

/** What one session says about one objective. */
export interface TrendRow {
  readonly code: string;
  readonly createdAt: number;
  readonly opponent: string | null;
  readonly statuses: readonly AlignmentStatus[];
  readonly together: number;
  /** Scenes with enough answers to say anything. */
  readonly measured: number;
  readonly practice: boolean;
  /** Scenes from an earlier session: the players already knew how they ended. */
  readonly repeated: number;
}

export interface ObjectiveTrend {
  readonly kind: ObjectiveKind;
  /** Oldest first, two or more. */
  readonly rows: readonly TrendRow[];
  /** The first or the latest session has too few scenes to lean on. */
  readonly fewScenes: boolean;
}

/** Below this many scenes on either side, one player's different answer changes the picture. */
export const FEW_SCENES = 3;
export const FEW_SCENES_TEXT = 'Few scenes: treat this as a hint, not as a trend.';

/** Sessions side by side, one objective at a time. Counts only, and no verdict (ADR 0009). */
export function objectiveTrends(sessions: readonly PlayedSession[]): ObjectiveTrend[] {
  const ordered = [...sessions].sort((a, b) => a.createdAt - b.createdAt);
  const seen = new Set<string>();
  const rows = new Map<ObjectiveKind, TrendRow[]>(OBJECTIVE_KINDS.map((kind) => [kind, []]));
  for (const session of ordered) {
    for (const [kind, list] of rows) {
      const row = rowOf(session, kind, seen);
      if (row.measured > 0) list.push(row);
    }
    for (const { id } of session.scenes) seen.add(id);
  }
  return [...rows].flatMap(([kind, list]) => {
    const [first] = list;
    const latest = list.at(-1);
    if (!first || !latest || first === latest) return [];
    return [{ kind, rows: list, fewScenes: Math.min(first.measured, latest.measured) < FEW_SCENES }];
  });
}

function rowOf(session: PlayedSession, kind: ObjectiveKind, seen: ReadonlySet<string>): TrendRow {
  const scenes = session.scenes.filter((scene) => scene.kind === kind);
  return {
    code: session.code,
    createdAt: session.createdAt,
    opponent: session.opponent,
    statuses: scenes.map((scene) => scene.status),
    together: scenes.filter((scene) => scene.status === 'together').length,
    measured: scenes.filter((scene) => scene.status !== 'incomplete').length,
    practice: scenes.some((scene) => scene.practice),
    repeated: scenes.filter((scene) => seen.has(scene.id)).length,
  };
}

/** The two ends in one sentence. The coach decides what the difference means. */
export function trendText({ rows }: ObjectiveTrend): string {
  const count = (row: TrendRow | undefined) => `${row?.together ?? 0} of ${row?.measured ?? 0}`;
  return `Same page on ${count(rows[0])} in the first session, ${count(rows.at(-1))} in the latest.`;
}
