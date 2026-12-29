# Status: read this first

For whoever continues, a person or an agent, in any tool. Update it at the end of every iteration.

**Last update:** 2026-12-29, in iteration 8. The product is frozen until the submission is sent.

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
| 5. Reasons        | After | After the submission      |

The public demo is at <https://samepage.franciscodlx.dev>. On 2026-12-29 it ran `697d019`, the commit on GitHub, with CI green
(run 52550596035). Checked from outside in [VERIFICATION.md](VERIFICATION.md).

## Iteration 8

The brief is [ITERATION-8.md](ITERATION-8.md). Deadline: **2027-01-12 11:00 PT**.

- **Verification: done,** local and public, in [VERIFICATION.md](VERIFICATION.md).
- **Texts: ready.** [SUBMISSION.md](SUBMISSION.md) says what goes in each field of the form, and what the rules ask for.
- **Video script: rehearsed** on 2026-12-29 in a browser, from setup to past sessions, and corrected where the screen was different.
  The voice takes about 2:04. See [VIDEO.md](VIDEO.md).
- **Changed on 2026-12-29, not committed yet:** `older-screens.ts` and the `x-same-page-format` header are gone (ADR 0011). The
  conversion in `saved-room.ts` stays.

## Waiting for the owner

- Commit the changes of 2026-12-29 and push. They change no screen, so a deployment is optional; if you deploy, open a room
  first and see that it goes on.
- Record the video following [VIDEO.md](VIDEO.md), upload it to YouTube as public, and paste the link in the form.
- Go through the last list in [SUBMISSION.md](SUBMISSION.md). Answer **No** to Junie.
- A restart of the public demo with a room open, behind the real tunnel. Never checked.
- Someone who plays in Korean and someone who plays in Spanish, to read the texts. In Korean, ask first about the role
  names (상단 or 탑). ADR 0011 lists the terms without a source.
- WebStorm's **Inspect Code** and **debugger**, on real code, and a note in `AI_SHOWCASE.md` about what they found. In
  iterations 6 and 8 the agent ran the inspections on the changed files only.
- Compare one real scene with the video of the match.
- Two or more real phones in a room, one of them in Korean on Android: the Korean font has only been seen on macOS.
- The answer on Discord: may a public demo show a few single frozen scenes of the real data? Until then, no.

## After the submission: iteration 5, reasons

Not before: the product is frozen until the submission is sent. The plan from 2026-12-29, without a model:

- After answering, a player may add one optional line about why. No voice notes: audio is personal data on a public demo.
- Blind like an answer (ADR 0002): no view shows another player's line before the reveal, the coach's included. A case in the
  "blind answers" test.
- At the review, each line appears beside its author's call, grouped by call, with counts only. No model groups or summarises
  them: that would be a model deciding (ADR 0003) and the server writing sentences (ADR 0011). A line is shown as written,
  with the language it was written in.
- Lines are deleted with the session and after `KEEP_SESSIONS_DAYS` (ADR 0010). The endpoint goes behind the limits.
- Labels in the three files of `packages/core/src/text`. The new screens in the axe test, on desktop and phone. A new ADR.

## Things that are easy to get wrong

- Node 22.19: run `nvm use` first.
- Commits and pushes belong to the owner.
- Match data and anything made from it stays out of the repository, the image, the screenshots and the public demo.
- `AI_SHOWCASE.md` says which tool did what, including when it was not a JetBrains one.
- A sentence for a phone goes in the three files of `packages/core/src/text`. The server sends facts (ADR 0011).
- Screenshots of Korean are taken with the fonts of the computer that takes them.
