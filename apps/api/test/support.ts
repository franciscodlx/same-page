import { type Answer } from '@same-page/core';
import { type SceneSource } from '../src/application/ports';
import { RoomService } from '../src/application/room-service';
import { MemoryFeed, MemoryRooms, nodeSecrets } from '../src/infrastructure/memory';
import { practiceScenes } from '../src/infrastructure/practice-scenes';

export function makeService(scenes: SceneSource = practiceScenes) {
  const clock = { time: 1_000_000, now: () => clock.time };
  const service = new RoomService({
    rooms: new MemoryRooms(),
    scenes,
    clock,
    secrets: nodeSecrets,
    feed: new MemoryFeed(),
  });
  return { service, clock };
}

export const contest: Answer = {
  call: 'contest',
  spot: 'dragon_pit',
  teammateSpot: 'bot_river',
  confidence: 'sure',
};
