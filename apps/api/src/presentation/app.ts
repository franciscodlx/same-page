import { OBJECTIVE_KINDS, ROLES, ZONE_IDS } from '@same-page/core';
import express, { type ErrorRequestHandler, type Express, type Request, type Response } from 'express';
import helmet from 'helmet';
import { z } from 'zod';
import { SCENES_PER_ROOM } from '../application/library';
import {
  NotAllowed,
  RoomNotFound,
  TooManyRooms,
  UnknownScene,
  type RoomService,
} from '../application/room-service';
import { RoomError } from '../domain/room';
import { limits, MAX_STREAMS, MAX_STREAMS_PER_ROOM } from './limits';
import { choicesFor, viewFor } from './older-screens';

const roleSchema = z.enum(ROLES);
const idSchema = z.string().min(1).max(40);
const filterSchema = z.object({
  opponentId: idSchema.optional(),
  kind: z.enum(OBJECTIVE_KINDS).optional(),
});
const createSchema = filterSchema.extend({
  secondsPerScene: z.number().int().min(15).max(300).nullable(),
  sceneIds: z.array(idSchema).min(1).max(SCENES_PER_ROOM).optional(),
});
const suggestSchema = filterSchema.extend({
  count: z.number().int().min(1).max(SCENES_PER_ROOM),
  keep: z.array(idSchema).max(SCENES_PER_ROOM).default([]),
  avoid: z.array(idSchema).max(100).default([]),
});
const joinSchema = z.object({ role: roleSchema, name: z.string().trim().min(1).max(24) });
const answerSchema = z.object({
  call: z.string().max(40),
  spot: z.enum(ZONE_IDS),
  teammateSpot: z.enum(ZONE_IDS),
  confidence: z.enum(['sure', 'unsure']),
});

export interface AppOptions {
  readonly service: RoomService;
  readonly onError: (error: unknown) => void;
  /** Lets tools such as the screenshot script refuse to work with licensed scenes. */
  readonly sceneKind?: 'practice' | 'match';
  readonly webDist?: string;
  readonly heartbeatMs?: number;
  /** Only when nothing but our own proxy can reach the port. */
  readonly trustProxy?: boolean;
}

const codeOf = (req: Request) => String(req.params['code']).toUpperCase();
const tokenOf = (req: Request) => /^Bearer (\S+)$/.exec(req.get('authorization') ?? '')?.[1] ?? '';

