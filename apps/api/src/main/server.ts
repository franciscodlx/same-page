import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import pino from 'pino';
import { z } from 'zod';
import { RoomService } from '../application/room-service';
import { MemoryFeed, MemoryRooms, nodeSecrets } from '../infrastructure/memory';
import { practiceScenes } from '../infrastructure/practice-scenes';
import { createApp } from '../presentation/app';

const config = z
  .object({
    PORT: z.coerce.number().int().default(7360),
    LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
    WEB_DIST: z.string().default(resolve(import.meta.dirname, '../../../web/dist')),
  })
  .parse(process.env);

const log = pino({ level: config.LOG_LEVEL });
const service = new RoomService({
  rooms: new MemoryRooms(),
  scenes: practiceScenes,
  clock: { now: () => Date.now() },
  secrets: nodeSecrets,
  feed: new MemoryFeed(),
});
const app = createApp({
  service,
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
