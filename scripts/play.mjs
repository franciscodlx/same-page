// Plays whole sessions against a running server, with one coach and five players per room, each with an open event
// stream. One room is the check after a deployment; many are the load test. It deletes every room it makes.
//   node scripts/play.mjs https://samepage.franciscodlx.dev
//   node scripts/play.mjs http://localhost:7360 --rooms 50
import assert from 'node:assert/strict';
import { parseArgs } from 'node:util';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { rooms: { type: 'string', default: '1' } },
});
const base = (positionals[0] ?? 'http://localhost:7360').replace(/\/$/, '');
const rooms = Number(values.rooms);
const PLAYERS = ['top', 'jungle', 'mid', 'bot', 'support'];
const PATIENCE_MS = 15_000;
const requests = [];
const reveals = [];

/** `address` only matters on a local server that trusts its proxy: each room then counts as its own visitor. */
async function call(address, method, path, token, body) {
  const start = performance.now();
  const response = await fetch(`${base}/api${path}`, {
    method,
    headers: {
      'x-forwarded-for': address,
      // Like the web app: facts instead of English sentences (ADR 0011).
      'x-same-page-format': '2',
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...(body ? { 'content-type': 'application/json' } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const text = await response.text();
  requests.push(performance.now() - start);
  if (!response.ok)
    throw Object.assign(new Error(`${method} ${path}: ${response.status} ${text}`), {
      status: response.status,
    });
  return text ? JSON.parse(text) : null;
}

/** An event stream that counts the changes it hears about. */
async function listen(address, code) {
  const abort = new AbortController();
  const response = await fetch(`${base}/api/rooms/${code}/events`, {
    headers: { 'x-forwarded-for': address },
    signal: abort.signal,
  });
  assert.equal(response.status, 200, 'the event stream opens');
  const stream = { wake: () => undefined, close: () => abort.abort() };
  void (async () => {
    const decoder = new TextDecoder();
    for await (const chunk of response.body)
      if (decoder.decode(chunk).includes('event: changed')) stream.wake();
  })().catch(() => undefined);
  /** Like the web app: asks for the view on every change, until it is the one expected. */
  stream.until = async (view, expected) => {
    const deadline = Date.now() + PATIENCE_MS;
    for (;;) {
      const heard = new Promise((resolve, reject) => {
        const timer = setTimeout(
          () => reject(new Error('no event arrived')),
          Math.max(0, deadline - Date.now()),
        );
        stream.wake = () => {
          clearTimeout(timer);
          resolve();
        };
      });
      heard.catch(() => undefined);
      const current = await view();
      if (expected(current)) {
        stream.wake();
        return current;
      }
      await heard;
    }
  };
  return stream;
}

async function playRoom(index) {
  const address = `198.51.${Math.floor(index / 250)}.${(index % 250) + 1}`;
  const ask = (...args) => call(address, ...args);
  const { code, coachToken } = await ask('POST', '/rooms', undefined, { secondsPerScene: null });
  const room = `/rooms/${code}`;
  const streams = [];
  try {
    const tokens = await Promise.all(
      PLAYERS.map(
        async (role) => (await ask('POST', `${room}/seats`, undefined, { role, name: 'Check' })).playerToken,
      ),
    );
    const people = [
      () => ask('GET', `${room}/coach`, coachToken),
      ...tokens.map((token) => () => ask('GET', `${room}/player`, token)),
    ];
    streams.push(...(await Promise.all(people.map(() => listen(address, code)))));
    const everyone = (expected) => Promise.all(streams.map((stream, i) => stream.until(people[i], expected)));

    const { totalScenes } = await people[0]();
    for (let number = 1; number <= totalScenes; number++) {
      const opened = everyone((view) => view.scene?.number === number);
      await ask('POST', `${room}/next`, coachToken);
      const [view] = await opened;
      const call = view.scene.brief.options[number % 2].id;
      const answer = { call, spot: 'dragon_pit', teammateSpot: 'dragon_pit', confidence: 'sure' };
      await Promise.all(tokens.map((token) => ask('PUT', `${room}/answer`, token, answer)));
      const before = await people[0]();
      assert.equal(before.scene.answeredRoles.length, 5);
      assert.equal(before.scene.reveal, null);
      assert.doesNotMatch(
        JSON.stringify(before),
        /teammateSpot|"outcome"/,
        'answers stay hidden before the reveal',
      );

      const start = performance.now();
      const revealed = everyone((next) => next.scene?.number === number && next.scene.reveal !== null);
      await ask('POST', `${room}/reveal`, coachToken);
      for (const { scene } of await revealed) assert.equal(scene.reveal.alignment.status, 'together');
      reveals.push(performance.now() - start);
    }
    const { review } = await ask('POST', `${room}/finish`, coachToken);
    assert.equal(review.length, totalScenes);
  } finally {
    for (const stream of streams) stream.close();
    await ask('DELETE', room, coachToken);
  }
  await assert.rejects(ask('GET', room), { status: 404 });
}

async function checkPage() {
  const page = await fetch(base);
  assert.match(page.headers.get('content-security-policy') ?? '', /default-src 'self'/);
  const html = await page.text();
  const script = /src="(\/assets\/[^"]+\.js)"/.exec(html)?.[1];
  assert.ok(script, 'the built web app is served');
  assert.equal((await fetch(base + script)).status, 200);
  const health = await (await fetch(`${base}/healthz`)).json();
  return health.scenes;
}

const p = (list, share) => Math.round(list.toSorted((a, b) => a - b)[Math.ceil(list.length * share) - 1]);
const scenes = await checkPage();
const start = performance.now();
const results = await Promise.allSettled(Array.from({ length: rooms }, (_, i) => playRoom(i)));
const failed = results.filter((result) => result.status === 'rejected');
for (const { reason } of failed.slice(0, 3)) console.error(reason);
console.log(
  `${failed.length ? '✗' : '✓'} ${rooms - failed.length} of ${rooms} rooms played (${scenes} scenes), ` +
    `${rooms * 6} people, ${requests.length} requests in ${((performance.now() - start) / 1000).toFixed(1)} s`,
);
if (reveals.length)
  console.log(
    `  request p50 ${p(requests, 0.5)} ms, p95 ${p(requests, 0.95)} ms. ` +
      `Reveal on all six screens p50 ${p(reveals, 0.5)} ms, p95 ${p(reveals, 0.95)} ms`,
  );
process.exit(failed.length ? 1 : 0);
