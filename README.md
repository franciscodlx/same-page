# Same Page

**Freeze a macro moment. Five players answer alone. See where the team would split, before it happens on stage.**

Entry for Cloud9 x JetBrains: Sky's The Limit 2026, Category 2 (League of Legends).

**[Try it now](https://samepage.franciscodlx.dev)**, alone and without an account. [How AI and JetBrains tools built it](AI_SHOWCASE.md) ·
[What was checked, and what was not](docs/VERIFICATION.md)

![The reveal: three different calls for the same dragon](docs/screenshots/07-reveal.png)

## The problem

> "Sometimes the biggest challenge is to get on the same page and choose one thing"
>
> Vulcan, Cloud9, [Hotspawn, April 2026](https://www.hotspawn.com/league-of-legends/news/c9-vulcan-lcs-spring-interview)

Scouting tools describe the opponent. Drafting tools describe champions. Neither tells a coach whether their own five
players would make the same call at the next dragon. In a group VOD review the first person to speak can set the answer,
so a disagreement stays hidden until it costs an objective.

## How it works

1. The coach opens a room on the shared screen. Players scan a code and take their role.
2. A scene freezes: the map, the clock, what the team knows.
3. Each player answers alone, on their phone: **what do we do**, **where do I go**, **where will this teammate go**, and
   how sure they are.
4. The coach reveals. Everyone sees the calls side by side and who misplaced whom.
5. At the end, the coach gets the scenes in the order worth reviewing. Scenes where all five agree can be skipped.

There is no score and no ranking of players. Every status comes from counts a coach can redo by hand:

| Status             | Meaning                                                                                                   |
| ------------------ | --------------------------------------------------------------------------------------------------------- |
| Split              | Two or more players dissent, or no call has a majority, or three or more players misplaced their teammate |
| Almost             | One player dissents, or two misplaced their teammate, or one did not answer                               |
| Same page          | Everyone answered, one call, at most one misplaced teammate                                               |
| Not enough answers | More than one player missing, or fewer than two answers                                                   |

## Try it alone in one minute

Needs Node 22.19 or later and [pnpm](https://pnpm.io).

```bash
pnpm install
pnpm build
pnpm --filter @same-page/api start   # http://localhost:7360
```

Sessions are saved in `~/.same-page/practice.sqlite`, outside this folder. `DB_PATH` changes it.

Open a room, choose **Fill empty seats with practice teammates**, and start. To answer as a player too, open
`/play/<code>` in a second window before you fill the seats.

For development, `pnpm dev` runs the API on 7360 and the web app with hot reload on 7361.

### Choose the opponent and the scenes

**Choose opponent and scenes** on the start page answers one question: which five moments do we spend the next 20
minutes on? Pick an opponent and an objective, both optional. Each choice says how much evidence there is, in counts,
with a warning under three series. Then swap or remove any of the five suggested scenes and open the room.

Prepare it before your players can see the screen: a scene someone has already seen is no longer answered alone. Once
the room is open, no screen shows anything about the scenes to come.

The practice library has two fictional opponents, and every count says "Fictional teams, sample data".

### Is the team closer than before?

The review ends with **Prepare more Dragon scenes**, or whichever objective came first. It opens the setup screen for the
same opponent and objective, with scenes your players have not seen. **Past sessions** then puts both sessions side by
side: one sign for each scene, and counts. It never says "improved". It does say when there are few scenes, when
practice teammates answered, and when a scene had been played before
([ADR 0009](docs/adr/0009-sessions-side-by-side.md)).

![Two sessions on the same objective, side by side](docs/screenshots/12-comparison.png)

Past sessions open only in the browser that made them ([ADR 0008](docs/adr/0008-sessions-in-sqlite.md)).

![Choosing five moments against a fictional opponent](docs/screenshots/10-setup.png)

### With real matches

Registered participants can play moments from the official GRID data, cloned next to this repository:

```bash
export STL_DATA_DIR=../stl-hackathon-2026-grid-starter   # relative to this repository, or absolute
pnpm scenes:build --team "Cloud9 Kia"                    # a few seconds; saved next to the data
pnpm build
pnpm --filter @same-page/api start
```

Run `pnpm scenes:build` again if you built the scenes before iteration 6: the server stops and says so. Sessions played
with real scenes contain licensed data, so they are saved next to those scenes, never in this repository.

Each room gets five scenes, from different series when there are enough. How they are chosen, and why a red side map is mirrored, is in
[ADR 0007](docs/adr/0007-moments-roles-and-the-mirrored-map.md). Without `STL_DATA_DIR` you get the practice scenes.

### A language on each phone

In one room, each phone can be in English, Korean or Latin American Spanish. It starts in the language of the browser, and
the player can change it at any moment. Calls are compared by what was chosen, so a split means the same in any language. The
coach's screen is in English ([ADR 0011](docs/adr/0011-a-language-on-each-phone.md)).

| English                                                                   | 한국어                                                               | Español                                                                |
| ------------------------------------------------------------------------- | -------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| ![The question on a phone in English](docs/screenshots/05-phone-call.png) | ![The same question in Korean](docs/screenshots/13-phone-korean.png) | ![The same question in Spanish](docs/screenshots/14-phone-spanish.png) |

**Nobody who plays in Korean or Spanish has checked these texts yet.** An AI agent wrote them, with the names Riot uses on its Korean and Latin
American pages. The decision lists the source of each one, and the terms that have none.

## Checks

| Command                | What it covers                                                                 |
| ---------------------- | ------------------------------------------------------------------------------ |
| `pnpm check`           | Data guard, types, lint with layer boundaries, format, unit and HTTP tests     |
| `pnpm e2e`             | Playwright: several phones at once, keyboard only, reload, axe (WCAG 2.2 AA)   |
| `pnpm screenshots`     | Regenerates `docs/screenshots` from a running server                           |
| `pnpm container:smoke` | Builds the image and plays 50 rooms at once in it, hardened as in production   |
| `pnpm data:guard`      | Fails if a licensed data file is tracked by git. Also runs before every commit |

## Architecture

```
packages/core        Pure rules: places on the map, pairing, alignment, review order, and the texts in each language.
                     No dependencies.
apps/api/src
  domain             The room: seats, rounds, blind answers, deadlines
  application        Use cases, ports, the scene library, the views each person may see, and scenes from a match
  infrastructure     SQLite rooms, change feed, tokens, practice scenes, GRID feed reader
  presentation       HTTP and the event stream
apps/web             React: shared screen and phone
```

Dependencies only point inwards, and ESLint enforces it. Decisions are in [docs/adr](docs/adr).

## Deployment

[docs/DEPLOY.md](docs/DEPLOY.md). The [public demo](https://samepage.franciscodlx.dev) has fictional teams only, keeps sessions for 30 days and limits what one
address can do ([ADR 0010](docs/adr/0010-a-public-demo.md)).

## Data

The scenes in this repository are written by hand for fictional teams. Official GRID match data is licensed to
registered participants only, so it is never stored here ([ADR 0005](docs/adr/0005-licensed-data-stays-outside.md)).

## Roadmap

- [x] **1. The room.** Blind answers, reveal, review order, practice teammates, accessible map
- [x] **2. Real scenes.** Find objective moments in the GRID feeds and freeze them: positions, clock, gold, outcome
- [x] **3. Scene library.** The coach picks an opponent and gets scenes from that team's matches, with sample sizes;
      sessions stored in SQLite
- [x] **4. Trend.** The same objective weeks later: is the team closer than before?
- [ ] **5. Reasons.** Players add one line or a voice note, and a model groups why they disagreed. Optional
- [x] **6. Languages.** Phones in English, Korean and Spanish at the same time
- [x] **7. Production.** Container, homelab deployment, limits, load test
- [ ] **8. Submission.** Video, methodology, JetBrains workflow story

## License

[Apache-2.0](LICENSE). Same Page isn't endorsed by Riot Games and doesn't reflect the views or opinions of Riot Games
or anyone officially involved in producing or managing Riot Games properties. The map is our own drawing.
