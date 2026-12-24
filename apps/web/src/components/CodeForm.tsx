import { useState, type ReactNode } from 'react';
import { api } from '../api';
import { useAction } from '../hooks';
import { useText } from '../language';
import { Problem } from './ui';

/** For whoever types the code instead of scanning it. */
export function CodeForm({ go, children }: { go: (path: string) => void; children?: ReactNode }) {
  const text = useText();
  const [code, setCode] = useState('');
  const { busy, problem, run } = useAction();
  return (
    <>
      <Problem code={problem} />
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
        {children}
        <label htmlFor="code">{text.roomCode}</label>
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
        <button disabled={busy}>{text.joinTheRoom}</button>
      </form>
    </>
  );
}
