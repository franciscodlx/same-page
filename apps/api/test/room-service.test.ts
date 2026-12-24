import { LANGS, ROLES, TEXTS, write } from '@same-page/core';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NotAllowed, ROOM_TTL_MS, RoomNotFound, TooManyRooms } from '../src/application/room-service';
import { GRACE_MS } from '../src/domain/room';
import { practiceScenes } from '../src/infrastructure/practice-scenes';
import { contest, makeService } from './support';

type Setup = ReturnType<typeof makeService>;
let service: Setup['service'];
let clock: Setup['clock'];
let code: string;
let coach: string;

beforeEach(() => {
  ({ service, clock } = makeService());
  ({ code, coachToken: coach } = service.create({ secondsPerScene: 45 }));
});
const join = (role: (typeof ROLES)[number]) => service.join(code, role, `P-${role}`).playerToken;

describe('seats', () => {
  it('gives each role to one person', () => {
    join('mid');
    expect(() => join('mid')).toThrow('seat_taken');
    expect(service.look(code).seats.find((s) => s.role === 'mid')).toEqual({
      role: 'mid',
      name: 'P-mid',
      practice: false,
    });
  });

  it('lets the coach free the seat of a dead phone, and the old phone is out', () => {
    const old = join('mid');
    service.freeSeat(code, coach, 'mid');
    expect(() => service.player(code, old)).toThrow(NotAllowed);
    expect(service.player(code, join('mid')).role).toBe('mid');
  });

  it('needs two people, and practice teammates count', () => {
    join('top');
    expect(() => service.next(code, coach)).toThrow('need_two_players');
    service.fillWithPractice(code, coach);
    expect(service.next(code, coach).scene?.participants).toEqual(ROLES);
  });

  it('someone who sits down during a scene plays from the next one', () => {
    join('top');
    join('mid');
    service.next(code, coach);
    const late = join('bot');
    expect(() => service.answer(code, late, contest)).toThrow('not_in_scene');
    service.reveal(code, coach);
    expect(service.next(code, coach).scene?.participants).toEqual(['top', 'mid', 'bot']);
  });
});

describe('blind answers', () => {
  it('nobody, not even the coach, sees answers or the outcome before the reveal', () => {
    const top = join('top');
    const mid = join('mid');
    service.fillWithPractice(code, coach);
    service.next(code, coach);
    service.answer(code, top, { ...contest, call: 'trade', spot: 'their_base' });

    for (const view of [service.look(code), service.player(code, mid), service.coach(code, coach)]) {
      expect(view.scene?.answeredRoles).toContain('top');
      expect(view.scene?.reveal).toBeNull();
      const text = JSON.stringify(view);
      expect(text).not.toMatch(/their_base|teammateSpot|confidence|outcome|misreads/);
    }
    expect(service.player(code, top).myAnswer?.spot).toBe('their_base');
  });

  it('shows everyone the same thing after the reveal', () => {
    const top = join('top');
    service.fillWithPractice(code, coach);
    service.next(code, coach);
    service.answer(code, top, contest);
    const { scene } = service.reveal(code, coach);
    expect(scene?.reveal?.answers.top).toEqual(contest);
    expect(service.player(code, top).scene?.reveal).toEqual(scene?.reveal);
  });

  it('never sends tokens or their hashes', () => {
    join('top');
    expect(JSON.stringify(service.coach(code, coach))).not.toMatch(/token/i);
  });
});

describe('scenes nobody has opened', () => {
  it('are in no view and no language: not in the lobby, not during another scene, not at the end', () => {
    const top = join('top');
    service.fillWithPractice(code, coach);
    const texts = practiceScenes
      .scenes()
      .map(({ scene: { brief, outcome } }) => [
        brief.id,
        ...LANGS.flatMap((lang) =>
          [brief.title, ...brief.situation, ...outcome].map((line) => write(line, TEXTS[lang])),
        ),
      ]);
    const views = () =>
      [service.look(code), service.player(code, top), service.coach(code, coach)].map((v) =>
        JSON.stringify(v),
      );
    const expectOnly = (opened: number) => {
      for (const view of views())
        texts.forEach((lines, i) => {
          if (i >= opened) for (const line of lines) expect(view).not.toContain(line);
        });
    };

    expect(service.look(code).totalScenes).toBe(5);
    expectOnly(0);
    service.next(code, coach);
    expect(service.coach(code, coach).scene?.brief.title).toMatchObject({ en: texts[0]?.[1] });
    expectOnly(1);
    service.reveal(code, coach);
    expectOnly(1);
    service.finish(code, coach);
    expectOnly(1);
  });
});

