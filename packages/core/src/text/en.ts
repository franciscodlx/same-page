import { type AlignmentStatus } from '../alignment';
import { type Fact, type Lang, type MatchLabel } from '../line';
import { type Role } from '../roles';
import { type ObjectiveKind } from '../scene';
import { type ZoneId } from '../zones';

const plural = (count: number, noun: string) => `${count} ${noun}${count === 1 ? '' : 's'}`;
const COUNT = ['No', 'One', 'Two', 'Three', 'Four', 'Five'];

const roles: Record<Role, string> = {
  top: 'Top',
  jungle: 'Jungle',
  mid: 'Mid',
  bot: 'Bot',
  support: 'Support',
};
const objectives: Record<ObjectiveKind, string> = {
  dragon: 'Dragon',
  elder: 'Elder Dragon',
  herald: 'Rift Herald',
  baron: 'Baron',
};
const zones: Record<ZoneId, string> = {
  our_base: 'Our base',
  their_base: 'Their base',
  top_lane: 'Top lane',
  mid_lane: 'Mid lane',
  bot_lane: 'Bot lane',
  top_river: 'Top river',
  bot_river: 'Bot river',
  baron_pit: 'Baron pit',
  dragon_pit: 'Dragon pit',
  our_top_jungle: 'Our top jungle',
  our_bot_jungle: 'Our bot jungle',
  their_top_jungle: 'Their top jungle',
  their_bot_jungle: 'Their bot jungle',
};
const statuses: Record<AlignmentStatus, string> = {
  split: 'Split',
  close: 'Almost',
  together: 'Same page',
  incomplete: 'Not enough answers',
};

function fact(f: Fact): string {
  switch (f.fact) {
    case 'about_to_spawn':
      return `${objectives[f.objective]} is about to spawn`;
    case 'is_up':
      return `${objectives[f.objective]} is up`;
    case 'spawns_in':
      return `${objectives[f.objective]} spawns in ${plural(f.seconds, 'second')}.`;
    case 'up_for':
      return `${objectives[f.objective]} has been up for ${
        f.seconds < 60 ? plural(f.seconds, 'second') : plural(Math.floor(f.seconds / 60), 'minute')
      }.`;
    case 'dragons':
      return `Dragons so far: ${f.ours} for us, ${f.theirs} for them.`;
    case 'towers':
      return `Towers taken: ${f.ours} by us, ${f.theirs} by them.`;
    case 'soul':
      return `This one gives ${f.side === 'ours' ? 'us' : 'them'} the soul.`;
    case 'gold':
      if (f.lead === 0) return 'Gold is even.';
      return `We are ${Math.abs(f.lead).toLocaleString('en-US')} gold ${f.lead > 0 ? 'ahead' : 'behind'}.`;
    case 'next_seconds':
      return `What do we do with the next ${f.seconds} seconds?`;
    case 'contest':
      return `Set up and contest ${objectives[f.objective]}`;
    case 'trade':
      return `Give ${objectives[f.objective]}, take something elsewhere`;
    case 'hold':
      return `Give ${objectives[f.objective]}, defend or reset`;
    case 'near':
      return `${f.seconds} seconds later, ${f.ours.count} of ${f.ours.team} and ${f.theirs.count} of ${f.theirs.team} were in the pit or next to it.`;
    case 'took':
      return `${f.team} took ${objectives[f.objective]} at ${f.gameClock}.`;
    case 'losses':
      return `Players lost by then: ${f.ours.team} ${f.ours.count}, ${f.theirs.team} ${f.theirs.count}.`;
    case 'more_towers':
      return `${f.team} also took ${plural(f.count, 'tower')}.`;
  }
}

