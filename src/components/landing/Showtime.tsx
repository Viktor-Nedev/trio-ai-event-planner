import { useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';
import { IMG, Prop } from '../Art';
import { useTilt } from '../fx';
import { go } from '../../lib/router';
import { Magnetic } from '../layout/Magnetic';

export function Showtime() {
  const root = useRef<HTMLElement>(null);
  const ticket = useTilt<HTMLButtonElement>(14);
  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo('.st-ticket-wrap', { rotateY: -50, rotateZ: -18, yPercent: 30 }, { rotateY: 18, rotateZ: 4, yPercent: -10, ease: 'none', scrollTrigger: { trigger: root.current, start: 'top bottom', end: 'bottom top', scrub: true } });
      gsap.from('.st-copy .line > span', { yPercent: 110, stagger: 0.1, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: '.st-copy', start: 'top 80%' } });
      gsap.from('.st-copy .st-fade', { y: 40, autoAlpha: 0, stagger: 0.12, duration: 0.8, scrollTrigger: { trigger: '.st-copy', start: 'top 70%' } });
      gsap.utils.toArray<HTMLElement>('.st-prop').forEach((el, i) => {
        gsap.fromTo(el, { yPercent: 60 + i * 30 }, { yPercent: -60 - i * 40, rotate: i % 2 ? 25 : -25, ease: 'none', scrollTrigger: { trigger: root.current, start: 'top bottom', end: 'bottom top', scrub: true } });
      });
    }, root);
    return () => ctx.revert();
  }, []);
  return (
    <section className="showtime" ref={root}>
      <div className="st-prop sp1"><Prop id="prop-gift" /></div>
      <div className="st-prop sp2"><Prop id="prop-calendar" /></div>
      <div className="st-prop sp3"><Prop id="prop-coins" /></div>
      <div className="st-prop sp4"><Prop id="prop-balloon" /></div>
      {IMG['prop-megaphone'] && <div className="st-prop sp5"><Prop id="prop-megaphone" /></div>}
      <div className="st-copy">
        <p className="eyebrow st-fade">Showtime</p>
        <h2 className="display">
          <span className="line"><span>Your event.</span></span>
          <span className="line"><span><em>Their</em> argument.</span></span>
          <span className="line"><span>Your plan.</span></span>
        </h2>
        <p className="lede st-fade">Grab the golden ticket — the trio is waiting backstage with a pen, a hard hat and a magnifying glass.</p>
        <div className="st-fade"><Magnetic className="btn--primary" onClick={() => go('plan')}>Go backstage →</Magnetic></div>
      </div>
      <div className="st-ticket-wrap">
        <button className="st-ticket" ref={ticket} onClick={() => go('plan')} aria-label="Open the planner" data-hover>
          <Prop id="prop-ticket" />
          <span className="st-ticket-label"><small>Admit one</small>BACKSTAGE<small>trio · event planner</small></span>
          <span className="glare" style={IMG['prop-ticket'] ? { WebkitMaskImage: `url(${IMG['prop-ticket']})`, maskImage: `url(${IMG['prop-ticket']})` } : undefined} />
        </button>
      </div>
    </section>
  );
}
