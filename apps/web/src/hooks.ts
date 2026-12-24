import { useCallback, useEffect, useState } from 'react';
import { ApiError, Offline, type RoomView } from './api';
import { followRoom, keepTrying } from './connection';

interface Live<T> {
  /** The last one that arrived, also while reconnecting. */
  readonly view: T | null;
  /** A final answer: there is no such room, or no access to it. */
  readonly error: ApiError | null;
  readonly reconnecting: boolean;
  /** Server time minus this device's clock, so every countdown agrees. */
  readonly clockOffset: number;
  readonly accept: (view: T) => void;
}

/** `load` must be stable (useCallback). */
export function useLiveRoom<T extends RoomView>(code: string, load: () => Promise<T>): Live<T> {
  const [state, setState] = useState<Omit<Live<T>, 'accept'>>({
    view: null,
    error: null,
    reconnecting: false,
    clockOffset: 0,
  });

  const accept = useCallback((view: T) => {
    // Responses can arrive out of order: an older picture never replaces a newer one.
    setState((old) =>
      old.view && old.view.serverNow > view.serverNow
        ? old
        : { ...old, view, error: null, clockOffset: view.serverNow - Date.now() },
    );
  }, []);

  useEffect(
    () =>
      keepTrying(
        (attempt) =>
          followRoom(code, load, attempt, (view, connected) => {
            accept(view);
            if (connected) setState((old) => ({ ...old, reconnecting: false }));
          }),
        (error, reconnecting) => {
          setState((old) => ({
            ...old,
            reconnecting,
            error: !reconnecting && error instanceof ApiError ? error : null,
          }));
        },
      ),
    [code, load, accept],
  );

  return { ...state, accept };
}

export function useSecondsLeft(deadline: number | null, clockOffset: number): number | null {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (deadline === null) return;
    const timer = setInterval(() => {
      setNow(Date.now());
    }, 250);
    return () => {
      clearInterval(timer);
    };
  }, [deadline]);
  return deadline === null ? null : Math.max(0, Math.ceil((deadline - now - clockOffset) / 1000));
}

/** `text.errors` has the sentence for each code. */
export const codeOf = (error: unknown): string =>
  error instanceof ApiError ? error.code : error instanceof Offline ? 'offline' : 'internal';

/** Loads something once, however long the server takes to come back. `load` must be stable. */
export function useLoaded<T>(load: () => Promise<T>): { value: T | undefined; reconnecting: boolean } {
  const [state, setState] = useState<{ value: T | undefined; reconnecting: boolean }>({
    value: undefined,
    reconnecting: false,
  });
  useEffect(
    () =>
      keepTrying(
        async ({ signal }) => {
          const value = await load();
          if (!signal.aborted) setState({ value, reconnecting: false });
        },
        (_, reconnecting) => {
          setState((old) => ({ ...old, reconnecting }));
        },
      ),
    [load],
  );
  return state;
}

/** Runs one request at a time and keeps the code of the problem if it fails. */
export function useAction(): {
  busy: boolean;
  problem: string | null;
  run: (action: () => Promise<void>) => void;
} {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const run = (action: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    setProblem(null);
    action()
      .catch((error: unknown) => {
        setProblem(codeOf(error));
      })
      .finally(() => {
        setBusy(false);
      });
  };
  return { busy, problem, run };
}
