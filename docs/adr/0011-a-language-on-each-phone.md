# 0011. A language on each phone

**Status:** accepted, 2026-12-23

## Context

A professional team often plays in one language and thinks in several. Someone who reads a scene slowly in a second
language answers late, and the split we measure may be about reading. The coach's screen is shared, so it has to stay in one language.

## Decision

- **Each phone has its language: English, Korean or Latin American Spanish.** It starts with the browser's, can be changed
  at any moment without losing an answer, and is remembered on that phone. The server and the coach never learn it.
  The coach's screen is in English.
- **The server sends facts and the phone writes the sentence.** A real scene says
  `{ fact: 'spawns_in', objective: 'dragon', seconds: 40 }`. Correcting a word does not mean building the scenes again.
- **Practice scenes are written by hand in three languages, and stay on the server** until they open. In the web app, anyone
  could read them and their outcomes in advance (ADR 0002). A test downloads the web app and looks for them.
- **One file per language,** in `packages/core/src/text`. A missing sentence does not compile.
- **The letters on the map are T, J, M, B and S in every language.** They have to match the shared screen.
- **Korean has its own typography.** Archivo has no Hangul, so Korean uses the fonts that come with each system, with nothing to
  download. Lines break between words (`word-break: keep-all`), and inside one only if it is wider than the screen.
- **No Korean particle after a word that changes.** 은/는, 이/가 and 을/를 depend on the last sound. Those sentences use a colon.
- **How long nicknames and answers are kept is said beside the nickname field.** Whoever scans the code never passes by the
  start page, where it was. The form waits until the server has said the number.

**A new version finds rooms that are open.** A room saved with English sentences is converted when it is read. Its scenes
stay in English on every phone.

Until 2026-12-29 a second thing did the same for phones: an app loaded before this version could not show facts, so the
server answered it with English sentences, unless the app said `x-same-page-format: 2`. That was removed once the version
had been deployed for days. No app from before it can still be open, so the header is gone too.

## Names, and where each one comes from

Riot's own pages, read on 2026-12-23. **No one who plays in Korean or Spanish has checked the texts yet.**

