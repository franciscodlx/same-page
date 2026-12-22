import { type Room, type Scene } from '../domain/room';

export interface RoomRepository {
  find(code: string): Room | undefined;
  save(room: Room): void;
  /** Forget rooms created before this moment; returns how many are left. */
  prune(createdBefore: number): number;
}

export interface SceneSource {
  scenes(): readonly Scene[];
}

export interface Clock {
  now(): number;
}

export interface Secrets {
  roomCode(): string;
  token(): string;
  hash(token: string): string;
}

/** Tells listeners that a room changed, never what changed. */
export interface ChangeFeed {
  publish(code: string): void;
  subscribe(code: string, listener: () => void): () => void;
}
