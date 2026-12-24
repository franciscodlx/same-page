import { FICTIONAL } from '@same-page/core';
import { useEffect, useState } from 'react';
import { api, tokens, type CoachView } from '../api';
import { ScreenTitle } from '../components/ui';

/** There are no accounts: this lists the rooms whose coach token is in this browser (ADR 0008). */
async function finishedHere(): Promise<CoachView[]> {
  const views = await Promise.allSettled(
    tokens.coachCodes().map((code) => api.coach(code, tokens.get('coach', code) ?? '')),
  );
  return views
    .flatMap((view) => (view.status === 'fulfilled' ? [view.value] : []))
    .filter((view) => view.phase === 'finished' && view.review.length > 0)
    .sort((a, b) => b.createdAt - a.createdAt);
}

const date = new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'short' });

export function Sessions() {
  const [sessions, setSessions] = useState<readonly CoachView[] | null>(null);
  useEffect(() => {
    void finishedHere().then(setSessions);
  }, []);
  if (!sessions) return <main aria-busy="true" />;

  return (
    <main className="narrow">
      <ScreenTitle>Past sessions</ScreenTitle>
      <p>Only the browser that opened a room can open its session again.</p>
      {sessions.length === 0 ? (
        <p>There are no finished sessions in this browser yet.</p>
      ) : (
        <ul className="sessions" role="list">
          {sessions.map((session) => {
            const talk = session.review.filter((item) => item.alignment.status !== 'together').length;
            return (
              <li key={session.code}>
                <a href={`/coach/${session.code}`}>
                  {date.format(session.createdAt)}, {session.opponent ?? 'any opponent'}
                </a>
                <span className="note">
                  {talk} of {session.review.length} scenes to review{session.fictional && `. ${FICTIONAL}`}
                </span>
              </li>
            );
          })}
        </ul>
      )}
      <a href="/">Go to the start</a>
    </main>
  );
}
