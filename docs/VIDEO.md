# Video script, 2:45 at most

Fictional teams only, no music, no logos, no match footage. English voice. Upload it to YouTube as public.
The words are a proposal: say them your way, but keep what they claim.

**Rehearsed on 2026-12-29** on a local server with practice scenes, in Brave, from setup to past sessions. Each screen and each
sentence the voice quotes appeared as written here, after the corrections of that day. The voice is 310 words: about 2:04 at 150
words a minute, and every row fits its time. The tightest is the first, 33 words in 15 seconds. The Air recording (2:10) was not
rehearsed: it is the owner's.

| Time      | On screen                                                                                                                                                                                                                                 | Voice                                                                                                                                                                                                                                                                       |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0:00-0:15 | Start page, slow zoom on the example map                                                                                                                                                                                                  | Five players, one dragon: do they make the same call? Vulcan, of Cloud9: "sometimes the biggest challenge is to get on the same page". In a review, the first voice hides the split.                                                                                        |
| 0:15-0:25 | Same page, with the title in view                                                                                                                                                                                                         | Same Page freezes a macro moment. Everyone answers alone. Then the team sees where it would split, before it happens on stage.                                                                                                                                              |
| 0:25-0:40 | **Choose opponent and scenes**. Pick Granite Owls. Swap a scene and swap it back                                                                                                                                                          | The coach picks an opponent, and every choice says how much evidence there is. These teams are fictional. With the official GRID data, the same screen offers moments from real matches.                                                                                    |
| 0:40-0:55 | Open the room. Three phones side by side: Top in English, Mid in Korean, Support in Spanish. Then **Fill empty seats**                                                                                                                    | Players scan the code and take their role. Each phone has its own language: English, Korean or Spanish. Practice teammates fill the empty seats, so one person can try it alone.                                                                                            |
| 0:55-1:20 | Start. The three phones answer. Then the shared screen: "Everyone has answered"                                                                                                                                                           | Dragon in forty seconds, and our top wave is crashing. What do we do? Where do I go? Where will my teammate go? How sure am I? The shared screen says who has answered, never what. Until the reveal, not even the coach can see an answer.                                 |
| 1:20-1:50 | **Reveal the answers**. Hold on the headline. Follow the dashed line from the top river to J, in the dragon pit, with the pointer (the other dashed line is Bot's read of Support: leave it). Then the three phones, each in its language | Three different calls. Three players contest the dragon, top gives it away, and support wants a pick first. And they were sure. Top expected the jungler at the top river. The jungler went to the dragon. What happened in the match is a fact here, not the right answer. |
| 1:50-2:10 | Cut to the review of a full session, then to the comparison in **Past sessions**                                                                                                                                                          | At the end, the coach gets the scenes in the order worth reviewing. No score, no ranking: every status is a count you can redo by hand. Later, the same objective again, side by side.                                                                                      |
| 2:10-2:35 | Your recording of JetBrains Air: the request, the plan, the correction, the diff. End on ADR 0007, "the screen says so"                                                                                                                   | I built the real scenes, the scene library and the languages in JetBrains Air, inside WebStorm. The agent plans, I correct, and only then it writes. One plan mirrored the map for red side and told nobody. A coach would notice. Now the screen says it.                  |
| 2:35-2:45 | Start page, with samepage.franciscodlx.dev in large letters                                                                                                                                                                               | It is open now, with no account. Same Page: find the split before the stage does.                                                                                                                                                                                           |

## Recording it

1. Use a local server with practice scenes and a new `DB_PATH`, never one with `STL_DATA_DIR`. Before you record, open
   <http://localhost:7360/healthz>: it has to say `practice`.
2. Prepare it in `/setup` with **Granite Owls** and **No time limit**, so the clock does not press you.
3. Three phones at once in one computer: `127.0.0.1:7360/play`, `b.localhost:7360/play` and `c.localhost:7360/play`. One
   browser gives each address its own seat. Each phone starts in the browser's language: choose the language at the top of each
   one before you type the code.
4. First scene, "Second dragon, top wave crashing". These answers give the headline "Three different calls, 3 to 1 to 1":

   | Phone            | Call                              | Goes to    | Expects the teammate at |
   | ---------------- | --------------------------------- | ---------- | ----------------------- |
   | Top, English     | Give dragon, take top tower       | Top lane   | Top river (Jungle)      |
   | Mid, Korean      | 자리를 잡고 드래곤 싸움하기       | Dragon pit | Dragon pit (Bot)        |
   | Support, Spanish | Buscar primero una baja en el río | Top river  | Top lane (Top)          |

   All three send the first confidence button: **Sure, send it**, **확신함, 보내기** and **Muy clara, enviar**. Jungle and Bot
   are practice teammates.

5. For 1:50, play the other four scenes and cut them. The scene above is not first in the review: the order puts the biggest
   split first.
6. For the comparison, press **Prepare more … scenes**. It names the objective of the first scene in the review, so it may
   say Rift Herald. Granite Owls has one Herald scene, already played: choose **Dragon** under **Objective** instead. Then
   play again. **Past sessions** then says how many dragon scenes were played before and that practice teammates answered.
   That is true: keep it in the frame.
7. The mirrored map only appears with real scenes, which cannot be in the video. Show
   [ADR 0007](adr/0007-moments-roles-and-the-mirrored-map.md) instead, and check that the recording of Air has no match data.

## Before uploading

- [ ] 2:45 or less.
- [ ] No match data, real team logo, music, email, notification or other tab.
- [ ] The start page ends with the legal notice, which names Riot Games. The rules forbid third-party trademarks without
      permission: keep that notice out of the frame at 0:00 and at 2:35.
- [ ] Watched once without sound: is the reveal clear?
- [ ] English subtitles.
