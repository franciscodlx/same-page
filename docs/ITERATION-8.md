# Iteration 8: verify everything, then prepare the submission

Deadline: **2027-01-12 11:00 PT** (13:00 in Mexico City). Everything here is in English.

## Part 1. Verify in a real browser

Use the **Claude in Chrome** extension in the owner's Brave (`mcp__claude-in-chrome__*` tools). Playwright does not replace this:
a real window found a bug that every test had missed (a player's map shrank to 8 px on a wide screen). If the tools are not
available in the session, stop and tell the owner. Do not report this part as done.

Run it on a local server with practice scenes and a temporary `DB_PATH`, then again on
<https://samepage.franciscodlx.dev>, after checking that the public version is the current one.

A browser shares its storage between tabs of the same address. For several players at once, use different addresses locally:
`localhost` for the coach, and `127.0.0.1`, `b.localhost` and `c.localhost` for the phones. On the public address, use one
real player and practice teammates.

| #   | Check                                                                                                     |
| --- | --------------------------------------------------------------------------------------------------------- |
| 1   | Start page, setup with each opponent, swap and remove a scene, the few-series warning                     |
| 2   | One room with phones in English, Korean and Spanish, one entering through `/play`                         |
| 3   | All five scenes: before each reveal, neither the coach's page nor its network responses contain an answer |
| 4   | Change language and reload in the middle of an answer                                                     |
| 5   | A time limit that runs out with a player who has not answered                                             |
| 6   | Reveal, review, follow-up, past sessions, comparison, delete a session                                    |
| 7   | A wrong code, a taken seat, a freed seat, the server stopped and started again in a scene (local only)    |
| 8   | Every screen at about 320, 768 and 1440 px: look at a screenshot of each one                              |
| 9   | A whole session with the keyboard only                                                                    |
| 10  | No errors in the console, no failed requests, and no English left on the Korean and Spanish phones        |

For each bug: write a test that fails, fix it, run it again, and repeat the check in the browser. Write what was
checked, what was found and **what could not be checked** in `docs/VERIFICATION.md`. Never say "100% verified": real phones,
the Korean text and the comparison with the video of a match need a person.

## Part 2. Prepare the submission

- `docs/SUBMISSION.md`, ready to paste in Devpost: the description, which JetBrains tools were used and what each one did, and
  the methodology. Every claim has to be something the product does today.
- `docs/VIDEO.md`: a script of at most 2:45 with what is on screen and what is said, second by second. The problem in the first 15
  seconds, then one room with three languages, the reveal, the review, and how it was built. Fictional teams only, no music,
  no logos.
- `AI_SHOWCASE.md`: a short summary at the top for a judge with one minute, with links to the evidence.
- New screenshots with practice scenes. README checked from a clean clone, following only its own instructions.

## Limits

- No commits, pushes or deployments, and nothing sent or submitted on Devpost: those belong to the owner.
- In the browser, only open Same Page. Delete the sessions made on the public demo, and close the tabs at the end.
- Match data never appears in screenshots, documents or the public demo (ADR 0005).

## Done when

`pnpm check`, `pnpm e2e`, `pnpm data:guard` and `pnpm container:smoke` pass, the table above has a result for each row in
`docs/VERIFICATION.md`, and `docs/STATUS.md` says what is left for the owner.
