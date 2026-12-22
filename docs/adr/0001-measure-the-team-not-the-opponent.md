# 0001. Measure the team, not the opponent

**Status:** accepted, 2026-12-22

## Context

Category 2 suggests macro scouting and a Fearless draft organizer. A search of public repositories from this edition
found more than twenty-five draft tools, several of them good. Coaches also have a problem those tools do not touch: a
Cloud9 player described getting on the same page and choosing one thing as sometimes the biggest challenge.

## Decision

Build a tool that measures whether five players would make the same decision in the same moment. Opponent data is the
source of the moments, not the product.

## Consequences

- The output is a short list of scenes worth team time, which fits "accelerates pre-match preparation".
- It needs people to be useful, so a judge alone must be able to try it: practice teammates fill the empty seats.
- We have no evidence yet that a professional team would use it. We should ask one before claiming it.
