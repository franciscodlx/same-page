import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import pino from 'pino';
import { z } from 'zod';
import { RoomService } from '../application/room-service';
import { type SceneSource } from '../application/ports';
import { defaultScenesDir, matchScenes, readSceneIndex } from '../infrastructure/grid/scene-index';
import { practiceScenes } from '../infrastructure/practice-scenes';
import { fromRepository } from '../infrastructure/repository-path';
import { MemoryFeed, nodeSecrets } from '../infrastructure/runtime';
import { defaultDatabase, SqliteRooms, type DataKind } from '../infrastructure/sqlite-rooms';
import { createApp } from '../presentation/app';

const config = z
  .object({
    PORT: z.coerce.number().int().default(7360),
    LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
    STL_DATA_DIR: z.string().default(''),
    SCENES_DIR: z.string().default(''),
    DB_PATH: z.string().default(''),
    /** Behind the tunnel, the visitor's address comes in a header. Never set it on an open port. */
    TRUST_PROXY: z.enum(['', 'true', 'false']).default(''),
    /** Empty: finished sessions stay until their coach deletes them. */
    KEEP_SESSIONS_DAYS: z.union([z.literal(''), z.coerce.number().int().min(1)]).default(''),
    NODE_ENV: z.string().default('development'),
    WEB_DIST: z.string().default(resolve(import.meta.dirname, '../../../web/dist')),
  })
  .parse(process.env);

const log = pino({ level: config.LOG_LEVEL });

const kind: DataKind = config.STL_DATA_DIR ? 'match' : 'practice';
const scenesDir = config.SCENES_DIR
  ? fromRepository(config.SCENES_DIR)
  : defaultScenesDir(fromRepository(config.STL_DATA_DIR));

/** Without STL_DATA_DIR: practice scenes. With it but without an index: stop, rather than quietly show fiction. */
function chooseScenes(): SceneSource {
  if (kind === 'practice') return practiceScenes;
  if (config.NODE_ENV === 'production')
    throw new Error('A production server must not have STL_DATA_DIR: the match data is licensed (ADR 0005).');
  const index = readSceneIndex(scenesDir);
  log.info(
    `${index.length} match scenes from ${scenesDir}. Licensed data: do not expose this server in public.`,
  );
  return matchScenes(index);
}

function openDatabase(): SqliteRooms {
  const path = config.DB_PATH ? fromRepository(config.DB_PATH) : defaultDatabase(kind, scenesDir);
  const rooms = SqliteRooms.open(path, kind);
  log.info(`Sessions are saved in ${path}`);
  return rooms;
}

function orStop<T>(start: () => T): T {
  try {
    return start();
  } catch (error) {
    log.fatal(error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
}

const scenes = orStop(chooseScenes);
const rooms = orStop(openDatabase);
const service = new RoomService({
  rooms,
  scenes,
  clock: { now: () => Date.now() },
  secrets: nodeSecrets,
  feed: new MemoryFeed(),
  keepDays: config.KEEP_SESSIONS_DAYS || null,
});
const app = createApp({
  service,
  sceneKind: kind,
  trustProxy: config.TRUST_PROXY === 'true',
  onError: (error) => {
    log.error({ err: error }, 'unexpected error');
  },
  ...(existsSync(config.WEB_DIST) ? { webDist: config.WEB_DIST } : {}),
});

const server = app.listen(config.PORT, () => {
  log.info(`Same Page on http://localhost:${config.PORT}`);
});
service.prune();
const cleaning = setInterval(() => service.prune(), 60 * 60 * 1000);
for (const signal of ['SIGTERM', 'SIGINT'] as const)
  process.once(signal, () => {
    clearInterval(cleaning);
    server.close(() => {
      rooms.close();
    });
    server.closeAllConnections();
  });
