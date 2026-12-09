import { useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';
import { Mascot, hasPose } from '../Art';
import { useTilt } from '../fx';

const AGENTS = [
  {
    id: 'mastermind' as const, n: '01', name: 'Mastermind', role: 'The strategist', color: 'amber',
    does: ['Reads your request and states the assumptions out loud', 'Sets three non-negotiable priorities', 'Breaks the job into steps and assigns each one to Workhorse with hard numbers'],
    quote: '“₹375 per guest, 21 days out, outdoors in monsoon. Here’s the plan of attack.”',
  },
  {
    id: 'workhorse' as const, n: '02', name: 'Workhorse', role: 'The builder', color: 'mint',
    does: ['Builds the minute-by-minute run-of-show', 'Splits the budget to the last rupee, with a contingency', 'Writes a dated checklist with one owner per task'],
    quote: '“Schedule done — 9 slots, zero overlaps. Moving on to the money.”',
  },
  {
    id: 'advocate' as const, n: '03', name: "Devil's Advocate", role: 'The critic', color: 'coral',
    does: ['Runs 22 hard checks on sums, clocks and calendar dates', 'Adds an AI judgment review for what code can’t see', 'Sends broken parts back to Workhorse until the plan holds'],
    quote: '“Food is ₹60 a head for 400 people. That’s not a fest, that’s a famine. Fix it.”',
  },
];

function TiltMascot({ id }: { id: 'mastermind' | 'workhorse' | 'advocate' }) {
  const ref = useTilt<HTMLDivElement>(12);
  // With an action pose available, hovering the panel swaps the idle pose for it.
  const pose = hasPose(id);
  return (
    <div className={`ap-mascot ${pose ? 'has-pose' : ''}`} ref={ref} data-hover>
      <Mascot id={id} />
      {pose && <Mascot id={id} active className="ap-pose" />}
    </div>
  );
}

export function TrioSection() {
  const root = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const mm = gsap.matchMedia();
    mm.add('(min-width: 900px) and (prefers-reduced-motion: no-preference)', () => {
      const track = root.current!.querySelector('.trio-track') as HTMLElement;
      const panels = gsap.utils.toArray<HTMLElement>('.agent-panel', root.current);
      const tween = gsap.to(track, {
        x: () => -(track.scrollWidth - window.innerWidth),
        ease: 'none',
        scrollTrigger: { trigger: root.current, pin: true, scrub: 0.8, end: () => `+=${track.scrollWidth - window.innerWidth}`, invalidateOnRefresh: true },
      });
      panels.forEach((p) => {
        gsap.from(p.querySelectorAll('.ap-anim'), { y: 80, autoAlpha: 0, stagger: 0.08, scrollTrigger: { trigger: p, containerAnimation: tween, start: 'left 70%', end: 'left 20%', scrub: true } });
        gsap.fromTo(p.querySelector('.ap-mascot'), { rotate: -8, scale: 0.8 }, { rotate: 4, scale: 1, scrollTrigger: { trigger: p, containerAnimation: tween, start: 'left right', end: 'right left', scrub: true } });
      });
    });
    mm.add('(max-width: 899px)', () => {
      gsap.utils.toArray<HTMLElement>('.agent-panel', root.current).forEach((p) =>
        gsap.from(p.querySelectorAll('.ap-anim'), { y: 50, autoAlpha: 0, stagger: 0.08, scrollTrigger: { trigger: p, start: 'top 80%' } }),
      );
    });
    return () => mm.revert();
  }, []);

  return (
    <section className="trio" id="agents" ref={root}>
      <div className="trio-track">
        <div className="trio-intro">
          <p className="eyebrow">The team</p>
          <h2 className="display">One AI drafts.<br /><em>Three AIs</em> argue.<br />You get a plan that holds.</h2>
          <p className="lede">A single model will happily hand you a budget that adds up to 112 %. So we split the job across three agents with opposite personalities — and made one of them a professional pessimist.</p>
          <div className="trio-hint">drag on → <span className="arrow-line" /></div>
        </div>
        {AGENTS.map((a) => (
          <article className={`agent-panel ap-${a.color}`} key={a.id}>
            <div className="ap-num ap-anim">{a.n}</div>
            <TiltMascot id={a.id} />
            <div className="ap-body">
              <p className="eyebrow ap-anim">{a.role}</p>
              <h3 className="ap-name ap-anim">{a.name}</h3>
              <ul className="ap-list">
                {a.does.map((d) => <li className="ap-anim" key={d}>{d}</li>)}
              </ul>
              <blockquote className="ap-quote ap-anim">{a.quote}</blockquote>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
