# Devpost submission, ready to paste

For the owner. Each block goes in one field. Everything it says is something the product does today.

| Form field              | What goes in it                                                                                            |
| ----------------------- | ---------------------------------------------------------------------------------------------------------- |
| Description             | From [The problem](#the-problem) to the end of [How we used JetBrains tools](#how-we-used-jetbrains-tools) |
| Methodology (own field) | [Methodology](#methodology)                                                                                |
| Did you use Junie?      | **No.** Junie was never used in this project. Every agent session was Claude, in Air or in a terminal      |
| Additional info         | [How to test it alone](#additional-info-how-to-test-it-alone-in-one-minute)                                |

- **Name:** Same Page
- **Tagline:** Five players answer the same macro moment alone. See where the team would split, before it happens on stage.
- **Category:** 2, League of Legends
- **Try it:** <https://samepage.franciscodlx.dev>
- **Code:** <https://github.com/franciscodlx/same-page> (Apache-2.0)
- **Video:** _paste the YouTube link_. Public, under three minutes ([script](VIDEO.md))
- **Built with:** WebStorm, JetBrains Air, TypeScript, React, Vite, Node.js, Express, SQLite, Playwright, Docker
- **Images, in this order:** `07-reveal`, `04-scene`, `05-phone-call`, `13-phone-korean`, `14-phone-spanish`, `09-review`,
  `10-setup`, `12-comparison`, from [screenshots](screenshots)

## Description

### The problem

"Sometimes the biggest challenge is to get on the same page and choose one thing", said Vulcan, of Cloud9, in
[an interview with Hotspawn](https://www.hotspawn.com/league-of-legends/news/c9-vulcan-lcs-spring-interview).

Scouting tools describe the opponent, and draft tools describe champions. Neither tells a coach whether their own five players
would make the same call at the next dragon. In a group review, the first person to speak can set the answer. The disagreement
stays hidden until it costs an objective.

### What it does

1. The coach picks an opponent and opens a room on the shared screen. Players scan a code with their phones.
2. A moment freezes, 40 seconds before a dragon, Herald or Baron: the map, the clock, the gold.
3. Each player answers alone: what do we do, where do I go, where will this teammate go, and how sure am I.
4. The coach reveals. Everyone sees the different calls side by side, and who expected a teammate in the wrong place.
5. At the end, the coach gets the scenes in the order worth reviewing, and can prepare more on the same objective. Past sessions
   on that objective appear side by side.

Until the reveal, no screen shows an answer, not even the coach's. Each phone can be in English, Korean or Spanish, in the same
room. There is no score and no ranking of players: every status is a count that a coach can redo by hand.

### How we built it

One TypeScript codebase: a package of pure rules, a Node server that keeps rooms in SQLite, and a React app for the shared screen
and the phones. The server only tells each screen that something changed. The screen then asks for its own view with its own
token, so an answer cannot leak through a shared channel. Twelve short
[decision records](https://github.com/franciscodlx/same-page/tree/main/docs/adr) explain why.

With the official GRID data, a command finds the objective moments of real matches and turns them into scenes. That data is
licensed, so it never enters the repository or the public demo, which has fictional teams and says so.

### What was hard

- **Real matches have no roles.** The feed does not say who the jungler is. We work it out from camps, items and time in each
  lane, and leave the game out when it is not clear.
- **Red side.** Turning the map around would swap Baron with Dragon. We mirror it, and the screen says so, because a professional coach
  would notice.
- **Not spoiling the answer.** A scene must not reveal how it ends, or anything about the scenes that come later. Tests search
  what the server sends for exactly that.
- **A restart in the middle of a scene.** Playing the product in a real browser, and not only running tests, led us to fix how screens recover.

### What we learned

Measuring before building changed the design several times. And looking at the screen found mistakes that the tests had missed.

### What we do not know yet

No professional team has used it. Nobody who plays in Korean or Spanish has checked those texts yet. The limits
behind each status, such as two players who disagree, are our judgment and not research.

### What is next

Ask a coach to use it before a real match. Then, let players add one line about why they chose their call.

## How we used JetBrains tools

The rules ask for this in the description, so it goes in the same field, after "What is next".

| Tool                           | What it did                                                                                                                                                                                                       |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **JetBrains Air, in WebStorm** | Ran the agent sessions that built scenes from real matches, the scene library, the languages and the last verification. Each one had a brief, a plan before any code, corrections to that plan, and then the work |
| **Code review in Air**         | The owner read the changes of the real scenes file by file before the commit                                                                                                                                      |
| **WebStorm's inspections**     | Ran on the files changed in the languages and the verification, through the IDE's MCP server. They found no defect                                                                                                |
| **Junie**                      | Not used                                                                                                                                                                                                          |

The first room, the comparison of sessions and the deployment were built with Claude Code in a terminal, outside the IDE.
[AI_SHOWCASE.md](https://github.com/franciscodlx/same-page/blob/main/AI_SHOWCASE.md) says which tool did what in each iteration,
including what went wrong.

**One correction that shows the workflow.** The plan for real scenes mirrored the map for red side and did not mention it to
anyone. The correction was one sentence: a professional coach would notice. Now the coach's screen and the phones say it, with a
test and a decision record.

## Methodology

- **What we measure.** Whether five people, answering alone, choose the same call and can place one teammate each.
- **The moment.** The recorded frame nearest to 40 seconds before an objective. We leave out moments with someone dead, and objectives that
  nobody took. That makes the set lean towards calm setups.
- **The status.** _Split_: two or more players dissent, no call has a majority, or three or more misplaced their teammate.
  _Almost_: one dissents, two misplaced their teammate, or one did not answer. _Same page_: everyone answered, one call, and at most one
  misplaced teammate.
- **A misplaced teammate.** The map has thirteen named places. The same place or the one beside it counts as right.
- **The outcome** of the match appears after the reveal, as what happened. It never marks an answer right or wrong.
- **Sample sizes** are always on the screen, with a warning under three series.
- **Comparing sessions.** Only the same objective, in counts. The screen says when there are few scenes, when practice
  teammates answered, and when a scene had been played before. It never says "improved".

## Additional info: how to test it alone, in one minute

No account and nothing to install.

1. Open <https://samepage.franciscodlx.dev> and press **Open a room**.
2. To answer too, open `samepage.franciscodlx.dev/play` on your phone, type the code and take a role. You can change the language at the top.
3. On the first screen, press **Fill empty seats with practice teammates**, and then **Start the first scene**.
4. Answer on your phone, and press **Reveal the answers**.
5. Play the rest, or press **End and see what to review**.

The teams are fictional, and practice teammates answer from a script. Sessions are deleted after 30 days, or when you press
**Delete this session**.

## Before you press Submit

What the official rules say, as the owner read them, and how this submission meets each one:

- [x] **Deadline:** 2027-01-12, 11:00 PT (13:00 in Mexico City).
- [x] **Video:** under three minutes, public on YouTube, with no third-party trademarks or copyrighted music unless we have
      permission. The script lasts 2:45 at most and has no music. On screen there are no logos and no match footage. The voice
      names Cloud9 (the host) and GRID (where the real data comes from). See the checks in [VIDEO.md](VIDEO.md).
- [x] **Methodology:** it has its own field. Paste [Methodology](#methodology) there.
- [x] **JetBrains use:** explained in the text description. [How we used JetBrains tools](#how-we-used-jetbrains-tools) goes
      in that field.
- [x] **Junie:** answer **No**.
- [x] The last commit is pushed, CI is green (run 52550596035), and the public demo runs that commit (checked on 2026-12-29).

Still open:

- [ ] Paste the YouTube link, and open it from a browser where you are not signed in.
- [ ] The repository is public and GitHub shows the license beside the description.
- [ ] The computer of the demo stays on until 2027-02-03.
- [ ] If this file changes after the last push, push it again, so the repository and the form say the same thing.
