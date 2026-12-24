import { type AddressInfo } from 'node:net';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/presentation/app';
import { contest, makeService } from './support';

const onError = vi.fn();
let app: ReturnType<typeof createApp>;
let service: ReturnType<typeof makeService>['service'];
beforeEach(() => {
  onError.mockClear();
  ({ service } = makeService());
  app = createApp({ service, onError, heartbeatMs: 10 });
});

describe('HTTP', () => {
  it('plays a scene end to end', async () => {
    const created = await request(app).post('/api/rooms').send({ secondsPerScene: 45 }).expect(201);
    const { code, coachToken } = created.body as { code: string; coachToken: string };
    const room = `/api/rooms/${code}`;
    const coach = { authorization: `Bearer ${coachToken}` };
    const joined = await request(app).post(`${room}/seats`).send({ role: 'top', name: ' Ana ' }).expect(201);
    const player = { authorization: `Bearer ${joined.body.playerToken}` };

    await request(app).post(`${room}/practice`).set(coach).expect(200);
    await request(app).post(`${room}/next`).set(coach).expect(200);
    await request(app).put(`${room}/answer`).set(player).send(contest).expect(200);
    const revealed = await request(app).post(`${room}/reveal`).set(coach).expect(200);
    expect(revealed.body.scene.reveal.alignment.answered).toBe(5);
    const mine = await request(app).get(`${room}/player`).set(player).expect(200);
    expect(mine.body).toMatchObject({ role: 'top', phase: 'revealed' });
    await request(app).delete(`${room}/seats/top`).set(coach).expect(200);
    await request(app).get(`${room}/coach`).set(coach).expect(200);
    await request(app).post(`${room}/finish`).set(coach).expect(200);
  });

  it('accepts the code in lower case and hides framework details', async () => {
    const { code } = service.create({ secondsPerScene: null });
    const res = await request(app).get(`/api/rooms/${code.toLowerCase()}`).expect(200);
    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.headers['cache-control']).toBe('no-store');
  });

  it('answers problems with a code and no internals', async () => {
    const { code } = service.create({ secondsPerScene: null });
    const cases = [
      [request(app).get('/api/rooms/ZZZZZ'), 404, 'room_not_found'],
      [request(app).get('/api/nothing'), 404, 'not_found'],
      [request(app).post(`/api/rooms/${code}/next`), 403, 'not_allowed'],
      [request(app).post('/api/rooms').send({ secondsPerScene: 1 }), 400, 'bad_request'],
      [request(app).post(`/api/rooms/${code}/seats`).send({ role: 'coach', name: 'x' }), 400, 'bad_request'],
      [request(app).post('/api/rooms').type('json').send('{broken'), 400, 'bad_request'],
    ] as const;
    for (const [call, status, error] of cases) {
      const res = await call;
      expect([res.status, res.body]).toEqual([status, { error }]);
    }
    expect(onError).not.toHaveBeenCalled();
  });

  it('reports an unexpected failure without showing it', async () => {
    vi.spyOn(service, 'look').mockImplementation(() => {
      throw new Error('secret detail');
    });
    const res = await request(app).get('/api/rooms/AAAAA');
    expect([res.status, res.body]).toEqual([500, { error: 'internal' }]);
    expect(onError).toHaveBeenCalledOnce();
  });

  it('streams that something changed, without data', async () => {
    const { code } = service.create({ secondsPerScene: null });
    const server = app.listen(0);
    try {
      const { port } = server.address() as AddressInfo;
      const abort = new AbortController();
      const res = await fetch(`http://localhost:${port}/api/rooms/${code}/events`, { signal: abort.signal });
      expect(res.headers.get('content-type')).toContain('text/event-stream');
      const reader = res.body!.pipeThrough(new TextDecoderStream()).getReader();
      service.join(code, 'top', 'Ana');
      let text = '';
      while (!(text.includes('changed') && text.includes('still here')))
        text += (await reader.read()).value ?? '';
      expect(text).toContain('event: changed\ndata: {}\n\n');
      expect(text).not.toContain('Ana');
      abort.abort();
    } finally {
      server.closeAllConnections();
      server.close();
    }
  });
});
