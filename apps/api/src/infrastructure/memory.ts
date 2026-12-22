import { createHash, randomBytes, randomInt } from 'node:crypto';
import { EventEmitter } from 'node:events';
import { type ChangeFeed, type RoomRepository, type Secrets } from '../application/ports';
import { type Room } from '../domain/room';

export class MemoryRooms implements RoomRepository {
  private readonly rooms = new Map<string, Room>();

  find(code: string): Room | undefined {
    return this.rooms.get(code);
  }

  save(room: Room): void {
    this.rooms.set(room.code, room);
  }

  prune(createdBefore: number): number {
    for (const [code, room] of this.rooms) if (room.createdAt < createdBefore) this.rooms.delete(code);
    return this.rooms.size;
  }
}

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
