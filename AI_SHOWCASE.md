# How AI and JetBrains tools built Same Page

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
