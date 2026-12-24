import { en } from '@same-page/core';
import { useKeepDays } from '../hooks';

/** What we keep and for how long, and the notice Riot Games asks fan projects to show. */
export function Footer() {
  const keepDays = useKeepDays();
  return (
    <footer>
      {keepDays !== undefined && <p>{en.keeps(keepDays)} No account, no tracking.</p>}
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
