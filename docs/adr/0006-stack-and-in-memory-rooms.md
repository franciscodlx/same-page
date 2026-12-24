# 0006. TypeScript end to end, rooms in memory for now

**Status:** accepted, 2026-12-22. Rooms in memory were replaced by SQLite in [ADR 0008](0008-sessions-in-sqlite.md)

## Context

The same rules run on the server and in the browser, a room has six clients, and nothing yet needs to outlive a session.

## Decision

- One language and one pure package (`@same-page/core`) shared by server and browser.
- Express with server-sent events. Clients only need to hear that something changed, so WebSockets add nothing.
- Rooms live in memory behind a repository port, for six hours, at most five hundred at a time.
- WebStorm is the matching JetBrains IDE for this stack.

## Consequences

Restarting the server ends open sessions, and there can be only one instance. SQLite replaces the in-memory repository
in iteration 3, when sessions need to be compared over time.
