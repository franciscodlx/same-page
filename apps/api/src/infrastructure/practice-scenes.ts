import { type Actor, type CallOption, type Role, type ZoneId, ZONES } from '@same-page/core';
import { type LibraryScene } from '../application/library';
import { type SceneSource } from '../application/ports';
import { type Opponent, type PracticeAnswer, type Scene } from '../domain/room';

const OWLS: Opponent = { id: 'practice-owls', name: 'Granite Owls' };
/** Few series on purpose, so the practice library shows that warning too. */
const HERONS: Opponent = { id: 'practice-herons', name: 'Idle Herons' };

/**
 * Written by hand for fictional teams: no licensed match data (ADR 0005).
 * Scenes taken from real matches come in through the same SceneSource port.
 */
const SOURCE = 'Practice scene, fictional teams';

const at = (
  side: Actor['side'],
  role: Role,
  zone: ZoneId,
  dx = 0,
  dy = 0,
  lastSeenSecondsAgo?: number,
): Actor => ({
  side,
  role,
  x: ZONES[zone].x + dx,
  y: ZONES[zone].y + dy,
  ...(lastSeenSecondsAgo === undefined ? {} : { lastSeenSecondsAgo }),
});
const plays = (
  call: string,
  spot: ZoneId,
  confidence: PracticeAnswer['confidence'] = 'sure',
  misreads?: PracticeAnswer['misreads'],
): PracticeAnswer => ({ call, spot, confidence, ...(misreads ? { misreads } : {}) });
const option = (id: string, label: string): CallOption => ({ id, label });
/** The series and games are invented like everything else, so the library works the same without match data. */
const from = (
  opponent: Opponent,
  [seriesId, game]: readonly [seriesId: string, game: number],
  kind: Scene['kind'],
  gold: number,
  scene: Omit<Scene, 'kind' | 'opponent'>,
): LibraryScene => {
  const [minutes = 0, seconds = 0] = scene.brief.gameClock.split(':').map(Number);
  return { seriesId, game, at: minutes * 60 + seconds, gold, scene: { ...scene, kind, opponent } };
};

