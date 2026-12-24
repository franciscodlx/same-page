import { en, write, type SceneBrief } from '@same-page/core';
import { type Request } from 'express';
import { type SceneChoice } from '../application/library';
import { type CoachView, type RoomView } from '../application/views';

/**
 * A phone keeps the web app it loaded, also while the server is replaced by a new version. The app from before
 * iteration 6 expects English sentences and goes blank with anything else, so it still gets them (ADR 0011).
 */
export const FORMAT_HEADER = 'x-same-page-format';
export const FORMAT = '2';

const isOlder = (req: Request) => req.get(FORMAT_HEADER) !== FORMAT;

const SOURCES: Record<SceneBrief['source'], string> = {
  practice: 'Practice scene, fictional teams',
  match: 'Real match, data by GRID. You see which one after the reveal.',
};

const briefFor = (brief: SceneBrief) => ({
  ...brief,
  title: write(brief.title, en),
  situation: brief.situation.map((line) => write(line, en)),
  question: write(brief.question, en),
  options: brief.options.map((option) => ({ ...option, label: write(option.label, en) })),
  source: SOURCES[brief.source],
});

export function viewFor(req: Request, view: RoomView | CoachView): object {
  if (!isOlder(req)) return view;
  const { scene } = view;
  const reveal = scene?.reveal;
  return {
    ...view,
    ...('review' in view
      ? { review: view.review.map((item) => ({ ...item, brief: briefFor(item.brief) })) }
      : {}),
    scene: scene && {
      ...scene,
      brief: briefFor(scene.brief),
      reveal: reveal && {
        ...reveal,
        outcome: reveal.outcome.map((line) => write(line, en)).join(' '),
        match: reveal.match && en.match(reveal.match),
      },
    },
  };
}

export const choicesFor = (req: Request, choices: readonly SceneChoice[]): object[] =>
  isOlder(req)
    ? choices.map((choice) => ({
        ...choice,
        title: write(choice.title, en),
        gold: write({ fact: 'gold', lead: choice.gold }, en),
      }))
    : [...choices];
