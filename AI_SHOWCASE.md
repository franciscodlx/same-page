# How AI and JetBrains tools built Same Page

**In one minute**

- **Built in JetBrains Air, in WebStorm:** scenes from real matches, the scene library, a language on each phone, and the final
  verification. **Built in a terminal, outside the IDE:** the first room, the comparison of sessions and the deployment.
- **How each session went:** a written brief, a plan before any code, corrections to the plan, the work, and a log entry here.
- **The best correction:** a plan mirrored the map for red side and told nobody. A professional coach would notice, so now the screen says
  it ([ADR 0007](docs/adr/0007-moments-roles-and-the-mirrored-map.md)).
- **The best find:** after a deployment, every open screen would have frozen. It was fixed with tests that failed first
  ([ADR 0012](docs/adr/0012-screens-reconnect-by-themselves.md)).
- **What people did:** chose the direction, corrected the plans, read the changes, and made every commit.
- **What was not used:** WebStorm's debugger and refactorings. Its inspections ran on the changed files of two iterations.
- **The evidence:** the [decisions](docs/adr), the [verification](docs/VERIFICATION.md), and the log below.

A running log, written as the work happens. It says which tool did what, including what went wrong.

## Iteration 1: the room (2026-12-22)

- **Tool:** Claude Code in a terminal. No JetBrains tool was involved yet: WebStorm was being installed.
- **Choosing the idea.** The agent looked through public repositories from this edition. Draft boards, Operator profiles
  and arcade games were crowded, and its first idea (rehearsing drafts on paper) already existed, so it was dropped.
- **What tests caught.** A practice script that produced the wrong status for one scene, because the players it described
  were not the pairs that scene uses. axe found unreadable labels on the dimmed answer map.
- **What looking at the screens caught.** The reveal headline repeated every option and filled half the screen. It
  now reads "Three different calls, 3 to 1 to 1".

## Iteration 2: real scenes (2026-12-22)

- **Tool:** a JetBrains Air session in WebStorm 2026.3.2, running Claude (Opus 5.6). The owner read the changes file by
  file in Air's code review. The agent worked with its own shell and file tools. It did not use WebStorm's inspections,
  debugger or refactorings, so none are claimed here.
- **What was asked.** Read the brief, show a plan before writing code, and build scenes from the official match data.
- **What measuring first changed.** The brief said to rotate the map for red side. That would have swapped Baron with
  Dragon and top with bot, so the map is mirrored instead. Respawn events turned out to come up to 20 seconds early.
  Naming a position by its nearest place was wrong for about 30% of side lane positions, so lanes got their own rule.
- **What a person corrected.** The plan mirrored the map without telling anyone. The owner had the plan reviewed
  by a second Claude session, which suggested the fix, and sent it back as a correction: say it on the coach view and on
  phones, because a professional coach would notice. It is now on screen, tested and in ADR 0007.
- **Still to do by a person.** Compare one scene with the video of the match.

## Iteration 3: the scene library (2026-12-23)

- **Tool:** a JetBrains Air session in WebStorm 2026.3, running Claude (Opus 5.6). The agent worked with its own shell
  and file tools. It did not use WebStorm's inspections, debugger or refactorings. The brief leaves Inspect Code and the
  debugger to the owner, on the finished code; what they find is to be added here by the owner.
- **What was asked.** Read the brief, show a plan before writing code, and let a coach choose opponent and scenes, with
  sessions that survive a restart.
- **What measuring first changed.** One opponent appears under three names, so opponents are grouped by ID. Another was
  met in a single series, where the old picker would have found one scene. Scenes of one game are now allowed, in match
  order, because "Dragons so far" in a later scene tells how an earlier one ended.
- **What the plan found in our own code.** Saving sessions would have let anyone who guessed five letters read the
  names in them. The data guard missed `.db` files and the files SQLite writes beside its database.
- **What a person corrected.** The plan let the coach choose scenes without noticing that the players may be looking at
  the same screen. The owner had the plan reviewed by a second Claude session, which suggested the corrections, and sent
  them back: a warning there, and a test that no view reveals a scene before it opens. They also asked that every count
  for an invented team says so, and that the stability of `node:sqlite` is quoted from the Node documentation instead
  of from memory.
- **What went wrong.** The agent's first check of a real restart proved nothing: it killed a wrapper process while the
  old server kept answering. It noticed the leftover process, and repeated the check on the server itself.

## Iteration 4: sessions side by side (2026-12-23)

- **Tool:** Claude Code (Opus 5.6) in a terminal. No JetBrains tool was used in this iteration.
- **What was asked.** Continue with the roadmap, and let the agent test the result itself.
- **What the agent decided.** To compare by objective, because repeating a scene would measure memory. To show counts and
  no verdict. To link the review to a follow-up with scenes the players have not seen.
- **How it was tested.** Unit, HTTP and Playwright tests, then two sessions by the agent in the owner's browser, and 35
  sessions with real scenes on a private server, where no recently played scene came back.
- **What looking at the screen caught.** Two sessions on the same day looked identical in the comparison. Each now has
  its time.

## Iteration 7: a public demo (2026-12-23)

