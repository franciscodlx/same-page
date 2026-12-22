import { useEffect, useRef, type ReactNode } from 'react';
import { ROLE_NAMES, type Role } from '@same-page/core';
import { useSecondsLeft } from '../hooks';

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

export function Problem({ message }: { message: string | null }) {
  return (
    <div role="alert" className="problem">
      {message}
    </div>
  );
}

export function Token({ role, theirs = false }: { role: Role; theirs?: boolean }) {
  return (
    <span className={`token ${theirs ? 'token-theirs' : `token-${role}`}`} aria-hidden="true">
      {ROLE_NAMES[role].charAt(0)}
    </span>
  );
}

export function Countdown({ deadline, clockOffset }: { deadline: number | null; clockOffset: number }) {
  const left = useSecondsLeft(deadline, clockOffset);
  if (left === null) return <p className="countdown countdown-off">No time limit</p>;
  return (
    <>
      <p className="countdown" data-low={left <= 10} role="timer">
        {left === 0 ? 'Time is up' : `${left} s`}
      </p>
      <p className="visually-hidden" role="status">
        {left === 0 ? 'Time is up' : left <= 10 ? '10 seconds left' : ''}
      </p>
    </>
  );
}
