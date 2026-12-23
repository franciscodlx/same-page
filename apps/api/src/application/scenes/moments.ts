import { type Frame, type GameTimeline, type Objective } from './timeline';

export const LEAD_SECONDS = 40;
/** How far from the 40 seconds the nearest recorded frame may be. */
const TOLERANCE = 5;
/** Taken this soon after it is due: the team played for the spawn. Later: the setup came before the take. */
const PLAYED_FOR_SPAWN = 90;
/** A death this close to the frame means it cuts through a fight. */
const FIGHT_WINDOW = 15;

export interface Moment {
  readonly objective: Objective;
  readonly frame: Frame;
}

/** Quiet moments about 40 seconds before an objective is due or taken, with all ten players alive. */
export function findMoments(game: GameTimeline): Moment[] {
  return game.objectives.flatMap((objective) => {
    if (!objective.taken) return [];
    const forSpawn = objective.taken.t - objective.due <= PLAYED_FOR_SPAWN;
    const target = (forSpawn ? objective.due : objective.taken.t) - LEAD_SECONDS;
    const frame = nearestFrame(game.frames, target);
    if (!frame || frame.positions.size !== 10) return [];
    if (game.deaths.some((death) => Math.abs(death.t - frame.t) < FIGHT_WINDOW)) return [];
    if (game.deaths.some((death) => isDead(game, death.playerId, frame.t))) return [];
    return [{ objective, frame }];
  });
}

export function isDead(game: GameTimeline, playerId: string, t: number): boolean {
  const last = (events: readonly { t: number; playerId: string }[]) =>
    Math.max(-Infinity, ...events.filter((e) => e.playerId === playerId && e.t <= t).map((e) => e.t));
  const died = last(game.deaths);
  return died > -Infinity && last(game.respawns) <= died;
}

function nearestFrame(frames: readonly Frame[], t: number): Frame | undefined {
  const off = (frame: Frame) => Math.abs(frame.t - t);
  return frames
    .filter((frame) => off(frame) <= TOLERANCE)
    .reduce<Frame | undefined>((best, frame) => (!best || off(frame) < off(best) ? frame : best), undefined);
}
