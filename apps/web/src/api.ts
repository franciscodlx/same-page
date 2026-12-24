import { type Answer, type ObjectiveKind, type Role } from '@same-page/core';
// `import type`, or the bundler would follow these into the server's code.
import type { LibraryView, SceneChoice } from '../../api/src/application/library';
import type { CoachView, PlayerView, RoomView } from '../../api/src/application/views';

export type { LibraryView, SceneChoice };
export type { CoachView, PlayerView, RoomView };
export type { ReviewItem, SceneView, SeatView } from '../../api/src/application/views';

const MESSAGES: Record<string, string> = {
  room_not_found: 'There is no room with that code. Check it with your coach.',
  not_allowed: 'This device has no access to this room. Join again with the room code.',
  seat_taken: 'Someone already took that role. Pick another one or ask your coach to free it.',
  need_two_players: 'You need at least two players, or fill the empty seats with practice teammates.',
  too_late: 'Time was up before your answer arrived.',
  no_open_scene: 'This scene is already closed.',
  not_in_scene: 'You joined during this scene. You play from the next one.',
  room_finished: 'This session has ended.',
  unknown_scene: 'The scene library changed. Reload this page and choose again.',
  too_many_requests: 'Too many requests from this network. Wait a few minutes and try again.',
  too_many_rooms: 'Too many rooms are open right now. Try again in a few minutes.',
};

export interface SceneFilter {
  readonly opponentId?: string | undefined;
  readonly kind?: ObjectiveKind | undefined;
}

export class ApiError extends Error {
  constructor(readonly code: string) {
    super(MESSAGES[code] ?? 'That did not work. Try again.');
  }
}

async function call<T>(method: string, path: string, token?: string, body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: {
        ...(token ? { authorization: `Bearer ${token}` } : {}),
        ...(body === undefined ? {} : { 'content-type': 'application/json' }),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  } catch {
    throw new Error('No connection to the room. Check the network and try again.');
  }
  const data = (await response.json().catch(() => ({}))) as T & { error?: string };
  if (!response.ok) throw new ApiError(data.error ?? 'internal');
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

/** Calls `onChange` on every (re)connection too, so nothing is missed while the phone slept. */
export function watchRoom(code: string, onChange: () => void): () => void {
  const source = new EventSource(`/api/rooms/${code}/events`);
  source.addEventListener('open', onChange);
  source.addEventListener('changed', onChange);
  return () => {
    source.close();
  };
}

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
