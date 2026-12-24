import { ApiError, Offline, openStream } from './api';

/**
 * A restart, the tunnel in front of it, or too many requests: worth asking again. Anything else is an answer, such as
 * "there is no such room" or "not yours", and asking again would not change it.
 */
const PASSING = ['internal', 'too_many_requests', 'too_many_rooms'];
export const passes = (error: unknown): boolean =>
  !(error instanceof ApiError) || PASSING.includes(error.code);

const FIRST_WAIT_MS = 1000;
const LONGEST_WAIT_MS = 10_000;
/** Twice as long each time, and not the same for everyone, so a whole team does not come back in the same instant. */
const waitAfter = (failures: number) =>
  Math.min(FIRST_WAIT_MS * 2 ** failures, LONGEST_WAIT_MS) * (0.75 + Math.random() * 0.5);

interface Attempt {
  /** Aborted when this attempt fails, or nobody needs it any more. */
  readonly signal: AbortSignal;
  /** It works again: the next failure starts from the shortest wait. */
  readonly healthy: () => void;
}

/** Runs `task` until it ends well or the server gives a final answer. Returns how to stop. */
export function keepTrying(
  task: (attempt: Attempt) => Promise<void>,
  onFailure: (error: unknown, tryingAgain: boolean) => void,
): () => void {
  let failures = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let controller = new AbortController();
  let stopped = false;
  const attempt = () => {
    controller = new AbortController();
    const healthy = () => {
      failures = 0;
    };
    task({ signal: controller.signal, healthy }).catch((error: unknown) => {
      controller.abort();
      if (stopped) return;
      const again = passes(error);
      onFailure(error, again);
      if (again) timer = setTimeout(attempt, waitAfter(failures++));
    });
  };
  attempt();
  return () => {
    stopped = true;
    clearTimeout(timer);
    controller.abort();
  };
}

/**
 * Loads the room and loads it again on every change. It only ends by failing. The browser reconnects an event stream
 * by itself after a lost connection, but gives up after an error response, so every reconnection is ours.
 */
export async function followRoom<T>(
  code: string,
  load: () => Promise<T>,
  { signal, healthy }: Attempt,
  onView: (view: T, connected: boolean) => void,
): Promise<never> {
  const first = await load();
  signal.throwIfAborted();
  onView(first, false);
  return new Promise<never>((_, reject) => {
    const source = openStream(code);
    signal.addEventListener('abort', () => {
      source.close();
    });
    const refresh = () => {
      load().then((view) => {
        if (signal.aborted) return;
        healthy();
        onView(view, true);
      }, reject);
    };
    // On opening too: something may have changed since the first load.
    source.addEventListener('open', refresh);
    source.addEventListener('changed', refresh);
    source.addEventListener('error', () => {
      reject(new Offline());
    });
  });
}
