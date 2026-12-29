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

## Public demo, 2026-12-28

The same browser and agent, on <https://samepage.franciscodlx.dev>, with one real player and practice teammates. The files it
served were the ones built from `c8fb2cd`. Two sessions were made and then deleted: both codes answer 404.

| #   | Check                               | Result                                                                                                                         |
| --- | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| 1   | Start page and setup                | Passed, with both opponents: swap, remove, add, and the warning with two series                                                |
| 2   | A phone that enters through `/play` | Passed in the three languages, one after another on the same screen                                                            |
| 3   | Nothing leaks before the reveal     | Passed in five scenes: 14 coach responses and 3 of the player, searched by a script                                            |
| 4   | Language and reload in an answer    | Passed                                                                                                                         |
| 5   | A time limit that runs out          | Passed, after 45 seconds. The reveal says "3 of 3 placed their teammate right"                                                 |
| 6   | Reveal, review, follow-up, delete   | Passed, with the comparison. The second session warns that its scenes had been played                                          |
| 7   | Wrong code                          | Passed, in Korean. A taken or freed seat was only checked on the local server                                                  |
| 8   | About 320 and 768 px                | Start page, end of the session, review and past sessions, in frames. One cut text: see below                                   |
| 9   | Keyboard only                       | Not repeated here                                                                                                              |
| 10  | Console and requests                | Nothing from our code, and no failed answer from our server on the coach's screen. One blocked script of Cloudflare: see below |
| 11  | A restart behind the real tunnel    | **Not done.** It was only checked with a test tunnel that answers 502                                                          |

Two more things were found and fixed, each with a test that failed first. Both reached the public demo with `697d019`: see below.

6. **Cloudflare added its analytics script to the page.** Our policy blocked it, so nothing was measured, but the browser asked for it and
   the page says "no tracking". The page is now sent with `no-transform`, which
   [turns that off](https://developers.cloudflare.com/web-analytics/faq/). Only a deployment can confirm it.
7. **The start page cut "45 seconds" at 320 px.** The button now goes below.

The README was also followed from a clean clone with these changes: it installs, builds, starts and plays a session. The start command
had one addition, a temporary `DB_PATH`.

## Public demo, 2026-12-29

The owner pushed `697d019`, CI passed (run 52550596035) and the demo was deployed again. The agent checked it from outside,
with `curl`:

| Check                                              | Result                                                                                      |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| The page is sent with `no-transform` (fix 6)       | Passed: `cache-control: public, max-age=0, no-transform`                                    |
| The page does not mention `cloudflareinsights`     | Passed: no match in the HTML it serves                                                      |
| The start page button goes below at 320 px (fix 7) | Passed: its CSS has `@media (max-width:24rem){.panel>select,.panel>input,.panel>button{…}}` |
| `/api/about`                                       | Passed: `keepDays` is 30, `no-store`                                                        |
| GitHub and the demo run the same commit            | `origin/main` is `697d019`, and the CSS rule above was added in that commit                 |

Not checked here: the 320 px start page as a screenshot on the public address, and a restart behind the real tunnel.

## Rehearsal of the video, 2026-12-29

[VIDEO.md](VIDEO.md) was followed from start to end on a local server with practice scenes and a temporary `DB_PATH`, in Brave,
with the coach on `localhost` and three phones on `127.0.0.1` (English), `b.localhost` (Korean) and `c.localhost` (Spanish).
The answers in its table gave "Three different calls, 3 to 1 to 1" in the three languages, and the outcome said "It is what
happened, not the right answer". No error in the coach's console. The database was deleted afterwards.

What did not match, and was corrected in the script:

1. **The follow-up button is not always Dragon.** It names the objective of the first scene in the review. In the rehearsal it
   said Rift Herald, and Granite Owls has only one Herald scene, already played. The script now says to choose Dragon.
2. **There are two dashed lines after the reveal,** not one: Top's read of Jungle and Bot's read of Support. The script says which one to follow.
3. **"Sure" has a different label on each phone.** The script names the three buttons.
4. **Each phone starts in the browser's language.** The script says to choose it before typing the code.
5. **The first voice line was too long** for its 15 seconds. It is shorter, and the quote is unchanged.
6. **The start page's legal notice names Riot Games.** The rules forbid third-party trademarks in the video without permission, so the script
   says to keep it out of the frame.

The other four scenes were answered by a script on each phone, so their statuses are not the ones a person would give.

## Not checked yet

- A restart behind the real tunnel.
- Real phones, and the Korean font on Android.
- The Korean and Spanish texts, by someone who plays in them. That includes the sentences added here.
- A real scene against the video of its match.
- Any browser other than Brave (this table) and Chromium (Playwright).
