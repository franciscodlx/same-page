import { useEffect, useState } from 'react';
import { api } from '../api';

/** What we keep and for how long, and the notice Riot Games asks fan projects to show. */
export function Footer() {
  const [keepDays, setKeepDays] = useState<number | null | undefined>(undefined);
  useEffect(() => {
    api.about().then(
      (about) => {
        setKeepDays(about.keepDays);
      },
      () => undefined,
    );
  }, []);
  return (
    <footer>
      {keepDays !== undefined && (
        <p>
          This server keeps nicknames and answers{' '}
          {keepDays === null
            ? 'until the coach deletes the session.'
            : `for ${keepDays} days, or until the coach deletes the session.`}{' '}
          No account, no tracking.
        </p>
      )}
      <p>
        Same Page isn’t endorsed by Riot Games and doesn’t reflect the views or opinions of Riot Games or
        anyone officially involved in producing or managing Riot Games properties.
      </p>
      <p>
        <a href="https://github.com/franciscodlx/same-page">Source code</a>
      </p>
    </footer>
  );
}
