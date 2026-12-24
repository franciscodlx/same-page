import { execFileSync } from 'node:child_process';
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  NotAllowed,
  ROOM_TTL_MS,
  RoomNotFound,
  TooManyRooms,
  type RoomServiceDeps,
} from '../src/application/room-service';
import { practiceScenes } from '../src/infrastructure/practice-scenes';
import { fromRepository } from '../src/infrastructure/repository-path';
import { defaultDatabase, SqliteRooms } from '../src/infrastructure/sqlite-rooms';
import { contest, makeService } from './support';

let dir: string;
let path: string;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'same-page-sessions-'));
  path = join(dir, 'deep', 'rooms.sqlite');
});
afterEach(() => {
  rmSync(dir, { recursive: true });
});

/** A server that starts on the same file. `close` is the server going down. */
function start(options: Pick<RoomServiceDeps, 'keepDays' | 'maxRooms'> = {}) {
  const rooms = SqliteRooms.open(path, 'practice');
  return {
    ...makeService(practiceScenes, rooms, options),
    close: () => {
      rooms.close();
    },
  };
}
const OWLS = 'practice-owls';

describe('a restart in the middle of an open scene', () => {
  it('keeps the answers and still hides them', () => {
    const before = start();
    const { code, coachToken } = before.service.create({ secondsPerScene: null, opponentId: OWLS });
    const top = before.service.join(code, 'top', 'Ana').playerToken;
    const mid = before.service.join(code, 'mid', 'Leo').playerToken;
    before.service.next(code, coachToken);
    before.service.answer(code, top, { ...contest, call: 'trade', spot: 'their_base' });
    before.close();

    const { service, close } = start();
    for (const view of [service.look(code), service.player(code, mid), service.coach(code, coachToken)]) {
      expect(view.scene?.answeredRoles).toEqual(['top']);
      expect(view.scene?.reveal).toBeNull();
      expect(JSON.stringify(view)).not.toMatch(/their_base|teammateSpot|confidence|outcome|misreads/);
    }
    expect(service.player(code, top).myAnswer?.spot).toBe('their_base');
    service.answer(code, mid, contest);
    expect(service.reveal(code, coachToken).scene?.reveal?.answers).toMatchObject({
      top: { call: 'trade' },
      mid: { call: 'contest' },
    });
    close();
  });
});

describe('finished sessions', () => {
  function playOne(service: ReturnType<typeof start>['service']) {
    const { code, coachToken } = service.create({ secondsPerScene: null, opponentId: OWLS });
    const player = service.join(code, 'top', 'Ana').playerToken;
    service.fillWithPractice(code, coachToken);
    service.next(code, coachToken);
    service.answer(code, player, contest);
    service.reveal(code, coachToken);
    service.finish(code, coachToken);
    return { code, coachToken, player };
  }

  it('stay for the coach alone: after six hours the code opens nothing', () => {
    const { service, clock, close } = start();
    const { code, coachToken, player } = playOne(service);
    const open = service.create({ secondsPerScene: null });
    const createdAt = clock.time;
    clock.time += ROOM_TTL_MS + 1;

    // Even before anything is pruned.
    expect(() => service.coach(open.code, open.coachToken)).toThrow(RoomNotFound);
    service.create({ secondsPerScene: null });
    expect(service.coach(code, coachToken)).toMatchObject({
      phase: 'finished',
      opponent: 'Granite Owls',
      fictional: true,
      createdAt,
      review: [{ number: 1 }],
    });
    expect(() => service.look(code)).toThrow(RoomNotFound);
    expect(() => service.player(code, player)).toThrow(RoomNotFound);
    expect(() => service.join(code, 'mid', 'Eve')).toThrow(RoomNotFound);
    expect(() => service.watch(code, () => undefined)).toThrow(RoomNotFound);
    expect(() => service.coach(code, 'guess')).toThrow(NotAllowed);
    close();
  });

  it('say per scene what is needed to compare them, even if a practice seat was freed later', () => {
    const { service, close } = start();
    const { code, coachToken } = service.create({ secondsPerScene: null, opponentId: OWLS });
    const top = service.join(code, 'top', 'Ana').playerToken;
    service.fillWithPractice(code, coachToken);
    service.next(code, coachToken);
    service.answer(code, top, contest);
    expect(service.coach(code, coachToken).review).toEqual([]);
    service.reveal(code, coachToken);
    for (const role of ['jungle', 'mid', 'bot', 'support'] as const) service.freeSeat(code, coachToken, role);
    const mid = service.join(code, 'mid', 'Leo').playerToken;
    service.next(code, coachToken);
    for (const player of [top, mid])
      service.answer(code, player, { ...contest, call: service.look(code).scene!.brief.options[0]!.id });
    service.reveal(code, coachToken);
    const { review, opponentId } = service.finish(code, coachToken);
    expect(opponentId).toBe(OWLS);
    const practice = Object.fromEntries(review.map((item) => [item.number, item.practice]));
    expect(practice).toEqual({ 1: true, 2: false });
    expect(review.find((item) => item.number === 1)?.kind).toBe('dragon');
    close();
  });

  it('do not count towards the limit of open rooms', () => {
    const { service, close } = start({ maxRooms: 3 });
    playOne(service);
    for (let i = 0; i < 3; i++) service.create({ secondsPerScene: null });
    expect(() => service.create({ secondsPerScene: null })).toThrow(TooManyRooms);
    close();
  });

  it('are erased from the file when the coach deletes them, and by nobody else', () => {
    const { service, close } = start();
    const { code, coachToken, player } = playOne(service);
    for (const token of ['guess', player])
      expect(() => {
        service.forget(code, token);
      }).toThrow(NotAllowed);
    service.forget(code, coachToken);
    expect(() => service.coach(code, coachToken)).toThrow(RoomNotFound);
    close();
    const db = new DatabaseSync(path);
    expect(db.prepare('SELECT count(*) AS n FROM results').get()?.['n']).toBe(0);
    db.close();
    expect(readFileSync(path, 'latin1')).not.toContain('Ana');
  });

  it('are kept for the days the server says, and forever without a limit', () => {
    for (const [keepDays, kept] of [
      [30, false],
      [null, true],
    ] as const) {
      const { service, clock, close } = start({ keepDays });
      const { code, coachToken } = playOne(service);
      clock.time += 29 * 24 * 60 * 60 * 1000;
      service.prune();
      expect(service.coach(code, coachToken).phase).toBe('finished');
      clock.time += 2 * 24 * 60 * 60 * 1000;
      service.prune();
      if (kept) expect(service.coach(code, coachToken).phase).toBe('finished');
      else expect(() => service.coach(code, coachToken)).toThrow(RoomNotFound);
      close();
    }
  });

  it('are forgotten when nothing was revealed', () => {
    const { service, clock, close } = start();
    const { code, coachToken } = service.create({ secondsPerScene: null });
    service.finish(code, coachToken);
    clock.time += ROOM_TTL_MS + 1;
    service.create({ secondsPerScene: null });
    expect(() => service.coach(code, coachToken)).toThrow(RoomNotFound);
    close();
  });

  it('leave what the comparison over time will need, and no token', () => {
    const { service, close } = start();
    const { code, coachToken, player } = playOne(service);
    close();
    const db = new DatabaseSync(path);
    expect({ ...db.prepare('SELECT * FROM results').get() }).toEqual({
      code,
      number: 1,
      opponent_id: OWLS,
      objective: 'dragon',
      status: 'close',
    });
    db.close();
    const file = readFileSync(path, 'latin1');
    expect(file).toContain(code);
    for (const token of [coachToken, player]) expect(file).not.toContain(token);
  });
});

