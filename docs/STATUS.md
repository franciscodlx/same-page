# Status: read this first

For whoever continues, a person or an agent, in any tool. Update it at the end of every iteration.

**Last update:** 2026-12-28, in iteration 8. The public check and the submission texts are done.

## Where things are

| Iteration         | State | Built with                |
| ----------------- | ----- | ------------------------- |
| 1. The room       | Done  | Claude Code, terminal     |
| 2. Real scenes    | Done  | JetBrains Air in WebStorm |
| 3. Scene library  | Done  | JetBrains Air in WebStorm |
| 4. Trend          | Done  | Claude Code, terminal     |
| 7. Production     | Done  | Claude Code, terminal     |
| 6. Languages      | Done  | JetBrains Air in WebStorm |
| **8. Submission** | Owner | JetBrains Air in WebStorm |
| 5. Reasons        | Maybe | Optional, needs a model   |

The public demo is at <https://samepage.franciscodlx.dev>. On 2026-12-28 it ran `c8fb2cd`, without the two fixes found that day.

## Next: iteration 8, verification and submission

The brief is [ITERATION-8.md](ITERATION-8.md). Deadline: **2027-01-12 11:00 PT**.

- **Part 1: done.** Results and fixes, local and public, in [VERIFICATION.md](VERIFICATION.md).
- **Part 2: written.** The texts are in [SUBMISSION.md](SUBMISSION.md) and the video script in [VIDEO.md](VIDEO.md). The scene in the script
  was rehearsed and gives the headline it promises.
- Iteration 5 only if the submission is ready with days to spare.

## Waiting for the owner

- **Push.** On 2026-12-28 `c8fb2cd` was deployed but not on GitHub, so the CI fix has never run there, and judges would see older code.
- Commit the last changes, push, check that CI is green, and `pnpm deploy:homelab`. Afterwards, the source of the public page must not
  mention `cloudflareinsights`.
- Read Devpost's rules, and go through the list at the end of [SUBMISSION.md](SUBMISSION.md). The agent could not open them.
- Record the video. Recordings of Air already exist, outside the repository.
- Optional: restart the container of the public demo with a room open, and see the screens come back.
- `apps/api/src/presentation/older-screens.ts` can be removed: iteration 6 was deployed more than a day ago.
- Someone who plays in Korean and someone who plays in Spanish, to read the texts. In Korean, ask first about the role
  names (상단 or 탑). ADR 0011 lists the terms without a source.
- WebStorm's **Inspect Code** and **debugger**, on real code, and a note in `AI_SHOWCASE.md` about what they found. In
  iterations 6 and 8 the agent ran the inspections on the changed files only.
- Compare one real scene with the video of the match.
- Two or more real phones in a room, one of them in Korean on Android: the Korean font has only been seen on macOS.
- The answer on Discord: may a public demo show a few single frozen scenes of the real data? Until then, no.

## Things that are easy to get wrong

- Node 22.19: run `nvm use` first.
- Commits and pushes belong to the owner.
- Match data and anything made from it stays out of the repository, the image, the screenshots and the public demo.
- `AI_SHOWCASE.md` says which tool did what, including when it was not a JetBrains one.
- A sentence for a phone goes in the three files of `packages/core/src/text`. The server sends facts (ADR 0011).
- Screenshots of Korean are taken with the fonts of the computer that takes them.
