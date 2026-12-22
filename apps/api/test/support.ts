import { type Answer } from '@same-page/core';
import { RoomService } from '../src/application/room-service';
import { MemoryFeed, MemoryRooms, nodeSecrets } from '../src/infrastructure/memory';
import { practiceScenes } from '../src/infrastructure/practice-scenes';

export function makeService() {
  const clock = { time: 1_000_000, now: () => clock.time };
  const service = new RoomService({
    rooms: new MemoryRooms(),
    scenes: practiceScenes,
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
