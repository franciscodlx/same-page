import { ROLES, type Answer, type Role } from '@same-page/core';
import {
  fillWithPractice,
  finish,
  freeSeat,
  openNextScene,
  reveal,
  submitAnswer,
  takeSeat,
  type Room,
} from '../domain/room';
import {
  choiceOf,
  idOf,
  inPlayOrder,
  libraryView,
  matching,
  SCENES_PER_ROOM,
  suggest,
  type LibraryScene,
  type LibraryView,
  type SceneChoice,
  type SceneFilter,
} from './library';
import { type ChangeFeed, type Clock, type RoomRepository, type SceneSource, type Secrets } from './ports';
import { coachView, playerView, roomView, type CoachView, type PlayerView, type RoomView } from './views';

export class RoomNotFound extends Error {}
export class NotAllowed extends Error {}
export class TooManyRooms extends Error {}
/** The library was rebuilt since the coach chose, or nothing matches the filter. */
export class UnknownScene extends Error {}

export const ROOM_TTL_MS = 6 * 60 * 60 * 1000;
/** More than one address can open in six hours, so nobody fills the server alone (ADR 0010). */
const MAX_ROOMS = 2000;
const DAY_MS = 24 * 60 * 60 * 1000;

export interface RoomOptions extends SceneFilter {
  readonly secondsPerScene: number | null;
  /** What the coach chose. Without it, the room gets a suggestion for the filter. */
  readonly sceneIds?: readonly string[] | undefined;
}

export interface SuggestOptions extends SceneFilter {
  readonly count: number;
  /** Already on the list: the new ones should not repeat their series. */
  readonly keep: readonly string[];
  /** Turned down before. */
  readonly avoid: readonly string[];
}

export interface RoomServiceDeps {
  readonly rooms: RoomRepository;
  readonly scenes: SceneSource;
  readonly clock: Clock;
  readonly secrets: Secrets;
  readonly feed: ChangeFeed;
  /** Days a finished session is kept. `null`: until its coach deletes it. */
  readonly keepDays?: number | null;
  /** Open rooms at the same time. */
  readonly maxRooms?: number;
}

export class RoomService {
  constructor(private readonly deps: RoomServiceDeps) {}

  library(opponentId?: string): LibraryView {
    const { scenes } = this.deps;
    return libraryView(scenes.scenes(), scenes.fictional, opponentId);
  }

  suggest({ count, keep, avoid, ...filter }: SuggestOptions): SceneChoice[] {
    const { scenes } = this.deps;
    const candidates = matching(scenes.scenes(), filter).filter(
      (item) => !keep.includes(idOf(item)) && !avoid.includes(idOf(item)),
    );
    return suggest(candidates, count, () => scenes.random(), this.pick(keep)).map(choiceOf);
  }

  create({ secondsPerScene, sceneIds, ...filter }: RoomOptions): { code: string; coachToken: string } {
    const { rooms, secrets, clock, scenes } = this.deps;
    const matches = matching(scenes.scenes(), filter);
    const chosen = sceneIds ? this.pick(sceneIds) : suggest(matches, SCENES_PER_ROOM, () => scenes.random());
    if (chosen.length === 0 || chosen.some((item) => !matches.includes(item))) throw new UnknownScene();
    if (this.prune() >= (this.deps.maxRooms ?? MAX_ROOMS)) throw new TooManyRooms();
    let code = secrets.roomCode();
    while (rooms.find(code)) code = secrets.roomCode();
    const coachToken = secrets.token();
    rooms.save({
      code,
      coachTokenHash: secrets.hash(coachToken),
      createdAt: clock.now(),
      secondsPerScene,
      scenes: inPlayOrder(chosen).map(({ scene }) => scene),
      opponent: (filter.opponentId && chosen[0]?.scene.opponent) || null,
      fictional: scenes.fictional,
      seats: {},
      rounds: [],
      finished: false,
    });
    return { code, coachToken };
  }

