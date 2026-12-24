import { type CallOption, type Line, type Localized } from '@same-page/core';
import { type Room, type Scene } from '../domain/room';

/** How a scene was saved before iteration 6: every text was one English sentence. */
interface EnglishScene extends Omit<Scene, 'brief' | 'outcome' | 'match'> {
  readonly brief: Omit<Scene['brief'], 'title' | 'situation' | 'question' | 'options' | 'source'> & {
    readonly title: string;
    readonly situation: readonly string[];
    readonly question: string;
    readonly options: readonly (Omit<CallOption, 'label'> & { readonly label: string })[];
    readonly source: string;
  };
  readonly outcome: string;
  readonly match?: string;
}

/**
 * A room as it was saved, by this version or by an earlier one. Rooms stay open for six hours and sessions for much
 * longer, so a new version finds both kinds. Their scenes stay in English on every phone (ADR 0011).
 */
export function readRoom(json: string): Room {
  const room = JSON.parse(json) as Omit<Room, 'scenes'> & { scenes: readonly (Scene | EnglishScene)[] };
  return { ...room, scenes: room.scenes.map((scene) => (isEnglish(scene) ? upgrade(scene) : scene)) };
}

const isEnglish = (scene: Scene | EnglishScene): scene is EnglishScene =>
  typeof scene.brief.title === 'string';

const same = (text: string): Localized => ({ en: text, ko: text, es: text });

function upgrade({ brief, outcome, match, ...scene }: EnglishScene): Scene {
  const lines: Line[] = [same(outcome)];
  // The sentence with the match has the names, the event and the credit to GRID in one piece.
  if (match) lines.push(same(match));
  return {
    ...scene,
    brief: {
      ...brief,
      title: same(brief.title),
      situation: brief.situation.map(same),
      question: same(brief.question),
      options: brief.options.map((option) => ({ ...option, label: same(option.label) })),
      source: match ? 'match' : 'practice',
    },
    outcome: lines,
  };
}
