import '@fontsource-variable/archivo/wdth.css';
import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Footer } from './components/Footer';
import { LanguageOf, useText } from './language';
import { Coach } from './pages/Coach';
import { Home } from './pages/Home';
import { EnterCode, Play } from './pages/Play';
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
  const phone = page === 'play';

  return (
    <LanguageOf phone={phone}>
      {(picker) => (
        <>
          <PageTitle page={page} code={code} />
          <header className="top">
            <a href={phone ? '/play' : '/'}>Same Page</a>
            {picker}
          </header>
          {page === 'coach' && code ? <Coach key={code} code={code} go={go} /> : null}
          {phone && (code ? <Play key={code} code={code} /> : <EnterCode go={go} />)}
          {page === 'setup' && <Setup go={go} />}
          {page === 'sessions' && <Sessions />}
          {!code && !phone && !TITLES[page ?? ''] ? <Home go={go} /> : null}
          {!code && !phone && <Footer />}
        </>
      )}
    </LanguageOf>
  );
}

function PageTitle({ page = '', code }: { page: string | undefined; code: string }) {
  const text = useText();
  const title = code ? text.room(code) : page === 'play' ? text.enterCode : TITLES[page];
  useEffect(() => {
    document.title = title ? `${title} | Same Page` : 'Same Page';
  }, [title]);
  return null;
}

const root = document.getElementById('root');
if (root)
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
