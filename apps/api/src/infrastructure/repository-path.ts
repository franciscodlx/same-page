import { existsSync, lstatSync, realpathSync } from 'node:fs';
import { dirname, isAbsolute, join, relative, resolve } from 'node:path';

const REPOSITORY = resolve(import.meta.dirname, '../../../..');

/** A relative path in `.env` is relative to the repository, whatever folder the command runs from. */
export const fromRepository = (path: string) => resolve(REPOSITORY, path);

/** Follows links before comparing, and works for a path that does not exist yet. */
export function isInsideRepository(path: string): boolean {
  let existing = path;
  while (!existsSync(existing)) {
    // A link to a file that is not there yet: writing to it could create that file in here.
    if (lstatSync(existing, { throwIfNoEntry: false })) return true;
    existing = dirname(existing);
  }
  const real = join(realpathSync.native(existing), relative(existing, path));
  const way = relative(realpathSync.native(REPOSITORY), real);
  return !way.startsWith('..') && !isAbsolute(way);
}
