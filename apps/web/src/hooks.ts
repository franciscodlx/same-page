import { useCallback, useEffect, useState } from 'react';
import { api, ApiError, Offline, watchRoom, type RoomView } from './api';

interface Live<T> {
  readonly view: T | null;
  readonly error: ApiError | null;
  /** Server time minus this device's clock, so every countdown agrees. */
  readonly clockOffset: number;
  readonly accept: (view: T) => void;
}

/** `load` must be stable (useCallback). */
export function useLiveRoom<T extends RoomView>(code: string, load: () => Promise<T>): Live<T> {
  const [state, setState] = useState<{ view: T | null; error: ApiError | null; clockOffset: number }>({
    view: null,
    error: null,
    clockOffset: 0,
  });

  const accept = useCallback((view: T) => {
    // Responses can arrive out of order: an older picture never replaces a newer one.
    setState((old) =>
      old.view && old.view.serverNow > view.serverNow
        ? old
        : { view, error: null, clockOffset: view.serverNow - Date.now() },
    );
  }, []);

  useEffect(() => {
    let active = true;
    const refresh = () => {
      load().then(
        (view) => {
          if (active) accept(view);
        },
        (error: unknown) => {
          if (active && error instanceof ApiError) setState((old) => ({ ...old, error }));
        },
      );
    };
    refresh();
    const stop = watchRoom(code, refresh);
    return () => {
      active = false;
      stop();
    };
  }, [code, load, accept]);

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

const RETRY_MS = 3000;

/** Days the server keeps a session, `null` for no limit, `undefined` until it answers. It asks until it knows. */
export function useKeepDays(): number | null | undefined {
  const [keepDays, setKeepDays] = useState<number | null>();
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let active = true;
    const ask = () => {
      api.about().then(
        (about) => {
          if (active) setKeepDays(about.keepDays);
        },
        () => {
          if (active) timer = setTimeout(ask, RETRY_MS);
        },
      );
    };
    ask();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, []);
  return keepDays;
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
