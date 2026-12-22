import { type Actor, type CallOption, type Role, type ZoneId, ZONES } from '@same-page/core';
import { type PracticeAnswer, type Scene } from '../domain/room';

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

const scenes: readonly Scene[] = [
  {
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
  },
  {
    brief: {
      id: 'herald-or-plates',
      title: 'Won bot fight, Herald is up',
      gameClock: '15:10',
      situation: [
        'We just killed their bot and support near dragon. They respawn in 22 seconds.',
        'Herald is alive. Dragon spawns in 2 minutes.',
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
  },
  {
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
  },
  {
    brief: {
      id: 'split-push',
      title: 'Side lane advantage',
      gameClock: '28:30',
      situation: [
        'Our top beats anyone in a side lane. Teleport is back in 50 seconds.',
        'Dragon point for us spawns in 90 seconds.',
        'All five enemies are visible around mid.',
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
  },
];

export const practiceScenes = { scenes: () => scenes };
