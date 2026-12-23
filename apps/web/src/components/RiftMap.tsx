import {
  placeAt,
  ROLE_NAMES,
  ROLES,
  spreadOut,
  ZONE_IDS,
  ZONES,
  type Actor,
  type Answers,
  type Read,
  type SceneBrief,
  type ZoneId,
} from '@same-page/core';
import { Token } from './ui';

/** Our own schematic of a three-lane map. No game artwork is used. */
function Terrain() {
  return (
    <svg viewBox="0 0 100 100" className="terrain" aria-hidden="true">
      <rect width="100" height="100" className="land" />
      <path d="M17 17 L83 83" className="river" />
      <path
        d="M11 82 L11 18 Q11 11 18 11 L82 11 M18 89 L82 89 Q89 89 89 82 L89 18 M17 83 L83 17"
        className="lane"
      />
      <circle cx="38" cy="34" r="7" className="pit" />
      <circle cx="62" cy="66" r="7" className="pit" />
      <path d="M0 100 V78 A22 22 0 0 1 22 100 Z" className="base-ours" />
      <path d="M100 0 V22 A22 22 0 0 1 78 0 Z" className="base-theirs" />
    </svg>
  );
}

/** Percent of the map between two markers, so the letter on each stays readable on a phone. */
const READABLE_GAP = 7;
const place = (x: number, y: number) => ({ left: `${x}%`, top: `${y}%` });

function Actors({ actors, faded = false }: { actors: readonly Actor[]; faded?: boolean }) {
  return (
    <div className="actors" data-faded={faded} aria-hidden="true">
      {spreadOut(actors, READABLE_GAP).map((actor) => (
        <span
          key={actor.side + actor.role}
          className="actor"
          data-unseen={actor.lastSeenSecondsAgo !== undefined}
          style={place(actor.x, actor.y)}
        >
          <Token role={actor.role} theirs={actor.side === 'theirs'} />
          {!faded && actor.lastSeenSecondsAgo !== undefined && <small>{actor.lastSeenSecondsAgo}s ago</small>}
        </span>
      ))}
    </div>
  );
}

/** What a coach needs to know to trust the picture. Shown wherever the map is. */
export function MapNotes({ brief, positions = false }: { brief: SceneBrief; positions?: boolean }) {
  const seesAll = positions && brief.spectator;
  if (!brief.mirrored && !seesAll) return null;
  return (
    <div className="map-notes">
      {brief.mirrored && <p>Your team played red side. Map mirrored so your base is bottom left.</p>}
      {seesAll && <p>Spectator view: players in the match did not see all of this.</p>}
    </div>
  );
}

export function SceneMap({ brief }: { brief: SceneBrief }) {
  const { actors } = brief;
  return (
    <figure className="map-figure">
      <MapNotes brief={brief} positions />
      <div className="map">
        <Terrain />
        <Actors actors={actors} />
      </div>
      <figcaption>
        <span>
          <i className="key key-ours" /> Us
        </span>
        <span>
          <i className="key key-theirs" /> Them
        </span>
        {!brief.spectator && (
          <span>
            <i className="key key-unseen" /> Last seen
          </span>
        )}
        <details>
          <summary>Positions as text</summary>
          <PositionList actors={actors} />
        </details>
      </figcaption>
    </figure>
  );
}

function PositionList({ actors }: { actors: readonly Actor[] }) {
  return (
    <ul>
      {actors.map((actor) => (
        <li key={actor.side + actor.role}>
          {actor.side === 'ours' ? 'Our' : 'Their'} {ROLE_NAMES[actor.role].toLowerCase()}:{' '}
          {ZONES[placeAt(actor.x, actor.y)].name}
          {actor.lastSeenSecondsAgo !== undefined && `, last seen ${actor.lastSeenSecondsAgo} seconds ago`}
        </li>
      ))}
    </ul>
  );
}

interface PlacePickerProps {
  readonly legend: string;
  readonly brief: SceneBrief;
  readonly value: ZoneId | null;
  readonly onChange: (zone: ZoneId) => void;
}

/** Native radio buttons laid over the map: touch, arrow keys and screen readers all work. */
export function PlacePicker({ legend, brief, value, onChange }: PlacePickerProps) {
  return (
    <fieldset className="place-picker">
      <legend className="visually-hidden">{legend}</legend>
      <MapNotes brief={brief} positions />
      <div className="map">
        <Terrain />
        <Actors actors={brief.actors} faded />
        {ZONE_IDS.map((id) => (
          <label key={id} className="place" style={place(ZONES[id].x, ZONES[id].y)}>
            <input
              type="radio"
              name="place"
              value={id}
              checked={value === id}
              onChange={() => {
                onChange(id);
              }}
            />
            <span className="visually-hidden">{ZONES[id].name}</span>
          </label>
        ))}
      </div>
      <p className="chosen-place" aria-hidden="true">
        {value ? ZONES[value].name : 'Tap a circle on the map'}
      </p>
    </fieldset>
  );
}

/** Where each player said they would go, plus a ghost where a teammate wrongly expected them. */
export function AnswerMap({ answers, reads }: { answers: Answers; reads: readonly Read[] }) {
  const misses = reads.filter((read) => read.proximity === 'far');
  const placed = ROLES.flatMap((role) => {
    const answer = answers[role];
    return answer ? [{ role, spot: answer.spot }] : [];
  });
  const spotStyle = (role: (typeof ROLES)[number], spot: ZoneId) => {
    const together = placed.filter((p) => p.spot === spot);
    const index = together.findIndex((p) => p.role === role);
    const angle = (index / together.length) * 2 * Math.PI - Math.PI / 2;
    const radius = together.length > 1 ? 5.2 : 0;
    return place(ZONES[spot].x + Math.cos(angle) * radius, ZONES[spot].y + Math.sin(angle) * radius);
  };
  return (
    <div className="map answer-map" aria-hidden="true">
      <Terrain />
      <svg viewBox="0 0 100 100" className="misses">
        {misses.map((read) => (
          <g key={read.reader}>
            <line
              x1={ZONES[read.expected].x}
              y1={ZONES[read.expected].y}
              x2={ZONES[read.actual].x}
              y2={ZONES[read.actual].y}
            />
            <circle cx={ZONES[read.expected].x} cy={ZONES[read.expected].y} r="3.4" />
          </g>
        ))}
      </svg>
      {placed.map(({ role, spot }) => (
        <span key={role} className="actor landed" style={spotStyle(role, spot)}>
          <Token role={role} />
        </span>
      ))}
    </div>
  );
}
