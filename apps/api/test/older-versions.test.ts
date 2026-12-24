import { mkdtempSync, rmSync } from 'node:fs';
import { type AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { en, LANGS, TEXTS, write, type Line } from '@same-page/core';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { type RoomService } from '../src/application/room-service';
import { SqliteRooms } from '../src/infrastructure/sqlite-rooms';
import { createApp } from '../src/presentation/app';
import { practiceScenes } from '../src/infrastructure/practice-scenes';
import { contest, makeService } from './support';

/** A scene as the version before iteration 6 saved it: English sentences, with the outcome in one piece. */
const oldScene = (id: string) => ({
  kind: 'dragon',
  opponent: { id: 'practice-owls', name: 'Granite Owls' },
  brief: {
    id,
    title: `Old title ${id}`,
    gameClock: '11:20',
    situation: ['Dragon spawns in 40 seconds.', 'We are 600 gold ahead.'],
    question: 'What do we do with the next 40 seconds?',
    options: [
      { id: 'contest', label: 'Set up and contest dragon' },
      { id: 'trade', label: 'Give dragon, take top tower' },
    ],
    actors: [{ side: 'ours', role: 'top', x: 13, y: 8 }],
    source: 'Practice scene, fictional teams',
  },
  outcome: `They lost dragon in ${id}.`,
  practice: practiceScenes.scenes()[0]!.scene.practice,
});

let dir: string;
let path: string;
let rooms: SqliteRooms;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'same-page-old-'));
  path = join(dir, 'rooms.sqlite');
});
afterEach(() => {
  rooms.close();
  rmSync(dir, { recursive: true });
});

/** A room in the middle of a scene, with its scenes rewritten on disk as the earlier version left them. */
function restartFromOldVersion(match?: string) {
  const before = SqliteRooms.open(path, 'practice');
  const { service } = makeService(practiceScenes, before);
  const { code, coachToken } = service.create({ secondsPerScene: null });
  const top = service.join(code, 'top', 'Ana').playerToken;
  const mid = service.join(code, 'mid', 'Leo').playerToken;
  service.next(code, coachToken);
  service.answer(code, top, contest);
  before.close();

  const db = new DatabaseSync(path);
  const saved = JSON.parse(String(db.prepare('SELECT room FROM rooms').get()!['room']));
  saved.scenes = ['one', 'two'].map((id) => ({ ...oldScene(id), ...(match ? { match } : {}) }));
  db.prepare('UPDATE rooms SET room = ?').run(JSON.stringify(saved));
  db.close();

  rooms = SqliteRooms.open(path, 'practice');
  return { service: makeService(practiceScenes, rooms).service, code, coachToken, top, mid };
}
const inEveryLanguage = (line: Line) => LANGS.map((lang) => write(line, TEXTS[lang]));

describe('a room that was open when a new version started', () => {
  it('goes on: the scene, the answers already sent, the reveal, the next scene and the review', () => {
    const { service, code, coachToken, top, mid } = restartFromOldVersion();
    const view = service.player(code, top);
    expect(view.myAnswer).toEqual(contest);
    expect(new Set(inEveryLanguage(view.scene!.brief.question))).toEqual(
      new Set(['What do we do with the next 40 seconds?']),
    );
    expect(view.scene!.brief.source).toBe('practice');
    expect(JSON.stringify(service.coach(code, coachToken))).not.toMatch(/lost dragon|Old title two/);

    service.answer(code, mid, { ...contest, call: 'trade' });
    const { reveal } = service.reveal(code, coachToken).scene!;
    expect(reveal?.alignment.calls).toHaveLength(2);
    expect(reveal?.outcome.map(inEveryLanguage)).toEqual([Array(3).fill('They lost dragon in one.')]);
    expect(reveal?.match).toBeNull();

    expect(write(service.next(code, coachToken).scene!.brief.title, en)).toBe('Old title two');
    service.reveal(code, coachToken);
    const { review } = service.finish(code, coachToken);
    expect(review).toHaveLength(2);
    // Saved by this version now, and still readable.
    expect(service.coach(code, coachToken).review).toEqual(review);
  });

  it('keeps the match and its credit with the outcome', () => {
    const match = 'Harbor Foxes vs Granite Owls, game 1. Harbor Cup, 2030-01-01. Match data: GRID.';
    const { service, code, coachToken } = restartFromOldVersion(match);
    expect(service.coach(code, coachToken).scene!.brief.source).toBe('match');
    expect(service.reveal(code, coachToken).scene!.reveal!.outcome.at(-1)).toMatchObject({ ko: match });
  });
});

interface OldView {
  readonly scene: { readonly brief: object; readonly reveal: object | null };
  readonly review: readonly { readonly brief: { readonly title: unknown } }[];
}
type OldChoices = readonly { readonly title: unknown; readonly gold: unknown }[];

describe('a phone that still runs the web app from before iteration 6', () => {
  const listen = async (service: RoomService) => {
    const server = createApp({ service, onError: () => undefined }).listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    const base = `http://localhost:${(server.address() as AddressInfo).port}/api`;
    const ask = async <T>(method: string, route: string, token?: string, body?: object, now = false) => {
      const response = await fetch(base + route, {
        method,
        headers: {
          ...(token ? { authorization: `Bearer ${token}` } : {}),
          ...(body ? { 'content-type': 'application/json' } : {}),
          ...(now ? { 'x-same-page-format': '2' } : {}),
        },
        ...(body ? { body: JSON.stringify(body) } : {}),
      });
      return response.json() as Promise<T>;
    };
    return { ask, server };
  };

  it('gets the English sentences it can show, and today’s app gets data', async () => {
    const { service, code, coachToken, top } = restartFromOldVersion();
    const { ask, server } = await listen(service);
    try {
      const player = await ask<OldView>('GET', `/rooms/${code}/player`, top);
      expect(player.scene.brief).toEqual(oldScene('one').brief);
      expect(player.scene.reveal).toBeNull();
      const revealed = await ask<OldView>('POST', `/rooms/${code}/reveal`, coachToken);
      expect(revealed.scene.reveal).toMatchObject({ outcome: 'They lost dragon in one.', match: null });
      const { review } = await ask<OldView>('POST', `/rooms/${code}/finish`, coachToken);
      expect(review[0]!.brief.title).toBe('Old title one');

      const today = await ask<OldView>('GET', `/rooms/${code}/coach`, coachToken, undefined, true);
      expect(today.review[0]!.brief.title).toEqual({
        en: 'Old title one',
        ko: 'Old title one',
        es: 'Old title one',
      });
      const wish = { count: 1 };
      const [old] = await ask<OldChoices>('POST', '/library/suggestions', undefined, wish);
      expect([typeof old!.title, old!.gold]).toEqual(['string', expect.stringMatching(/gold|Gold/)]);
      const [fresh] = await ask<OldChoices>('POST', '/library/suggestions', undefined, wish, true);
      expect([typeof fresh!.title, typeof fresh!.gold]).toEqual(['object', 'number']);
    } finally {
      server.close();
    }
  });
});
