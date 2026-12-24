# 0009. Sessions side by side, without a verdict

**Status:** accepted, 2026-12-23

## Context

One session says where the team splits today. A coach also wants to know whether talking about it helped. Two sessions
never have the same scenes: if they did, the players would already know how each one ended.

## Decision

**The unit is the objective.** Dragon scenes are compared with Dragon scenes, session after session, oldest first. Two
sessions that share no objective are not compared.

**Counts and signs, no verdict.** Each scene is one sign: ≠ split, ≈ almost, = same page, ? not enough answers. Next to
them, "2 of 3" on the same page. The screen never says "improved", and gives no percentage or average (ADR 0003).
Scenes without enough answers are shown and not counted.

**What weakens a comparison is written on it:**

- Fewer than three counted scenes in the first or the latest session: "a hint, not a trend". Three is our judgment.
- An answer from a practice teammate: "this is not your team's result". It is recorded per scene, because a seat can
  change hands during a session.
- A scene the players had already seen revealed.

**From review to practice.** The review links to the setup screen with the same opponent and the objective at the top of
the list. The setup screen suggests scenes this browser has not played. When there are not enough, it adds played ones
and says so.

**The comparison is made in the browser,** by a pure function in `core`. Only the browser knows which sessions belong to
its coach (ADR 0008), so the server would learn nothing by doing it.

## Consequences

- One browser is taken to be one team. A coach of two teams would see both mixed.
- "Open a room" on the start page picks scenes at random and may repeat one. The comparison then says so.
- Scene IDs change when `pnpm scenes:build` runs again, so scenes played before that are no longer recognised.
- At most the hundred most recently played scenes are avoided.
- A different opponent or patch can explain a difference as well as practice can. The opponent is shown in each row; the
  patch is not.
