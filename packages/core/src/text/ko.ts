import { type Fact } from '../line';
import { type Text } from './en';

/**
 * Korean, with the names Riot uses in ko-kr. Sources in ADR 0011. A particle that depends on the last sound of a
 * word (은/는, 이/가, 을/를) never follows a name or a number that changes: those sentences use a colon instead.
 */
const roles: Text['roles'] = {
  top: '상단',
  jungle: '정글',
  mid: '중단',
  bot: '하단',
  support: '서포터',
};
const objectives: Text['objectives'] = {
  dragon: '드래곤',
  elder: '장로 드래곤',
  herald: '협곡의 전령',
  baron: '내셔 남작',
};
const zones: Text['zones'] = {
  our_base: '아군 기지',
  their_base: '적 기지',
  top_lane: '상단 공격로',
  mid_lane: '중단 공격로',
  bot_lane: '하단 공격로',
  top_river: '상단 강',
  bot_river: '하단 강',
  baron_pit: '내셔 남작 둥지',
  dragon_pit: '드래곤 둥지',
  our_top_jungle: '아군 상단 정글',
  our_bot_jungle: '아군 하단 정글',
  their_top_jungle: '적 상단 정글',
  their_bot_jungle: '적 하단 정글',
};

function fact(f: Fact): string {
  switch (f.fact) {
    case 'about_to_spawn':
      return `${objectives[f.objective]} 생성 직전`;
    case 'is_up':
      return `${objectives[f.objective]} 생성됨`;
    case 'spawns_in':
      return `${objectives[f.objective]} 생성까지 ${f.seconds}초 남았습니다.`;
    case 'up_for':
      return `${objectives[f.objective]} 생성 후 ${
        f.seconds < 60 ? `${f.seconds}초` : `${Math.floor(f.seconds / 60)}분`
      } 지났습니다.`;
    case 'dragons':
      return `지금까지 처치한 드래곤: 아군 ${f.ours}, 적 ${f.theirs}.`;
    case 'towers':
      return `파괴한 포탑: 아군 ${f.ours}, 적 ${f.theirs}.`;
    case 'soul':
      return `이번 드래곤을 처치하면 ${f.side === 'ours' ? '아군이' : '적이'} 드래곤 영혼을 얻습니다.`;
    case 'gold':
      if (f.lead === 0) return '골드가 비슷합니다.';
      return `아군이 ${Math.abs(f.lead).toLocaleString('ko-KR')}골드 ${f.lead > 0 ? '앞서' : '뒤처져'} 있습니다.`;
    case 'next_seconds':
      return `앞으로 ${f.seconds}초 동안 무엇을 할까요?`;
    case 'contest':
      return `자리를 잡고 ${objectives[f.objective]} 싸움하기`;
    case 'trade':
      return `${objectives[f.objective]} 내주고 다른 곳에서 이득 보기`;
    case 'hold':
      return `${objectives[f.objective]} 내주고 수비하거나 귀환하기`;
    case 'near':
      return `${f.seconds}초 뒤 둥지 안이나 바로 옆에 있던 선수: ${f.ours.team} ${f.ours.count}명, ${f.theirs.team} ${f.theirs.count}명.`;
    case 'took':
      return `${f.gameClock}에 ${objectives[f.objective]} 처치: ${f.team}.`;
    case 'losses':
      return `그때까지 쓰러진 선수: ${f.ours.team} ${f.ours.count}명, ${f.theirs.team} ${f.theirs.count}명.`;
    case 'more_towers':
      return `추가로 파괴한 포탑: ${f.team} ${f.count}개.`;
  }
}

