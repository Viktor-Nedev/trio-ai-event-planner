import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { IMG, Mascot, Prop } from './Art';
import { go, scrollToId, type Route } from '../App';
import { useTilt } from './fx';

const REPO = 'https://github.com/Viktor-Nedev/trio-ai-event-planner';

/* ------------------------------------------------------------------ Preloader */
export function Preloader({ onDone }: { onDone: () => void }) {
  const [n, setN] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const o = { v: 0 };
    const tl = gsap.timeline();
    tl.to(o, { v: 100, duration: 1.6, ease: 'power2.inOut', onUpdate: () => setN(Math.round(o.v)) })
      .to('.pre-word span', { yPercent: -110, stagger: 0.05, duration: 0.5, ease: 'power3.in' }, '-=0.2')
      .to(ref.current, { clipPath: 'inset(0 0 100% 0)', duration: 0.9, ease: 'expo.inOut', onStart: onDone })
      .set(ref.current, { display: 'none' });
    return () => {
      tl.kill();
    };
  }, []);
  return (
    <div className="preloader" ref={ref}>
      <div className="pre-dots">
        <i style={{ background: 'var(--amber)' }} />
        <i style={{ background: 'var(--mint)' }} />
        <i style={{ background: 'var(--coral)' }} />
      </div>
      <div className="pre-word">
        {'Assembling the trio'.split(' ').map((w, i) => (
          <span key={i}>{w}&nbsp;</span>
        ))}
      </div>
      <div className="pre-count">{String(n).padStart(3, '0')}</div>
    </div>
  );
}

/* ------------------------------------------------------------------ Cursor */
export function Cursor() {
  const dot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (window.matchMedia('(pointer: coarse)').matches) return;
    document.documentElement.classList.add('has-cursor');
    const xd = gsap.quickTo(dot.current, 'x', { duration: 0.08 });
    const yd = gsap.quickTo(dot.current, 'y', { duration: 0.08 });
    const xr = gsap.quickTo(ring.current, 'x', { duration: 0.45, ease: 'power3' });
    const yr = gsap.quickTo(ring.current, 'y', { duration: 0.45, ease: 'power3' });
    const move = (e: PointerEvent) => {
      xd(e.clientX); yd(e.clientY); xr(e.clientX); yr(e.clientY);
      const t = e.target as HTMLElement;
      const labelled = t.closest<HTMLElement>('[data-cursor]');
      ring.current?.classList.toggle('hover', !!t.closest('a,button,input,select,textarea,label,[data-hover]'));
      ring.current?.classList.toggle('label', !!labelled);
      if (labelled && label.current) label.current.textContent = labelled.dataset.cursor ?? '';
    };
    window.addEventListener('pointermove', move);
    return () => window.removeEventListener('pointermove', move);
  }, []);
  return (
    <>
      <div className="cursor-dot" ref={dot} />
      <div className="cursor-ring" ref={ring}><span ref={label} /></div>
    </>
  );
}

/* ------------------------------------------------------------------ Magnetic button */
export function Magnetic({ children, className, onClick, type }: { children: React.ReactNode; className?: string; onClick?: () => void; type?: 'button' | 'submit' }) {
  const ref = useRef<HTMLButtonElement>(null);
  const move = (e: React.PointerEvent) => {
    const r = ref.current!.getBoundingClientRect();
    gsap.to(ref.current, { x: (e.clientX - r.left - r.width / 2) * 0.25, y: (e.clientY - r.top - r.height / 2) * 0.35, duration: 0.4, ease: 'power3' });
  };
  const leave = () => gsap.to(ref.current, { x: 0, y: 0, duration: 0.7, ease: 'elastic.out(1,0.4)' });
  return (
    <button ref={ref} type={type ?? 'button'} className={`btn ${className ?? ''}`} onPointerMove={move} onPointerLeave={leave} onClick={onClick}>
      <span className="btn-fill" />
      <span className="btn-label">{children}</span>
    </button>
  );
}

/* ------------------------------------------------------------------ Scroll progress */
export function ScrollProgress() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const set = gsap.quickSetter(ref.current, 'scaleX');
    const on = () => {
      const max = document.documentElement.scrollHeight - innerHeight;
      set(max > 0 ? Math.min(1, scrollY / max) : 0);
    };
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  return <div className="scroll-progress" ref={ref} aria-hidden />;
}

/* ------------------------------------------------------------------ Nav */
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

/* ------------------------------------------------------------------ Hero */
const bulbs = (x1: number, x2: number, y: number, sag: number, n: number) =>
  Array.from({ length: n }, (_, i) => {
    const t = (i + 0.5) / n;
    return { x: x1 + (x2 - x1) * t, y: y + 4 * sag * t * (1 - t), d: (i % 5) * 0.4 };
  });