/** Every sentence a phone can show. The other languages must have the same ones, or they do not compile. */
export const en = {
  lang: 'en' as Lang,
  /** The language, in the language. */
  name: 'English',
  roles,
  objectives,
  zones,
  statuses,
  fact,
  match: ({ ours, theirs, game, event }: MatchLabel) =>
    `${ours} vs ${theirs}, game ${game}. ${event}. Match data: GRID.`,

  onlyAnswered: (answered: number, participants: number) => `Only ${answered} of ${participants} answered`,
  differentCalls: (calls: number, sizes: readonly number[]) =>
    `${COUNT[calls] ?? calls} different calls, ${sizes.join(' to ')}`,
  votes: (count: number, call: string) => `${count} for “${call}”`,
  allSaid: (count: number, call: string) => `All ${count} said “${call}”`,
  answeredSaid: (count: number, call: string) => `The ${count} who answered said “${call}”`,
  butMisplaced: (agreed: string, missed: number, reads: number) =>
    `${agreed}, but ${missed} of ${reads} misplaced a teammate`,

  language: 'Language',
  room: (code: string) => `Room ${code}`,
  enterCode: 'Enter the room code',
  roomCode: 'Room code',
  joinTheRoom: 'Join the room',
  joinRoom: (code: string) => `Join room ${code}`,
  nickname: 'Your name or nickname',
  /** `null`: nothing expires on its own. */
  keeps: (days: number | null) =>
    days === null
      ? 'This server keeps nicknames and answers until the coach deletes the session.'
      : `This server keeps nicknames and answers for ${plural(days, 'day')}, or until the coach deletes the session.`,
  yourRole: 'Your role',
  taken: 'Taken',
  takeSeat: 'Take my seat',
  notAvailable: 'This room is not available',
  otherCode: 'Enter another code',
  seatFreed: 'Your seat was freed',
  seatFreedHelp: 'Your coach opened this seat again. Take it back or pick another role.',
  chooseSeat: 'Choose a seat',
  youAre: (role: Role) => `You are ${roles[role]}`,
  seated: 'You are in',
  seatedHelp: 'The first scene appears here when your coach starts. Answer on your own, without talking.',
  late: 'You are in the next scene',
  lateHelp: 'Your team is answering one now. You play from the next one.',
  over: 'That was the last scene',
  overHelp: 'Look at the shared screen: your coach has the scenes worth talking about.',
  next: 'Next',
  back: 'Back',
  whereYou: 'Where do you go?',
  /** `null` for a practice teammate, who has no name. */
  whereTeammate: (name: string | null, role: Role) =>
    `Where will ${name === null ? `your ${roles[role].toLowerCase()}` : `${name} (${roles[role]})`} go?`,
  howSure: 'How sure are you of the call?',
  sure: 'Sure, send it',
  unsure: 'Not sure, send it',
  sent: 'Answer sent',
  sentHelp: 'Keep it to yourself until your coach reveals the scene.',
  change: 'Change my answer',
  timeUp: 'Time is up',
  lastCounts: 'Your last answer sent is the one that counts.',
  notAnswered: 'This scene counts as not answered. The next one is a fresh start.',
  noTimeLimit: 'No time limit',
  seconds: (left: number) => `${left} s`,
  tenLeft: '10 seconds left',
  reconnecting: 'Reconnecting…',

  us: 'Us',
  them: 'Them',
  lastSeen: 'Last seen',
  ago: (seconds: number) => `${seconds}s ago`,
  tapCircle: 'Tap a circle on the map',
  positions: 'Positions as text',
  position: (side: 'ours' | 'theirs', role: Role, zone: ZoneId, secondsAgo?: number) =>
    `${side === 'ours' ? 'Our' : 'Their'} ${roles[role].toLowerCase()}: ${zones[zone]}${
      secondsAgo === undefined ? '' : `, last seen ${plural(secondsAgo, 'second')} ago`
    }`,
  mirrored: 'Your team played red side. Map mirrored so your base is bottom left.',
  spectator: 'Spectator view: players in the match did not see all of this.',

  sureConflict: 'Players who were sure picked different calls. Start here.',
  didNotAnswer: (missing: readonly Role[]) =>
    missing.map((role) => `${roles[role]} did not answer.`).join(' '),
  expectations: 'Where they expected each other',
  /** Someone who did not answer was not placed, and placed nobody. */
  allRight: (reads: number, participants: number) =>
    reads === participants
      ? 'Everyone placed their teammate right.'
      : `${reads} of ${reads} placed their teammate right.`,
  misread: (reader: Role, teammate: Role, expected: ZoneId, actual: ZoneId) =>
    `${roles[reader]} expected ${roles[teammate]} at ${zones[expected]}, but ${roles[teammate]} chose ${zones[actual]}.`,
  whatHappened: 'What the team in this match did',
  notTheAnswer: 'It is what happened, not the right answer.',

  /** By the code the server sends. */
  errors: {
    room_not_found: 'There is no room with that code. Check it with your coach.',
    not_allowed: 'This device has no access to this room. Join again with the room code.',
    seat_taken: 'Someone already took that role. Pick another one or ask your coach to free it.',
    need_two_players: 'You need at least two players, or fill the empty seats with practice teammates.',
    too_late: 'Time was up before your answer arrived.',
    no_open_scene: 'This scene is already closed.',
    not_in_scene: 'You joined during this scene. You play from the next one.',
    room_finished: 'This session has ended.',
    unknown_scene: 'The scene library changed. Reload this page and choose again.',
    too_many_requests: 'Too many requests from this network. Wait a few minutes and try again.',
    too_many_rooms: 'Too many rooms are open right now. Try again in a few minutes.',
    offline: 'No connection to the room. Check the network and try again.',
    internal: 'That did not work. Try again.',
  },
};

export type Text = typeof en;
