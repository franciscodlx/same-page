import { type Scene } from '../../domain/room';
import { buildScene } from './build-scene';
import { findMoments } from './moments';
import { inferRoles } from './roles';
import { type GameTimeline, type ObjectiveKind } from './timeline';

export interface IndexedScene {
  readonly seriesId: string;
  readonly kind: ObjectiveKind;
  readonly scene: Scene;
}

/** Every usable moment of one game, seen by one team. null: some role is doubtful and the game is left out. */
export function scenesFromGame(game: GameTimeline, teamId: string, event: string): IndexedScene[] | null {
  const ourTeam = game.teams.find((team) => team.id === teamId);
  const theirTeam = game.teams.find((team) => team.id !== teamId);
  if (!ourTeam || !theirTeam) return null;
  const ourRoles = inferRoles(game, ourTeam);
  const theirRoles = inferRoles(game, theirTeam);
  if (!ourRoles || !theirRoles) return null;
  const ours = { team: ourTeam, roles: ourRoles };
  const theirs = { team: theirTeam, roles: theirRoles };
  return findMoments(game).map((moment) => ({
    seriesId: game.seriesId,
    kind: moment.objective.kind,
    scene: buildScene({ game, moment, ours, theirs, event }),
  }));
}