const scenes: readonly LibraryScene[] = [
  from(OWLS, ['owls-1', 1], 'dragon', 600, {
    brief: {
      id: 'second-dragon',
      title: 'Second dragon, top wave crashing',
      gameClock: '11:20',
      situation: [
        'Dragon spawns in 40 seconds. They took the first one.',
        'Our top wave crashes into their tower in 15 seconds. Our top has Teleport, theirs does not.',
        'We are 600 gold ahead. Their jungler was last seen 25 seconds ago.',
      ],
      question: 'What do we do with the next 40 seconds?',
      options: [
        option('contest', 'Set up and contest dragon'),
        option('trade', 'Give dragon, take top tower'),
        option('pick', 'Look for a pick in the river first'),
      ],
      actors: [
        at('ours', 'top', 'top_lane', 2, -4),
        at('ours', 'jungle', 'our_bot_jungle', 0, -6),
        at('ours', 'mid', 'mid_lane', -5, 5),
        at('ours', 'bot', 'bot_lane', -8, 4),
        at('ours', 'support', 'bot_river', -2, 6),
        at('theirs', 'top', 'top_lane', 13, -2),
        at('theirs', 'jungle', 'their_bot_jungle', 3, 2, 25),
        at('theirs', 'mid', 'mid_lane', 5, -5),
        at('theirs', 'bot', 'bot_lane', 2, -9),
        at('theirs', 'support', 'their_bot_jungle', 9, 12, 8),
      ],
      source: SOURCE,
    },
    outcome:
      'They grouped four at dragon while top stayed on the wave. The fight started before Teleport landed. They lost dragon and two players, and took the top tower.',
    practice: {
      top: plays('trade', 'top_lane', 'sure', { jungle: 'top_river', mid: 'top_river' }),
      jungle: plays('contest', 'dragon_pit', 'sure', { top: 'dragon_pit' }),
      mid: plays('contest', 'dragon_pit', 'unsure'),
      bot: plays('contest', 'bot_river'),
      support: plays('pick', 'their_bot_jungle', 'sure', { bot: 'their_bot_jungle' }),
    },
  }),
  from(OWLS, ['owls-2', 1], 'herald', 1200, {
    brief: {
      id: 'herald-or-plates',
      title: 'Won bot fight, Herald is up',
      gameClock: '15:10',
      situation: [
        'We just killed their bot and support near dragon. They respawn in 22 seconds.',
        'Herald is alive. Dragon spawns in 2 minutes. We are 1,200 gold ahead.',
        'Our bot lane has a large wave. Our jungler is at half health.',
      ],
      question: 'Where do we spend the 22 seconds?',
      options: [
        option('tower', 'Take the bot tower together'),
        option('herald', 'Rotate to Herald'),
        option('reset', 'Reset and buy'),
      ],
      actors: [
        at('ours', 'top', 'top_lane', 0, 9),
        at('ours', 'jungle', 'dragon_pit', 3, 3),
        at('ours', 'mid', 'bot_river', -6, 0),
        at('ours', 'bot', 'bot_lane', -6, -4),
        at('ours', 'support', 'bot_lane', 0, -10),
        at('theirs', 'top', 'top_lane', 9, -2),
        at('theirs', 'jungle', 'their_top_jungle', 0, 0, 12),
        at('theirs', 'mid', 'mid_lane', 6, -6),
      ],
      source: SOURCE,
    },
    outcome:
      'All three bot-side players hit the tower and it fell with 4 seconds to spare. The enemy jungler took Herald alone.',
    practice: {
      top: plays('tower', 'top_lane', 'unsure'),
      jungle: plays('tower', 'bot_lane'),
      mid: plays('tower', 'bot_lane'),
      bot: plays('tower', 'bot_lane'),
      support: plays('tower', 'bot_lane'),
    },
  }),
  from(OWLS, ['owls-3', 2], 'baron', 0, {
    brief: {
      id: 'baron-vision',
      title: 'Baron up, no vision',
      gameClock: '24:45',
      situation: [
        'Baron is alive. Neither team has vision of the pit.',
        'We are even in gold. Their mid is pushing the bot side wave alone.',
        'Three enemies have not been seen for 15 seconds.',
      ],
      question: 'What is the first move?',
      options: [
        option('ward', 'Take the river vision as five'),
        option('catch', 'Collapse on their mid'),
        option('start', 'Start Baron now'),
      ],
      actors: [
        at('ours', 'top', 'our_top_jungle', -4, -4),
        at('ours', 'jungle', 'our_top_jungle', 5, 3),
        at('ours', 'mid', 'mid_lane', -6, 4),
        at('ours', 'bot', 'mid_lane', -10, 10),
        at('ours', 'support', 'top_river', 2, 9),
        at('theirs', 'mid', 'bot_lane', -3, -5),
        at('theirs', 'top', 'mid_lane', 7, -7),
        at('theirs', 'jungle', 'their_top_jungle', -3, 3, 15),
        at('theirs', 'bot', 'their_top_jungle', 5, -1, 15),
        at('theirs', 'support', 'baron_pit', 5, -6, 15),
      ],
      source: SOURCE,
    },
    outcome:
      'They walked into the river one at a time. The support was caught first and the other team took Baron four against five.',
    practice: {
      top: plays('ward', 'top_river', 'sure', { bot: 'bot_lane' }),
      jungle: plays('ward', 'baron_pit', 'sure', { mid: 'top_river' }),
      mid: plays('ward', 'bot_lane', 'unsure', { top: 'bot_lane', support: 'bot_river' }),
      bot: plays('ward', 'our_top_jungle', 'unsure', { support: 'bot_river', jungle: 'our_base' }),
      support: plays('ward', 'top_river', 'sure', { top: 'bot_river', mid: 'top_river' }),
    },
  }),
  from(OWLS, ['owls-4', 1], 'dragon', 0, {
    brief: {
      id: 'split-push',
      title: 'Side lane advantage',
      gameClock: '28:30',
      situation: [
        'Our top beats anyone in a side lane. Teleport is back in 50 seconds.',
        'Dragon point for us spawns in 90 seconds.',
        'Gold is even. All five enemies are visible around mid.',
      ],
      question: 'How do we set up for dragon point?',
      options: [
        option('split', 'Top pushes the top lane, four hold mid'),
        option('group', 'All five to the dragon side now'),
        option('force', 'Force a fight at mid'),
      ],
      actors: [
        at('ours', 'top', 'top_lane', 2, 6),
        at('ours', 'jungle', 'our_bot_jungle', 2, -8),
        at('ours', 'mid', 'mid_lane', -7, 7),
        at('ours', 'bot', 'mid_lane', -12, 9),
        at('ours', 'support', 'dragon_pit', -7, 3),
        at('theirs', 'top', 'mid_lane', 6, -3),
        at('theirs', 'jungle', 'their_bot_jungle', -8, 3),
        at('theirs', 'mid', 'mid_lane', 9, -9),
        at('theirs', 'bot', 'mid_lane', 14, -11),
        at('theirs', 'support', 'mid_lane', 15, -3),
      ],
      source: SOURCE,
    },
    outcome: 'Top drew two players to the top lane. The other four took dragon point without a fight.',
    practice: {
      top: plays('split', 'top_lane'),
      jungle: plays('split', 'dragon_pit'),
      mid: plays('split', 'mid_lane'),
      bot: plays('group', 'dragon_pit', 'unsure'),
      support: plays('split', 'bot_river'),
    },
  }),
  from(OWLS, ['owls-5', 1], 'baron', -1800, {
    brief: {
      id: 'baron-behind',
      title: 'Behind, and they start Baron',
      gameClock: '27:05',
      situation: [
        'Three of them walk into the pit. Two more hold the river entrance.',
        'We are 1,800 gold behind. Our bot has two items, theirs has three.',
        'Their bot lane inhibitor tower is open and nobody defends it.',
      ],
      question: 'What do we give up?',
      options: [
        option('contest', 'Fight for the pit as five'),
        option('trade', 'Give Baron, take the bot inhibitor'),
        option('steal', 'Send the jungler alone, the rest stay out'),
      ],
      actors: [
        at('ours', 'top', 'bot_lane', -4, -9),
        at('ours', 'jungle', 'top_river', 3, 9),
        at('ours', 'mid', 'mid_lane', -9, 5),
        at('ours', 'bot', 'mid_lane', -13, 12),
        at('ours', 'support', 'our_top_jungle', 8, -6),
        at('theirs', 'top', 'baron_pit', 7, -4),
        at('theirs', 'jungle', 'baron_pit', 1, -3),
        at('theirs', 'mid', 'baron_pit', -5, 4),
        at('theirs', 'bot', 'baron_pit', 9, 3),
        at('theirs', 'support', 'top_river', 7, -4),
      ],
      source: SOURCE,
    },
    outcome:
      'Top went for the inhibitor while three walked into the river to fight. They lost Baron and three players, and took the inhibitor.',
    practice: {
      top: plays('trade', 'their_base', 'sure', { jungle: 'mid_lane', mid: 'their_base' }),
      jungle: plays('steal', 'baron_pit', 'unsure', { support: 'baron_pit' }),
      mid: plays('trade', 'bot_lane', 'sure', { support: 'bot_lane' }),
      bot: plays('contest', 'top_river', 'unsure'),
      support: plays('contest', 'top_river', 'sure', { mid: 'top_river' }),
    },
  }),
  from(OWLS, ['owls-5', 2], 'dragon', 900, {
    brief: {
      id: 'soul-point',
      title: 'They play for their third dragon',
      gameClock: '21:40',
      situation: [
        'Dragon spawns in 40 seconds. Dragons so far: 1 for us, 2 for them.',
        'We are 900 gold ahead. Our mid has no ultimate for 60 seconds.',
        'Our wave is about to crash into their mid tower.',
      ],
      question: 'What do we do with the next 40 seconds?',
      options: [
        option('contest', 'Set up and contest dragon'),
        option('trade', 'Give dragon, take the mid tower'),
        option('delay', 'Hold the river until the ultimate is back'),
      ],
      actors: [
        at('ours', 'top', 'mid_lane', -12, 4),
        at('ours', 'jungle', 'our_bot_jungle', 6, -5),
        at('ours', 'mid', 'mid_lane', -4, 4),
        at('ours', 'bot', 'mid_lane', -9, 11),
        at('ours', 'support', 'dragon_pit', -6, 4),
        at('theirs', 'top', 'their_bot_jungle', -9, 1),
        at('theirs', 'jungle', 'bot_river', 1, -8),
        at('theirs', 'mid', 'mid_lane', 8, -8),
        at('theirs', 'bot', 'their_bot_jungle', 2, 6),
        at('theirs', 'support', 'bot_river', -5, -3, 6),
      ],
      source: SOURCE,
    },
    outcome:
      'They held the river for 30 seconds, then backed off when the mid tower fell. The other team took dragon without a fight.',
    practice: {
      top: plays('contest', 'dragon_pit'),
      jungle: plays('contest', 'dragon_pit'),
      mid: plays('delay', 'mid_lane', 'sure', { jungle: 'our_base' }),
      bot: plays('contest', 'dragon_pit', 'unsure'),
      support: plays('contest', 'bot_river'),
    },
  }),
  from(HERONS, ['herons-1', 1], 'herald', -300, {
    brief: {
      id: 'first-herald',
      title: 'First Herald, bot lane pushed in',
      gameClock: '14:20',
      situation: [
        'Herald spawns in 40 seconds.',
        'We are 300 gold behind. Our bot lane is under its own tower against a large wave.',
        'Our top and mid both have priority in their lanes.',
      ],
      question: 'Who goes to Herald?',
      options: [
        option('contest', 'Top, jungle and mid go now'),
        option('all', 'All five go, bot gives up the wave'),
        option('give', 'Give Herald, cover the bot side'),
      ],
      actors: [
        at('ours', 'top', 'top_lane', 5, -3),
        at('ours', 'jungle', 'our_top_jungle', 4, -9),
        at('ours', 'mid', 'mid_lane', 3, -3),
        at('ours', 'bot', 'bot_lane', -22, 4),
        at('ours', 'support', 'bot_lane', -26, 1),
        at('theirs', 'top', 'top_lane', 15, -4),
        at('theirs', 'jungle', 'their_top_jungle', -4, 4, 10),
        at('theirs', 'mid', 'mid_lane', 9, -8),
        at('theirs', 'bot', 'bot_lane', -14, 3),
        at('theirs', 'support', 'bot_lane', -16, -2),
      ],
      source: SOURCE,
    },
    outcome:
      'Top, jungle and mid took Herald three against two. The bot tower lost most of its plating meanwhile.',
    practice: {
      top: plays('contest', 'baron_pit'),
      jungle: plays('contest', 'baron_pit'),
      mid: plays('contest', 'top_river'),
      bot: plays('contest', 'bot_lane'),
      support: plays('all', 'mid_lane', 'unsure'),
    },
  }),
  from(HERONS, ['herons-1', 1], 'dragon', 1500, {
    brief: {
      id: 'dragon-or-tower',
      title: 'Ahead, dragon on the far side',
      gameClock: '18:10',
      situation: [
        'Dragon spawns in 40 seconds. Dragons so far: 2 for us, 0 for them.',
        'We are 1,500 gold ahead. Four of us are at their top tower and it is almost down.',
        'Their jungler was last seen near dragon 20 seconds ago.',
      ],
      question: 'What do we do with the next 40 seconds?',
      options: [
        option('contest', 'Leave the tower, all go to dragon'),
        option('trade', 'Finish the tower, give dragon'),
        option('split', 'Two finish the tower, three go to dragon'),
      ],
      actors: [
        at('ours', 'top', 'top_lane', 14, -4),
        at('ours', 'jungle', 'their_top_jungle', -10, 0),
        at('ours', 'mid', 'mid_lane', -3, 2),
        at('ours', 'bot', 'top_lane', 11, 1),
        at('ours', 'support', 'top_lane', 9, 7),
        at('theirs', 'top', 'their_top_jungle', 8, -10),
        at('theirs', 'jungle', 'dragon_pit', 9, 1, 20),
        at('theirs', 'mid', 'mid_lane', 8, -7),
        at('theirs', 'bot', 'their_bot_jungle', 0, 9),
        at('theirs', 'support', 'bot_river', -3, -6, 12),
      ],
      source: SOURCE,
    },
    outcome:
      'They finished the tower and arrived at dragon late, one after another. Both teams lost two players.',
    practice: {
      top: plays('split', 'top_lane'),
      jungle: plays('contest', 'dragon_pit', 'sure', { bot: 'dragon_pit', support: 'dragon_pit' }),
      mid: plays('contest', 'dragon_pit', 'sure', { bot: 'bot_river' }),
      bot: plays('trade', 'top_lane', 'sure', { jungle: 'their_top_jungle' }),
      support: plays('split', 'mid_lane', 'unsure'),
    },
  }),
  from(HERONS, ['herons-1', 2], 'baron', 400, {
    brief: {
      id: 'baron-bait',
      title: 'Baron as bait',
      gameClock: '22:10',
      situation: [
        'Baron is alive and we have the river. We are 400 gold ahead.',
        'Their top is in the bot lane without Teleport.',
        'Four of them wait inside their top jungle.',
      ],
      question: 'What do we use the extra player for?',
      options: [
        option('start', 'Start Baron now'),
        option('turn', 'Pretend to start, then turn on them'),
        option('mid', 'Leave Baron, push mid five against four'),
      ],
      actors: [
        at('ours', 'top', 'baron_pit', -6, 3),
        at('ours', 'jungle', 'baron_pit', 1, 3),
        at('ours', 'mid', 'mid_lane', -7, -3),
        at('ours', 'bot', 'top_river', 6, 6),
        at('ours', 'support', 'baron_pit', 6, -5),
        at('theirs', 'top', 'bot_lane', -2, -8),
        at('theirs', 'jungle', 'their_top_jungle', -4, 2),
        at('theirs', 'mid', 'their_top_jungle', 4, 5),
        at('theirs', 'bot', 'their_top_jungle', 6, -4),
        at('theirs', 'support', 'their_top_jungle', -1, -6),
      ],
      source: SOURCE,
    },
    outcome: 'They started Baron, turned at half its health and won the fight. Baron fell right after.',
    practice: {
      top: plays('turn', 'baron_pit'),
      jungle: plays('turn', 'baron_pit'),
      mid: plays('turn', 'baron_pit', 'unsure'),
      bot: plays('turn', 'top_river'),
      support: plays('turn', 'their_top_jungle'),
    },
  }),
  from(HERONS, ['herons-2', 1], 'dragon', 0, {
    brief: {
      id: 'first-dragon',
      title: 'First dragon, junglers on opposite sides',
      gameClock: '5:30',
      situation: [
        'Dragon has been up for 30 seconds. Nobody has started it.',
        'Gold is even. Their jungler just showed in the top lane.',
        'Our bot lane has priority. Our mid does not.',
      ],
      question: 'Do we take it now?',
      options: [
        option('contest', 'Jungle and bot lane take dragon now'),
        option('gank', 'Use the numbers to dive bot'),
        option('farm', 'Take their bot jungle instead'),
      ],
      actors: [
        at('ours', 'top', 'top_lane', -2, 12),
        at('ours', 'jungle', 'our_bot_jungle', 5, -4),
        at('ours', 'mid', 'mid_lane', -9, 9),
        at('ours', 'bot', 'bot_lane', -2, -8),
        at('ours', 'support', 'bot_lane', -7, -11),
        at('theirs', 'top', 'top_lane', 3, 2),
        at('theirs', 'jungle', 'top_lane', 7, -2),
        at('theirs', 'mid', 'mid_lane', 0, 0),
        at('theirs', 'bot', 'bot_lane', 2, -18),
        at('theirs', 'support', 'bot_lane', -3, -20),
      ],
      source: SOURCE,
    },
    outcome: 'The jungler took dragon with the support. Top lost its tower plating and one life.',
    practice: {
      top: plays('contest', 'top_lane'),
      jungle: plays('contest', 'dragon_pit'),
      mid: plays('contest', 'mid_lane'),
      bot: plays('gank', 'bot_lane', 'sure', { jungle: 'bot_lane' }),
      support: plays('gank', 'bot_lane', 'sure', { jungle: 'bot_lane', bot: 'bot_lane' }),
    },
  }),
];

/** Not shuffled: the same first suggestion every time makes the demo and its screenshots repeatable. */
export const practiceScenes: SceneSource = { fictional: true, scenes: () => scenes, random: () => 0.5 };