export const ko: Text = {
  lang: 'ko',
  name: '한국어',
  roles,
  objectives,
  zones,
  statuses: {
    split: '의견 갈림',
    close: '거의 일치',
    together: '의견 일치',
    incomplete: '답변 부족',
  },
  fact,
  match: ({ ours, theirs, game, event }) => `${ours} 대 ${theirs}, ${game}세트. ${event}. 경기 데이터: GRID.`,

  onlyAnswered: (answered, participants) => `${participants}명 중 ${answered}명만 답변`,
  differentCalls: (calls, sizes) => `판단이 ${calls}가지로 갈림, ${sizes.join(' 대 ')}`,
  votes: (count, call) => `“${call}” ${count}명`,
  allSaid: (count, call) => `${count}명 모두 “${call}”`,
  answeredSaid: (count, call) => `답변한 ${count}명 모두 “${call}”`,
  butMisplaced: (agreed, missed, reads) =>
    `${agreed}, 하지만 ${reads}명 중 ${missed}명은 팀원 위치를 잘못 예상`,

  language: '언어',
  room: (code) => `방 ${code}`,
  enterCode: '방 코드를 입력하세요',
  roomCode: '방 코드',
  joinTheRoom: '방에 들어가기',
  joinRoom: (code) => `${code} 방에 들어가기`,
  nickname: '이름 또는 닉네임',
  keeps: (days) =>
    days === null
      ? '이 서버는 코치가 세션을 삭제할 때까지 닉네임과 답변을 보관합니다.'
      : `이 서버는 닉네임과 답변을 ${days}일 동안 보관하며, 코치가 세션을 삭제하면 바로 지웁니다.`,
  yourRole: '내 포지션',
  taken: '선택됨',
  takeSeat: '자리 앉기',
  notAvailable: '이 방을 이용할 수 없습니다',
  otherCode: '다른 코드 입력하기',
  seatFreed: '자리가 비워졌습니다',
  seatFreedHelp: '코치가 이 자리를 다시 열었습니다. 다시 앉거나 다른 포지션을 고르세요.',
  chooseSeat: '자리 고르기',
  youAre: (role) => `내 포지션: ${roles[role]}`,
  seated: '입장했습니다',
  seatedHelp: '코치가 시작하면 첫 장면이 여기에 나타납니다. 서로 말하지 말고 혼자 답하세요.',
  late: '다음 장면부터 참여합니다',
  lateHelp: '팀이 지금 한 장면에 답하고 있습니다. 다음 장면부터 함께합니다.',
  over: '마지막 장면이 끝났습니다',
  overHelp: '공유 화면을 보세요. 이야기해 볼 장면이 코치 화면에 있습니다.',
  next: '다음',
  back: '뒤로',
  whereYou: '나는 어디로 가나요?',
  whereTeammate: (name, role) =>
    name === null ? `우리 팀 ${roles[role]}의 예상 위치는?` : `${name} (${roles[role]})의 예상 위치는?`,
  howSure: '이 판단을 얼마나 확신하나요?',
  sure: '확신함, 보내기',
  unsure: '확신 없음, 보내기',
  sent: '답변을 보냈습니다',
  sentHelp: '코치가 답변을 공개할 때까지 말하지 마세요.',
  change: '답변 바꾸기',
  timeUp: '시간이 끝났습니다',
  lastCounts: '마지막으로 보낸 답변이 반영됩니다.',
  notAnswered: '이 장면은 답변하지 않은 것으로 처리됩니다. 다음 장면은 새로 시작합니다.',
  noTimeLimit: '시간제한 없음',
  seconds: (left) => `${left}초`,
  tenLeft: '10초 남았습니다',
  reconnecting: '다시 연결하는 중…',

  us: '아군',
  them: '적',
  lastSeen: '마지막으로 본 위치',
  ago: (seconds) => `${seconds}초 전`,
  tapCircle: '지도에서 원을 누르세요',
  positions: '위치를 글로 보기',
  position: (side, role, zone, secondsAgo) =>
    `${side === 'ours' ? '아군' : '적'} ${roles[role]}: ${zones[zone]}${
      secondsAgo === undefined ? '' : `, ${secondsAgo}초 전에 마지막으로 보임`
    }`,
  mirrored: '이 경기에서 우리 팀은 빨강 팀이었습니다. 우리 기지가 왼쪽 아래에 오도록 지도를 반전했습니다.',
  spectator: '관전 시점: 실제 선수들은 이 모든 것을 볼 수 없었습니다.',

  sureConflict: '확신한 선수들의 판단이 서로 다릅니다. 여기부터 이야기하세요.',
  didNotAnswer: (missing) => `답변 없음: ${missing.map((role) => roles[role]).join(', ')}.`,
  expectations: '서로 예상한 위치',
  allRight: (reads, participants) =>
    reads === participants
      ? '모두 팀원의 위치를 맞게 예상했습니다.'
      : `${reads}명 중 ${reads}명이 팀원의 위치를 맞게 예상했습니다.`,
  misread: (reader, teammate, expected, actual) =>
    `${roles[reader]}의 예상: ${roles[teammate]} → ${zones[expected]}. 실제 선택: ${zones[actual]}.`,
  whatHappened: '이 경기에서 실제 팀이 한 선택',
  notTheAnswer: '실제로 일어난 일일 뿐, 정답은 아닙니다.',

  errors: {
    room_not_found: '이 코드의 방이 없습니다. 코치에게 코드를 확인하세요.',
    not_allowed: '이 기기로는 이 방에 들어갈 수 없습니다. 방 코드로 다시 들어오세요.',
    seat_taken: '이미 선택된 포지션입니다. 다른 포지션을 고르거나 코치에게 자리를 비워 달라고 하세요.',
    need_two_players: '선수가 두 명 이상 필요합니다. 빈자리를 연습 팀원으로 채울 수도 있습니다.',
    too_late: '답변이 도착하기 전에 시간이 끝났습니다.',
    no_open_scene: '이미 닫힌 장면입니다.',
    not_in_scene: '이 장면이 진행되는 동안 들어왔습니다. 다음 장면부터 참여합니다.',
    room_finished: '끝난 세션입니다.',
    unknown_scene: '장면 목록이 바뀌었습니다. 페이지를 새로 고친 뒤 다시 고르세요.',
    too_many_requests: '이 네트워크에서 보낸 요청이 너무 많습니다. 몇 분 뒤에 다시 시도하세요.',
    too_many_rooms: '지금 열려 있는 방이 너무 많습니다. 몇 분 뒤에 다시 시도하세요.',
    offline: '방에 연결할 수 없습니다. 네트워크를 확인하고 다시 시도하세요.',
    internal: '문제가 생겼습니다. 다시 시도하세요.',
  },
};
