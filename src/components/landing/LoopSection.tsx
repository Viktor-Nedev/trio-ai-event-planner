import { useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';
import { Mascot, Prop } from '../Art';

export function LoopSection() {
  const root = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      const path = root.current!.querySelector('.loop-path') as SVGPathElement;
      const len = path.getTotalLength();
      gsap.set(path, { strokeDasharray: len, strokeDashoffset: len });
      gsap.to(path, { strokeDashoffset: 0, ease: 'none', scrollTrigger: { trigger: '.loop-stage', start: 'top 75%', end: 'bottom 55%', scrub: true } });
      gsap.from('.loop-node', { scale: 0, autoAlpha: 0, stagger: 0.15, ease: 'back.out(2)', scrollTrigger: { trigger: '.loop-stage', start: 'top 70%' } });
      gsap.from('.stat', { y: 60, autoAlpha: 0, stagger: 0.1, scrollTrigger: { trigger: '.stats', start: 'top 85%' } });
      gsap.utils.toArray<HTMLElement>('.stat b').forEach((b) => {
        const to = Number(b.dataset.to);
        const o = { v: 0 };
        gsap.to(o, { v: to, duration: 1.6, ease: 'power2.out', scrollTrigger: { trigger: b, start: 'top 90%' }, onUpdate: () => (b.textContent = String(Math.round(o.v))) });
      });
      gsap.from('.loop .display .line > span', { yPercent: 110, stagger: 0.1, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: '.loop .display', start: 'top 80%' } });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section className="loop" id="loop" ref={root}>
      <p className="eyebrow">How it works</p>
      <h2 className="display">
        <span className="line"><span>Plan. Build. Break.</span></span>
        <span className="line"><span><em>Repeat</em> until it holds.</span></span>
      </h2>
      <div className="loop-stage">
        <svg viewBox="0 0 1000 360" className="loop-svg" aria-hidden>
          <path className="loop-path" d="M120 180 C220 40 360 40 440 180 S660 320 760 180 S900 60 900 180 C900 300 600 340 560 250 C520 160 640 80 760 180" fill="none" stroke="url(#lg)" strokeWidth="5" strokeLinecap="round" />
          <defs>
            <linearGradient id="lg" x1="0" x2="1">
              <stop offset="0" stopColor="#ffb43a" /><stop offset=".5" stopColor="#3fe0a5" /><stop offset="1" stopColor="#ff6a4d" />
            </linearGradient>
          </defs>
        </svg>
        <div className="loop-node ln1"><i className="ln-face"><Mascot id="mastermind" /></i><b>1</b><span>Brief</span><small>Mastermind states assumptions & assigns 3 steps</small></div>
        <div className="loop-node ln2"><i className="ln-face"><Mascot id="workhorse" /></i><b>2</b><span>Build</span><small>Workhorse delivers schedule, budget, checklist</small></div>
        <div className="loop-node ln3"><i className="ln-face"><Mascot id="advocate" /></i><b>3</b><span>Break</span><small>Devil's Advocate: 22 code checks + AI review</small></div>
        <div className="loop-node ln4"><i className="ln-face"><Prop id="prop-calendar" /></i><b>↺</b><span>Send back</span><small>Only the broken parts return — up to 3 rounds</small></div>
      </div>
      <div className="stats">
        <div className="stat"><b data-to="3">0</b><span>agents with opposite jobs</span></div>
        <div className="stat"><b data-to="22">0</b><span>deterministic checks</span></div>
        <div className="stat"><b data-to="6">0</b><span>event playbooks built in</span></div>
        <div className="stat"><b data-to="0">0</b><span>overlaps or overspends shipped</span></div>
      </div>
    </section>
  );
}
