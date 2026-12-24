import { ROLES, write, type Answer, type Role, type ZoneId } from '@same-page/core';
import { useCallback, useState } from 'react';
import { api, tokens, type PlayerView, type RoomView, type SceneView } from '../api';
import { CodeForm } from '../components/CodeForm';
import { Reveal } from '../components/Reveal';
import { PlacePicker, SceneMap } from '../components/RiftMap';
import { Countdown, errorText, Problem, Reconnecting, ScreenTitle, Token, Waiting } from '../components/ui';
import { useAction, useLiveRoom, useLoaded, useSecondsLeft } from '../hooks';
import { useText } from '../language';

/** /play without a code: the address on the shared screen, for whoever cannot scan. */
export function EnterCode({ go }: { go: (path: string) => void }) {
  return (
    <main className="phone">
      <ScreenTitle>{useText().enterCode}</ScreenTitle>
      <CodeForm go={go} />
    </main>
  );
}

export function Play({ code }: { code: string }) {
  const [token, setToken] = useState(() => tokens.get('player', code));
  if (token === null) {
    return (
      <Join
        code={code}
        onJoined={(fresh) => {
          tokens.set('player', code, fresh);
          setToken(fresh);
        }}
      />
    );
  }
  return (
    <Seat
      code={code}
      token={token}
      onLost={() => {
        tokens.clear('player', code);
        setToken(null);
      }}
    />
  );
}

function Join({ code, onJoined }: { code: string; onJoined: (token: string) => void }) {
  const text = useText();
  const about = useLoaded(api.about);
  const keepDays = about.value?.keepDays;
  const load = useCallback(() => api.look(code), [code]);
  const { view, error, ...live } = useLiveRoom<RoomView>(code, load);
  const reconnecting = live.reconnecting || about.reconnecting;
  const [name, setName] = useState('');
  const [role, setRole] = useState<Role | null>(null);
  const { busy, problem, run } = useAction();
  if (error) return <Gone code={error.code} />;
  // Nobody types a name before reading how long it is kept.
  if (!view || keepDays === undefined) return <Waiting reconnecting={reconnecting} />;
  const free = (r: Role) => view.seats.some((seat) => seat.role === r && seat.name === null);

  return (
    <main className="phone">
      <Reconnecting on={reconnecting} />
      <ScreenTitle>{text.joinRoom(code)}</ScreenTitle>
      <Problem code={problem} />
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (!role) return;
          run(async () => {
            onJoined((await api.join(code, role, name)).playerToken);
          });
        }}
      >
        <label htmlFor="name">{text.nickname}</label>
        <input
          id="name"
          aria-describedby="keeps"
          required
          maxLength={24}
          autoComplete="nickname"
          value={name}
          onChange={(event) => {
            setName(event.target.value);
          }}
        />
        <p id="keeps" className="note">
          {text.keeps(keepDays)}
        </p>
        <fieldset className="choices">
          <legend>{text.yourRole}</legend>
          {ROLES.map((r) => (
            <label key={r} className="choice">
              <input
                type="radio"
                name="role"
                required
                disabled={!free(r)}
                checked={role === r}
                onChange={() => {
                  setRole(r);
                }}
              />
              <Token role={r} />
              {text.roles[r]}
              {!free(r) && <span className="note">{text.taken}</span>}
            </label>
          ))}
        </fieldset>
        <button className="primary wide" disabled={busy}>
          {text.takeSeat}
        </button>
      </form>
    </main>
  );
}

function Gone({ code }: { code: string }) {
  const text = useText();
  return (
    <main className="phone">
      <h1>{text.notAvailable}</h1>
      <p>{errorText(text, code)}</p>
      <a href="/play">{text.otherCode}</a>
    </main>
  );
}

function Seat({ code, token, onLost }: { code: string; token: string; onLost: () => void }) {
  const text = useText();
  const load = useCallback(() => api.player(code, token), [code, token]);
  const { view, error, reconnecting, clockOffset, accept } = useLiveRoom<PlayerView>(code, load);
  if (error) {
    if (error.code === 'not_allowed') {
      return (
        <main className="phone">
          <h1>{text.seatFreed}</h1>
          <p>{text.seatFreedHelp}</p>
          <button className="primary wide" onClick={onLost}>
            {text.chooseSeat}
          </button>
        </main>
      );
    }
    return <Gone code={error.code} />;
  }
  if (!view) return <Waiting reconnecting={reconnecting} />;
  const { scene, role } = view;
  const inScene = scene?.participants.includes(role) ?? false;

  return (
    <main className="phone">
      <Reconnecting on={reconnecting} />
      <p className="me">
        <Token role={role} /> {text.youAre(role)}
      </p>
      {view.phase === 'lobby' && (
        <>
          <ScreenTitle>{text.seated}</ScreenTitle>
          <p>{text.seatedHelp}</p>
        </>
      )}
      {view.phase === 'answering' && scene && !inScene && (
        <>
          <ScreenTitle>{text.late}</ScreenTitle>
          <p>{text.lateHelp}</p>
        </>
      )}
      {view.phase === 'answering' && scene && inScene && (
        <AnswerFlow
          key={scene.number}
          view={view}
          scene={scene}
          clockOffset={clockOffset}
          send={async (answer) => {
            accept(await api.answer(code, token, answer));
          }}
        />
      )}
      {view.phase === 'revealed' && scene && <Reveal key={scene.number} scene={scene} />}
      {view.phase === 'finished' && (
        <>
          <ScreenTitle>{text.over}</ScreenTitle>
          <p>{text.overHelp}</p>
        </>
      )}
    </main>
  );
}

