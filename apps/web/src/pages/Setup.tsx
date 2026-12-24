import {
  en,
  evidenceText,
  FEW_MATCHES,
  hasFewMatches,
  OBJECTIVE_KINDS,
  write,
  type Line,
  type ObjectiveKind,
} from '@same-page/core';
import { useEffect, useRef, useState } from 'react';
import { api, tokens, type LibraryView, type SceneChoice, type SceneFilter } from '../api';
import { TimePerScene, useTimePerScene } from '../components/TimePerScene';
import { Problem, Reconnecting, ScreenTitle, Waiting } from '../components/ui';
import { keepTrying } from '../connection';
import { playedScenes } from '../history';
import { codeOf, useAction } from '../hooks';

const SCENES = 5;
/** The server accepts this many; older refusals may come back. */
const REMEMBERED = 100;

const say = (line: Line) => write(line, en);
const day = new Intl.DateTimeFormat('en', { dateStyle: 'medium' });

/** A review links here with the opponent and objective it was about. */
function filterFromAddress(): SceneFilter {
  const query = new URLSearchParams(location.search);
  return {
    opponentId: query.get('opponent') ?? undefined,
    kind: OBJECTIVE_KINDS.find((kind) => kind === query.get('objective')),
  };
}

/** New scenes first. Played ones only fill what is left, because the players know how they ended. */
async function suggestNew(filter: SceneFilter, played: readonly string[]): Promise<SceneChoice[]> {
  const fresh = await api.suggest({ ...filter, count: SCENES, keep: [], avoid: played.slice(-REMEMBERED) });
  if (fresh.length === SCENES || played.length === 0) return fresh;
  const keep = fresh.map((scene) => scene.id);
  return [...fresh, ...(await api.suggest({ ...filter, count: SCENES - fresh.length, keep, avoid: [] }))];
}

