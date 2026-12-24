import { createHash, randomBytes, randomInt } from 'node:crypto';
import { EventEmitter } from 'node:events';
import { type ChangeFeed, type Secrets } from '../application/ports';

export class MemoryFeed implements ChangeFeed {
  private readonly emitter = new EventEmitter().setMaxListeners(0);

  publish(code: string): void {
    this.emitter.emit(`room:${code}`);
  }

  subscribe(code: string, listener: () => void): () => void {
    this.emitter.on(`room:${code}`, listener);
    return () => this.emitter.off(`room:${code}`, listener);
  }
}

/** No vowels or look-alikes: easy to read across a room, and never a word. */
const CODE_LETTERS = 'BCDFGHJKLMNPQRSTVWXZ';

export const nodeSecrets: Secrets = {
  roomCode: () => Array.from({ length: 5 }, () => CODE_LETTERS[randomInt(CODE_LETTERS.length)]).join(''),
  token: () => randomBytes(24).toString('base64url'),
  hash: (token) => createHash('sha256').update(token).digest('hex'),
};
