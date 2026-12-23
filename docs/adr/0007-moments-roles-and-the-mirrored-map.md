# 0007. How a real match becomes a scene

**Status:** accepted, 2026-12-22

## Context

The GRID feed gives positions, gold, kills and objective timers. It gives no roles, no vision and no minion waves. We
measured 111 series (all 53 of Cloud9 Kia and a sample of the other teams, 283 games) before deciding.

## Decision

**Moments.** A scene is the recorded frame nearest to 40 seconds before a dragon, Herald or Baron.

- If the objective was taken within 90 seconds of being due, the 40 seconds count back from when it was due. Otherwise
  they count back from when it was taken: 79% of dragons but only 39% of Barons were taken that early.
- In the second case the scene only says how long the objective has been up. Saying more would give away what comes next.
- "Due" is the feed's countdown. Its respawn event comes about 7 seconds early for dragons, 3 for Herald and 20 for
  Baron.
- Left out: a frame more than 5 seconds off, anyone dead, a death within 15 seconds, and objectives nobody took.

**Roles.** The jungler has at least twice the camps of any teammate. The support owns the support item. Mid spends the
most time in the mid lane from 1:30 to 10:00, and bot spends the most time beside the support, which survives lane swaps.
Mid and bot must lead the next player by 15 points of frame share, or the whole game is left out.

**Red side is mirrored, not rotated, and the screen says so.** "Our" base is always bottom left. Turning the map around
would also swap Baron with Dragon and top with bot, so the named places would be wrong. Mirroring across the river keeps
every lane, pit and base under its own name. The cost is that the picture is not the one the team saw: walls and jungle
paths are flipped, and a professional coach will notice. Hiding that would cost their trust in everything else, so the
coach view and the phones say: "Your team played red side. Map mirrored so your base is bottom left."

**Blind.** The teams, event and date are shown with the outcome and not before. Someone who recognises the match may
remember how it went.

**Practice teammates** go where the real players were 40 seconds later. Their call is read from that place, and they are
always "not sure", because the feed does not say what anyone was thinking.

## Consequences

- Cloud9 Kia: 128 of 142 games are usable, with 567 scenes. In the measured sample, one of 252 kept games had a player
  outside their usual role. That checks consistency, not truth.
- Leaving out objectives nobody took, and moments with someone dead, biases the set towards calm setups.
- The 90, 15 and 5 second limits and the 15 points are our judgment. They are constants at the top of two files.
- Scenes show all ten players, and the screen says "Spectator view: players in the match did not see all of this."
- Markers that would cover each other are drawn slightly apart. Places and the text version use the real positions.
- The game clock still has to be compared with the video of a match by a person.
