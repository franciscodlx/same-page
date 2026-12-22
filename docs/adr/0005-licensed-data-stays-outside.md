# 0005. Licensed match data stays outside the repository

**Status:** accepted, 2026-12-22

## Context

The official starter data is licensed to registered participants, for this hackathon only, with no redistribution. A
public repository or demo that contains it would break the licence and could disqualify the entry.

## Decision

- Scenes come through a `SceneSource` port. The repository ships hand-written scenes for fictional teams.
- Real data is read from `STL_DATA_DIR`, outside the project. Anything built from it stays outside too.
- `.gitignore` covers the formats, and `pnpm data:guard` runs before each commit and in CI.

## Consequences

The public demo uses fictional scenes. Whether single real scenes count as the "small excerpts" the licence allows is a
question for the organizers, to ask before anything from iteration 2 is deployed in public.
