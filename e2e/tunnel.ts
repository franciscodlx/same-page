import { createServer, request, type ServerResponse } from 'node:http';
import { type AddressInfo } from 'node:net';

export type Outage = 'none' | 'api' | 'everything';

/**
 * The tunnel in front of the public demo. While the server behind it restarts, it answers 502 with a page of its own:
 * that is not the same as a refused connection, because the browser then gives up on an event stream.
 */
export async function startTunnel(target: string, port = 0) {
  let outage: Outage = 'none';
  const streams = new Set<ServerResponse>();
  /** Requests to the API since the last time it was read, and whether they were turned away. */
  const calls: { at: number; path: string; refused: boolean }[] = [];

  const server = createServer((req, res) => {
    const path = req.url ?? '/';
    const api = path.startsWith('/api');
    const refused = outage === 'everything' || (outage === 'api' && api);
    if (api) calls.push({ at: Date.now(), path, refused });
    if (refused) {
      res.writeHead(502, { 'content-type': 'text/html' }).end('<h1>502 Bad Gateway</h1>');
      return;
    }
    const forward = request(target + path, { method: req.method, headers: req.headers }, (answer) => {
      res.writeHead(answer.statusCode ?? 502, answer.headers);
      answer.pipe(res);
      // When the server dies in the middle of an answer, the tunnel hangs up too.
      answer.on('error', () => res.destroy());
      if (path.endsWith('/events')) streams.add(res);
    });
    forward.on('error', () => {
      if (res.headersSent) res.destroy();
      else res.writeHead(502).end();
    });
    res.on('close', () => {
      streams.delete(res);
      forward.destroy();
    });
    req.pipe(forward);
  });
  await new Promise<void>((resolve) => server.listen(port, resolve));

  return {
    url: `http://localhost:${(server.address() as AddressInfo).port}`,
    calls,
    /** Open streams end when the server goes down. */
    set: (next: Outage) => {
      outage = next;
      if (next !== 'none') for (const stream of streams) stream.destroy();
    },
    close: () => {
      server.closeAllConnections();
      server.close();
    },
  };
}