export function createApp({
  service,
  onError,
  webDist,
  sceneKind = 'practice',
  heartbeatMs = 25_000,
  trustProxy = false,
}: AppOptions): Express {
  const app = express();
  app.disable('x-powered-by');
  if (trustProxy) app.set('trust proxy', 'loopback, uniquelocal');
  app.use(helmet({ contentSecurityPolicy: { directives: { upgradeInsecureRequests: null } } }));
  app.use(express.json({ limit: '4kb' }));

  app.get('/healthz', (_req, res) => {
    res.json({ ok: true, scenes: sceneKind });
  });

  const api = express.Router();
  const { everything, misses, newRooms } = limits();
  api.use(everything, misses);
  api.use((_req, res, next) => {
    res.set('cache-control', 'no-store');
    next();
  });

  api.get('/about', (_req, res) => {
    res.json({ keepDays: service.keepDays });
  });

  // For the coach, before a room exists. Neither answer names a match or an outcome.
  api.get('/library', (req, res) => {
    res.json(service.library(filterSchema.parse(req.query).opponentId));
  });
  api.post('/library/suggestions', (req, res) => {
    res.json(choicesFor(req, service.suggest(suggestSchema.parse(req.body))));
  });

  api.post('/rooms', newRooms, (req, res) => {
    res.status(201).json(service.create(createSchema.parse(req.body)));
  });
  api.get('/rooms/:code', (req, res) => {
    res.json(viewFor(req, service.look(codeOf(req))));
  });
  api.post('/rooms/:code/seats', (req, res) => {
    const { role, name } = joinSchema.parse(req.body);
    res.status(201).json(service.join(codeOf(req), role, name));
  });
  api.get('/rooms/:code/player', (req, res) => {
    res.json(viewFor(req, service.player(codeOf(req), tokenOf(req))));
  });
  api.put('/rooms/:code/answer', (req, res) => {
    res.json(viewFor(req, service.answer(codeOf(req), tokenOf(req), answerSchema.parse(req.body))));
  });

  api.get('/rooms/:code/coach', (req, res) => {
    res.json(viewFor(req, service.coach(codeOf(req), tokenOf(req))));
  });
  api.post('/rooms/:code/practice', (req, res) => {
    res.json(viewFor(req, service.fillWithPractice(codeOf(req), tokenOf(req))));
  });
  api.post('/rooms/:code/next', (req, res) => {
    res.json(viewFor(req, service.next(codeOf(req), tokenOf(req))));
  });
  api.post('/rooms/:code/reveal', (req, res) => {
    res.json(viewFor(req, service.reveal(codeOf(req), tokenOf(req))));
  });
  api.post('/rooms/:code/finish', (req, res) => {
    res.json(viewFor(req, service.finish(codeOf(req), tokenOf(req))));
  });
  api.delete('/rooms/:code', (req, res) => {
    service.forget(codeOf(req), tokenOf(req));
    res.status(204).end();
  });
  api.delete('/rooms/:code/seats/:role', (req, res) => {
    res.json(viewFor(req, service.freeSeat(codeOf(req), tokenOf(req), roleSchema.parse(req.params.role))));
  });

  // The stream only says "something changed". Each client then asks for its own view with its own token,
  // so an answer can never leak through a shared channel (ADR 0002).
  const streams = new Map<string, number>();
  let open = 0;
  api.get('/rooms/:code/events', (req, res) => {
    const code = codeOf(req);
    const inRoom = streams.get(code) ?? 0;
    if (open >= MAX_STREAMS || inRoom >= MAX_STREAMS_PER_ROOM) {
      res.status(503).json({ error: 'too_many_requests' });
      return;
    }
    streamChanges(service, req, res, heartbeatMs);
    open++;
    streams.set(code, inRoom + 1);
    req.on('close', () => {
      open--;
      const left = (streams.get(code) ?? 1) - 1;
      if (left > 0) streams.set(code, left);
      else streams.delete(code);
    });
  });

  api.use((_req, res) => {
    res.status(404).json({ error: 'not_found' });
  });
  app.use('/api', api);

  if (webDist) {
    app.use(express.static(webDist, { index: false }));
    app.get('/{*path}', (_req, res) => {
      // Without `no-transform`, Cloudflare adds its analytics script to the page. Our policy blocks it, but the page
      // says "no tracking", so it should not even be asked for.
      res.set('cache-control', 'public, max-age=0, no-transform');
      res.sendFile('index.html', { root: webDist, cacheControl: false });
    });
  }

  app.use(errorHandler(onError));
  return app;
}

function streamChanges(service: RoomService, req: Request, res: Response, heartbeatMs: number): void {
  const stop = service.watch(codeOf(req), () => res.write('event: changed\ndata: {}\n\n'));
  res.set({ 'content-type': 'text/event-stream', 'x-accel-buffering': 'no' });
  res.write('retry: 1000\n\n');
  const heartbeat = setInterval(() => res.write(': still here\n\n'), heartbeatMs);
  req.on('close', () => {
    clearInterval(heartbeat);
    stop();
  });
}

const errorHandler =
  (onError: (error: unknown) => void): ErrorRequestHandler =>
  (error: unknown, _req, res, next) => {
    if (res.headersSent) {
      next(error);
      return;
    }
    const { status, code } = describe(error);
    if (status === 500) onError(error);
    res.status(status).json({ error: code });
  };

function describe(error: unknown): { status: number; code: string } {
  if (error instanceof RoomError) return { status: 409, code: error.code };
  if (error instanceof RoomNotFound) return { status: 404, code: 'room_not_found' };
  if (error instanceof NotAllowed) return { status: 403, code: 'not_allowed' };
  if (error instanceof UnknownScene) return { status: 409, code: 'unknown_scene' };
  if (error instanceof TooManyRooms) return { status: 503, code: 'too_many_rooms' };
  if (error instanceof z.ZodError) return { status: 400, code: 'bad_request' };
  // body-parser errors (broken or oversized JSON) carry their own 4xx status.
  const status = error instanceof Error && 'status' in error ? Number(error.status) : 500;
  return status >= 400 && status < 500 ? { status, code: 'bad_request' } : { status: 500, code: 'internal' };
}
