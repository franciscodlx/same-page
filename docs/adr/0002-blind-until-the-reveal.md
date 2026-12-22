# 0002. Answers are blind until the reveal

**Status:** accepted, 2026-12-22

## Context

If one answer is visible, the next ones may follow it and the measurement is worthless.

## Decision

- Until the reveal, every view says who has answered and never what. The coach's view has the same limit, because it is
  on the shared screen.
- The event stream sends "changed" with no data. Each client then asks for its own view with its own token.
- A scene is revealed once and answers cannot change afterwards.

## Consequences

- One extra request per client and change. With six clients per room that is irrelevant.
- The rule is one function (`sceneView`) and one test that searches the serialized views.
