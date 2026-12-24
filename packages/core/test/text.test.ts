import { describe, expect, it } from 'vitest';
import { LANGS, ROLES, TEXTS, write, ZONE_IDS, type Fact, type Text } from '../src/index';

const ours = { team: 'Harbor Foxes', count: 1 };
const theirs = { team: 'Granite Owls', count: 4 };
/** One of each, and both sides of every "if". */
const FACTS: Fact[] = [
  ...(['dragon', 'elder', 'herald', 'baron'] as const).flatMap((objective): Fact[] => [
    ...(['about_to_spawn', 'is_up', 'contest', 'trade', 'hold'] as const).map((fact) => ({
      fact,
      objective,
    })),
    ...[1, 40].map((seconds) => ({ fact: 'spawns_in' as const, objective, seconds })),
    ...[1, 59, 60, 125].map((seconds) => ({ fact: 'up_for' as const, objective, seconds })),
    { fact: 'took', team: 'Harbor Foxes', objective, gameClock: '5:20' },
  ]),
  { fact: 'dragons', ours: 1, theirs: 2 },
  { fact: 'towers', ours: 1, theirs: 2 },
  { fact: 'soul', side: 'ours' },
  { fact: 'soul', side: 'theirs' },
  ...[0, 1800, -1800].map((lead) => ({ fact: 'gold' as const, lead })),
  { fact: 'next_seconds', seconds: 40 },
  { fact: 'near', seconds: 40, ours, theirs },
  { fact: 'losses', ours, theirs },
  ...[1, 2].map((count) => ({ fact: 'more_towers' as const, team: 'Harbor Foxes', count })),
];

/** Every sentence of a language, by name. The ones with numbers and names are filled in both ways. */
const everything = (text: Text): readonly (readonly [name: string, words: string])[] => {
  const rest = Object.fromEntries(
    Object.entries(text).filter(([key]) => key !== 'name' && key !== 'lang'),
  ) as Omit<Text, 'name' | 'lang'>;
  const lists = Object.entries(rest).flatMap(([key, value]) => {
    if (typeof value === 'string') return [[key, value] as const];
    if (typeof value === 'function') return [];
    return Object.entries(value).map(([id, words]) => [`${key}.${id}`, words] as const);
  });
  const filled = {
    match: [text.match({ ours: 'Harbor Foxes', theirs: 'Granite Owls', game: 1, event: '2030-01-01' })],
    onlyAnswered: [text.onlyAnswered(1, 5)],
    differentCalls: [2, 3, 4, 5].map((n) => text.differentCalls(n, [2, 1])),
    votes: [text.votes(3, '1')],
    allSaid: [text.allSaid(5, '1')],
    answeredSaid: [text.answeredSaid(4, '1')],
    butMisplaced: [text.butMisplaced('1', 3, 5)],
    room: [text.room('1')],
    joinRoom: [text.joinRoom('1')],
    keeps: [text.keeps(null), text.keeps(1), text.keeps(30)],
    youAre: ROLES.map(text.youAre),
    allRight: [text.allRight(5, 5), text.allRight(3, 5)],
    didNotAnswer: [text.didNotAnswer(['top']), text.didNotAnswer(ROLES)],
    whereTeammate: ROLES.flatMap((role) => [
      text.whereTeammate(null, role),
      text.whereTeammate('Harbor Foxes', role),
    ]),
    seconds: [text.seconds(5)],
    ago: [text.ago(25)],
    position: [text.position('ours', 'top', 'top_lane'), text.position('theirs', 'mid', 'mid_lane', 8)],
    misread: [text.misread('top', 'mid', 'top_lane', 'dragon_pit')],
  };
  return [
    ...lists,
    ...FACTS.map((fact) => [JSON.stringify(fact), write(fact, text)] as const),
    ...Object.entries(filled).flatMap(([key, list]) => list.map((words) => [key, words] as const)),
  ];
};

describe('texts', () => {
  it('say every fact without a gap, in each language', () => {
    for (const lang of LANGS)
      for (const [name, words] of everything(TEXTS[lang])) {
        expect(words, `${lang} ${name}`).not.toMatch(/undefined|null|NaN|\[object|^\s*$/);
      }
  });

  it('leave no English behind in Korean', () => {
    for (const [name, words] of everything(TEXTS.ko))
      expect(words.replace(/Harbor Foxes|Granite Owls|GRID/g, ''), name).not.toMatch(/[A-Za-z]/);
  });

  it('never put a particle that depends on the last sound after a name or a number that changes', () => {
    const { ko } = TEXTS;
    const names = [...Object.values(ko.objectives), ...Object.values(ko.roles), ...Object.values(ko.zones)];
    for (const [key, text] of everything(ko))
      for (const name of [...names, 'Harbor Foxes', 'Granite Owls'])
        // "드래곤을" and "드래곤 영혼을" are written whole, for the soul, where the word never changes.
        if (!text.includes('영혼'))
          expect(text, key).not.toMatch(new RegExp(`${name}\\)?(은|는|이|가|을|를|과|와|으로|로)(\\s|$)`));
  });

  it('write plurals and numbers as each language does', () => {
    const say = (fact: Fact) => LANGS.map((lang) => write(fact, TEXTS[lang]));
    expect(say({ fact: 'gold', lead: 1800 })).toEqual([
      'We are 1,800 gold ahead.',
      '아군이 1,800골드 앞서 있습니다.',
      'Vamos 1,800 de oro arriba.',
    ]);
    expect(say({ fact: 'up_for', objective: 'baron', seconds: 60 })).toEqual([
      'Baron has been up for 1 minute.',
      '내셔 남작 생성 후 1분 지났습니다.',
      'El Barón Nashor apareció hace 1 minuto.',
    ]);
    expect(say({ fact: 'more_towers', team: 'Harbor Foxes', count: 2 })).toEqual([
      'Harbor Foxes also took 2 towers.',
      '추가로 파괴한 포탑: Harbor Foxes 2개.',
      'Harbor Foxes también destruyó 2 torretas.',
    ]);
  });

  it('say how long things are kept with the number of the server, or until the coach deletes them', () => {
    expect(LANGS.map((lang) => TEXTS[lang].keeps(30))).toEqual([
      expect.stringContaining('for 30 days, or until the coach deletes'),
      expect.stringContaining('30일'),
      expect.stringContaining('por 30 días, o hasta que tu coach borre'),
    ]);
    expect(TEXTS.en.keeps(1)).toContain('1 day,');
    expect(TEXTS.es.keeps(1)).toContain('1 día,');
    for (const lang of LANGS) expect(TEXTS[lang].keeps(null)).not.toMatch(/\d|null/);
  });

  it('say everyone was right only when everyone could be checked', () => {
    expect(LANGS.map((lang) => TEXTS[lang].allRight(5, 5))).toEqual([
      'Everyone placed their teammate right.',
      '모두 팀원의 위치를 맞게 예상했습니다.',
      'Todos ubicaron bien a su compañero.',
    ]);
    expect(LANGS.map((lang) => TEXTS[lang].allRight(3, 5))).toEqual([
      '3 of 3 placed their teammate right.',
      '3명 중 3명이 팀원의 위치를 맞게 예상했습니다.',
      'Ubicaron bien a su compañero: 3 de 3.',
    ]);
  });

  it('name each place, role and status differently', () => {
    for (const lang of LANGS) {
      const { zones, roles, statuses, objectives } = TEXTS[lang];
      expect(Object.keys(zones)).toEqual(ZONE_IDS);
      for (const names of [zones, roles, statuses, objectives].map((group) => Object.values(group)))
        expect(new Set(names).size).toBe(names.length);
    }
  });
});
