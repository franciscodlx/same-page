# AGENTS.md: Same Page

For any coding agent (Claude, Junie, Codex) working here from JetBrains Air, WebStorm or a terminal.

Hackathon: Cloud9 x JetBrains 2026, Category 2 (LoL). Deadline **2027-01-12 11:00 PT** (13:00 in Mexico City).
Judged equally on JetBrains use and implementation, design, impact, idea and presentation. Everything submitted is in
**English**; chat with the owner in Spanish. Read `docs/STATUS.md`, `README.md` and `docs/adr/` first,
and update `docs/STATUS.md` when an iteration ends.

## Rules

- **Commits and pushes belong to the owner.** End each iteration with a Conventional Commits message and how to test it.
- **Licensed data (ADR 0005).** GRID data lives outside this repo, at `STL_DATA_DIR`. Never copy it, an extract or a
  database built from it into the repo, a test fixture, a screenshot set or a public deployment. Do not clone it until
  the owner has confirmed their hackathon registration.
- **Blind answers (ADR 0002).** Before the reveal, no view may contain another player's answer or the outcome, and that
  includes the coach. The event stream carries no data. A new view field needs a case in the "blind answers" test.
  The name of a real match counts as the outcome. The opponent may be named only if the coach chose it.
- **No scene before its time (ADR 0002).** No room view may say anything about scenes that have not been opened.
- **Invented is labelled.** Sample sizes are written only by `evidenceText`, which marks fictional teams.
- **Database (ADR 0008).** Always outside the repository. It may hold licensed data: never copy or attach it.
- **Explainable status (ADR 0003).** Counts only: no weights, no percentages, no model deciding. Never rank players.
- **The outcome is a fact, not the right answer (ADR 0004).**
- **No verdict over time (ADR 0009).** Sessions are compared by objective, in counts. What weakens a comparison is
  written on it.
- **Public demo (ADR 0010).** Fictional teams only. A new endpoint goes behind the limits, and stored personal text must
  go away with the session.
- **Languages (ADR 0011).** The server sends facts or codes, never a sentence of its own. Phone texts live in
  `packages/core/src/text`, one file per language; practice scenes carry their three versions and never reach the web app
  before they open. Korean and Spanish game terms are Riot's, with the source in the ADR. The coach's screen is in English.
- **Accessible first.** Native controls, named places instead of free taps, never colour alone, reduced motion, no time
  limit as an option. Every new screen goes into the axe test, on desktop and phone.
- **Layers.** core ← domain ← application ← (infrastructure | presentation) ← main. ESLint enforces it.
- Log JetBrains work honestly in `AI_SHOWCASE.md`: what was asked, what changed, what a person corrected.

## Commands

`pnpm dev` (7360 API, 7361 web) · `pnpm check` · `pnpm e2e` (7369, 7368) · `pnpm screenshots` (needs a server on 7360
without `STL_DATA_DIR`) · `pnpm scenes:build --team "Cloud9 Kia"` (needs `STL_DATA_DIR`) ·
`pnpm container:smoke` (needs Docker) · `pnpm play <url>`. Only the owner runs or asks for `pnpm deploy:homelab`.
