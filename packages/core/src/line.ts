import { type ObjectiveKind } from './scene';

export const LANGS = ['en', 'ko', 'es'] as const;
export type Lang = (typeof LANGS)[number];

/** Written by hand, once per language. Practice scenes are made of these. */
export type Localized = Readonly<Record<Lang, string>>;

export interface TeamCount {
  readonly team: string;
  readonly count: number;
}

/** Something true about a match, with its numbers. Each screen writes the sentence in its language (ADR 0011). */
export type Fact =
  | { readonly fact: 'about_to_spawn' | 'is_up'; readonly objective: ObjectiveKind }
  | { readonly fact: 'spawns_in' | 'up_for'; readonly objective: ObjectiveKind; readonly seconds: number }
  | { readonly fact: 'dragons' | 'towers'; readonly ours: number; readonly theirs: number }
  | { readonly fact: 'soul'; readonly side: 'ours' | 'theirs' }
  /** Positive when our team is ahead, in hundreds. */
  | { readonly fact: 'gold'; readonly lead: number }
  | { readonly fact: 'next_seconds'; readonly seconds: number }
  | { readonly fact: 'contest' | 'trade' | 'hold'; readonly objective: ObjectiveKind }
  | { readonly fact: 'near'; readonly seconds: number; readonly ours: TeamCount; readonly theirs: TeamCount }
  | {
      readonly fact: 'took';
      readonly team: string;
      readonly objective: ObjectiveKind;
      readonly gameClock: string;
    }
  | { readonly fact: 'losses'; readonly ours: TeamCount; readonly theirs: TeamCount }
  | { readonly fact: 'more_towers'; readonly team: string; readonly count: number };

export type Line = Fact | Localized;

/** Which match a scene was, for after the reveal. Names and dates are the same in every language. */
export interface MatchLabel {
  readonly ours: string;
  readonly theirs: string;
  readonly game: number;
  /** Event and date. */
  readonly event: string;
}
