import '@fontsource-variable/archivo/wdth.css';
import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Footer } from './components/Footer';
import { Coach } from './pages/Coach';
import { Home } from './pages/Home';
import { Play } from './pages/Play';
import { Sessions } from './pages/Sessions';
import { Setup } from './pages/Setup';
import './style.css';

const TITLES: Record<string, string> = { setup: 'Prepare a session', sessions: 'Past sessions' };

function App() {
  const [path, setPath] = useState(location.pathname);
  useEffect(() => {
    const onPop = () => {
      setPath(location.pathname);
    };
    addEventListener('popstate', onPop);
    return () => {
      removeEventListener('popstate', onPop);
    };
  }, []);
  const go = (next: string, replace = false) => {
    if (replace) history.replaceState(null, '', next);
    else history.pushState(null, '', next);
    setPath(next);
  };

  const [, page, rawCode = ''] = path.split('/');
  const code = rawCode.toUpperCase();
  useEffect(() => {
    const title = code ? `Room ${code}` : page && TITLES[page];
    document.title = title ? `${title} | Same Page` : 'Same Page';
  }, [page, code]);

  return (
    <>
      <header className="top">
        <a href="/">Same Page</a>
      </header>
      {page === 'coach' && code ? <Coach key={code} code={code} go={go} /> : null}
      {page === 'play' && code ? <Play key={code} code={code} /> : null}
      {page === 'setup' && <Setup go={go} />}
      {page === 'sessions' && <Sessions />}
      {!code && !TITLES[page ?? ''] ? <Home go={go} /> : null}
      {!code && <Footer />}
    </>
  );
}

const root = document.getElementById('root');
if (root)
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
