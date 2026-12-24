import { type Actor, type CallOption, type Localized, type Role, type ZoneId, ZONES } from '@same-page/core';
import { type LibraryScene } from '../application/library';
import { type SceneSource } from '../application/ports';
import { type Opponent, type PracticeAnswer, type Scene } from '../domain/room';

const OWLS: Opponent = { id: 'practice-owls', name: 'Granite Owls' };
/** Few series on purpose, so the practice library shows that warning too. */
const HERONS: Opponent = { id: 'practice-herons', name: 'Idle Herons' };

/**
 * Written by hand for fictional teams: no licensed match data (ADR 0005).
 * All three languages stay on the server: in the web app, anyone could read scenes before they open (ADR 0011).
 * Scenes taken from real matches come in through the same SceneSource port.
 */
const t = (en: string, ko: string, es: string): Localized => ({ en, ko, es });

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
const option = (id: string, label: Localized): CallOption => ({ id, label });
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
      title: t(
        'Second dragon, top wave crashing',
        '두 번째 드래곤, 상단 미니언 무리 압박',
        'Segundo dragón, oleada empujando arriba',
      ),
      gameClock: '11:20',
      situation: [
        t(
          'Dragon spawns in 40 seconds. They took the first one.',
          '드래곤 생성까지 40초 남았습니다. 첫 드래곤은 적이 처치했습니다.',
          'El dragón aparece en 40 segundos. Ellos tomaron el primero.',
        ),
        t(
          'Our top wave crashes into their tower in 15 seconds. Our top has Teleport, theirs does not.',
          '15초 뒤 상단에서 아군 미니언 무리가 적 포탑에 닿습니다. 아군 상단은 순간이동이 있고, 적 상단은 없습니다.',
          'Nuestra oleada superior llega a su torreta en 15 segundos. Nuestro Superior tiene Teleportación, el de ellos no.',
        ),
        t(
          'We are 600 gold ahead. Their jungler was last seen 25 seconds ago.',
          '아군이 600골드 앞서 있습니다. 적 정글러는 25초 전에 마지막으로 보였습니다.',
          'Vamos 600 de oro arriba. Su Jungla fue visto por última vez hace 25 segundos.',
        ),
      ],
      question: t(
        'What do we do with the next 40 seconds?',
        '앞으로 40초 동안 무엇을 할까요?',
        '¿Qué hacemos en los próximos 40 segundos?',
      ),
      options: [
        option(
          'contest',
          t('Set up and contest dragon', '자리를 잡고 드래곤 싸움하기', 'Prepararnos y disputar el dragón'),
        ),
        option(
          'trade',
          t(
            'Give dragon, take top tower',
            '드래곤을 내주고 상단 포탑 파괴하기',
            'Ceder el dragón y tomar la torreta superior',
          ),
        ),
        option(
          'pick',
          t(
            'Look for a pick in the river first',
            '먼저 강에서 적 한 명 끊기',
            'Buscar primero una baja en el río',
          ),
        ),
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
      source: 'practice',
    },
    outcome: [
      t(
        'They grouped four at dragon while top stayed on the wave. The fight started before Teleport landed. They lost dragon and two players, and took the top tower.',
        '네 명이 드래곤에 모였고 상단은 미니언 무리 쪽에 남았습니다. 순간이동이 끝나기 전에 싸움이 시작됐습니다. 드래곤을 내주고 두 명이 쓰러졌지만, 상단 포탑을 파괴했습니다.',
        'Se juntaron cuatro en el dragón mientras Superior se quedó con la oleada. La pelea empezó antes de que llegara la Teleportación. Perdieron el dragón y dos jugadores, y tomaron la torreta superior.',
      ),
    ],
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
      title: t(
        'Won bot fight, Herald is up',
        '하단 싸움 승리, 협곡의 전령 생성됨',
        'Pelea ganada abajo, el Heraldo ya apareció',
      ),
      gameClock: '15:10',
      situation: [
        t(
          'We just killed their bot and support near dragon. They respawn in 22 seconds.',
          '드래곤 근처에서 적 하단과 서포터를 방금 처치했습니다. 22초 뒤에 부활합니다.',
          'Acabamos de matar a su Inferior y a su Soporte cerca del dragón. Reaparecen en 22 segundos.',
        ),
        t(
          'Herald is alive. Dragon spawns in 2 minutes. We are 1,200 gold ahead.',
          '협곡의 전령이 살아 있습니다. 드래곤 생성까지 2분 남았습니다. 아군이 1,200골드 앞서 있습니다.',
          'El Heraldo está vivo. El dragón aparece en 2 minutos. Vamos 1,200 de oro arriba.',
        ),
        t(
          'Our bot lane has a large wave. Our jungler is at half health.',
          '하단에 큰 아군 미니언 무리가 있습니다. 아군 정글러의 체력은 절반입니다.',
          'Tenemos una oleada grande en el carril inferior. Nuestro Jungla está a media vida.',
        ),
      ],
      question: t(
        'Where do we spend the 22 seconds?',
        '22초를 어디에 쓸까요?',
        '¿En qué usamos los 22 segundos?',
      ),
      options: [
        option(
          'tower',
          t('Take the bot tower together', '함께 하단 포탑 파괴하기', 'Tomar juntos la torreta inferior'),
        ),
        option('herald', t('Rotate to Herald', '협곡의 전령으로 이동하기', 'Rotar al Heraldo')),
        option('reset', t('Reset and buy', '귀환해서 아이템 사기', 'Volver a base y comprar')),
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
      source: 'practice',
    },
    outcome: [
      t(
        'All three bot-side players hit the tower and it fell with 4 seconds to spare. The enemy jungler took Herald alone.',
        '하단 쪽에 있던 세 명이 모두 포탑을 공격해 4초를 남기고 파괴했습니다. 적 정글러는 혼자 협곡의 전령을 처치했습니다.',
        'Los tres jugadores del lado inferior atacaron la torreta y cayó con 4 segundos de sobra. El Jungla enemigo tomó el Heraldo solo.',
      ),
    ],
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
      title: t('Baron up, no vision', '내셔 남작 생성됨, 시야 없음', 'Barón disponible, sin visión'),
      gameClock: '24:45',
      situation: [
        t(
          'Baron is alive. Neither team has vision of the pit.',
          '내셔 남작이 살아 있습니다. 두 팀 모두 둥지 시야가 없습니다.',
          'El Barón está vivo. Ningún equipo tiene visión de la fosa.',
        ),
        t(
          'We are even in gold. Their mid is pushing the bot side wave alone.',
          '골드가 비슷합니다. 적 중단이 혼자 하단 쪽 미니언 무리를 밀고 있습니다.',
          'El oro está parejo. Su Central empuja solo la oleada del lado inferior.',
        ),
        t(
          'Three enemies have not been seen for 15 seconds.',
          '적 세 명이 15초 동안 보이지 않았습니다.',
          'Hace 15 segundos que no vemos a tres enemigos.',
        ),
      ],
      question: t('What is the first move?', '가장 먼저 무엇을 할까요?', '¿Cuál es el primer movimiento?'),
      options: [
        option(
          'ward',
          t(
            'Take the river vision as five',
            '다섯 명이 함께 강 시야 잡기',
            'Tomar la visión del río los cinco',
          ),
        ),
        option(
          'catch',
          t('Collapse on their mid', '적 중단을 함께 덮치기', 'Caerle entre todos a su Central'),
        ),
        option('start', t('Start Baron now', '지금 내셔 남작 시작하기', 'Empezar el Barón ya')),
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
      source: 'practice',
    },
    outcome: [
      t(
        'They walked into the river one at a time. The support was caught first and the other team took Baron four against five.',
        '한 명씩 따로 강에 들어갔습니다. 서포터가 먼저 잡혔고, 상대 팀이 5 대 4 상황에서 내셔 남작을 처치했습니다.',
        'Entraron al río de uno en uno. Primero atraparon a Soporte y el otro equipo tomó el Barón con cinco contra cuatro.',
      ),
    ],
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
      title: t('Side lane advantage', '사이드 라인 우위', 'Ventaja en un carril lateral'),
      gameClock: '28:30',
      situation: [
        t(
          'Our top beats anyone in a side lane. Teleport is back in 50 seconds.',
          '사이드 라인에서는 아군 상단이 누구든 이깁니다. 순간이동은 50초 뒤에 돌아옵니다.',
          'Nuestro Superior le gana a cualquiera en un carril lateral. La Teleportación vuelve en 50 segundos.',
        ),
        t(
          'Dragon point for us spawns in 90 seconds.',
          '처치하면 드래곤 영혼까지 하나만 남는 드래곤이 90초 뒤에 생성됩니다.',
          'En 90 segundos aparece el dragón que nos deja a uno del alma.',
        ),
        t(
          'Gold is even. All five enemies are visible around mid.',
          '골드가 비슷합니다. 적 다섯 명이 모두 중단 근처에 보입니다.',
          'El oro está parejo. Los cinco enemigos se ven cerca del carril central.',
        ),
      ],
      question: t(
        'How do we set up for dragon point?',
        '이 드래곤을 어떻게 준비할까요?',
        '¿Cómo nos preparamos para ese dragón?',
      ),
      options: [
        option(
          'split',
          t(
            'Top pushes the top lane, four hold mid',
            '상단은 상단 공격로를 밀고, 네 명은 중단 지키기',
            'Superior empuja su carril, cuatro cuidan el central',
          ),
        ),
        option(
          'group',
          t(
            'All five to the dragon side now',
            '지금 다섯 명 모두 드래곤 쪽으로 가기',
            'Los cinco al lado del dragón ya',
          ),
        ),
        option(
          'force',
          t('Force a fight at mid', '중단에서 싸움 열기', 'Forzar una pelea en el carril central'),
        ),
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
      source: 'practice',
    },
    outcome: [
      t(
        'Top drew two players to the top lane. The other four took dragon point without a fight.',
        '상단이 상단 공격로로 두 명을 끌어들였습니다. 나머지 네 명은 싸움 없이 드래곤을 처치했습니다.',
        'Superior atrajo a dos jugadores a su carril. Los otros cuatro tomaron el dragón sin pelear.',
      ),
    ],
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
      title: t(
        'Behind, and they start Baron',
        '뒤처진 상황, 적이 내셔 남작 시작',
        'Vamos abajo y ellos empiezan el Barón',
      ),
      gameClock: '27:05',
      situation: [
        t(
          'Three of them walk into the pit. Two more hold the river entrance.',
          '적 세 명이 둥지로 들어갑니다. 다른 두 명은 강 입구를 지킵니다.',
          'Tres de ellos entran a la fosa. Otros dos cuidan la entrada del río.',
        ),
        t(
          'We are 1,800 gold behind. Our bot has two items, theirs has three.',
          '아군이 1,800골드 뒤처져 있습니다. 아군 하단은 아이템이 두 개, 적 하단은 세 개입니다.',
          'Vamos 1,800 de oro abajo. Nuestro Inferior tiene dos objetos, el de ellos tres.',
        ),
        t(
          'Their bot lane inhibitor tower is open and nobody defends it.',
          '적 하단 억제기 포탑이 비어 있고 지키는 사람이 없습니다.',
          'Su torreta del inhibidor inferior está expuesta y nadie la defiende.',
        ),
      ],
      question: t('What do we give up?', '무엇을 내줄까요?', '¿Qué cedemos?'),
      options: [
        option(
          'contest',
          t('Fight for the pit as five', '다섯 명이 둥지에서 싸우기', 'Pelear la fosa los cinco'),
        ),
        option(
          'trade',
          t(
            'Give Baron, take the bot inhibitor',
            '내셔 남작을 내주고 하단 억제기 파괴하기',
            'Ceder el Barón y tomar el inhibidor inferior',
          ),
        ),
        option(
          'steal',
          t(
            'Send the jungler alone, the rest stay out',
            '정글러만 보내고 나머지는 빠져 있기',
            'Mandar solo a Jungla, el resto se queda fuera',
          ),
        ),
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
      source: 'practice',
    },
    outcome: [
      t(
        'Top went for the inhibitor while three walked into the river to fight. They lost Baron and three players, and took the inhibitor.',
        '상단은 억제기로 갔고 세 명은 싸우러 강으로 들어갔습니다. 내셔 남작을 내주고 세 명이 쓰러졌지만, 억제기를 파괴했습니다.',
        'Superior fue por el inhibidor mientras tres entraron al río a pelear. Perdieron el Barón y tres jugadores, y tomaron el inhibidor.',
      ),
    ],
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
      title: t(
        'They play for their third dragon',
        '적이 세 번째 드래곤을 노리는 상황',
        'Ellos van por su tercer dragón',
      ),
      gameClock: '21:40',
      situation: [
        t(
          'Dragon spawns in 40 seconds. Dragons so far: 1 for us, 2 for them.',
          '드래곤 생성까지 40초 남았습니다. 지금까지 처치한 드래곤: 아군 1, 적 2.',
          'El dragón aparece en 40 segundos. Dragones hasta ahora: 1 nuestro, 2 de ellos.',
        ),
        t(
          'We are 900 gold ahead. Our mid has no ultimate for 60 seconds.',
          '아군이 900골드 앞서 있습니다. 아군 중단은 60초 동안 궁극기를 쓸 수 없습니다.',
          'Vamos 900 de oro arriba. Nuestro Central no tiene definitiva por 60 segundos.',
        ),
        t(
          'Our wave is about to crash into their mid tower.',
          '아군 미니언 무리가 곧 적 중단 포탑에 닿습니다.',
          'Nuestra oleada está por llegar a su torreta central.',
        ),
      ],
      question: t(
        'What do we do with the next 40 seconds?',
        '앞으로 40초 동안 무엇을 할까요?',
        '¿Qué hacemos en los próximos 40 segundos?',
      ),
      options: [
        option(
          'contest',
          t('Set up and contest dragon', '자리를 잡고 드래곤 싸움하기', 'Prepararnos y disputar el dragón'),
        ),
        option(
          'trade',
          t(
            'Give dragon, take the mid tower',
            '드래곤을 내주고 중단 포탑 파괴하기',
            'Ceder el dragón y tomar la torreta central',
          ),
        ),
        option(
          'delay',
          t(
            'Hold the river until the ultimate is back',
            '궁극기가 돌아올 때까지 강 지키기',
            'Aguantar el río hasta que vuelva la definitiva',
          ),
        ),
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
      source: 'practice',
    },
    outcome: [
      t(
        'They held the river for 30 seconds, then backed off when the mid tower fell. The other team took dragon without a fight.',
        '30초 동안 강을 지키다가 중단 포탑이 파괴되자 물러났습니다. 상대 팀이 싸움 없이 드래곤을 처치했습니다.',
        'Aguantaron el río 30 segundos y se retiraron cuando cayó la torreta central. El otro equipo tomó el dragón sin pelear.',
      ),
    ],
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
      title: t(
        'First Herald, bot lane pushed in',
        '첫 협곡의 전령, 하단은 밀린 상황',
        'Primer Heraldo, carril inferior bajo presión',
      ),
      gameClock: '14:20',
      situation: [
        t(
          'Herald spawns in 40 seconds.',
          '협곡의 전령 생성까지 40초 남았습니다.',
          'El Heraldo aparece en 40 segundos.',
        ),
        t(
          'We are 300 gold behind. Our bot lane is under its own tower against a large wave.',
          '아군이 300골드 뒤처져 있습니다. 하단은 아군 포탑 아래에서 큰 적 미니언 무리를 막고 있습니다.',
          'Vamos 300 de oro abajo. Nuestro carril inferior está bajo su propia torreta contra una oleada grande.',
        ),
        t(
          'Our top and mid both have priority in their lanes.',
          '상단과 중단은 모두 아군이 공격로 주도권을 잡고 있습니다.',
          'Nuestro Superior y nuestro Central tienen prioridad en sus carriles.',
        ),
      ],
      question: t('Who goes to Herald?', '누가 협곡의 전령으로 갈까요?', '¿Quién va al Heraldo?'),
      options: [
        option(
          'contest',
          t(
            'Top, jungle and mid go now',
            '상단, 정글, 중단이 지금 가기',
            'Superior, Jungla y Central van ya',
          ),
        ),
        option(
          'all',
          t(
            'All five go, bot gives up the wave',
            '다섯 명 모두 가고 하단은 미니언 무리 포기하기',
            'Van los cinco, Inferior pierde la oleada',
          ),
        ),
        option(
          'give',
          t(
            'Give Herald, cover the bot side',
            '협곡의 전령을 내주고 하단 쪽 지키기',
            'Ceder el Heraldo y cubrir el lado inferior',
          ),
        ),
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
      source: 'practice',
    },
    outcome: [
      t(
        'Top, jungle and mid took Herald three against two. The bot tower lost most of its plating meanwhile.',
        '상단, 정글, 중단이 3 대 2로 협곡의 전령을 처치했습니다. 그동안 하단 포탑은 포탑 방패를 대부분 잃었습니다.',
        'Superior, Jungla y Central tomaron el Heraldo tres contra dos. Mientras tanto, la torreta inferior perdió casi todas sus placas.',
      ),
    ],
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
      title: t(
        'Ahead, dragon on the far side',
        '앞선 상황, 드래곤은 반대편',
        'Vamos arriba, el dragón está del otro lado',
      ),
      gameClock: '18:10',
      situation: [
        t(
          'Dragon spawns in 40 seconds. Dragons so far: 2 for us, 0 for them.',
          '드래곤 생성까지 40초 남았습니다. 지금까지 처치한 드래곤: 아군 2, 적 0.',
          'El dragón aparece en 40 segundos. Dragones hasta ahora: 2 nuestros, 0 de ellos.',
        ),
        t(
          'We are 1,500 gold ahead. Four of us are at their top tower and it is almost down.',
          '아군이 1,500골드 앞서 있습니다. 네 명이 적 상단 포탑에 있고 포탑은 거의 파괴됐습니다.',
          'Vamos 1,500 de oro arriba. Cuatro estamos en su torreta superior y casi cae.',
        ),
        t(
          'Their jungler was last seen near dragon 20 seconds ago.',
          '적 정글러는 20초 전에 드래곤 근처에서 마지막으로 보였습니다.',
          'Su Jungla fue visto por última vez cerca del dragón hace 20 segundos.',
        ),
      ],
      question: t(
        'What do we do with the next 40 seconds?',
        '앞으로 40초 동안 무엇을 할까요?',
        '¿Qué hacemos en los próximos 40 segundos?',
      ),
      options: [
        option(
          'contest',
          t(
            'Leave the tower, all go to dragon',
            '포탑을 두고 모두 드래곤으로 가기',
            'Dejar la torreta, todos al dragón',
          ),
        ),
        option(
          'trade',
          t(
            'Finish the tower, give dragon',
            '포탑을 끝내고 드래곤 내주기',
            'Terminar la torreta y ceder el dragón',
          ),
        ),
        option(
          'split',
          t(
            'Two finish the tower, three go to dragon',
            '두 명은 포탑을 끝내고 세 명은 드래곤으로 가기',
            'Dos terminan la torreta, tres van al dragón',
          ),
        ),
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
      source: 'practice',
    },
    outcome: [
      t(
        'They finished the tower and arrived at dragon late, one after another. Both teams lost two players.',
        '포탑을 파괴한 뒤 한 명씩 늦게 드래곤에 도착했습니다. 두 팀 모두 두 명씩 쓰러졌습니다.',
        'Terminaron la torreta y llegaron tarde al dragón, uno tras otro. Ambos equipos perdieron dos jugadores.',
      ),
    ],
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
      title: t('Baron as bait', '내셔 남작을 미끼로', 'El Barón como carnada'),
      gameClock: '22:10',
      situation: [
        t(
          'Baron is alive and we have the river. We are 400 gold ahead.',
          '내셔 남작이 살아 있고 강은 아군이 잡고 있습니다. 아군이 400골드 앞서 있습니다.',
          'El Barón está vivo y controlamos el río. Vamos 400 de oro arriba.',
        ),
        t(
          'Their top is in the bot lane without Teleport.',
          '적 상단은 순간이동 없이 하단 공격로에 있습니다.',
          'Su Superior está en el carril inferior sin Teleportación.',
        ),
        t(
          'Four of them wait inside their top jungle.',
          '적 네 명이 적 상단 정글 안에서 기다리고 있습니다.',
          'Cuatro de ellos esperan dentro de su jungla superior.',
        ),
      ],
      question: t(
        'What do we use the extra player for?',
        '한 명 더 많은 이점을 어디에 쓸까요?',
        '¿Para qué usamos al jugador de más?',
      ),
      options: [
        option('start', t('Start Baron now', '지금 내셔 남작 시작하기', 'Empezar el Barón ya')),
        option(
          'turn',
          t(
            'Pretend to start, then turn on them',
            '시작하는 척하다가 적에게 돌아서기',
            'Fingir que empezamos y girar contra ellos',
          ),
        ),
        option(
          'mid',
          t(
            'Leave Baron, push mid five against four',
            '내셔 남작을 두고 5 대 4로 중단 밀기',
            'Dejar el Barón y empujar el central cinco contra cuatro',
          ),
        ),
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
      source: 'practice',
    },
    outcome: [
      t(
        'They started Baron, turned at half its health and won the fight. Baron fell right after.',
        '내셔 남작을 시작했다가 체력이 절반일 때 적에게 돌아서서 싸움을 이겼습니다. 바로 이어서 내셔 남작을 처치했습니다.',
        'Empezaron el Barón, giraron cuando estaba a media vida y ganaron la pelea. El Barón cayó justo después.',
      ),
    ],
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
      title: t(
        'First dragon, junglers on opposite sides',
        '첫 드래곤, 양 팀 정글러는 서로 반대편',
        'Primer dragón, los Junglas en lados opuestos',
      ),
      gameClock: '5:30',
      situation: [
        t(
          'Dragon has been up for 30 seconds. Nobody has started it.',
          '드래곤 생성 후 30초 지났습니다. 아직 아무도 시작하지 않았습니다.',
          'El dragón apareció hace 30 segundos. Nadie lo ha empezado.',
        ),
        t(
          'Gold is even. Their jungler just showed in the top lane.',
          '골드가 비슷합니다. 적 정글러가 방금 상단 공격로에 나타났습니다.',
          'El oro está parejo. Su Jungla acaba de mostrarse en el carril superior.',
        ),
        t(
          'Our bot lane has priority. Our mid does not.',
          '하단은 아군이 공격로 주도권을 잡고 있습니다. 중단은 그렇지 않습니다.',
          'Nuestro carril inferior tiene prioridad. El central no.',
        ),
      ],
      question: t('Do we take it now?', '지금 처치할까요?', '¿Lo tomamos ya?'),
      options: [
        option(
          'contest',
          t(
            'Jungle and bot lane take dragon now',
            '정글과 하단이 지금 드래곤 처치하기',
            'Jungla y carril inferior toman el dragón ya',
          ),
        ),
        option(
          'gank',
          t(
            'Use the numbers to dive bot',
            '수적 우위로 하단 다이브하기',
            'Usar la ventaja numérica para entrar bajo torreta abajo',
          ),
        ),
        option(
          'farm',
          t('Take their bot jungle instead', '대신 적 하단 정글 가져가기', 'Mejor tomar su jungla inferior'),
        ),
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
      source: 'practice',
    },
    outcome: [
      t(
        'The jungler took dragon with the support. Top lost its tower plating and one life.',
        '정글러가 서포터와 함께 드래곤을 처치했습니다. 상단은 포탑 방패를 잃고 한 번 쓰러졌습니다.',
        'El Jungla tomó el dragón con Soporte. Superior perdió las placas de su torreta y murió una vez.',
      ),
    ],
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
