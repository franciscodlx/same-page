# 0010. A public demo that anyone can open

**Status:** accepted, 2026-12-23

## Context

Judges need a link that works, with no account. Anyone else can open it too. A room code is five letters, sessions hold
nicknames, and the match data may not be published (ADR 0005).

## Decision

- **Fictional teams only.** A production server stops if `STL_DATA_DIR` is set, and `.dockerignore` lists what may enter
  the image instead of what may not.
- **One container, without root, on a read-only disk.** Only a volume for the database can be written. The port is open to the
  machine itself, and a Cloudflare tunnel publishes it.
- **Limits per address,** generous because a whole team shares one: 1200 requests a minute, 60 new rooms an hour, and 100
  "no such room" or "not yours" answers in ten minutes, which is what guessing codes looks like. The visitor's address
  comes from the proxy's header only with `TRUST_PROXY=true`.
- **Limits in total:** 2000 open rooms, 1000 event streams, 40 streams per room.
- **Sessions go away.** `KEEP_SESSIONS_DAYS` is 30 on the demo and empty elsewhere. The coach can delete a session at any
  time, and SQLite overwrites what is deleted. The start page says how long things are kept.

## Consequences

- The limits are counted in memory: a restart resets them, and there can be only one instance (ADR 0008).
- `TRUST_PROXY=true` on a port others can reach would let them choose their address. The compose file does both things
  together: it sets the variable and binds the port to `127.0.0.1`.
- `scripts/play.mjs` plays real sessions over HTTP. It is the check after each deployment and, with `--rooms`, the load
  test. With 50 rooms and 300 people at once, on a laptop, 95% of the reveals reached all six screens in about a second.
- The demo runs on a computer at home. If it is off, the demo is off.
