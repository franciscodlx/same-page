import { type Fact } from '../line';
import { type Text } from './en';

/** Latin American Spanish, with the names Riot uses in es-mx. Sources in ADR 0011. */
const plural = (count: number, noun: string) => `${count} ${noun}${count === 1 ? '' : 's'}`;
const COUNT = ['Ninguna', 'Una', 'Dos', 'Tres', 'Cuatro', 'Cinco'];

const roles: Text['roles'] = {
  top: 'Superior',
  jungle: 'Jungla',
  mid: 'Central',
  bot: 'Inferior',
  support: 'Soporte',
};
const objectives: Text['objectives'] = {
  dragon: 'Dragón',
  elder: 'Dragón Ancestral',
  herald: 'Heraldo de la Grieta',
  baron: 'Barón Nashor',
};
const zones: Text['zones'] = {
  our_base: 'Nuestra base',
  their_base: 'Base enemiga',
  top_lane: 'Carril superior',
  mid_lane: 'Carril central',
  bot_lane: 'Carril inferior',
  top_river: 'Río superior',
  bot_river: 'Río inferior',
  baron_pit: 'Fosa del Barón',
  dragon_pit: 'Fosa del Dragón',
  our_top_jungle: 'Nuestra jungla superior',
  our_bot_jungle: 'Nuestra jungla inferior',
  their_top_jungle: 'Jungla enemiga superior',
  their_bot_jungle: 'Jungla enemiga inferior',
};

function fact(f: Fact): string {
  switch (f.fact) {
    case 'about_to_spawn':
      return `${objectives[f.objective]}: está por aparecer`;
    case 'is_up':
      return `${objectives[f.objective]}: ya apareció`;
    case 'spawns_in':
      return `El ${objectives[f.objective]} aparece en ${plural(f.seconds, 'segundo')}.`;
    case 'up_for':
      return `El ${objectives[f.objective]} apareció hace ${
        f.seconds < 60 ? plural(f.seconds, 'segundo') : plural(Math.floor(f.seconds / 60), 'minuto')
      }.`;
    case 'dragons':
      return `Dragones hasta ahora: ${f.ours} nuestros, ${f.theirs} de ellos.`;
    case 'towers':
      return `Torretas destruidas: ${f.ours} por nosotros, ${f.theirs} por ellos.`;
    case 'soul':
      return f.side === 'ours' ? 'Con este obtenemos el alma.' : 'Con este obtienen el alma.';
    case 'gold':
      if (f.lead === 0) return 'El oro está parejo.';
      return `Vamos ${Math.abs(f.lead).toLocaleString('es-MX')} de oro ${f.lead > 0 ? 'arriba' : 'abajo'}.`;
    case 'next_seconds':
      return `¿Qué hacemos en los próximos ${f.seconds} segundos?`;
    case 'contest':
      return `Prepararnos y disputar el ${objectives[f.objective]}`;
    case 'trade':
      return `Ceder el ${objectives[f.objective]} y tomar algo en otro lado`;
    case 'hold':
      return `Ceder el ${objectives[f.objective]} y defender o volver a base`;
    case 'near':
      return `${f.seconds} segundos después, en la fosa o junto a ella: ${f.ours.team} ${f.ours.count}, ${f.theirs.team} ${f.theirs.count}.`;
    case 'took':
      return `${f.team} tomó el ${objectives[f.objective]} en el ${f.gameClock}.`;
    case 'losses':
      return `Jugadores caídos para entonces: ${f.ours.team} ${f.ours.count}, ${f.theirs.team} ${f.theirs.count}.`;
    case 'more_towers':
      return `${f.team} también destruyó ${plural(f.count, 'torreta')}.`;
  }
}