describe('answering', () => {
  it('can be changed until the time is up, with a short grace', () => {
    const top = join('top');
    join('mid');
    service.next(code, coach);
    service.answer(code, top, contest);
    clock.time += 45_000 + GRACE_MS;
    expect(service.answer(code, top, { ...contest, call: 'trade' }).myAnswer?.call).toBe('trade');
    clock.time += 1;
    expect(() => service.answer(code, top, contest)).toThrow('too_late');
  });

  it('has no deadline when the coach turned the timer off', () => {
    const room = service.create({ secondsPerScene: null });
    const top = service.join(room.code, 'top', 'A').playerToken;
    service.join(room.code, 'mid', 'B');
    expect(service.next(room.code, room.coachToken).scene?.deadline).toBeNull();
    clock.time += 3_600_000;
    expect(service.answer(room.code, top, contest).myAnswer).toEqual(contest);
  });

  it('rejects a call that is not on the list and answers outside a scene', () => {
    const top = join('top');
    join('mid');
    expect(() => service.answer(code, top, contest)).toThrow('no_open_scene');
    service.next(code, coach);
    expect(() => service.answer(code, top, { ...contest, call: 'surrender' })).toThrow('unknown_call');
  });
});

describe('the session', () => {
  it('goes through every scene and ends with what to review first', () => {
    service.fillWithPractice(code, coach);
    const total = service.look(code).totalScenes;
    for (let i = 0; i < total; i++) {
      service.next(code, coach);
      expect(() => service.next(code, coach)).toThrow('scene_open');
      service.reveal(code, coach);
    }
    expect(() => service.next(code, coach)).toThrow('no_more_scenes');
    const { phase, review, scene } = service.finish(code, coach);
    expect(phase).toBe('finished');
    expect(scene).toBeNull();
    expect(review.map((r) => [r.brief.id, r.alignment.status])).toEqual([
      ['baron-behind', 'split'],
      ['second-dragon', 'split'],
      ['baron-vision', 'split'],
      ['split-push', 'close'],
      ['herald-or-plates', 'together'],
    ]);
    expect(() => service.next(code, coach)).toThrow('room_finished');
    expect(() => join('top')).toThrow('room_finished');
  });

  it('drops a scene that was never revealed', () => {
    service.fillWithPractice(code, coach);
    service.next(code, coach);
    expect(service.finish(code, coach).review).toEqual([]);
  });
});

describe('access', () => {
  it('only the coach token runs the room', () => {
    const top = join('top');
    for (const token of ['', 'nope', top]) expect(() => service.next(code, token)).toThrow(NotAllowed);
    expect(() => service.player(code, coach)).toThrow(NotAllowed);
    expect(() => service.look('ZZZZZ')).toThrow(RoomNotFound);
  });

  it('nobody can sign in as a practice teammate', () => {
    service.fillWithPractice(code, coach);
    expect(() => service.player(code, '')).toThrow(NotAllowed);
  });
});

describe('housekeeping', () => {
  it('limits rooms and forgets old ones', () => {
    ({ service, clock } = makeService(undefined, undefined, { maxRooms: 3 }));
    ({ code } = service.create({ secondsPerScene: null }));
    for (let i = 1; i < 3; i++) service.create({ secondsPerScene: null });
    expect(() => service.create({ secondsPerScene: null })).toThrow(TooManyRooms);
    clock.time += ROOM_TTL_MS + 1;
    service.create({ secondsPerScene: null });
    expect(() => service.look(code)).toThrow(RoomNotFound);
  });

  it('tells watchers that the room changed until they leave', () => {
    const listener = vi.fn();
    const stop = service.watch(code, listener);
    join('top');
    stop();
    join('mid');
    expect(listener).toHaveBeenCalledOnce();
  });
});
