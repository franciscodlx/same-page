import { en, FICTIONAL, headline, write, type Line, type SceneBrief } from '@same-page/core';
import QRCode from 'qrcode';
import { useCallback, useEffect, useState } from 'react';
import { api, tokens, type CoachView, type SceneView } from '../api';
import { Reveal, StatusBadge } from '../components/Reveal';
import { SceneMap } from '../components/RiftMap';
import { Countdown, errorText, Problem, Reconnecting, ScreenTitle, Token, Waiting } from '../components/ui';
import { useAction, useLiveRoom } from '../hooks';

const say = (line: Line) => write(line, en);
const SOURCES: Record<SceneBrief['source'], string> = {
  practice: 'Practice scene, fictional teams',
  match: 'Real match, data by GRID. You see which one after the reveal.',
};

type Command = 'practice' | 'next' | 'reveal' | 'finish';
interface Controls {
  readonly busy: boolean;
  readonly send: (command: Command) => void;
}

export function Coach({ code, go }: { code: string; go: (path: string, replace?: boolean) => void }) {
  const token = tokens.get('coach', code) ?? '';
  const load = useCallback(() => api.coach(code, token), [code, token]);
  const { view, error, reconnecting, clockOffset, accept } = useLiveRoom<CoachView>(code, load);
  const { busy, problem, run } = useAction();
  const controls: Controls = {
    busy,
    send: (command) => {
      run(async () => {
        accept(await api.command(code, token, command));
      });
    },
  };

  if (error) {
    return (
      <main className="narrow">
        <h1>This room is not available</h1>
        <p>{errorText(en, error.code)}</p>
        <a href="/">Open a new room</a>
      </main>
    );
  }
  if (!view) return <Waiting reconnecting={reconnecting} />;
  const { scene } = view;
  return (
    <main className="coach">
      <Reconnecting on={reconnecting} />
      <Problem code={problem} />
      {view.phase === 'lobby' && (
        <Lobby
          view={view}
          controls={controls}
          onFree={(role) => {
            run(async () => {
              accept(await api.freeSeat(code, token, role));
            });
          }}
        />
      )}
      {view.phase === 'answering' && scene && (
        <Answering
          key={scene.number}
          view={view}
          scene={scene}
          clockOffset={clockOffset}
          controls={controls}
        />
      )}
      {view.phase === 'revealed' && scene && (
        <div key={scene.number}>
          <Reveal scene={scene} />
          <div className="actions">
            {scene.number < view.totalScenes && (
              <button
                className="primary"
                disabled={busy}
                onClick={() => {
                  controls.send('next');
                }}
              >
                Next scene
              </button>
            )}
            <button
              className={scene.number < view.totalScenes ? '' : 'primary'}
              disabled={busy}
              onClick={() => {
                controls.send('finish');
              }}
            >
              End and see what to review
            </button>
          </div>
        </div>
      )}
      {view.phase === 'finished' && (
        <>
          <Review view={view} />
          <DeleteSession
            busy={busy}
            onDelete={() => {
              run(async () => {
                await api.forget(code, token);
                tokens.clear('coach', code);
                go('/sessions', true);
              });
            }}
          />
        </>
      )}
    </main>
  );
}