/** The coach prepares alone: these scenes must not be on a screen the players can see (ADR 0002). */
export function Setup({ go }: { go: (path: string, replace?: boolean) => void }) {
  const [filter, setFilter] = useState<SceneFilter>(filterFromAddress);
  const [library, setLibrary] = useState<LibraryView | null>(null);
  const [scenes, setScenes] = useState<readonly SceneChoice[]>([]);
  /** Shown before and turned down, so "Swap" keeps moving forward. */
  const [seen, setSeen] = useState<readonly string[]>([]);
  const [played, setPlayed] = useState<ReadonlyMap<string, number>>(new Map());
  const [message, setMessage] = useState('');
  const listTitle = useRef<HTMLHeadingElement>(null);
  const time = useTimePerScene();
  const { busy, problem, run } = useAction();
  const [loadProblem, setLoadProblem] = useState<string | null>(null);
  const [reconnecting, setReconnecting] = useState(false);

  useEffect(() => {
    const load = async () => {
      const history = await playedScenes();
      const [view, suggested] = await Promise.all([
        api.library(filter.opponentId),
        suggestNew(filter, [...history.keys()]),
      ]);
      return { history, view, suggested };
    };
    return keepTrying(
      async ({ signal }) => {
        const { history, view, suggested } = await load();
        if (signal.aborted) return;
        setReconnecting(false);
        setLoadProblem(null);
        // A link from an old session can name an opponent or objective the library no longer has.
        if (filter.opponentId && !view.opponents.some(({ id }) => id === filter.opponentId)) {
          setFilter({ kind: filter.kind });
          return;
        }
        if (filter.kind && !view.kinds.some(({ kind }) => kind === filter.kind)) {
          setFilter({ opponentId: filter.opponentId });
          return;
        }
        setPlayed(history);
        setLibrary(view);
        setScenes(suggested);
        setSeen([]);
      },
      (error, tryingAgain) => {
        setReconnecting(tryingAgain);
        setLoadProblem(tryingAgain ? null : codeOf(error));
      },
    );
  }, [filter]);

  const ids = scenes.map((scene) => scene.id);
  const another = async (keep: readonly string[], refused: readonly string[]) => {
    const [next] = await api.suggest({ ...filter, count: 1, keep, avoid: refused.slice(-REMEMBERED) });
    return next;
  };
  const swap = (index: number) => {
    run(async () => {
      const old = scenes[index];
      if (!old) return;
      const keep = ids.filter((id) => id !== old.id);
      const refused = [...seen.filter((id) => !ids.includes(id)), old.id];
      // When every other scene was turned down once, start over without the one on screen.
      const next =
        (await another(keep, [...played.keys(), ...refused])) ??
        (await another(keep, refused)) ??
        (await another(keep, [old.id]));
      if (!next) {
        setMessage('There is no other scene to swap in with these filters.');
        return;
      }
      setScenes(scenes.map((scene, i) => (i === index ? next : scene)));
      setSeen(refused);
      setMessage(`Scene ${index + 1} is now ${say(next.title)}, ${next.gameClock}.`);
    });
  };
  const remove = (index: number) => {
    const old = scenes[index];
    if (!old || busy) return;
    setScenes(scenes.filter((scene) => scene !== old));
    setSeen([...seen, old.id]);
    setMessage(`${say(old.title)} removed.`);
    listTitle.current?.focus();
  };
  const add = () => {
    run(async () => {
      const next =
        (await another(ids, [...played.keys(), ...seen])) ??
        (await another(ids, seen)) ??
        (await another(ids, []));
      if (!next) {
        setMessage('There is no other scene to add with these filters.');
        return;
      }
      setScenes([...scenes, next]);
      setMessage(`${say(next.title)}, ${next.gameClock} added.`);
      // The button goes away with the fifth scene.
      listTitle.current?.focus();
    });
  };

  if (!library)
    return loadProblem ? (
      <main>
        <Problem code={loadProblem} />
      </main>
    ) : (
      <Waiting reconnecting={reconnecting} />
    );
  const { fictional } = library;
  const opponent = library.opponents.find(({ id }) => id === filter.opponentId);
  const chosen = library.kinds.find(({ kind }) => kind === filter.kind)?.evidence ?? library.anyKind;

  return (
    <main className="setup">
      <Reconnecting on={reconnecting} />
      <ScreenTitle>Choose the moments</ScreenTitle>
      <p className="warning">
        <strong>Prepare this before your players can see the screen.</strong> Someone who has already seen a
        scene no longer answers it on their own.
      </p>
      <Problem code={problem ?? loadProblem} />
      <form
        onSubmit={(event) => {
          event.preventDefault();
          run(async () => {
            const room = await api.create({ ...filter, secondsPerScene: time.seconds, sceneIds: ids });
            tokens.set('coach', room.code, room.coachToken);
            // Replaces this page: "Back" on the shared screen must not bring the list up.
            go(`/coach/${room.code}`, true);
          });
        }}
      >
        <div className="field">
          <label htmlFor="opponent">Opponent</label>
          <select
            id="opponent"
            value={filter.opponentId ?? ''}
            onChange={(event) => {
              setFilter({ opponentId: event.target.value || undefined });
              setMessage('');
            }}
          >
            <option value="">Any opponent: {evidenceText(library.anyOpponent, fictional)}</option>
            {library.opponents.map(({ id, name, evidence }) => (
              <option key={id} value={id}>
                {name}: {evidenceText(evidence, fictional)}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="objective">Objective</label>
          <select
            id="objective"
            value={filter.kind ?? ''}
            onChange={(event) => {
              setFilter({ ...filter, kind: (event.target.value || undefined) as ObjectiveKind | undefined });
              setMessage('');
            }}
          >
            <option value="">Any objective: {evidenceText(library.anyKind, fictional)}</option>
            {library.kinds.map(({ kind, evidence }) => (
              <option key={kind} value={kind}>
                {en.objectives[kind]}: {evidenceText(evidence, fictional)}
              </option>
            ))}
          </select>
        </div>
        <div className="evidence" role="status">
          <p>
            <strong>{opponent?.name ?? 'Any opponent'}</strong>
            {filter.kind && `, ${en.objectives[filter.kind]}`}: {evidenceText(chosen, fictional)}
          </p>
          {hasFewMatches(chosen) && <p>{FEW_MATCHES}</p>}
        </div>

        <section>
          <h2 ref={listTitle} tabIndex={-1}>
            {scenes.length} of {SCENES} scenes chosen
          </h2>
          <ol className="picks" role="list">
            {scenes.map((scene, index) => (
              // By position: the focus stays on "Swap" while the scene under it changes.
              <li key={index}>
                <div>
                  <h3>{say(scene.title)}</h3>
                  <p className="note">
                    Game clock {scene.gameClock}. {say({ fact: 'gold', lead: scene.gold })}
                  </p>
                  <PlayedNote at={played.get(scene.id)} />
                </div>
                <button
                  type="button"
                  aria-label={`Swap scene ${index + 1}, ${say(scene.title)}`}
                  onClick={() => {
                    swap(index);
                  }}
                >
                  Swap
                </button>
                <button
                  type="button"
                  className="quiet"
                  aria-label={`Remove scene ${index + 1}, ${say(scene.title)}`}
                  onClick={() => {
                    remove(index);
                  }}
                >
                  Remove
                </button>
              </li>
            ))}
          </ol>
          <p role="status" className="note">
            {message}
          </p>
          {scenes.length < SCENES && (
            <button type="button" onClick={add}>
              Add a scene
            </button>
          )}
        </section>
        <div className="field">
          <TimePerScene {...time} />
        </div>
        <button className="primary" disabled={busy || scenes.length === 0}>
          Open the room
        </button>
      </form>
    </main>
  );
}

function PlayedNote({ at }: { at: number | undefined }) {
  if (at === undefined) return null;
  return <p className="played">Played on {day.format(at)}. Your players know how it ended.</p>;
}
