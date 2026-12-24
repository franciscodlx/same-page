import { chmodSync, mkdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { type RoomRepository } from '../application/ports';
import { alignmentOf, sceneOf, type Room } from '../domain/room';
import { readRoom } from './saved-room';
import { isInsideRepository } from './repository-path';

export type DataKind = 'practice' | 'match';

const VERSION = 1;
const SCHEMA = `
  CREATE TABLE about (kind TEXT NOT NULL) STRICT;
  CREATE TABLE rooms (
    code TEXT PRIMARY KEY,
    created_at INTEGER NOT NULL,
    finished INTEGER NOT NULL,
    room TEXT NOT NULL
  ) STRICT;
  -- One row per revealed scene of a finished session. A session without any is forgotten.
  CREATE TABLE results (
    code TEXT NOT NULL REFERENCES rooms (code) ON DELETE CASCADE,
    number INTEGER NOT NULL,
    opponent_id TEXT NOT NULL,
    objective TEXT NOT NULL,
    status TEXT NOT NULL,
    PRIMARY KEY (code, number)
  ) STRICT;
  PRAGMA user_version = ${VERSION};
`;

/** Match sessions stay next to the scenes; practice ones have a folder in the user's home. */
export const defaultDatabase = (kind: DataKind, scenesDir: string): string =>
  kind === 'match'
    ? join(scenesDir, 'match.sessions.sqlite')
    : join(homedir(), '.same-page', 'practice.sqlite');

/** Rooms in one SQLite file. A room is one JSON document: it is always read and written whole. */
export class SqliteRooms implements RoomRepository {
  private constructor(private readonly db: DatabaseSync) {}

  /** Refuses a path inside the repository, and a file made with the other kind of data (ADR 0005 and 0008). */
  static open(path: string, kind: DataKind): SqliteRooms {
    // `.gitignore` and `pnpm data:guard` recognise the database by this ending.
    if (!path.endsWith('.sqlite')) throw new Error(`The database file must end in .sqlite: ${path}`);
    if (isInsideRepository(path))
      throw new Error(`${path} is inside the repository. Sessions may hold licensed data (ADR 0005).`);
    mkdirSync(dirname(path), { recursive: true });
    const db = new DatabaseSync(path, { timeout: 2_000 });
    try {
      chmodSync(path, 0o600);
      return new SqliteRooms(prepare(db, path, kind));
    } catch (error) {
      db.close();
      throw error;
    }
  }

  /** Forgotten when it closes. For tests. */
  static inMemory(): SqliteRooms {
    return new SqliteRooms(prepare(new DatabaseSync(':memory:'), 'memory', 'practice'));
  }

  find(code: string): Room | undefined {
    const row = this.db.prepare('SELECT room FROM rooms WHERE code = ?').get(code);
    return row ? readRoom(String(row['room'])) : undefined;
  }

  save(room: Room): void {
    this.atomically(() => {
      this.db
        .prepare(
          `INSERT INTO rooms (code, created_at, finished, room) VALUES (?, ?, ?, ?)
           ON CONFLICT (code) DO UPDATE SET finished = excluded.finished, room = excluded.room`,
        )
        .run(room.code, room.createdAt, Number(room.finished), JSON.stringify(room));
      if (room.finished) this.saveResults(room);
    });
  }

  delete(code: string): void {
    this.db.prepare('DELETE FROM rooms WHERE code = ?').run(code);
  }

  prune(openBefore: number, finishedBefore: number | null): number {
    // A session that ended without revealing anything has nothing to come back for.
    this.db
      .prepare(
        `DELETE FROM rooms WHERE created_at < ?
         AND (finished = 0 OR NOT EXISTS (SELECT 1 FROM results WHERE results.code = rooms.code))`,
      )
      .run(openBefore);
    if (finishedBefore !== null)
      this.db.prepare('DELETE FROM rooms WHERE created_at < ? AND finished = 1').run(finishedBefore);
    return Number(this.db.prepare('SELECT count(*) AS n FROM rooms WHERE finished = 0').get()?.['n']);
  }

  close(): void {
    this.db.close();
  }

  private saveResults(room: Room): void {
    const insert = this.db.prepare(
      `INSERT OR REPLACE INTO results (code, number, opponent_id, objective, status) VALUES (?, ?, ?, ?, ?)`,
    );
    for (const round of room.rounds) {
      const { opponent, kind } = sceneOf(room, round);
      insert.run(room.code, round.sceneIndex + 1, opponent.id, kind, alignmentOf(round).status);
    }
  }

  private atomically(work: () => void): void {
    this.db.exec('BEGIN IMMEDIATE');
    try {
      work();
      this.db.exec('COMMIT');
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
  }
}

function prepare(db: DatabaseSync, path: string, kind: DataKind): DatabaseSync {
  const version = Number(db.prepare('PRAGMA user_version').get()?.['user_version']);
  const tables = Number(db.prepare('SELECT count(*) AS n FROM sqlite_schema').get()?.['n']);
  if (version === 0 && tables === 0) {
    db.exec(`BEGIN; ${SCHEMA} COMMIT;`);
    db.prepare('INSERT INTO about (kind) VALUES (?)').run(kind);
  } else if (version !== VERSION) {
    throw new Error(`${path} was not made by this version of Same Page. Choose another DB_PATH.`);
  }
  const stored = db.prepare('SELECT kind FROM about').get()?.['kind'];
  if (stored !== kind)
    throw new Error(
      `${path} holds ${String(stored)} sessions and this server plays ${kind} scenes. Choose another DB_PATH.`,
    );
  // Deleted nicknames are overwritten with zeros instead of staying in free pages.
  db.exec('PRAGMA journal_mode = WAL; PRAGMA secure_delete = ON');
  return db;
}
