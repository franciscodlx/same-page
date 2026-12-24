import { type Opponent } from '../../domain/room';
import { type LibraryScene } from '../library';
import { buildScene, goldLead } from './build-scene';
import { findMoments } from './moments';
import { inferRoles } from './roles';
import { type GameTimeline } from './timeline';

export interface GameContext {
  readonly teamId: string;
  /** Event and date, for the reveal. */
  readonly event: string;
  /** Today's name of a team, or undefined to keep the one in the feed. */
  readonly nameOf: (teamId: string) => string | undefined;
  readonly newId: () => string;
}

/** Every usable moment of one game, seen by one team. null: some role is doubtful and the game is left out. */
export function scenesFromGame(
  game: GameTimeline,
  { teamId, event, nameOf, newId }: GameContext,
): LibraryScene[] | null {
  const ourTeam = game.teams.find((team) => team.id === teamId);
  const theirTeam = game.teams.find((team) => team.id !== teamId);
  if (!ourTeam || !theirTeam) return null;
  const ourRoles = inferRoles(game, ourTeam);
  const theirRoles = inferRoles(game, theirTeam);
  if (!ourRoles || !theirRoles) return null;
  const ours = { team: ourTeam, roles: ourRoles };
  const theirs = { team: theirTeam, roles: theirRoles };
  // Grouped by ID: one team appears under several names over two seasons.
  const opponent: Opponent = { id: theirTeam.id, name: nameOf(theirTeam.id) ?? theirTeam.name };
  return findMoments(game).map((moment) => ({
    seriesId: game.seriesId,
    game: game.gameNumber,
    at: moment.frame.t,
    gold: goldLead(moment.frame, ourTeam.id, theirTeam.id),
    scene: buildScene({ game, moment, ours, theirs, event, opponent, id: newId() }),
  }));
}
