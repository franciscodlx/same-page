import '@fontsource-variable/archivo/wdth.css';
import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Coach } from './pages/Coach';
import { Home } from './pages/Home';
import { Play } from './pages/Play';
import './style.css';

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
  const go = (next: string) => {
    history.pushState(null, '', next);
    setPath(next);
  };

  const [, page, rawCode = ''] = path.split('/');
  const code = rawCode.toUpperCase();
  useEffect(() => {
    document.title = code ? `Room ${code} | Same Page` : 'Same Page';
  }, [code]);

  return (
    <>
      <header className="top">
        <a href="/">Same Page</a>
      </header>
      {page === 'coach' && code ? <Coach key={code} code={code} /> : null}
      {page === 'play' && code ? <Play key={code} code={code} /> : null}
      {!code ? <Home go={go} /> : null}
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
