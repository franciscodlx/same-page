import { ROLE_NAMES, ROLES, type Answer, type Role, type ZoneId } from '@same-page/core';
import { useCallback, useState } from 'react';
import { ApiError, api, tokens, type PlayerView, type RoomView, type SceneView } from '../api';
import { Reveal } from '../components/Reveal';
import { PlacePicker, SceneMap } from '../components/RiftMap';
import { Countdown, Problem, ScreenTitle, Token } from '../components/ui';
import { useAction, useLiveRoom, useSecondsLeft } from '../hooks';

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
  const load = useCallback(() => api.look(code), [code]);
  const { view, error } = useLiveRoom<RoomView>(code, load);
  const [name, setName] = useState('');
  const [role, setRole] = useState<Role | null>(null);
  const { busy, problem, run } = useAction();
  if (error) return <Gone message={error.message} />;
  if (!view) return <main aria-busy="true" />;
  const free = (r: Role) => view.seats.some((seat) => seat.role === r && seat.name === null);

  return (
    <main className="phone">
      <ScreenTitle>Join room {code}</ScreenTitle>
      <Problem message={problem} />
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (!role) return;
          run(async () => {
            onJoined((await api.join(code, role, name)).playerToken);
          });
        }}
      >
        <label htmlFor="name">Your name or nickname</label>
        <input
          id="name"
          required
          maxLength={24}
          autoComplete="nickname"
          value={name}
          onChange={(event) => {
            setName(event.target.value);
          }}
        />
        <fieldset className="choices">
          <legend>Your role</legend>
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
              {ROLE_NAMES[r]}
              {!free(r) && <span className="note">Taken</span>}
            </label>
          ))}
        </fieldset>
        <button className="primary wide" disabled={busy}>
          Take my seat
        </button>
      </form>
    </main>
  );
}

function Gone({ message }: { message: string }) {
  return (
    <main className="phone">
      <h1>This room is not available</h1>
      <p>{message}</p>
      <a href="/">Go to the start</a>
    </main>
  );
}

function Seat({ code, token, onLost }: { code: string; token: string; onLost: () => void }) {
  const load = useCallback(() => api.player(code, token), [code, token]);
  const { view, error, clockOffset, accept } = useLiveRoom<PlayerView>(code, load);
  if (error) {
    if (error instanceof ApiError && error.code === 'not_allowed') {
      return (
        <main className="phone">
          <h1>Your seat was freed</h1>
          <p>Your coach opened this seat again. Take it back or pick another role.</p>
          <button className="primary wide" onClick={onLost}>
            Choose a seat
          </button>
        </main>
      );
    }
    return <Gone message={error.message} />;
  }
  if (!view) return <main aria-busy="true" />;
  const { scene, role } = view;
  const inScene = scene?.participants.includes(role) ?? false;

  return (
    <main className="phone">
      <p className="me">
        <Token role={role} /> You are {ROLE_NAMES[role]}
      </p>
      {view.phase === 'lobby' && (
        <>
          <ScreenTitle>You are in</ScreenTitle>
          <p>The first scene appears here when your coach starts. Answer on your own, without talking.</p>
        </>
      )}
      {view.phase === 'answering' && scene && !inScene && (
        <>
          <ScreenTitle>You are in the next scene</ScreenTitle>
          <p>Your team is answering one now. You play from the next one.</p>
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
          <ScreenTitle>That was the last scene</ScreenTitle>
          <p>Look at the shared screen: your coach has the scenes worth talking about.</p>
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
  const [step, setStep] = useState<Step>(view.myAnswer ? 'done' : 'call');
  const [call, setCall] = useState<string | null>(view.myAnswer?.call ?? null);
  const [spot, setSpot] = useState<ZoneId | null>(view.myAnswer?.spot ?? null);
  const [teammateSpot, setTeammateSpot] = useState<ZoneId | null>(view.myAnswer?.teammateSpot ?? null);
  const { busy, problem, run } = useAction();
  const left = useSecondsLeft(scene.deadline, clockOffset);
  const { brief } = scene;
  const teammate = view.teammate;
  const teammateSeat = view.seats.find((seat) => seat.role === teammate);
  const teammateName =
    teammate && teammateSeat && !teammateSeat.practice && teammateSeat.name
      ? `${teammateSeat.name} (${ROLE_NAMES[teammate]})`
      : teammate && `your ${ROLE_NAMES[teammate].toLowerCase()}`;

  if (step === 'done') {
    return (
      <>
        <ScreenTitle key="done">Answer sent</ScreenTitle>
        <p>Keep it to yourself until your coach reveals the scene.</p>
        <Countdown deadline={scene.deadline} clockOffset={clockOffset} />
        {left !== 0 && (
          <button
            onClick={() => {
              setStep('call');
            }}
          >
            Change my answer
          </button>
        )}
      </>
    );
  }
  if (left === 0) {
    return (
      <>
        <ScreenTitle key="late">Time is up</ScreenTitle>
        <p>
          {view.myAnswer
            ? 'Your last answer sent is the one that counts.'
            : 'This scene counts as not answered. The next one is a fresh start.'}
        </p>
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
          <ScreenTitle key="call">{brief.question}</ScreenTitle>
          <ul className="situation">
            {brief.situation.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          <fieldset className="choices">
            <legend className="visually-hidden">{brief.question}</legend>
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
                {option.label}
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
            Next
          </button>
          <SceneMap actors={brief.actors} />
        </>
      )}
      {step === 'spot' && (
        <PlaceStep
          key="spot"
          title="Where do you go?"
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
      {step === 'teammate' && teammateName && (
        <PlaceStep
          key="teammate"
          title={`Where will ${teammateName} go?`}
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
          <ScreenTitle key="confidence">How sure are you of the call?</ScreenTitle>
          <Problem message={problem} />
          <div className="stack">
            <button
              className="primary wide"
              disabled={busy}
              onClick={() => {
                finish('sure');
              }}
            >
              Sure, send it
            </button>
            <button
              className="wide"
              disabled={busy}
              onClick={() => {
                finish('unsure');
              }}
            >
              Not sure, send it
            </button>
            <button
              className="quiet"
              onClick={() => {
                setStep('teammate');
              }}
            >
              Back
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
  return (
    <>
      <ScreenTitle>{title}</ScreenTitle>
      <PlacePicker legend={title} actors={scene.brief.actors} value={value} onChange={onChange} />
      <div className="two">
        <button onClick={onBack}>Back</button>
        <button className="primary" disabled={!value} onClick={onNext}>
          Next
        </button>
      </div>
    </>
  );
}
