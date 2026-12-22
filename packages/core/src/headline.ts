import { type Alignment } from './alignment';
import { type CallOption } from './scene';

const COUNT = ['No', 'One', 'Two', 'Three', 'Four', 'Five'];

/** The same result in a few words, for the big screen: the calls themselves are listed below it. */
export function shortHeadline(alignment: Alignment, options: readonly CallOption[]): string {
  const { status, calls } = alignment;
  if (status === 'incomplete' || calls.length < 2) return headline(alignment, options);
  const sizes = calls.map((group) => group.roles.length).join(' to ');
  return `${COUNT[calls.length] ?? calls.length} different calls, ${sizes}`;
}

/** One sentence a coach reads in a second. Built from counts, never generated. */
export function headline(alignment: Alignment, options: readonly CallOption[]): string {
  const { status, calls, answered, participants, missedReads, reads } = alignment;
  const label = (id: string) => `“${options.find((option) => option.id === id)?.label ?? id}”`;
  const [first] = calls;
  if (status === 'incomplete' || !first) return `Only ${answered} of ${participants} answered`;
  if (calls.length > 1)
    return calls.map((group) => `${group.roles.length} for ${label(group.call)}`).join(', ');
  const who = answered === participants ? `All ${participants}` : `The ${answered} who answered`;
  const agreed = `${who} said ${label(first.call)}`;
  return missedReads >= 3 ? `${agreed}, but ${missedReads} of ${reads.length} misplaced a teammate` : agreed;
}
