import { useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { IMG, Mascot } from '../Art';
import { go, type Route } from '../../lib/router';
import { REPO } from '../../lib/site';
import { Magnetic } from './Magnetic';

export function Footer({ route }: { route: Route }) {
  const ref = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from('.footer-word span', { yPercent: 100, stagger: 0.06, ease: 'expo.out', duration: 1.2, scrollTrigger: { trigger: ref.current, start: 'top 75%' } });
      gsap.from('.footer-trio > *', { y: 120, stagger: 0.1, ease: 'back.out(1.4)', duration: 1, scrollTrigger: { trigger: ref.current, start: 'top 70%' } });
    }, ref);
    ScrollTrigger.refresh();
    return () => ctx.revert();
  }, [route]);
  return (
    <footer className="footer" ref={ref}>
      <div className="footer-top">
        {route === 'home' ? (
          <>
            <p className="footer-cta">Got an event coming up?</p>
            <Magnetic className="btn--primary" onClick={() => go('plan')}>Let the trio argue about it →</Magnetic>
          </>
        ) : (
          <>
            <p className="footer-cta">Curious how they argue?</p>
            <Magnetic className="btn--primary" onClick={() => go('home', 'agents')}>Meet the agents →</Magnetic>
          </>
        )}
      </div>
      <div className="footer-trio">
        {IMG['trio'] ? <img src={IMG['trio']} alt="" className="footer-trio-img" /> : (
          <>
            <Mascot id="workhorse" /><Mascot id="mastermind" /><Mascot id="advocate" />
          </>
        )}
      </div>
      <div className="footer-word" aria-hidden>{'trio.'.split('').map((c, i) => <span key={i}>{c}</span>)}</div>
      <div className="footer-meta">
        <span>Built in one day for PromptWars × Syntax Squad · 2026</span>
        <span>Powered by Gemini · runs entirely in your browser</span>
        <a href={REPO} target="_blank" rel="noreferrer">Source on GitHub ↗</a>
      </div>
    </footer>
  );
}
