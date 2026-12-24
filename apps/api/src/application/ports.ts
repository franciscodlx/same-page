import { type Room } from '../domain/room';
import { type LibraryScene } from './library';

export interface RoomRepository {
  find(code: string): Room | undefined;
  save(room: Room): void;
  /** Forget open rooms created before this moment; returns how many open rooms are left. Finished ones stay. */
  prune(createdBefore: number): number;
}

export interface SceneSource {
  readonly fictional: boolean;
  scenes(): readonly LibraryScene[];
  /** 0 to 1, to vary the suggestions. */
  random(): number;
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
