import {
  labelSide,
  placeAt,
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
import { useText } from '../language';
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
  const text = useText();
  const markers = spreadOut(actors, READABLE_GAP);
  return (
    <div className="actors" data-faded={faded} aria-hidden="true">
      {markers.map((actor) => (
        <span
          key={actor.side + actor.role}
          className="actor"
          data-unseen={actor.lastSeenSecondsAgo !== undefined}
          style={place(actor.x, actor.y)}
        >
          <Token role={actor.role} theirs={actor.side === 'theirs'} />
          {!faded && actor.lastSeenSecondsAgo !== undefined && (
            <small data-side={labelSide(actor, markers)}>{text.ago(actor.lastSeenSecondsAgo)}</small>
          )}
        </span>
      ))}
    </div>
  );
}

/** What a coach needs to know to trust the picture. Shown wherever the map is. */
export function MapNotes({ brief, positions = false }: { brief: SceneBrief; positions?: boolean }) {
  const text = useText();
  const seesAll = positions && brief.spectator;
  if (!brief.mirrored && !seesAll) return null;
  return (
    <div className="map-notes">
      {brief.mirrored && <p>{text.mirrored}</p>}
      {seesAll && <p>{text.spectator}</p>}
    </div>
  );
}

export function SceneMap({ brief }: { brief: SceneBrief }) {
  const text = useText();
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
          <i className="key key-ours" /> {text.us}
        </span>
        <span>
          <i className="key key-theirs" /> {text.them}
        </span>
        {!brief.spectator && (
          <span>
            <i className="key key-unseen" /> {text.lastSeen}
          </span>
        )}
        <details>
          <summary>{text.positions}</summary>
          <PositionList actors={actors} />
        </details>
      </figcaption>
    </figure>
  );
}

function PositionList({ actors }: { actors: readonly Actor[] }) {
  const text = useText();
  return (
    <ul>
      {actors.map((actor) => (
        <li key={actor.side + actor.role}>
          {text.position(actor.side, actor.role, placeAt(actor.x, actor.y), actor.lastSeenSecondsAgo)}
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
  const text = useText();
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
            <span className="visually-hidden">{text.zones[id]}</span>
          </label>
        ))}
      </div>
      <p className="chosen-place" aria-hidden="true">
        {value ? text.zones[value] : text.tapCircle}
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