- **Tool:** Claude Code (Opus 5.6) in a terminal. No JetBrains tool was used in this iteration.
- **What was asked.** Prepare the deployment on the owner's homelab.
- **What building the image caught.** The web app imported types from the server in a way that made the bundler follow
  them into the server's code. It only worked because both are in the same repository.
- **What was wrong before.** CI had failed on every push without running anything: a public repository cannot call the
  owner's private workflow hub. The workflow is now complete in this repository.
- **How it was tested.** The image, hardened as in production, with 50 rooms and 300 simulated people at once.

## Iteration 6: a language on each phone (2026-12-23)

- **Tool:** a JetBrains Air session in WebStorm, running Claude (Opus 5.6). The agent worked with its own shell and file
  tools. It also ran WebStorm's inspections on the 34 files it had changed or added, through the IDE's MCP server. They found
  no defect: only notes about SQL without a data source, import style, fractional pixels, and an "await" that is not needed. It
  did not use the debugger or refactorings.
- **What was asked.** Read the status, show a plan before writing code, and build the iteration.
- **What a person corrected.** The owner had the plan reviewed by a second Claude session, which suggested the corrections, and
  sent them back. Players never saw how long their nickname is kept, because the notice was on a page they do not
  visit. Korean needed its own fonts and line breaks. A room that is open during a deployment had to keep working, with a
  test. And each game term needed a link to the page of Riot it comes from.
- **What the correction about open rooms uncovered.** The plan only thought of the database. A phone also keeps the old web
  app in memory, and would have gone blank with the new data. The agent rehearsed it: the published version with a room open, replaced by the new one
  in the middle of a scene, with one phone that reloads and one that does not.
- **What reading the sources caught.** From memory the agent would have written "Dragón Anciano". Riot's Latin American pages
  say "Dragón Ancestral".
- **What looking at the screens caught.** The agent looked at every phone screen in Korean at 320 px. No word was cut, but a
  list repeated "no answer" for each player and a headline broke in the wrong place. In Spanish, a question asked
  something else.
- **Still to do by a person.** Someone who plays in Korean, and someone who plays in Spanish, have to read the texts.
- **What a review in a real browser caught.** After the commit, a second Claude session, in a terminal, played a room with the three languages in the
  owner's browser. On a wide window, the map on a player's screen shrank to 8 px at the reveal. The bug was there since
  iteration 1: every test used the size of a phone. It wrote the test that fails, and then the fix.

## Iteration 8, part 1: verification in a real browser (2026-12-24)

- **Tool:** a JetBrains Air session in WebStorm, running Claude (Opus 5.6). The agent worked with its own shell and file tools,
  and with the Claude in Chrome extension in the owner's browser. It did not use WebStorm's inspections, debugger or refactorings.
- **What was asked.** Read the status, show a plan before touching code, and check everything a judge could do.
- **What reading the code caught.** The plan listed a bug nobody had seen: after a 502 from the tunnel, a browser stops
  reconnecting an event stream. Every open screen would have frozen in the next deployment.
- **What a person decided.** The owner made that bug the priority, and set the rules: wait longer each time, keep the last view,
  say it in the phone's language, and do not insist when the room does not exist. They also saw that CI was red, because a test
  created 2000 rooms, and asked to make the limit configurable instead of raising the timeout.
- **What looking at the screens caught.** A sentence that said "everyone" when someone had not answered, a marker over a
  label on a narrow phone, and a message that moved the page.
- **What went wrong.** The first test for that last one passed without the fix, because it measured a button that sticks to the
  window. It was rewritten until it failed. The agent's own tunnel also left streams open, which looked like a bug of the app.

## Iteration 8, part 2: the public demo and the submission (2026-12-28)

- **Tool:** the same as in part 1. The agent also ran WebStorm's inspections, through the IDE's MCP server, on the 29 code files
  changed in this iteration. They found no defect: only notes about SQL without a data source, import style, fractional
  pixels, two repeated fragments in tests, and an "await" that is not needed.
- **What was asked.** Repeat the check on the public address, and prepare the texts, the video script and the screenshots.
- **What only the public address showed.** Cloudflare was adding its analytics script to a page that says "no tracking". The
  page's own policy blocked it, so it never ran, but the browser asked for it. The server now asks proxies not to change the page.
- **What looking at a narrow phone caught.** The time limit on the start page was cut: "45 secon".
- **What could not be done.** Devpost and the JetBrains blog refuse automated visits, so the owner has to check the rules.

## Iteration 8, part 3: cleanup and a rehearsal of the video (2026-12-29)

- **Tool:** a JetBrains Air session, running Claude (Opus 5.5), with the Claude in Chrome extension for the browser.
- **What a person corrected.** The agent proposed building iteration 5 (players' reasons) next. The owner said no: the product
  is frozen until the submission is sent. The plan is kept in `docs/STATUS.md`, marked "after the submission".
- **What was asked.** Remove the answers for the web app from before iteration 6, check the public demo again, close what
  the official rules answer in the submission texts, and rehearse the video script in a browser.
- **What the rehearsal caught.** The follow-up button in the script named the wrong objective, the reveal has two dashed lines
  and not one, and the first voice line did not fit in 15 seconds. All fixed in the script; see `docs/VERIFICATION.md`.
- **Not done.** No WebStorm inspections this time: the code change only removes a file and its uses.
