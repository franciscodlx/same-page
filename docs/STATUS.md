# Status: read this first

For whoever continues, a person or an agent, in any tool. Update it at the end of every iteration.

**Last update:** 2026-12-23, after iteration 7.

## Where things are

| Iteration        | State | Built with                |
| ---------------- | ----- | ------------------------- |
| 1. The room      | Done  | Claude Code, terminal     |
| 2. Real scenes   | Done  | JetBrains Air in WebStorm |
| 3. Scene library | Done  | JetBrains Air in WebStorm |
| 4. Trend         | Done  | Claude Code, terminal     |
| 7. Production    | Done  | Claude Code, terminal     |
| **6. Languages** | Next  | JetBrains Air in WebStorm |
| 5. Reasons       | Maybe | Optional, needs a model   |
| 8. Submission    | Last  |                           |

## Next: iteration 6, languages

Goal: in one room, each phone can be in English, Korean or Spanish, and the coach's screen in English.

- Everything the server sends must be a code or data, never a sentence to show. Today scenes carry English text
  (`situation`, `question`, `options`, `outcome`), so that is the real work. Real scenes come from fixed templates in
  `build-scene.ts`; the practice ones are written by hand and need three versions.
- The language is chosen on the phone, starts from the browser's, and is remembered there. `lang` changes with it.
- Riot's own Korean and Spanish names for objectives and lanes, checked by someone who plays in that language. Until then, say
  in the README that nobody has checked them.
- Playwright: a room with one phone per language, axe on each, and no text cut off at 320 px.
- Record the decision in ADR 0011.

## Waiting for the owner

- The public address: the container runs on the homelab since 2026-12-23, and step 2 of `docs/DEPLOY.md` is missing.
- WebStorm's **Inspect Code** and **debugger**, on real code, and a note in `AI_SHOWCASE.md` about what they found.
- Compare one real scene with the video of the match.
- Two or more real phones in a room.
- The answer on Discord: may a public demo show a few single frozen scenes of the real data? Until then, no.
- Devpost: the draft exists. "Additional info", the video and the final text are missing.

## Things that are easy to get wrong

- Node 22.19: run `nvm use` first.
- Commits and pushes belong to the owner.
- Match data and anything made from it stays out of the repository, the image, the screenshots and the public demo.
- `AI_SHOWCASE.md` says which tool did what, including when it was not a JetBrains one.