const LINES: Record<'mastermind' | 'workhorse' | 'advocate', string[]> = {
  workhorse: ["I'll build it!", 'Schedule? Done.', 'Budget adds up. To the rupee.', 'Give me the next step!', 'Hard hat on. Let’s go.'],
  mastermind: ["I'll plan it.", 'Assumptions first.', 'Three priorities. No more.', 'Step S1 goes to Workhorse.', '₹375 a head? Doable.'],
  advocate: ['…and I’ll break it.', 'That budget is 112 %.', 'Two talks at 11:00? No.', 'Rain plan. Where is it?', 'Found one. Sending it back.'],
};

export function Hero({ ready }: { ready: boolean }) {
  const root = useRef<HTMLElement>(null);
  const turn = useRef({ workhorse: 0, mastermind: 0, advocate: 0 });
  const poke = (el: HTMLElement, id: keyof typeof LINES) => {
    const i = (turn.current[id] = (turn.current[id] + 1) % LINES[id].length);
    const bubble = el.querySelector('.bubble');
    if (bubble) bubble.textContent = LINES[id][i];
    el.classList.remove('talking');
    void el.offsetWidth;
    el.classList.add('talking');
    gsap.fromTo(el.querySelector('img, svg'), { scaleY: 0.86, scaleX: 1.1, transformOrigin: '50% 100%' }, { scaleY: 1, scaleX: 1, duration: 0.7, ease: 'elastic.out(1.2,0.35)' });
    clearTimeout((el as HTMLElement & { _t?: number })._t);
    (el as HTMLElement & { _t?: number })._t = window.setTimeout(() => el.classList.remove('talking'), 2400);
  };

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      gsap.set('.hero-title .w > span', { yPercent: 115 });
      gsap.set(['.hero-sub', '.hero-ctas', '.hero-badge'], { autoAlpha: 0, y: 24 });
      gsap.set('.hero-mascot', { yPercent: 70, autoAlpha: 0 });

      const st = { trigger: root.current, start: 'top top', end: 'bottom top', scrub: true };
      gsap.to('.layer-sky', { yPercent: 18, ease: 'none', scrollTrigger: st });
      gsap.to('.layer-sun', { yPercent: 60, scale: 1.3, ease: 'none', scrollTrigger: st });
      gsap.to('.layer-far', { yPercent: 10, ease: 'none', scrollTrigger: st });
      gsap.to('.layer-mid', { yPercent: 6, ease: 'none', scrollTrigger: st });
      gsap.to('.hero-copy', { yPercent: 40, autoAlpha: 0, ease: 'none', scrollTrigger: { ...st, end: '70% top' } });
      gsap.to('.hero-mascots', { yPercent: -12, ease: 'none', scrollTrigger: st });
    }, root);
    return () => ctx.revert();
  }, []);

  useEffect(() => {
    if (!ready) return;
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ delay: 0.15 });
      tl.to('.hero-title .w > span', { yPercent: 0, duration: 1.1, stagger: 0.08, ease: 'expo.out' })
        .to('.hero-badge', { autoAlpha: 1, y: 0, duration: 0.6 }, '-=0.8')
        .to('.hero-sub', { autoAlpha: 1, y: 0, duration: 0.8 }, '-=0.6')
        .to('.hero-ctas', { autoAlpha: 1, y: 0, duration: 0.8 }, '-=0.6')
        .to('.hero-mascot', { yPercent: 0, autoAlpha: 1, duration: 1.2, stagger: 0.12, ease: 'back.out(1.6)' }, '-=1')
        // The trio introduce themselves once, in planning order.
        .add(() => say('.hm-mastermind'), '+=0.2')
        .add(() => say('.hm-workhorse'), '+=0.9')
        .add(() => say('.hm-advocate'), '+=0.9');
      const say = (sel: string) => {
        const el = root.current?.querySelector(sel);
        el?.classList.add('talking');
        setTimeout(() => el?.classList.remove('talking'), 2600);
      };
    }, root);

    // Mouse parallax for depth.
    const move = (e: PointerEvent) => {
      const x = e.clientX / window.innerWidth - 0.5;
      const y = e.clientY / window.innerHeight - 0.5;
      gsap.to('.layer-far', { x: x * -14, duration: 1.2, ease: 'power3' });
      gsap.to('.layer-mid', { x: x * -28, duration: 1.2, ease: 'power3' });
      gsap.to('.layer-near', { x: x * -44, duration: 1.2, ease: 'power3' });
      gsap.to('.hero-mascots', { x: x * -40, y: y * -8, duration: 1.2, ease: 'power3' });
      gsap.to('.hero-mascot', { rotate: (i) => (x - [-0.42, 0.3, 0.42][i]) * 10, transformOrigin: '50% 100%', duration: 1.2, ease: 'power3' });
      gsap.to('.float-prop', { x: (i) => x * (30 + i * 18), y: (i) => y * (20 + i * 10), duration: 1.4, ease: 'power3' });
    };
    window.addEventListener('pointermove', move);
    return () => {
      window.removeEventListener('pointermove', move);
      ctx.revert();
    };
  }, [ready]);

  const words: [string, string][] = [['Plan', 'amber'], ['it.', 'amber'], ['Build', 'mint'], ['it.', 'mint'], ['Break', 'coral'], ['it.', 'coral']];

  return (
    <section className="hero" id="top" ref={root}>
      <div className="layer layer-sky" style={IMG['hero-sky'] ? { backgroundImage: `url(${IMG['hero-sky']})` } : undefined}>
        {!IMG['hero-sky'] && <Stars />}
      </div>
      <div className="layer layer-sun" />
      {!IMG['hero-sky'] && (
        <div className="clouds" aria-hidden>
          <i className="cloud c1" /><i className="cloud c2" /><i className="cloud c3" />
        </div>
      )}
      {IMG['hero-venue'] && <div className="beams" aria-hidden><i /><i /><i /></div>}
      <div className="float-prop fp1"><Prop id="prop-balloon" /></div>
      <div className="float-prop fp2"><Prop id="prop-ticket" /></div>
      <div className="float-prop fp3"><Prop id="prop-coins" /></div>

      <div className="hero-copy">
        <div className="hero-badge"><span className="pulse" /> 3 AI agents · 1 checked plan</div>
        <h1 className="hero-title" aria-label="Plan it. Build it. Break it.">
          {words.map(([w, c], i) => (
            <span key={i} style={{ display: 'contents' }}>
              <span className={`w w-${c} ${i % 2 === 1 ? 'w-it' : ''}`}>
                <span>{w}</span>
              </span>
              {i === 3 && <span className="br" />}
            </span>
          ))}
        </h1>
        <p className="hero-sub">
          Tell us the event, date, budget and guest count. <b className="t-amber">Mastermind</b> plans it, <b className="t-mint">Workhorse</b> builds it, and <b className="t-coral">Devil's Advocate</b> tries to break it — so you get a schedule, budget split and checklist that have already survived an argument.
        </p>
        <div className="hero-ctas">
          <Magnetic className="btn--primary" onClick={() => go('plan')}>Assemble the trio →</Magnetic>
          <button className="btn-ghost" onClick={() => scrollToId('agents')}>Meet the agents</button>
        </div>
      </div>

      {!IMG['hero-venue'] && (
        <svg className="layer layer-far" viewBox="0 0 1600 600" preserveAspectRatio="xMidYMax slice" aria-hidden>
          <path d="M0 400 C200 340 380 372 600 330 C820 288 1000 352 1200 318 C1400 284 1500 330 1600 312 V600 H0Z" fill="var(--hill-far)" />
        </svg>
      )}
      {IMG['hero-venue'] ? (
        <img className="layer layer-mid venue-img" src={IMG['hero-venue']} alt="" />
      ) : (
        <svg className="layer layer-mid" viewBox="0 0 1600 600" preserveAspectRatio="xMidYMax slice" aria-hidden>
          <path d="M0 470 C300 418 500 444 800 412 C1100 380 1300 432 1600 402 V600 H0Z" fill="var(--hill-mid)" />
          {/* big top */}
          <g transform="translate(330 300)">
            <path d="M0 140 L90 20 L180 140 Z" fill="#ff6a4d" />
            <path d="M90 20 L60 140 H90 Z M90 20 L120 140 H150 Z" fill="#fff1dc" opacity=".9" />
            <rect x="0" y="136" width="180" height="16" fill="#c43a28" />
            <path d="M90 20 V-6" stroke="#fff1dc" strokeWidth="4" />
            <path d="M90 -6 l22 7 -22 7 Z" fill="#ffb43a" />
          </g>
          {/* stage arch */}
          <g transform="translate(980 300)">
            <path d="M0 120 C0 20 220 20 220 120" fill="none" stroke="#2a1440" strokeWidth="26" />
            <rect x="-10" y="112" width="240" height="30" rx="4" fill="#2a1440" />
            {Array.from({ length: 13 }, (_, i) => {
              const a = Math.PI - (i / 12) * Math.PI;
              return <circle key={i} className="bulb" style={{ animationDelay: `${i * 0.15}s` }} cx={110 + Math.cos(a) * 110} cy={120 - Math.sin(a) * 92} r="6" fill="#ffd27a" />;
            })}
          </g>
          {/* stalls */}
          <g transform="translate(1320 352)">
            <rect x="0" y="20" width="70" height="44" fill="#3a1840" />
            <path d="M-6 22 q9 12 18 0 q9 12 18 0 q9 12 18 0 q9 12 18 0 V8 H-6Z" fill="#3fe0a5" />
            <rect x="90" y="30" width="60" height="38" fill="#3a1840" />
            <path d="M84 32 q9 12 18 0 q9 12 18 0 q9 12 18 0 V18 H84Z" fill="#ffb43a" />
          </g>
          <g transform="translate(140 380)">
            <circle cx="0" cy="0" r="38" fill="#2f1638" /><rect x="-4" y="30" width="8" height="40" fill="#2f1638" />
            <circle cx="60" cy="14" r="28" fill="#2f1638" /><rect x="56" y="36" width="8" height="34" fill="#2f1638" />
          </g>
        </svg>
      )}
      {IMG['hero-venue'] ? (
        <svg className="layer layer-near near-lite" viewBox="0 0 1600 200" preserveAspectRatio="none" aria-hidden>
          <path d="M0 120 C300 70 600 110 900 84 C1200 58 1400 96 1600 76 V200 H0Z" fill="var(--night)" />
        </svg>
      ) : (
        <svg className="layer layer-near" viewBox="0 0 1600 600" preserveAspectRatio="xMidYMax slice" aria-hidden>
        <path d="M0 540 C300 492 600 520 900 498 C1200 476 1400 510 1600 488 V600 H0Z" fill="var(--hill-near)" />
        <path d="M120 470 V520 M800 440 V500 M1480 450 V500" stroke="#1a0c24" strokeWidth="6" />
        <path d="M120 470 Q460 560 800 440 Q1140 540 1480 450" fill="none" stroke="#1a0c24" strokeWidth="2" />
        {[...bulbs(120, 800, 470, 30, 16), ...bulbs(800, 1480, 445, 34, 16)].map((b, i) => (
          <circle key={i} className="bulb" style={{ animationDelay: `${b.d}s` }} cx={b.x} cy={b.y + (b.x < 800 ? (b.x - 120) / 680 * -30 : (b.x - 800) / 680 * 5)} r="5" fill={['#ffd27a', '#ff8f6b', '#7cf0c3'][i % 3]} />
        ))}
      </svg>

      )}
      <div className="hero-mascots">
        {(['workhorse', 'mastermind', 'advocate'] as const).map((id) => (
          <div key={id} className={`hero-mascot hm-${id}`} data-hover data-cursor="poke" onClick={(e) => poke(e.currentTarget, id)}>
            <span className={`bubble b-${id === 'workhorse' ? 'mint' : id === 'mastermind' ? 'amber' : 'coral'}`}>{LINES[id][0]}</span>
            <Mascot id={id} />
          </div>
        ))}
      </div>
      <div className="hero-scroll">scroll<span /></div>
    </section>
  );
}