| English              | Korean                  | Source                                                                 | Spanish                             | Source                                   |
| -------------------- | ----------------------- | ---------------------------------------------------------------------- | ----------------------------------- | ---------------------------------------- |
| Dragon               | 드래곤                  | [Guide][ko-g]                                                          | Dragón                              | [Guide][es-g]                            |
| Elder Dragon         | 장로 드래곤             | [26.1][ko-261]                                                         | Dragón Ancestral                    | [26.1][es-261]                           |
| Rift Herald          | 협곡의 전령             | [26.1][ko-261]                                                         | Heraldo de la Grieta                | [26.1][es-261]                           |
| Baron                | 내셔 남작               | [Guide][ko-g]                                                          | Barón Nashor                        | [Guide][es-g]                            |
| Top, mid, bot lane   | 상단, 중단, 하단 공격로 | [Guide][ko-g]                                                          | Carril superior, central, inferior  | [Guide][es-g]                            |
| Top, Mid, Bot (role) | 상단, 중단, 하단        | [26.1][ko-261], as "상단, 중단 및 하단 공격로 플레이어"                | Superior, Central, Inferior         | **Not found alone.** Short for the lanes |
| Jungle, Support      | 정글, 서포터            | [Guide][ko-g]                                                          | Jungla, Soporte                     | [Guide][es-g]                            |
| Role                 | 포지션                  | [Guide][ko-g]                                                          | Posición                            | [Guide][es-g]                            |
| Dragon pit           | 드래곤 둥지             | [9.23][ko-923]                                                         | Fosa del Dragón                     | [9.23][es-923]                           |
| Baron pit            | 내셔 남작 둥지          | [14.1][ko-141]                                                         | Fosa del Barón                      | [14.1][es-141]                           |
| River                | 강                      | [26.1][ko-261]                                                         | Río                                 | [26.1][es-261]                           |
| Top and bot river    | 상단 강, 하단 강        | **Not found.** Put together by us                                      | Río superior, río inferior          | **Not found.** Put together by us        |
| Our jungle           | 아군 정글               | [9.23][ko-923]                                                         | Nuestra jungla                      | **Not found.** Plain Spanish             |
| Their jungle         | 적 정글                 | **Not found.** Riot writes 적 정글러 for the player ([12.22][ko-1222]) | Jungla enemiga                      | [26.1][es-261]                           |
| Top and bot jungle   | 상단 정글, 하단 정글    | **Not found.** Put together by us                                      | Jungla superior, jungla inferior    | **Not found.** Put together by us        |
| Base                 | 기지                    | [Guide][ko-g]                                                          | Base                                | [Guide][es-g]                            |
| Tower, inhibitor     | 포탑, 억제기            | [Guide][ko-g]                                                          | Torreta, inhibidor                  | [Guide][es-g]                            |
| Plating              | 포탑 방패               | [26.1][ko-261]                                                         | Placas de torretas                  | [26.1][es-261]                           |
| Dragon soul          | 드래곤 영혼             | [9.23][ko-923]                                                         | Alma de Dragón, shortened to "alma" | [9.23][es-923]                           |
| Wave                 | 미니언 무리             | [26.1][ko-261]                                                         | Oleada                              | [26.1][es-261]                           |
| Teleport             | 순간이동                | [Guide][ko-g]                                                          | Teleportación                       | [Guide][es-g]                            |
| Ultimate             | 궁극기                  | [Guide][ko-g]                                                          | Definitiva                          | [Guide][es-g]                            |
| Vision               | 시야                    | [26.1][ko-261]                                                         | Visión                              | [26.1][es-261]                           |
| Red side             | 빨강 팀                 | [14.1][ko-141]                                                         | Lado rojo                           | [14.1][es-141]                           |
| Lane priority        | 공격로 주도권           | [26.1][ko-261]                                                         | Prioridad                           | **Not found** with this meaning          |
| Tower dive           | 다이브                  | [13.10][ko-1310], as 포탑 다이브                                       | Entrar bajo torreta                 | **Not found.** Plain Spanish             |
| Game (of a series)   | 세트                    | **Not found** with this meaning                                        | Partida                             | [Guide][es-g]                            |

Everything else is our own wording: buttons, statuses, and expressions such as "get a pick" (한 명 끊기, una baja), "collapse
on" or "side lane" (사이드 라인, carril lateral). We looked for no source for those. Korean players usually say 탑, 미드 and 원딜
for the roles. We kept Riot's formal names, and it is the first thing to ask a Korean player.

[ko-g]: https://www.leagueoflegends.com/ko-kr/how-to-play/
[es-g]: https://www.leagueoflegends.com/es-mx/how-to-play/
[ko-261]: https://www.leagueoflegends.com/ko-kr/news/game-updates/patch-26-1-notes/
[es-261]: https://www.leagueoflegends.com/es-mx/news/game-updates/patch-26-1-notes/
[ko-141]: https://www.leagueoflegends.com/ko-kr/news/game-updates/patch-14-1-notes/
[es-141]: https://www.leagueoflegends.com/es-mx/news/game-updates/notas-de-la-version-14-1/
[ko-1310]: https://www.leagueoflegends.com/ko-kr/news/game-updates/patch-13-10-notes/
[ko-1222]: https://www.leagueoflegends.com/ko-kr/news/game-updates/patch-12-22-notes/
[ko-923]: https://www.leagueoflegends.com/ko-kr/news/game-updates/6-9-23-paechi-noteu-sujeong/
[es-923]: https://www.leagueoflegends.com/es-mx/news/game-updates/notas-de-la-version-9-23/

## Consequences

- Scene indexes are format 3. An earlier one stops the server, which says to run `pnpm scenes:build` again. The rebuilt scenes get new
  IDs, so scenes played before look new.
- A new fact needs a sentence in three languages and a line in the index schema.
- The conversion in `saved-room.ts` is for rooms and sessions from before this version. It has to stay as long as sessions from
  before are kept. `older-screens.ts`, for the web app from before, was removed on 2026-12-29.
- Setup, review and past sessions exist only in English.
- The Korean font depends on the device. We have looked at it on macOS only.
