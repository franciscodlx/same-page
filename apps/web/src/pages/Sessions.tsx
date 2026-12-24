import { FICTIONAL } from '@same-page/core';
import { useEffect, useState } from 'react';
import { type CoachView } from '../api';
import { Trend } from '../components/Trend';
import { ScreenTitle } from '../components/ui';
import { finishedHere, playedSession } from '../history';

const date = new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'short' });

export function Sessions() {
  const [sessions, setSessions] = useState<readonly CoachView[] | null>(null);
  useEffect(() => {
    void finishedHere().then(setSessions);
  }, []);
  if (!sessions) return <main aria-busy="true" />;

  return (
    <main className="history">
      <ScreenTitle>Past sessions</ScreenTitle>
      <p>Only the browser that opened a room can open its session again.</p>
      {sessions.length === 0 ? (
        <p>There are no finished sessions in this browser yet.</p>
      ) : (
        <>
          {sessions.some((session) => session.fictional) && <p className="note">{FICTIONAL}</p>}
          <Trend sessions={sessions.map(playedSession)} />
          <section>
            <h2>Every session</h2>
            <SessionList sessions={sessions} />
          </section>
        </>
      )}
      <a href="/">Go to the start</a>
    </main>
  );
}

function SessionList({ sessions }: { sessions: readonly CoachView[] }) {
  return (
    <ul className="sessions" role="list">
      {sessions.map((session) => {
        const talk = session.review.filter((item) => item.alignment.status !== 'together').length;
        return (
          <li key={session.code}>
            <a href={`/coach/${session.code}`}>
              {date.format(session.createdAt)}, {session.opponent ?? 'any opponent'}
            </a>
            <span className="note">
              {talk} of {session.review.length} scenes to review
            </span>
          </li>
        );
      })}
    </ul>
  );
}