function Stars() {
  const stars = useRef(Array.from({ length: 70 }, () => ({ x: Math.random() * 100, y: Math.random() * 45, s: Math.random() * 2 + 1, d: Math.random() * 4 })));
  return (
    <div className="stars">
      {stars.current.map((s, i) => (
        <i key={i} style={{ left: `${s.x}%`, top: `${s.y}%`, width: s.s, height: s.s, animationDelay: `${s.d}s` }} />
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ Marquee */
export function Marquee() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current!;
    const skew = gsap.quickTo(el.parentElement!, '--mq-skew', { duration: 0.5, ease: 'power3' });
    let last = scrollY;
    let raf = 0;
    const tick = () => {
      const v = scrollY - last;
      last = scrollY;
      skew(gsap.utils.clamp(-14, 14, v * 0.5));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  const items = ['College fests', 'Workshops', 'Birthdays', 'Weddings', 'Conferences', 'Meetups'];
  const icons = ['type-fest', 'type-workshop', 'type-birthday', 'type-wedding', 'type-conference', 'type-meetup'];
  const row = [...items, ...items];
  return (
    <div className="marquee" aria-hidden>
      <div className="marquee-track" ref={ref}>
        {[0, 1].map((k) => (
          <div className="marquee-row" key={k}>
            {row.map((t, i) => (
              <span key={i}>{t}<i>{IMG[icons[i % 6]] ? <img src={IMG[icons[i % 6]]} alt="" /> : '✦'}</i></span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ Meet the trio */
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
  return <div className="ap-mascot" ref={ref} data-hover><Mascot id={id} /></div>;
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

/* ------------------------------------------------------------------ Loop */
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

/* ------------------------------------------------------------------ Showtime (CTA into the planner page) */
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

/* ------------------------------------------------------------------ Footer */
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
