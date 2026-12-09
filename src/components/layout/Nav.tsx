import { useEffect, useState } from 'react';
import { go, type Route } from '../../lib/router';
import { REPO } from '../../lib/site';

export function Nav({ route }: { route: Route }) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 40);
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  const home = route === 'home';
  return (
    <header className={`nav ${scrolled ? 'nav--solid' : ''}`}>
      <a href="#top" className="logo" onClick={(e) => { e.preventDefault(); go('home'); }}>
        <span className="logo-dots"><i /><i /><i /></span>trio<em>.</em>
      </a>
      <nav className="nav-links">
        <a href="#agents" onClick={(e) => { e.preventDefault(); go('home', 'agents'); }}>The agents</a>
        <a href="#loop" onClick={(e) => { e.preventDefault(); go('home', 'loop'); }}>How it works</a>
        <a href={REPO} target="_blank" rel="noreferrer">GitHub</a>
      </nav>
      {home ? (
        <button className="nav-cta" onClick={() => go('plan')}>Plan an event <span>→</span></button>
      ) : (
        <button className="nav-cta nav-cta--back" onClick={() => go('home')}><span>←</span> Back to the show</button>
      )}
    </header>
  );
}
