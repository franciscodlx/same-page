# Verification in a real browser

What was checked by hand, what was found, and what could not be checked. The brief is [ITERATION-8.md](ITERATION-8.md).

## Local server, 2026-12-24

Brave on macOS, driven by an AI agent (Claude, in a JetBrains Air session) through the Claude in Chrome extension. Practice scenes, temporary
database. The coach was on `localhost`, and the phones on `127.0.0.1`, `b.localhost` and `c.localhost`, behind a small tunnel that can answer 502. Many clicks were made by script in the page. The keyboard session used real key presses.

| #   | Check                                            | Result                                                                                                                                                                     |
| --- | ------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Start page and setup                             | Passed, with both opponents. The warning appears with two series. Swap, remove and add work                                                                                |
| 2   | One room in English, Korean and Spanish          | Passed. The English phone entered through `/play`                                                                                                                          |
| 3   | Nothing leaks before the reveal, in five scenes  | Passed. 27 coach responses and 23 of one phone, searched by a script before each reveal: no answer of someone else and no outcome                                          |
| 4   | Language and reload in the middle of an answer   | Passed. Changing the language keeps the choice. A reload keeps the seat and what was sent, and starts an unsent answer again                                               |
| 5   | A time limit that runs out                       | Passed, after 30 seconds without an answer. One sentence was false: see below                                                                                              |
| 6   | Reveal, review, follow-up, past sessions, delete | Passed. The deleted room answers 404                                                                                                                                       |
| 7   | Wrong code, taken seat, freed seat, restart      | Passed. The server was stopped and started in the middle of a scene                                                                                                        |
| 8   | About 320, 768 and 1440 px                       | Passed after one fix. The window does not go down to 320 px, so the screens were seen in frames of those widths. "Seat freed", "time is up" and errors were only seen wide |
| 9   | A whole session with the keyboard                | Passed: coach and one player, five scenes, focus always visible                                                                                                            |
| 10  | Console, requests, English left on phones        | Passed: nothing in the console and no failed request in that session. The tool cannot read the browser's own messages, such as CSP                                         |
| 11  | A restart behind a tunnel that answers 502       | Failed before the fix, passed after it: open screens, and pages opened during the restart                                                                                  |

## What was found and fixed

Each one has a test that failed first, except the part of number 2 about setup.

1. **Screens froze for good after a 502** ([ADR 0012](adr/0012-screens-reconnect-by-themselves.md)).
2. **Past sessions could say "no finished sessions" during a restart**, and setup could offer played scenes as new. Found by reading the code.
3. **"Everyone placed their teammate right" under "Top did not answer".** It now says how many could be checked.
4. **On a 320 px phone, a marker covered the "25s ago" of another one.** The label now takes a free side. In one practice scene, "Baron up, no
   vision", no side is free: "Positions as text" has it.
5. **The new "Reconnecting" message moved the page** by a few pixels. Seen in the first screenshot, before it was published.

## Not checked yet

- The public demo. It needs these fixes deployed first.
- Real phones, and the Korean font on Android.
- The Korean and Spanish texts, by someone who plays in them. That includes the sentences added here.
- A real scene against the video of its match.
- Any browser other than Brave (this table) and Chromium (Playwright).
