/** How much there is to learn from. Always counts, never a percentage (ADR 0003). */
export interface Evidence {
  readonly scenes: number;
  readonly games: number;
  readonly series: number;
}

/** Below this many series, a set of scenes says little about how a team plays. */
export const FEW_SERIES = 3;
export const FEW_MATCHES = 'Few matches: treat this as practice, not as a pattern.';
export const FICTIONAL = 'Fictional teams, sample data';

/** The only place that writes a sample size, so invented matches can never pass for real ones. */
export function evidenceText({ scenes, games, series }: Evidence, fictional: boolean): string {
  const count = `${plural(scenes, 'scene')} from ${plural(games, 'game')} in ${series} series`;
  return fictional ? `${count}. ${FICTIONAL}` : count;
}

export const hasFewMatches = ({ scenes, series }: Evidence): boolean => scenes > 0 && series < FEW_SERIES;

const plural = (count: number, noun: string) => `${count} ${noun}${count === 1 ? '' : 's'}`;
