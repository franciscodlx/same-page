import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import pino from 'pino';
import { z } from 'zod';
import { RoomService } from '../application/room-service';
import { MemoryFeed, MemoryRooms, nodeSecrets } from '../infrastructure/memory';
import {
  defaultScenesDir,
  fromRepository,
  matchScenes,
  readSceneIndex,
} from '../infrastructure/grid/scene-index';
import { practiceScenes } from '../infrastructure/practice-scenes';
import { createApp } from '../presentation/app';

const config = z
  .object({
    PORT: z.coerce.number().int().default(7360),
    LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
    STL_DATA_DIR: z.string().default(''),
    SCENES_DIR: z.string().default(''),
    WEB_DIST: z.string().default(resolve(import.meta.dirname, '../../../web/dist')),
  })
  .parse(process.env);

const log = pino({ level: config.LOG_LEVEL });

/** Without STL_DATA_DIR: practice scenes. With it but without an index: stop, rather than quietly show fiction. */
function chooseScenes() {
  if (!config.STL_DATA_DIR) return practiceScenes;
  const dir = config.SCENES_DIR
    ? fromRepository(config.SCENES_DIR)
    : defaultScenesDir(fromRepository(config.STL_DATA_DIR));
  try {
    const index = readSceneIndex(dir);
    log.info(`${index.length} match scenes from ${dir}. Licensed data: do not expose this server in public.`);
    return matchScenes(index);
  } catch (error) {
    log.fatal(error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
}

const service = new RoomService({
  rooms: new MemoryRooms(),
  scenes: chooseScenes(),
  clock: { now: () => Date.now() },
  secrets: nodeSecrets,
  feed: new MemoryFeed(),
});
const app = createApp({
  service,
  sceneKind: config.STL_DATA_DIR ? 'match' : 'practice',
  onError: (error) => {
    log.error({ err: error }, 'unexpected error');
  },
  ...(existsSync(config.WEB_DIST) ? { webDist: config.WEB_DIST } : {}),
});

const server = app.listen(config.PORT, () => {
  log.info(`Same Page on http://localhost:${config.PORT}`);
});
for (const signal of ['SIGTERM', 'SIGINT'] as const)
  process.once(signal, () => {
    server.close();
    server.closeAllConnections();
  });
