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
import { type ChangeFeed, type Clock, type RoomRepository, type SceneSource, type Secrets } from './ports';
import { coachView, playerView, roomView, type CoachView, type PlayerView, type RoomView } from './views';

export class RoomNotFound extends Error {}
export class NotAllowed extends Error {}
export class TooManyRooms extends Error {}

export const ROOM_TTL_MS = 6 * 60 * 60 * 1000;
export const MAX_ROOMS = 500;

export interface RoomServiceDeps {
  readonly rooms: RoomRepository;
  readonly scenes: SceneSource;
  readonly clock: Clock;
  readonly secrets: Secrets;
  readonly feed: ChangeFeed;
}

export class RoomService {
  constructor(private readonly deps: RoomServiceDeps) {}

  create(secondsPerScene: number | null): { code: string; coachToken: string } {
    const { rooms, secrets, clock, scenes } = this.deps;
    if (rooms.prune(clock.now() - ROOM_TTL_MS) >= MAX_ROOMS) throw new TooManyRooms();
    let code = secrets.roomCode();
    while (rooms.find(code)) code = secrets.roomCode();
    const coachToken = secrets.token();
    rooms.save({
      code,
      coachTokenHash: secrets.hash(coachToken),
      createdAt: clock.now(),
      secondsPerScene,
      scenes: scenes.scenes(),
      seats: {},
      rounds: [],
      finished: false,
    });
    return { code, coachToken };
  }

  look(code: string): RoomView {
    return roomView(this.room(code), this.deps.clock.now());
  }

  join(code: string, role: Role, name: string): { playerToken: string } {
    const playerToken = this.deps.secrets.token();
    this.save(takeSeat(this.room(code), role, { name, tokenHash: this.deps.secrets.hash(playerToken) }));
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
    this.room(code);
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

  private room(code: string): Room {
    const room = this.deps.rooms.find(code);
    if (!room) throw new RoomNotFound();
    return room;
  }

  private asCoach(code: string, token: string): Room {
    const room = this.room(code);
    if (this.deps.secrets.hash(token) !== room.coachTokenHash) throw new NotAllowed();
    return room;
  }

  private asPlayer(code: string, token: string): { room: Room; role: Role } {
    const room = this.room(code);
    const hash = this.deps.secrets.hash(token);
    const role = ROLES.find((r) => room.seats[r]?.tokenHash === hash);
    if (!role) throw new NotAllowed();
    return { room, role };
  }
}
