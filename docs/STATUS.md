# Status: read this first

For whoever continues, a person or an agent, in any tool. Update it at the end of every iteration.

**Last update:** 2026-12-24, in iteration 8, after the local verification.

## Where things are

| Iteration         | State | Built with                |
| ----------------- | ----- | ------------------------- |
| 1. The room       | Done  | Claude Code, terminal     |
| 2. Real scenes    | Done  | JetBrains Air in WebStorm |
| 3. Scene library  | Done  | JetBrains Air in WebStorm |
| 4. Trend          | Done  | Claude Code, terminal     |
| 7. Production     | Done  | Claude Code, terminal     |
| 6. Languages      | Done  | JetBrains Air in WebStorm |
| **8. Submission** | Half  | JetBrains Air in WebStorm |
| 5. Reasons        | Maybe | Optional, needs a model   |

The public demo is at <https://samepage.franciscodlx.dev>. It runs iteration 6 without
the last fixes, until the owner deploys again.

## Next: iteration 8, verification and submission

The brief is [ITERATION-8.md](ITERATION-8.md).

Goal: everything Devpost asks for, before **2027-01-12 11:00 PT**.

- **Part 1, local: done.** Results and fixes in [VERIFICATION.md](VERIFICATION.md). Screens now reconnect by themselves
  (ADR 0012).
- **Then the owner commits, pushes and deploys.**
- **Then:** the public check of part 1, with a restart if the owner agrees, and all of part 2.
- The video, the final text, "Additional info", the methodology and the story of the JetBrains workflow.
- Something to show: one room with three phones in three languages, and the reveal.
- Iteration 5 only if the submission is ready with days to spare.

## Waiting for the owner

- Commit, push and `pnpm deploy:homelab`. A phone that is open during this deployment still has the old web app, so it may need
  one reload. From the next one on, it reconnects. `apps/api/src/presentation/older-screens.ts` can be removed a day after
  iteration 6 was deployed.
- Someone who plays in Korean and someone who plays in Spanish, to read the texts. In Korean, ask first about the role
  names (상단 or 탑). ADR 0011 lists the terms without a source.
- WebStorm's **Inspect Code** and **debugger**, on real code, and a note in `AI_SHOWCASE.md` about what they found. In
  iteration 6 the agent ran WebStorm's inspections on the changed files only.
- Compare one real scene with the video of the match.
- Two or more real phones in a room, one of them in Korean on Android: the Korean font has only been seen on macOS.
- The answer on Discord: may a public demo show a few single frozen scenes of the real data? Until then, no.
- Devpost: the draft exists. "Additional info", the video and the final text are missing.

## Things that are easy to get wrong

- Node 22.19: run `nvm use` first.
- Commits and pushes belong to the owner.
- Match data and anything made from it stays out of the repository, the image, the screenshots and the public demo.
- `AI_SHOWCASE.md` says which tool did what, including when it was not a JetBrains one.
- A sentence for a phone goes in the three files of `packages/core/src/text`. The server sends facts (ADR 0011).
- Screenshots of Korean are taken with the fonts of the computer that takes them.
