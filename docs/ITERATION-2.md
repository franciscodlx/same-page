# Iteration 2: real scenes from official match data

A brief for the agent session that builds it. Read `AGENTS.md` and ADR 0002 to 0005 first.

## Goal

A coach starts the server with `STL_DATA_DIR` set and plays a session with moments from real matches, frozen before an
objective. Without that variable, everything keeps working with the practice scenes.

## What the data gives us

Measured on three series (two of Cloud9 Kia, one of LCK), 2026-12-22. Confirm on a wider sample before relying on it.

- 745 League of Legends series. 142 games involve Cloud9 Kia.
- 97% or more of the envelopes carry the position of all ten players. A position changes every 2.2 seconds at the
  median and within 9 seconds nine times out of ten, so a frozen frame is accurate enough for thirteen places.
- Game clock, team and player net worth, who is alive, and respawn clocks for dragon, Baron, Herald and grubs.
- What happened next: objective, kill and tower events with timestamps.

## What it does not give us

- **Vision.** The state has no field for who sees whom. Showing "last seen" would be an invention. Real scenes show all
  ten players and say so on screen: "Spectator view: players in the match did not see all of this."
- **Roles.** `roles` was empty in the three series. They have to be inferred, and a game with a doubtful inference is
  left out.
- **Minion waves.** The situation text must not mention them.

## Plan

1. **Reader** (`apps/api/src/infrastructure/grid`): stream one `.zst` file and merge partial states by ID. Skip
   sessions with `session_valid` false, and undo events that start with `!`.
2. **Moments** (pure, no files): find the frame 40 seconds before each dragon, Herald or Baron comes up or is first
   fought. Leave out moments in the middle of a fight or with players missing.
3. **Scene builder** (pure): positions to map percentages using `map.bounds`; rotate the map for a team on the red
   side, so "ours" is always bottom left; situation and outcome from fixed templates with real numbers.
4. **Index command**: `pnpm scenes:build --team "Cloud9 Kia"` writes to a folder next to the data, never into the repo.
5. **Source**: a `SceneSource` that reads that folder, chosen in `main`.
6. **Practice teammates** in real scenes answer with where the real players went in the next 40 seconds.

## Done when

- Tests use small synthetic feeds written by hand in the same format. No excerpt of the real data is in the repo.
- One known scene is compared with the video of the match by a person.
- `pnpm check`, `pnpm e2e` and `pnpm data:guard` pass, with an ADR for the choice of moments and roles.
- `AI_SHOWCASE.md` has an honest entry for the JetBrains session.

## Open question for the organizers

May a public demo show a few single frozen scenes built from the data, as "small excerpts reasonably necessary to
demonstrate the Project"? Until they answer, real scenes run only on the owner's machine and in the video draft.
