import { createReadStream } from 'node:fs';
import { createZstdDecompress } from 'node:zlib';

/** The few fields of the GRID event feed we read. A partial state omits fields, so all are optional. */
export interface FeedPlayer {
  readonly id: string;
  readonly position?: { readonly x: number; readonly y: number };
  readonly inventory?: { readonly items?: readonly { readonly name?: string }[] };
}
export interface FeedTeam {
  readonly id: string;
  readonly name?: string;
  readonly side?: string;
  readonly totalMoneyEarned?: number;
  readonly players?: readonly FeedPlayer[];
}
export interface FeedNpc {
  readonly id: string;
  readonly respawnClock?: { readonly currentSeconds?: number };
}
export interface FeedGame {
  readonly id: string;
  readonly sequenceNumber?: number;
  readonly map?: {
    readonly bounds?: { readonly min: { x: number; y: number }; readonly max: { x: number; y: number } };
  };
  readonly clock?: { readonly currentSeconds?: number };
  readonly teams?: readonly FeedTeam[];
}
export interface FeedEntity {
  readonly type: string;
  readonly id: string;
  readonly stateDelta?: { readonly nonPlayerCharacters?: readonly FeedNpc[] };
}
export interface FeedEvent {
  readonly type: string;
  readonly actor: FeedEntity;
  readonly target: FeedEntity;
  readonly seriesState?: { readonly valid?: boolean; readonly games?: readonly FeedGame[] };
}
export interface FeedEnvelope {
  readonly seriesId: string;
  readonly events: readonly FeedEvent[];
}

/** Streams a compressed feed line by line: a whole series can be a gigabyte once decompressed. */
export async function* readFeed(path: string): AsyncGenerator<FeedEnvelope> {
  const file = createReadStream(path);
  const text = file.pipe(createZstdDecompress());
  file.on('error', (error) => text.destroy(error));
  text.setEncoding('utf8');
  let rest = '';
  for await (const chunk of text as AsyncIterable<string>) {
    const lines = (rest + chunk).split('\n');
    rest = lines.pop() ?? '';
    for (const line of lines) if (line.trim()) yield JSON.parse(line) as FeedEnvelope;
  }
  if (rest.trim()) yield JSON.parse(rest) as FeedEnvelope;
}
