import { type PlayedSession } from '@same-page/core';
import { api, tokens, type CoachView } from './api';
import { passes } from './connection';

/**
 * There are no accounts: these are the sessions whose coach token is in this browser (ADR 0008). Newest first.
 * It fails while the server is away: a list with sessions missing would look like all there is.
 */
export async function finishedHere(): Promise<CoachView[]> {
  const views = await Promise.allSettled(
    tokens.coachCodes().map((code) => api.coach(code, tokens.get('coach', code) ?? '')),
  );
  for (const view of views) if (view.status === 'rejected' && passes(view.reason)) throw view.reason;
  return views
    .flatMap((view) => (view.status === 'fulfilled' ? [view.value] : []))
    .filter((view) => view.phase === 'finished' && view.review.length > 0)
    .sort((a, b) => b.createdAt - a.createdAt);
}

export const playedSession = (view: CoachView): PlayedSession => ({
  code: view.code,
  createdAt: view.createdAt,
  opponent: view.opponent,
  scenes: [...view.review]
    .sort((a, b) => a.number - b.number)
    .map(({ brief, kind, practice, alignment }) => ({
      id: brief.id,
      kind,
      practice,
      status: alignment.status,
    })),
});

/** Scenes this team has seen revealed, with the last time. They know how those ended. Oldest first. */
export async function playedScenes(): Promise<ReadonlyMap<string, number>> {
  const played = new Map<string, number>();
  for (const view of (await finishedHere()).reverse())
    for (const { brief } of view.review) {
      played.delete(brief.id);
      played.set(brief.id, view.createdAt);
    }
  return played;
}
