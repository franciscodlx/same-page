# Iteration 3: the scene library

A brief for the agent session that builds it. Read `AGENTS.md`, ADR 0002, 0005, 0006 and 0007 first.

## Goal

A coach preparing for an opponent picks that team, sees how much evidence there is, chooses the scenes, and plays them.
When the server restarts, the session is still there.

The decision this helps with: **which five moments do we spend the next 20 minutes on?**

## What we have

Counted from the index files on 2026-12-23, before any game is left out for doubtful roles.

- Cloud9 Kia played nine opponents: from 32 games in ten series down to 2 games in one series.
- Those same opponents played 43 to 114 games each against anyone.
- The scene index knows the series and the kind of objective of each scene. The opponent only appears inside the
  hidden `match` text, so it needs its own field.

## Plan

1. **Opponent in the index.** Add the opponent's ID and name to each indexed scene. An index built before this change
   must stop the server with a message that says to run `pnpm scenes:build` again.
2. **Library** (application, pure): list opponents with scenes, games and series; filter by opponent and objective;
   suggest five scenes from different series when there are enough, taking turns between objectives, as today.
3. **Setup screen** for the coach, before the room opens:
   - Opponent, then objective, both optional. "Any opponent" keeps today's behaviour and stays the fastest path.
   - Evidence in plain words next to each choice: "48 scenes from 30 games in 11 series". Under three series, say
     "Few matches: treat this as practice, not as a pattern."
   - The suggested five, each one removable or replaceable. Show title, clock and gold. Never the outcome or the match.
4. **Practice library.** The same screen works without `STL_DATA_DIR`, with at least two fictional opponents. The public
   demo depends on this.
5. **SQLite** behind the existing `RoomRepository` port. Rooms, answers and reveals survive a restart. The six hour limit
   applies to open rooms; finished sessions stay.
6. **Past sessions** for the coach: date, opponent, and the review order again. No comparison over time yet: that is
   iteration 4, so store what it will need (kind of objective, status of each scene).

## Decisions to settle in the plan

- **What may be named before the reveal.** Proposal: the opponent may be shown, because the team knows who it is
  preparing for. The event, date, game number and result stay hidden. Update ADR 0002 and the "blind answers" test.
- **SQLite driver.** `node:sqlite` is built in and adds no dependency, but Node 22.19 prints an experimental warning.
  `better-sqlite3` is mature but compiles native code. Choose one, and explain it in ADR 0008.
- **Who may open past sessions.** There are no accounts. Propose the smallest safe option; a guessable link is not one.

## Out of scope

Matches between the opponent and other teams, trends, accounts, and any model.

## Limits that do not move

- With real scenes, the database contains licensed data. It is created outside the repository, and `pnpm data:guard` and
  `.gitignore` must catch a database file that ends up inside. Refuse to start if its path is in the repository.
- Tokens are stored only as hashes.
- Players are never ranked, and sample sizes are counts, not percentages.

## Done when

- Tests cover: the library with several opponents, few series, no match for a filter, an old index, and a restart in the
  middle of an open scene that keeps the answers and still hides them.
- Playwright covers picking an opponent, swapping a scene and playing it, keyboard only, with axe on desktop and phone.
- `pnpm check`, `pnpm e2e` and `pnpm data:guard` pass.
- README, `.env.example`, ADR 0008 and an honest entry in `AI_SHOWCASE.md` are updated.

## JetBrains work for the owner

The last session did not use the inspections or the debugger. This time, on the finished code and before the commit:

1. **Inspect Code** on the whole project. Give the agent the findings worth fixing; note the ones rejected and why.
2. **Debugger**: a breakpoint where the repository loads a room, then restart the server in the middle of a scene and
   check that the answers are there and the coach's view does not contain them.
