import { pairUp, measureAlignment, ROLES, type Answers } from '@same-page/core';
import { useState } from 'react';
import { api, tokens } from '../api';
import { AnswerMap } from '../components/RiftMap';
import { Problem } from '../components/ui';
import { useAction } from '../hooks';

const EXAMPLE: Answers = {
  top: { call: 'trade', spot: 'top_lane', teammateSpot: 'top_river', confidence: 'sure' },
  jungle: { call: 'contest', spot: 'dragon_pit', teammateSpot: 'dragon_pit', confidence: 'sure' },
  mid: { call: 'contest', spot: 'dragon_pit', teammateSpot: 'dragon_pit', confidence: 'sure' },
  bot: { call: 'contest', spot: 'dragon_pit', teammateSpot: 'dragon_pit', confidence: 'sure' },
  support: { call: 'contest', spot: 'bot_river', teammateSpot: 'top_lane', confidence: 'sure' },
};
const EXAMPLE_READS = measureAlignment(ROLES, pairUp(ROLES, 0), EXAMPLE).reads;

export function Home({ go }: { go: (path: string) => void }) {
  const [seconds, setSeconds] = useState('45');
  const [code, setCode] = useState('');
  const { busy, problem, run } = useAction();

  return (
    <main className="home">
      <div>
        <h1>Five players, one map. Would you all make the same call?</h1>
        <p className="lead">
          Freeze a macro moment. Each player answers alone, on their own phone: what do we do, where do I go,
          where will my teammate go? Then see where the team would have split, before it happens on stage.
        </p>
        <Problem message={problem} />
        <form
          className="panel"
          onSubmit={(event) => {
            event.preventDefault();
            run(async () => {
              const room = await api.create(seconds === 'none' ? null : Number(seconds));
              tokens.set('coach', room.code, room.coachToken);
              go(`/coach/${room.code}`);
            });
          }}
        >
          <h2>I am the coach</h2>
          <label htmlFor="seconds">Time per scene</label>
          <select
            id="seconds"
            value={seconds}
            onChange={(event) => {
              setSeconds(event.target.value);
            }}
          >
            <option value="30">30 seconds</option>
            <option value="45">45 seconds</option>
            <option value="90">90 seconds</option>
            <option value="none">No time limit</option>
          </select>
          <button className="primary" disabled={busy}>
            Open a room
          </button>
        </form>
        <form
          className="panel"
          onSubmit={(event) => {
            event.preventDefault();
            const clean = code.trim().toUpperCase();
            run(async () => {
              await api.look(clean);
              go(`/play/${clean}`);
            });
          }}
        >
          <h2>I am a player</h2>
          <label htmlFor="code">Room code</label>
          <input
            id="code"
            className="code-input"
            required
            maxLength={5}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            value={code}
            onChange={(event) => {
              setCode(event.target.value);
            }}
          />
          <button disabled={busy}>Join the room</button>
        </form>
      </div>
      <figure className="home-map">
        <AnswerMap answers={EXAMPLE} reads={EXAMPLE_READS} />
        <figcaption>
          Example: four players go to dragon while top stays in lane. Top expected the jungler at the top
          river.
        </figcaption>
      </figure>
    </main>
  );
}
