import { type Room } from '../domain/room';
import { type LibraryScene } from './library';

export interface RoomRepository {
  find(code: string): Room | undefined;
  save(room: Room): void;
  delete(code: string): void;
  /**
   * Forget open rooms, and finished ones, created before these moments. `null` keeps every finished one.
   * Returns how many open rooms are left.
   */
  prune(openBefore: number, finishedBefore: number | null): number;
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
