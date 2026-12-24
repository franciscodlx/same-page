import {
  FEW_SCENES_TEXT,
  OBJECTIVE_NAMES,
  objectiveTrends,
  trendText,
  type ObjectiveTrend,
  type PlayedSession,
  type TrendRow,
} from '@same-page/core';
import { StatusBadge, StatusSign } from './Reveal';

const date = new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'short' });

/** The same objective, session after session. It shows counts and leaves the verdict to the coach (ADR 0009). */
export function Trend({ sessions }: { sessions: readonly PlayedSession[] }) {
  const trends = objectiveTrends(sessions);
  return (
    <section className="trend">
      <h2>Is the team closer than before?</h2>
      {trends.length === 0 ? (
        <p>Play the same objective in two sessions and they appear here side by side.</p>
      ) : (
        <>
          <p>One sign for each scene, in the order it was played.</p>
          <ul className="legend" role="list">
            {(['split', 'close', 'together', 'incomplete'] as const).map((status) => (
              <li key={status}>
                <span aria-hidden="true">
                  <StatusSign status={status} />
                </span>
                <StatusBadge status={status} />
              </li>
            ))}
          </ul>
          {trends.map((trend) => (
            <TrendTable key={trend.kind} trend={trend} />
          ))}
        </>
      )}
    </section>
  );
}

function TrendTable({ trend }: { trend: ObjectiveTrend }) {
  return (
    <section>
      <h3>{OBJECTIVE_NAMES[trend.kind]}</h3>
      <p>{trendText(trend)}</p>
      {trend.fewScenes && <p className="note">{FEW_SCENES_TEXT}</p>}
      <table>
        <caption className="visually-hidden">{OBJECTIVE_NAMES[trend.kind]}, oldest session first</caption>
        <thead>
          <tr>
            <th scope="col">Session</th>
            <th scope="col">Scenes</th>
            <th scope="col">Same page</th>
          </tr>
        </thead>
        <tbody>
          {trend.rows.map((row) => (
            <tr key={row.code}>
              <th scope="row">
                <a href={`/coach/${row.code}`}>
                  {date.format(row.createdAt)}, {row.opponent ?? 'any opponent'}
                </a>
                <Caveats row={row} />
              </th>
              <td>
                <span className="signs">
                  {row.statuses.map((status, i) => (
                    <StatusSign key={i} status={status} />
                  ))}
                </span>
              </td>
              <td>
                {row.together} of {row.measured}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

function Caveats({ row }: { row: TrendRow }) {
  return (
    <>
      {row.practice && <span className="note">With practice teammates: this is not your team’s result.</span>}
      {row.repeated > 0 && (
        <span className="note">
          {row.repeated} of {row.statuses.length} played before, so the players knew how it ended.
        </span>
      )}
    </>
  );
}
