import { type RequestHandler } from 'express';
import { rateLimit, type Options } from 'express-rate-limit';

const MINUTE = 60_000;
/** Open event streams. A room has six, and a few more while phones reconnect. */
export const MAX_STREAMS = 1000;
export const MAX_STREAMS_PER_ROOM = 40;

/** A whole team shares one address at a gaming house or an event, so these are generous (ADR 0010). */
export function limits(): Record<'everything' | 'misses' | 'newRooms', RequestHandler> {
  const limit = (options: Partial<Options>) =>
    rateLimit({
      standardHeaders: 'draft-8',
      legacyHeaders: false,
      message: { error: 'too_many_requests' },
      ...options,
    });
  return {
    everything: limit({ windowMs: MINUTE, limit: 1200 }),
    /** Five letters can be guessed. Only answers that say "no such room" or "not yours" count. */
    misses: limit({
      windowMs: 10 * MINUTE,
      limit: 100,
      skipSuccessfulRequests: true,
      requestWasSuccessful: (_req, res) => res.statusCode !== 404 && res.statusCode !== 403,
    }),
    newRooms: limit({ windowMs: 60 * MINUTE, limit: 60 }),
  };
}
