# 0008. Sessions in SQLite, opened by the browser that made them

**Status:** accepted, 2026-12-23. Replaces the in-memory rooms of ADR 0006

## Context

A restart used to end every open session, and iteration 4 compares sessions over time. With real scenes, a saved
session contains licensed data (ADR 0005). There are no accounts, and a room code is five letters.

## Decision

**`node:sqlite` is the driver.** It needs no dependency and no native build, and it is synchronous, like the repository
port. The alternative, `better-sqlite3`, is mature but compiles or downloads a native binary, which this project only
allows for known packages. The cost is stability, in the words of the Node documentation:

- Node 22.19, the oldest version we accept: ["Stability: 1.1 - Active development"](https://nodejs.org/docs/v22.19.0/api/sqlite.html).
- Node 24: ["Stability: 1.2 - Release candidate"](https://nodejs.org/docs/latest-v24.x/api/sqlite.html).

So the API may still change. Only `sqlite-rooms.ts` uses it, behind `RoomRepository`. On Node 22.19 it prints an
experimental warning, which `pnpm dev`, `pnpm start` and the tests turn off with
`--disable-warning=ExperimentalWarning`. That flag hides the warning of any other experimental feature too.

**A room is one JSON document**, because it is always read and written whole. When a session ends, one row per scene
keeps its opponent, objective and status for iteration 4.

**The file is always outside the repository**, for practice sessions too, so there is one rule and no exception.

- Match sessions are saved next to the scene index, practice ones in `~/.same-page`. `DB_PATH` changes it.
- The server stops if the path is inside the repository, directly or through a link, or does not end in `.sqlite`.
- `.gitignore` and `pnpm data:guard` catch database files, including the `-wal` and `-shm` files beside them.
- The file remembers whether it holds practice or match sessions, and a server of the other kind refuses it. A public
  demo pointed at the wrong file stops, instead of publishing licensed data.

**Only the coach token opens a past session.** The browser that opened the room already keeps it: 24 random bytes, saved
on the server only as a hash. "Past sessions" asks for each room this browser has a token for. No list exists on the
server. The code alone opens nothing after six hours, because five letters can be guessed and the room has names in it.

**Six hours and five hundred rooms are limits for open rooms.** Finished sessions stay, unless no scene was revealed.

## Consequences

- An open scene survives a restart with its answers, which stay hidden. Its countdown does not stop meanwhile.
- A coach who clears the browser's data, or changes computer, loses access to past sessions. Nobody can recover them
  through the app. Accounts would solve it and are out of scope.
- A session that nobody ends is forgotten after six hours, even if some scenes were revealed.
- Nothing deletes finished sessions, and they contain nicknames. Before a public deployment, iteration 7 needs a limit
  or an expiry for them as well.
- A changed schema needs a migration or a new file. For now the server refuses a file it does not know.
- There can still be only one server: the change feed lives in its memory.