export const es: Text = {
  lang: 'es',
  name: 'Español',
  roles,
  objectives,
  zones,
  statuses: {
    split: 'Divididos',
    close: 'Casi',
    together: 'De acuerdo',
    incomplete: 'Faltan respuestas',
  },
  fact,
  match: ({ ours, theirs, game, event }) =>
    `${ours} contra ${theirs}, partida ${game}. ${event}. Datos de la partida: GRID.`,

  onlyAnswered: (answered, participants) => `Solo ${answered} de ${participants} respondieron`,
  differentCalls: (calls, sizes) => `${COUNT[calls] ?? calls} decisiones distintas, ${sizes.join(' a ')}`,
  votes: (count, call) => `${count} por «${call}»`,
  allSaid: (count, call) => `Los ${count} dijeron «${call}»`,
  answeredSaid: (count, call) => `Los ${count} que respondieron dijeron «${call}»`,
  butMisplaced: (agreed, missed, reads) => `${agreed}, pero ${missed} de ${reads} ubicaron mal a alguien`,

  language: 'Idioma',
  room: (code) => `Sala ${code}`,
  enterCode: 'Escribe el código de la sala',
  roomCode: 'Código de la sala',
  joinTheRoom: 'Entrar a la sala',
  joinRoom: (code) => `Entrar a la sala ${code}`,
  nickname: 'Tu nombre o apodo',
  keeps: (days) =>
    days === null
      ? 'Este servidor guarda apodos y respuestas hasta que tu coach borre la sesión.'
      : `Este servidor guarda apodos y respuestas por ${plural(days, 'día')}, o hasta que tu coach borre la sesión.`,
  yourRole: 'Tu posición',
  taken: 'Ocupada',
  takeSeat: 'Tomar mi lugar',
  notAvailable: 'Esta sala no está disponible',
  otherCode: 'Escribir otro código',
  seatFreed: 'Tu lugar quedó libre',
  seatFreedHelp: 'Tu coach volvió a abrir este lugar. Tómalo de nuevo o elige otra posición.',
  chooseSeat: 'Elegir un lugar',
  youAre: (role) => `Tu posición: ${roles[role]}`,
  seated: 'Ya estás dentro',
  seatedHelp: 'La primera escena aparece aquí cuando tu coach empiece. Responde por tu cuenta, sin hablar.',
  late: 'Entras en la próxima escena',
  lateHelp: 'Tu equipo está respondiendo una ahora. Juegas desde la siguiente.',
  over: 'Esa fue la última escena',
  overHelp: 'Mira la pantalla compartida: tu coach tiene las escenas que vale la pena hablar.',
  next: 'Siguiente',
  back: 'Atrás',
  whereYou: '¿A dónde vas?',
  whereTeammate: (name, role) =>
    name === null ? `¿A dónde irá quien juega en ${roles[role]}?` : `¿A dónde irá ${name} (${roles[role]})?`,
  howSure: '¿Qué tan clara tienes la decisión?',
  sure: 'Muy clara, enviar',
  unsure: 'No tan clara, enviar',
  sent: 'Respuesta enviada',
  sentHelp: 'No la comentes hasta que tu coach muestre las respuestas.',
  change: 'Cambiar mi respuesta',
  timeUp: 'Se acabó el tiempo',
  lastCounts: 'Cuenta la última respuesta que enviaste.',
  notAnswered: 'Esta escena cuenta como no respondida. La próxima empieza de cero.',
  noTimeLimit: 'Sin límite de tiempo',
  seconds: (left) => `${left} s`,
  tenLeft: 'Quedan 10 segundos',
  reconnecting: 'Reconectando…',

  us: 'Nosotros',
  them: 'Ellos',
  lastSeen: 'Visto por última vez',
  ago: (seconds) => `hace ${seconds} s`,
  tapCircle: 'Toca un círculo del mapa',
  positions: 'Posiciones en texto',
  position: (side, role, zone, secondsAgo) =>
    `${roles[role]} ${side === 'ours' ? '(nosotros)' : '(ellos)'}: ${zones[zone]}${
      secondsAgo === undefined ? '' : `, visto hace ${plural(secondsAgo, 'segundo')}`
    }`,
  mirrored:
    'Tu equipo jugó del lado rojo. El mapa está en espejo para que tu base quede abajo a la izquierda.',
  spectator: 'Vista de espectador: en la partida, los jugadores no veían todo esto.',

  sureConflict: 'Quienes la tenían muy clara eligieron cosas distintas. Empiecen por aquí.',
  didNotAnswer: (missing) => `Sin respuesta: ${missing.map((role) => roles[role]).join(', ')}.`,
  expectations: 'Dónde se esperaban entre ustedes',
  allRight: (reads, participants) =>
    reads === participants
      ? 'Todos ubicaron bien a su compañero.'
      : `Ubicaron bien a su compañero: ${reads} de ${reads}.`,
  misread: (reader, teammate, expected, actual) =>
    `${roles[reader]} esperaba a ${roles[teammate]} en: ${zones[expected]}. ${roles[teammate]} eligió: ${zones[actual]}.`,
  whatHappened: 'Lo que hizo el equipo de esta partida',
  notTheAnswer: 'Es lo que pasó, no la respuesta correcta.',

  errors: {
    room_not_found: 'No hay ninguna sala con ese código. Revísalo con tu coach.',
    not_allowed: 'Este dispositivo no tiene acceso a esta sala. Entra otra vez con el código.',
    seat_taken: 'Alguien ya tomó esa posición. Elige otra o pide a tu coach que la libere.',
    need_two_players: 'Hacen falta al menos dos jugadores, o compañeros de práctica en los lugares vacíos.',
    too_late: 'El tiempo se acabó antes de que llegara tu respuesta.',
    no_open_scene: 'Esta escena ya se cerró.',
    not_in_scene: 'Entraste durante esta escena. Juegas desde la siguiente.',
    room_finished: 'Esta sesión ya terminó.',
    unknown_scene: 'La biblioteca de escenas cambió. Recarga esta página y elige otra vez.',
    too_many_requests: 'Demasiadas solicitudes desde esta red. Espera unos minutos e intenta de nuevo.',
    too_many_rooms: 'Hay demasiadas salas abiertas. Intenta de nuevo en unos minutos.',
    offline: 'No hay conexión con la sala. Revisa la red e intenta de nuevo.',
    internal: 'No funcionó. Intenta de nuevo.',
  },
};