interface FlowProps {
  readonly view: PlayerView;
  readonly scene: SceneView;
  readonly clockOffset: number;
  readonly send: (answer: Answer) => Promise<void>;
}
type Step = 'call' | 'spot' | 'teammate' | 'confidence' | 'done';

function AnswerFlow({ view, scene, clockOffset, send }: FlowProps) {
  const text = useText();
  const [step, setStep] = useState<Step>(view.myAnswer ? 'done' : 'call');
  const [call, setCall] = useState<string | null>(view.myAnswer?.call ?? null);
  const [spot, setSpot] = useState<ZoneId | null>(view.myAnswer?.spot ?? null);
  const [teammateSpot, setTeammateSpot] = useState<ZoneId | null>(view.myAnswer?.teammateSpot ?? null);
  const { busy, problem, run } = useAction();
  const left = useSecondsLeft(scene.deadline, clockOffset);
  const { brief } = scene;
  const teammate = view.teammate;
  const teammateSeat = view.seats.find((seat) => seat.role === teammate);
  const teammateName = teammateSeat && !teammateSeat.practice ? teammateSeat.name : null;

  if (step === 'done') {
    return (
      <>
        <ScreenTitle key="done">{text.sent}</ScreenTitle>
        <p>{text.sentHelp}</p>
        <Countdown deadline={scene.deadline} clockOffset={clockOffset} />
        {left !== 0 && (
          <button
            onClick={() => {
              setStep('call');
            }}
          >
            {text.change}
          </button>
        )}
      </>
    );
  }
  if (left === 0) {
    return (
      <>
        <ScreenTitle key="late">{text.timeUp}</ScreenTitle>
        <p>{view.myAnswer ? text.lastCounts : text.notAnswered}</p>
      </>
    );
  }

  const finish = (confidence: Answer['confidence']) => {
    if (!call || !spot || !teammateSpot) return;
    run(async () => {
      await send({ call, spot, teammateSpot, confidence });
      setStep('done');
    });
  };

  return (
    <>
      <Countdown deadline={scene.deadline} clockOffset={clockOffset} />
      {step === 'call' && (
        <>
          <ScreenTitle key="call">{write(brief.question, text)}</ScreenTitle>
          <ul className="situation">
            {brief.situation.map((line, i) => (
              <li key={i}>{write(line, text)}</li>
            ))}
          </ul>
          <fieldset className="choices">
            <legend className="visually-hidden">{write(brief.question, text)}</legend>
            {brief.options.map((option) => (
              <label key={option.id} className="choice">
                <input
                  type="radio"
                  name="call"
                  checked={call === option.id}
                  onChange={() => {
                    setCall(option.id);
                  }}
                />
                {write(option.label, text)}
              </label>
            ))}
          </fieldset>
          <button
            className="primary wide sticky"
            disabled={!call}
            onClick={() => {
              setStep('spot');
            }}
          >
            {text.next}
          </button>
          <SceneMap brief={brief} />
        </>
      )}
      {step === 'spot' && (
        <PlaceStep
          key="spot"
          title={text.whereYou}
          scene={scene}
          value={spot}
          onChange={setSpot}
          onBack={() => {
            setStep('call');
          }}
          onNext={() => {
            setStep('teammate');
          }}
        />
      )}
      {step === 'teammate' && teammate && (
        <PlaceStep
          key="teammate"
          title={text.whereTeammate(teammateName, teammate)}
          scene={scene}
          value={teammateSpot}
          onChange={setTeammateSpot}
          onBack={() => {
            setStep('spot');
          }}
          onNext={() => {
            setStep('confidence');
          }}
        />
      )}
      {step === 'confidence' && (
        <>
          <ScreenTitle key="confidence">{text.howSure}</ScreenTitle>
          <Problem code={problem} />
          <div className="stack">
            <button
              className="primary wide"
              disabled={busy}
              onClick={() => {
                finish('sure');
              }}
            >
              {text.sure}
            </button>
            <button
              className="wide"
              disabled={busy}
              onClick={() => {
                finish('unsure');
              }}
            >
              {text.unsure}
            </button>
            <button
              className="quiet"
              onClick={() => {
                setStep('teammate');
              }}
            >
              {text.back}
            </button>
          </div>
        </>
      )}
    </>
  );
}

interface PlaceStepProps {
  readonly title: string;
  readonly scene: SceneView;
  readonly value: ZoneId | null;
  readonly onChange: (zone: ZoneId) => void;
  readonly onBack: () => void;
  readonly onNext: () => void;
}

function PlaceStep({ title, scene, value, onChange, onBack, onNext }: PlaceStepProps) {
  const text = useText();
  return (
    <>
      <ScreenTitle>{title}</ScreenTitle>
      <PlacePicker legend={title} brief={scene.brief} value={value} onChange={onChange} />
      <div className="two">
        <button onClick={onBack}>{text.back}</button>
        <button className="primary" disabled={!value} onClick={onNext}>
          {text.next}
        </button>
      </div>
    </>
  );
}
