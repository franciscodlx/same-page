import { type Answer } from '@same-page/core';
import { type LibraryScene } from '../src/application/library';
import { type RoomRepository, type SceneSource } from '../src/application/ports';
import { RoomService, type RoomServiceDeps } from '../src/application/room-service';

import { practiceScenes } from '../src/infrastructure/practice-scenes';
import { MemoryFeed, nodeSecrets } from '../src/infrastructure/runtime';
import { SqliteRooms } from '../src/infrastructure/sqlite-rooms';

export function makeService(
  scenes: SceneSource = practiceScenes,
  rooms: RoomRepository = SqliteRooms.inMemory(),
  options: Pick<RoomServiceDeps, 'keepDays' | 'maxRooms'> = {},
) {
  const clock = { time: 1_000_000, now: () => clock.time };
  const service = new RoomService({
    rooms,
    scenes,
    clock,
    secrets: nodeSecrets,
    feed: new MemoryFeed(),
    ...options,
  });
  return { service, clock };
}

export const contest: Answer = {
  call: 'contest',
  spot: 'dragon_pit',
  teammateSpot: 'bot_river',
  confidence: 'sure',
};

/** A library scene with only what a test cares about; the rest comes from a practice scene. */
export function libraryScene(
  id: string,
  opponent: string,
  seriesId: string,
  more: { game?: number; at?: number; kind?: LibraryScene['scene']['kind'] } = {},
): LibraryScene {
  const [base] = practiceScenes.scenes();
  const { game = 1, at = 600, kind = 'dragon' } = more;
  return {
    seriesId,
    game,
    at,
    gold: 0,
    scene: {
      ...base!.scene,
      kind,
      opponent: { id: opponent, name: opponent },
      brief: { ...base!.scene.brief, id },
    },
  };
}