function Lobby({
  view,
  controls: { busy, send },
  onFree,
}: {
  view: CoachView;
  controls: Controls;
  onFree: (role: CoachView['seats'][number]['role']) => void;
}) {
  const link = `${location.origin}/play/${view.code}`;
  const [qr, setQr] = useState<string | null>(null);
  useEffect(() => {
    void QRCode.toDataURL(link, { margin: 1, width: 440, color: { dark: '#10231f', light: '#ffffff' } }).then(
      setQr,
    );
  }, [link]);
  const seated = view.seats.filter((seat) => seat.name !== null).length;

  return (
    <div className="lobby">
      <div>
        <ScreenTitle>
          Room <span className="code">{view.code}</span>
        </ScreenTitle>
        {view.opponent && (
          <p>
            Preparing for <strong>{view.opponent}</strong>
            {view.fictional && `. ${FICTIONAL}`}
          </p>
        )}
        <p>
          Players scan the code or go to <strong>{location.host}/play</strong> and type it.
        </p>
        {qr && <img src={qr} alt={`QR code that opens ${link}`} width="220" height="220" className="qr" />}
      </div>
      <div>
        <h2>{seated} of 5 seated</h2>
        <ul className="seats">
          {view.seats.map((seat) => (
            <li key={seat.role} data-empty={seat.name === null}>
              <Token role={seat.role} />
              <span>
                <strong>{en.roles[seat.role]}</strong>
                <span className="note">{seat.name ?? 'Waiting'}</span>
              </span>
              {seat.name !== null && (
                <button
                  className="quiet"
                  aria-label={`Free the ${en.roles[seat.role]} seat`}
                  disabled={busy}
                  onClick={() => {
                    onFree(seat.role);
                  }}
                >
                  Free seat
                </button>
              )}
            </li>
          ))}
        </ul>
        <div className="actions">
          <button
            className="primary"
            disabled={busy || seated < 2}
            onClick={() => {
              send('next');
            }}
          >
            Start the first scene
          </button>
          {seated < 5 && (
            <button
              disabled={busy}
              onClick={() => {
                send('practice');
              }}
            >
              Fill empty seats with practice teammates
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function Answering({
  view,
  scene,
  clockOffset,
  controls: { busy, send },
}: {
  view: CoachView;
  scene: SceneView;
  clockOffset: number;
  controls: Controls;
}) {
  const all = scene.answeredRoles.length === scene.participants.length;
  return (
    <div className="answering">
      <SceneMap brief={scene.brief} />
      <div>
        <p className="note">
          Scene {scene.number} of {view.totalScenes}, game clock {scene.brief.gameClock}
        </p>
        <ScreenTitle>{say(scene.brief.title)}</ScreenTitle>
        <ul className="situation">
          {scene.brief.situation.map((line, i) => (
            <li key={i}>{say(line)}</li>
          ))}
        </ul>
        <p className="question">{say(scene.brief.question)}</p>
        <Countdown deadline={scene.deadline} clockOffset={clockOffset} />
        <p role="status">
          {all
            ? 'Everyone has answered.'
            : `${scene.answeredRoles.length} of ${scene.participants.length} have answered.`}
        </p>
        <ul className="answered">
          {scene.participants.map((role) => {
            const done = scene.answeredRoles.includes(role);
            return (
              <li key={role} data-done={done}>
                <Token role={role} />
                {en.roles[role]}
                <span className="note">{done ? 'Answered' : 'Thinking'}</span>
              </li>
            );
          })}
        </ul>
        <div className="actions">
          <button
            className="primary"
            disabled={busy}
            onClick={() => {
              send('reveal');
            }}
          >
            {all ? 'Reveal the answers' : 'Reveal without waiting'}
          </button>
        </div>
        <p className="note">{SOURCES[scene.brief.source]}</p>
      </div>
    </div>
  );
}

function Review({ view }: { view: CoachView }) {
  const talk = view.review.filter((item) => item.alignment.status !== 'together').length;
  return (
    <div className="review">
      <ScreenTitle>
        {view.review.length === 0
          ? 'No scene was revealed'
          : talk === 0
            ? 'Same page on every scene'
            : `Review ${talk} of ${view.review.length} scenes, in this order`}
      </ScreenTitle>
      <p className="note">
        {new Intl.DateTimeFormat('en', { dateStyle: 'medium' }).format(view.createdAt)},{' '}
        {view.opponent ? `preparing for ${view.opponent}` : 'any opponent'}.
        {view.fictional && ` ${FICTIONAL}`}
      </p>
      <ol>
        {view.review.map((item) => (
          <li key={item.brief.id}>
            <StatusBadge status={item.alignment.status} />
            <div>
              <h2>{say(item.brief.title)}</h2>
              <p>{headline(item.alignment, item.brief.options, en)}</p>
              <p className="note">
                Scene {item.number}, game clock {item.brief.gameClock}. {item.alignment.missedReads} of{' '}
                {item.alignment.reads.length} placed a teammate wrong.
                {item.alignment.confidentConflict && ' Players were sure of different calls.'}
              </p>
            </div>
          </li>
        ))}
      </ol>
      <FollowUp view={view} />
      <p className="links">
        <a href="/">Open a new room</a>
        <a href="/sessions">Past sessions</a>
      </p>
    </div>
  );
}

/** From "we split here" to the next practice: new scenes of the objective at the top of the review. */
function FollowUp({ view }: { view: CoachView }) {
  const first = view.review.find((item) => item.alignment.status !== 'together');
  if (!first) return null;
  const query = new URLSearchParams({ objective: first.kind });
  if (view.opponentId) query.set('opponent', view.opponentId);
  return (
    <div className="follow-up">
      <a className="button" href={`/setup?${query}`}>
        Prepare more {en.objectives[first.kind]} scenes
      </a>
      <p className="note">
        After you have talked about it, play new scenes of the same objective. Past sessions puts both side by
        side.
      </p>
    </div>
  );
}

function DeleteSession({ busy, onDelete }: { busy: boolean; onDelete: () => void }) {
  return (
    <details className="delete">
      <summary>Delete this session</summary>
      <p>Nicknames, answers and this review are erased for everyone. It cannot be undone.</p>
      <button disabled={busy} onClick={onDelete}>
        Delete for good
      </button>
    </details>
  );
}
