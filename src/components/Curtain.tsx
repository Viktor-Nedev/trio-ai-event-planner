import { forwardRef, useImperativeHandle, useRef, useState } from 'react';
import gsap from 'gsap';
import { IMG, Mascot } from './Art';
import type { Route } from '../lib/router';

export interface CurtainHandle {
  play: (to: Route, cb: { covered: () => void; settle: () => void; opening: () => void; done: () => void }) => void;
}

const LINES: Record<Route, [string, string]> = {
  plan: ['Backstage', 'the trio is getting ready…'],
  home: ['Front of house', 'back to the show…'],
};

/** Theatre-curtain page transition: closes, swaps the page underneath, opens. */
const Curtain = forwardRef<CurtainHandle>(function Curtain(_, ref) {
  const root = useRef<HTMLDivElement>(null);
  const [to, setTo] = useState<Route>('plan');

  useImperativeHandle(ref, () => ({
    play(dest, cb) {
      setTo(dest);
      const el = root.current!;
      const q = gsap.utils.selector(el);
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduce) {
        cb.covered();
        requestAnimationFrame(() => { cb.settle(); cb.opening(); cb.done(); });
        return;
      }
      gsap.timeline({ defaults: { ease: 'expo.inOut' } })
        .set(el, { autoAlpha: 1 })
        .set(q('.cur-center > *'), { autoAlpha: 0, y: 30 })
        .fromTo(q('.cur-valance'), { yPercent: -100 }, { yPercent: 0, duration: 0.55, ease: 'power3.out' }, 0)
        .fromTo(q('.cur-l'), { xPercent: -102, skewX: 6 }, { xPercent: 0, skewX: 0, duration: 0.85 }, 0)
        .fromTo(q('.cur-r'), { xPercent: 102, skewX: -6 }, { xPercent: 0, skewX: 0, duration: 0.85 }, 0)
        .to(q('.cur-center > *'), { autoAlpha: 1, y: 0, stagger: 0.07, duration: 0.5, ease: 'back.out(1.6)' }, 0.6)
        .add(cb.covered, 0.85)
        .add(cb.settle, 1.35)
        .to(q('.cur-center > *'), { autoAlpha: 0, y: -24, stagger: 0.04, duration: 0.3, ease: 'power2.in' }, 1.45)
        .add(cb.opening, 1.6)
        .to(q('.cur-l'), { xPercent: -102, skewX: -5, duration: 1 }, 1.6)
        .to(q('.cur-r'), { xPercent: 102, skewX: 5, duration: 1 }, 1.6)
        .to(q('.cur-valance'), { yPercent: -100, duration: 0.6, ease: 'power3.in' }, 2.1)
        .set(el, { autoAlpha: 0 })
        .add(cb.done);
    },
  }));

  return (
    <div className="curtain" ref={root} aria-hidden>
      <div className="cur-half cur-l" />
      <div className="cur-half cur-r" />
      <div className="cur-valance" />
      <div className="cur-center">
        <div className="cur-trio">
          {IMG['trio'] ? <img src={IMG['trio']} alt="" /> : (<><Mascot id="workhorse" /><Mascot id="mastermind" /><Mascot id="advocate" /></>)}
        </div>
        <p className="cur-title">{LINES[to][0]}</p>
        <p className="cur-sub">{LINES[to][1]}</p>
      </div>
    </div>
  );
});

export default Curtain;
