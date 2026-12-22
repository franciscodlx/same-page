# 0003. Named places and plain counts, not scores

**Status:** accepted, 2026-12-22

## Context

A free tap on a map needs a distance threshold nobody can justify, and is hard to use with a keyboard or a screen
reader. A percentage of "alignment" looks precise and invites arguing about the number.

## Decision

- The map has thirteen named places. A read of a teammate is the same place, next to it, or elsewhere. Only "elsewhere"
  counts as a miss.
- Each player guesses one teammate per scene. The pairing is a ring whose step changes, so each player is guessed once
  per scene and pairs rotate.
- A status is decided by counting dissenting calls and missed reads. Review order compares those counts one at a time.

## Consequences

- A coach can recompute any result by hand.
- The cut-offs (two dissenters, three misses) are our judgment, not research. They live in one function.
- Places are coarse: two players in the same place may still stand apart.