  /** Forgets what has expired. Returns how many open rooms are left. */
  prune(): number {
    const now = this.deps.clock.now();
    const { keepDays } = this;
    return this.deps.rooms.prune(now - ROOM_TTL_MS, keepDays === null ? null : now - keepDays * DAY_MS);
  }

  get keepDays(): number | null {
    return this.deps.keepDays ?? null;
  }

  /** The coach can take the nicknames and answers back at any time. */
  forget(code: string, token: string): void {
    this.asCoach(code, token);
    this.deps.rooms.delete(code);
    this.deps.feed.publish(code);
  }

  look(code: string): RoomView {
    return roomView(this.liveRoom(code), this.deps.clock.now());
  }

  join(code: string, role: Role, name: string): { playerToken: string } {
    const playerToken = this.deps.secrets.token();
    this.save(takeSeat(this.liveRoom(code), role, { name, tokenHash: this.deps.secrets.hash(playerToken) }));
    return { playerToken };
  }

  coach(code: string, token: string): CoachView {
    return coachView(this.asCoach(code, token), this.deps.clock.now());
  }

  player(code: string, token: string): PlayerView {
    const { room, role } = this.asPlayer(code, token);
    return playerView(room, role, this.deps.clock.now());
  }

  answer(code: string, token: string, answer: Answer): PlayerView {
    const { room, role } = this.asPlayer(code, token);
    const now = this.deps.clock.now();
    return playerView(this.save(submitAnswer(room, role, answer, now)), role, now);
  }

  fillWithPractice(code: string, token: string): CoachView {
    return this.command(code, token, fillWithPractice);
  }

  freeSeat(code: string, token: string, role: Role): CoachView {
    return this.command(code, token, (room) => freeSeat(room, role));
  }

  next(code: string, token: string): CoachView {
    return this.command(code, token, (room) => openNextScene(room, this.deps.clock.now()));
  }

  reveal(code: string, token: string): CoachView {
    return this.command(code, token, reveal);
  }

  finish(code: string, token: string): CoachView {
    return this.command(code, token, finish);
  }

  watch(code: string, listener: () => void): () => void {
    this.liveRoom(code);
    return this.deps.feed.subscribe(code, listener);
  }

  private command(code: string, token: string, change: (room: Room) => Room): CoachView {
    return coachView(this.save(change(this.asCoach(code, token))), this.deps.clock.now());
  }

  private save(room: Room): Room {
    this.deps.rooms.save(room);
    this.deps.feed.publish(room.code);
    return room;
  }

  private pick(ids: readonly string[]): LibraryScene[] {
    const byId = new Map(this.deps.scenes.scenes().map((item) => [idOf(item), item]));
    return [...new Set(ids)].map((id) => {
      const item = byId.get(id);
      if (!item) throw new UnknownScene();
      return item;
    });
  }

  private expired(room: Room): boolean {
    return this.deps.clock.now() - room.createdAt > ROOM_TTL_MS;
  }

  /** For anyone with the code. Five letters can be guessed, so after six hours they open nothing (ADR 0008). */
  private liveRoom(code: string): Room {
    const room = this.deps.rooms.find(code);
    if (!room || this.expired(room)) throw new RoomNotFound();
    return room;
  }

  /** A finished session never expires for its coach. */
  private asCoach(code: string, token: string): Room {
    const room = this.deps.rooms.find(code);
    if (!room || (!room.finished && this.expired(room))) throw new RoomNotFound();
    if (this.deps.secrets.hash(token) !== room.coachTokenHash) throw new NotAllowed();
    return room;
  }

  private asPlayer(code: string, token: string): { room: Room; role: Role } {
    const room = this.liveRoom(code);
    const hash = this.deps.secrets.hash(token);
    const role = ROLES.find((r) => room.seats[r]?.tokenHash === hash);
    if (!role) throw new NotAllowed();
    return { room, role };
  }
}
