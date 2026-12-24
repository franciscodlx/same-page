import { type Answer, type ObjectiveKind, type Role } from '@same-page/core';
// `import type`, or the bundler would follow these into the server's code.
import type { LibraryView, SceneChoice } from '../../api/src/application/library';
import type { CoachView, PlayerView, RoomView } from '../../api/src/application/views';

export type { LibraryView, SceneChoice };
export type { CoachView, PlayerView, RoomView };
export type { ReviewItem, SceneView, SeatView } from '../../api/src/application/views';

/** The server then sends facts. Without it, it answers as the version before iteration 6 (ADR 0011). */
const FORMAT = { 'x-same-page-format': '2' };

export interface SceneFilter {
  readonly opponentId?: string | undefined;
  readonly kind?: ObjectiveKind | undefined;
}

/** What the server refused, as a code. Each screen says it in its language. */
export class ApiError extends Error {
  constructor(readonly code: string) {
    super(code);
  }
}
export class Offline extends Error {}

const PATIENCE_MS = 10_000;

async function call<T>(method: string, path: string, token?: string, body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: {
        ...FORMAT,
        ...(token ? { authorization: `Bearer ${token}` } : {}),
        ...(body === undefined ? {} : { 'content-type': 'application/json' }),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      // A question can be asked again. A change may have arrived, so it is never cut short.
      ...(method === 'GET' ? { signal: AbortSignal.timeout(PATIENCE_MS) } : {}),
    });
  } catch {
    throw new Offline();
  }
  if (response.status === 204) return undefined as T;
  // A proxy answers with a page of its own, and a restart can cut an answer in half.
  const data = (await response.json().catch(() => null)) as (T & { error?: string }) | null;
  if (!response.ok) throw new ApiError(data?.error ?? 'internal');
  if (data === null) throw new Offline();
  return data;
}

export const api = {
  about: () => call<{ keepDays: number | null }>('GET', '/about'),
  forget: (code: string, token: string) => call<unknown>('DELETE', `/rooms/${code}`, token),
  library: (opponentId?: string) =>
    call<LibraryView>('GET', `/library${opponentId ? `?${new URLSearchParams({ opponentId })}` : ''}`),
  suggest: (options: SceneFilter & { count: number; keep: readonly string[]; avoid: readonly string[] }) =>
    call<SceneChoice[]>('POST', '/library/suggestions', undefined, options),
  create: (options: SceneFilter & { secondsPerScene: number | null; sceneIds?: readonly string[] }) =>
    call<{ code: string; coachToken: string }>('POST', '/rooms', undefined, options),
  look: (code: string) => call<RoomView>('GET', `/rooms/${code}`),
  join: (code: string, role: Role, name: string) =>
    call<{ playerToken: string }>('POST', `/rooms/${code}/seats`, undefined, { role, name }),
  coach: (code: string, token: string) => call<CoachView>('GET', `/rooms/${code}/coach`, token),
  command: (code: string, token: string, name: 'practice' | 'next' | 'reveal' | 'finish') =>
    call<CoachView>('POST', `/rooms/${code}/${name}`, token),
  freeSeat: (code: string, token: string, role: Role) =>
    call<CoachView>('DELETE', `/rooms/${code}/seats/${role}`, token),
  player: (code: string, token: string) => call<PlayerView>('GET', `/rooms/${code}/player`, token),
  answer: (code: string, token: string, answer: Answer) =>
    call<PlayerView>('PUT', `/rooms/${code}/answer`, token, answer),
};

/** It only says that something changed. `followRoom` closes it on any error and opens the next one. */
export const openStream = (code: string): EventSource => new EventSource(`/api/rooms/${code}/events`);

const key = (kind: 'coach' | 'player', code: string) => `same-page:${kind}:${code}`;
export const tokens = {
  get: (kind: 'coach' | 'player', code: string) => localStorage.getItem(key(kind, code)),
  set: (kind: 'coach' | 'player', code: string, token: string) => {
    localStorage.setItem(key(kind, code), token);
  },
  /** Every room this browser opened as coach. Its tokens are the only way back into those sessions. */
  coachCodes: () => Object.keys(localStorage).flatMap((name) => name.split('same-page:coach:')[1] ?? []),
  clear: (kind: 'coach' | 'player', code: string) => {
    localStorage.removeItem(key(kind, code));
  },
};
