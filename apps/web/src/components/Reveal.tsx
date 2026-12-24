import {
  shortHeadline,
  ROLE_NAMES,
  ZONES,
  type Alignment,
  type AlignmentStatus,
  type SceneBrief,
} from '@same-page/core';
import { type SceneView } from '../api';
import { AnswerMap, MapNotes } from './RiftMap';
import { ScreenTitle, Token } from './ui';

export const STATUS_LABEL: Record<AlignmentStatus, string> = {
  split: 'Split',
  close: 'Almost',
  together: 'Same page',
  incomplete: 'Not enough answers',
};

export function StatusBadge({ status }: { status: AlignmentStatus }) {
  return <span className={`status status-${status}`}>{STATUS_LABEL[status]}</span>;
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
    <span className={`sign status-${status}`} role="img" aria-label={STATUS_LABEL[status]}>
      {STATUS_SIGN[status]}
    </span>
  );
}

export function Reveal({ scene }: { scene: SceneView }) {
  const { reveal, brief, participants } = scene;
  if (!reveal) return null;
  const { alignment, answers, outcome, match } = reveal;
  return (
    <div className="reveal">
      <div>
        <MapNotes brief={brief} />
        <AnswerMap answers={answers} reads={alignment.reads} />
      </div>
      <div className="reveal-text">
        <StatusBadge status={alignment.status} />
        <ScreenTitle>{shortHeadline(alignment, brief.options)}</ScreenTitle>
        {alignment.confidentConflict && (
          <p className="callout">Players who were sure picked different calls. Start here.</p>
        )}
        <Calls alignment={alignment} brief={brief} />
        <p>
          {participants
            .filter((role) => !answers[role])
            .map((role) => `${ROLE_NAMES[role]} did not answer.`)
            .join(' ')}
        </p>
        <Reads alignment={alignment} />
        <section>
          <h2>What the team in this match did</h2>
          <p>{outcome}</p>
          {match && <p className="note">{match}</p>}
          <p className="note">It is what happened, not the right answer.</p>
        </section>
      </div>
    </div>
  );
}

function Calls({ alignment, brief }: { alignment: Alignment; brief: SceneBrief }) {
  return (
    <ul className="calls">
      {alignment.calls.map((group) => (
        <li key={group.call}>
          <span className="call-tokens" aria-hidden="true">
            {group.roles.map((role) => (
              <Token key={role} role={role} />
            ))}
          </span>
          <span>
            <strong>{brief.options.find((option) => option.id === group.call)?.label}</strong>
            <span className="note">{group.roles.map((role) => ROLE_NAMES[role]).join(', ')}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

function Reads({ alignment }: { alignment: Alignment }) {
  const misses = alignment.reads.filter((read) => read.proximity === 'far');
  if (alignment.reads.length === 0) return null;
  return (
    <section>
      <h2>Where they expected each other</h2>
      {misses.length === 0 ? (
        <p>Everyone placed their teammate right.</p>
      ) : (
        <ul className="misses-list">
          {misses.map((read) => (
            <li key={read.reader}>
              {ROLE_NAMES[read.reader]} expected {ROLE_NAMES[read.teammate]} at{' '}
              <strong>{ZONES[read.expected].name}</strong>, but {ROLE_NAMES[read.teammate]} chose{' '}
              <strong>{ZONES[read.actual].name}</strong>.
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
