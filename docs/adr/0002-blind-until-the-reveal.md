# 0002. Answers are blind until the reveal

**Status:** accepted, 2026-12-22. Extended on 2026-12-23, when the coach began choosing the scenes

## Context

If one answer is visible, the next ones may follow it and the measurement is worthless.

## Decision

- Until the reveal, every view says who has answered and never what. The coach's view has the same limit, because it is
  on the shared screen.
- The event stream sends "changed" with no data. Each client then asks for its own view with its own token.
- A scene is revealed once and answers cannot change afterwards.

- **Scenes are blind until they open.** A view says how many scenes the session has and nothing about the ones that
  have not been opened: no title, text or ID, for the coach or for the phones. Someone who saw a scene in advance has
  had time to think about it, or to talk about it, and the answers are no longer independent.
- The setup screen is the one place that lists scenes, and it is not part of a room. It says "Prepare this before your
  players can see the screen." Opening the room replaces that page in the browser history, so "Back" on the shared
  screen does not show the list again.
- **The opponent may be named before the reveal, if the coach chose it.** The team knows who it is preparing for. The
  event, date, game number and result stay hidden. In a session against any opponent, the opponent is hidden too.
- The setup screen shows title, clock and gold. Scene IDs are random, because one built from the series would name it.
- Scenes of the same game are played in the order they happened. Otherwise "Dragons so far" in one scene would tell how
  an earlier moment ended. Two moments of one game less than two minutes apart are never suggested together.

## Consequences

- One extra request per client and change. With six clients per room that is irrelevant.
- The rule is one function (`sceneView`) and tests that search the serialized views, for answers and for scenes that
  have not been opened.
- The warning on the setup screen is only words. A coach who prepares in front of the team still spoils the session.
- If the team met an opponent in one series only, naming that opponent almost names the match. The setup screen warns
  about few matches for the sample size, and the same warning fits here.
- The library can be asked without a token, before a room exists. It says nothing about which scenes a room has.
