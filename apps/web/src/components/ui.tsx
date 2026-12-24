import { useEffect, useRef, type ReactNode } from 'react';
import { type Role, type Text } from '@same-page/core';
import { useSecondsLeft } from '../hooks';
import { useText } from '../language';

/** Moves focus to the heading when the screen changes, so keyboard and screen reader users follow along. */
export function ScreenTitle({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, []);
  return (
    <h1 ref={ref} tabIndex={-1} className={className}>
      {children}
    </h1>
  );
}

export const errorText = ({ errors }: Text, code: string): string =>
  code in errors ? errors[code as keyof typeof errors] : errors.internal;

export function Problem({ code }: { code: string | null }) {
  const text = useText();
  return (
    <div role="alert" className="problem">
      {code && errorText(text, code)}
    </div>
  );
}

/** Over the page, so nothing moves under a finger. The region is always there, or screen readers would miss it. */
export function Reconnecting({ on }: { on: boolean }) {
  const text = useText();
  return (
    <div role="status" className="reconnecting">
      {on && text.reconnecting}
    </div>
  );
}

/** Nothing to show yet. */
export function Waiting({ reconnecting }: { reconnecting: boolean }) {
  return (
    <main aria-busy={!reconnecting}>
      <Reconnecting on={reconnecting} />
    </main>
  );
}

/** The same letters on every phone and on the shared screen, so people can point at one in any language. */
export function Token({ role, theirs = false }: { role: Role; theirs?: boolean }) {
  return (
    <span className={`token ${theirs ? 'token-theirs' : `token-${role}`}`} aria-hidden="true">
      {role.charAt(0).toUpperCase()}
    </span>
  );
}

export function Countdown({ deadline, clockOffset }: { deadline: number | null; clockOffset: number }) {
  const text = useText();
  const left = useSecondsLeft(deadline, clockOffset);
  if (left === null) return <p className="countdown countdown-off">{text.noTimeLimit}</p>;
  return (
    <>
      <p className="countdown" data-low={left <= 10} role="timer">
        {left === 0 ? text.timeUp : text.seconds(left)}
      </p>
      <p className="visually-hidden" role="status">
        {left === 0 ? text.timeUp : left <= 10 ? text.tenLeft : ''}
      </p>
    </>
  );
}