describe('the database file', () => {
  it('is refused inside the repository, also through a link', () => {
    symlinkSync(fromRepository('docs'), join(dir, 'link'));
    for (const inside of [fromRepository('docs/x.sqlite'), join(dir, 'link', 'x.sqlite')])
      expect(() => SqliteRooms.open(inside, 'practice')).toThrow('inside the repository');
  });

  it('is only readable by its owner and has an ending that git ignores', () => {
    start().close();
    expect(statSync(path).mode & 0o077).toBe(0);
    expect(() => SqliteRooms.open(join(dir, 'rooms.data'), 'practice')).toThrow('.sqlite');
    for (const kind of ['practice', 'match'] as const)
      expect(defaultDatabase(kind, '/scenes')).toMatch(/\.sqlite$/);
  });

  it('never mixes match and practice sessions, and does not guess about unknown files', () => {
    SqliteRooms.open(path, 'match').close();
    expect(() => SqliteRooms.open(path, 'practice')).toThrow('holds match sessions');
    const other = join(dir, 'other.sqlite');
    const db = new DatabaseSync(other);
    db.exec('CREATE TABLE notes (text TEXT)');
    db.close();
    expect(() => SqliteRooms.open(other, 'practice')).toThrow('not made by this version');
  });

  it('is caught by the data guard if it ever gets into git', () => {
    const repo = join(dir, 'repo');
    mkdirSync(join(repo, 'scripts'), { recursive: true });
    copyFileSync(fromRepository('scripts/data-guard.sh'), join(repo, 'scripts/data-guard.sh'));
    // A commit hook sets GIT_DIR, which would point these commands at the real repository.
    const env = Object.fromEntries(Object.entries(process.env).filter(([name]) => !name.startsWith('GIT_')));
    const run = (command: string, ...args: string[]) =>
      execFileSync(command, args, { cwd: repo, env, encoding: 'utf8', stdio: 'pipe' });
    run('git', 'init', '-q');
    run('git', 'add', '-A');
    run('scripts/data-guard.sh');
    for (const name of ['a.sqlite', 'a.sqlite-wal', 'a.sqlite-shm', 'a.db', 'a.sqlite3', 'a.db-journal']) {
      writeFileSync(join(repo, name), '');
      run('git', 'add', '-f', name);
      expect(() => run('scripts/data-guard.sh'), name).toThrow(name);
      run('git', 'rm', '-q', '-f', '--cached', name);
    }
  });
});
