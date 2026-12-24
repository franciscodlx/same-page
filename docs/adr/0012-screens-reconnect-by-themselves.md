# 0012. Screens reconnect by themselves

**Status:** accepted, 2026-12-24

## Context

The demo sits behind a tunnel. While the server restarts, the tunnel answers 502. A browser reconnects an event stream after
a lost connection, but gives up for good after an error response. Every open screen would have stayed frozen, or
said "This room is not available", until someone reloaded it. A deployment during judging would do exactly that.

## Decision

- **Every reconnection is ours.** Any error closes the stream. The next attempt loads the view and opens a new stream. The first wait is
  about one second and each one is twice as long, up to about ten, with some chance so a team does not return in the same instant.
- **The last view stays on the screen,** with a short "Reconnecting" in the phone's language. It lies over the page and moves
  nothing. An answer that was not sent yet is not lost.
- **Two answers are final:** there is no such room, and no access to it. Those are not asked for again. An error without our
  code comes from something in between, so it is asked for again.
- **It applies to every screen that loads something:** coach, phone, setup, past sessions. Past sessions used to say "no finished
  sessions" during a restart, and setup would have offered scenes already played as new.
- What a person presses is never repeated on its own. The screen says that it failed, and they press again.

## Consequences

- `e2e/tunnel.ts` is a small tunnel that answers 502 on demand, and the tests use it.
- If the tunnel also answers 502 for the page itself, our code is not there yet to try again: that visitor has to reload.
- A stream that stays open but silent is not noticed. It needs the tunnel to hang up when the server goes away.
