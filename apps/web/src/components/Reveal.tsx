import { shortHeadline, write, type Alignment, type AlignmentStatus, type SceneBrief } from '@same-page/core';
import { type SceneView } from '../api';
import { useText } from '../language';
import { AnswerMap, MapNotes } from './RiftMap';
import { ScreenTitle, Token } from './ui';

export function StatusBadge({ status }: { status: AlignmentStatus }) {
  return <span className={`status status-${status}`}>{useText().statuses[status]}</span>;
}

/** Signs that mean the same as the words, so a row of scenes reads at a glance and without colour. */
const STATUS_SIGN: Record<AlignmentStatus, string> = {
  split: '≠',
  close: '≈',
  together: '=',
  incomplete: '?',
};

export function StatusSign({ status }: { status: AlignmentStatus }) {
  return (
    <span className={`sign status-${status}`} role="img" aria-label={useText().statuses[status]}>
      {STATUS_SIGN[status]}
    </span>
  );
}

export function Reveal({ scene }: { scene: SceneView }) {
  const text = useText();
  const { reveal, brief, participants } = scene;
  if (!reveal) return null;
  const { alignment, answers, outcome, match } = reveal;
  const missing = participants.filter((role) => !answers[role]);
  return (
    <div className="reveal">
      <div>
        <MapNotes brief={brief} />
        <AnswerMap answers={answers} reads={alignment.reads} />
      </div>
      <div className="reveal-text">
        <StatusBadge status={alignment.status} />
        <ScreenTitle>{shortHeadline(alignment, brief.options, text)}</ScreenTitle>
        {alignment.confidentConflict && <p className="callout">{text.sureConflict}</p>}
        <Calls alignment={alignment} brief={brief} />
        {missing.length > 0 && <p>{text.didNotAnswer(missing)}</p>}
        <Reads alignment={alignment} />
        <section>
          <h2>{text.whatHappened}</h2>
          <p>{outcome.map((line) => write(line, text)).join(' ')}</p>
          {match && <p className="note">{text.match(match)}</p>}
          <p className="note">{text.notTheAnswer}</p>
        </section>
      </div>
    </div>
  );
}

function Calls({ alignment, brief }: { alignment: Alignment; brief: SceneBrief }) {
  const text = useText();
  const label = (call: string) => brief.options.find((option) => option.id === call)?.label;
  return (
    <ul className="calls">
      {alignment.calls.map((group) => {
        const line = label(group.call);
        return (
          <li key={group.call}>
            <span className="call-tokens" aria-hidden="true">
              {group.roles.map((role) => (
                <Token key={role} role={role} />
              ))}
            </span>
            <span>
              <strong>{line && write(line, text)}</strong>
              <span className="note">{group.roles.map((role) => text.roles[role]).join(', ')}</span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}

function Reads({ alignment }: { alignment: Alignment }) {
  const text = useText();
  const misses = alignment.reads.filter((read) => read.proximity === 'far');
  if (alignment.reads.length === 0) return null;
  return (
    <section>
      <h2>{text.expectations}</h2>
      {misses.length === 0 ? (
        <p>{text.allRight(alignment.reads.length, alignment.participants)}</p>
      ) : (
        <ul className="misses-list">
          {misses.map((read) => (
            <li key={read.reader}>{text.misread(read.reader, read.teammate, read.expected, read.actual)}</li>
          ))}
        </ul>
      )}
    </section>
  );
}
