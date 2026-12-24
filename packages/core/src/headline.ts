import { type Alignment } from './alignment';
import { type CallOption } from './scene';
import { write, type Text } from './text';

/** The same result in a few words, for the big screen: the calls themselves are listed below it. */
export function shortHeadline(alignment: Alignment, options: readonly CallOption[], text: Text): string {
  const { status, calls } = alignment;
  if (status === 'incomplete' || calls.length < 2) return headline(alignment, options, text);
  return text.differentCalls(
    calls.length,
    calls.map((group) => group.roles.length),
  );
}

/** One sentence a coach reads in a second. Built from counts, never generated. */
export function headline(alignment: Alignment, options: readonly CallOption[], text: Text): string {
  const { status, calls, answered, participants, missedReads, reads } = alignment;
  const label = (id: string) => {
    const option = options.find((o) => o.id === id);
    return option ? write(option.label, text) : id;
  };
  const [first] = calls;
  if (status === 'incomplete' || !first) return text.onlyAnswered(answered, participants);
  if (calls.length > 1)
    return calls.map((group) => text.votes(group.roles.length, label(group.call))).join(', ');
  const agreed =
    answered === participants
      ? text.allSaid(participants, label(first.call))
      : text.answeredSaid(answered, label(first.call));
  return missedReads >= 3 ? text.butMisplaced(agreed, missedReads, reads.length) : agreed;
}
