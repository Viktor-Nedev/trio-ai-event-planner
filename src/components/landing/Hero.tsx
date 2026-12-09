import { useEffect, useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';
import { IMG, Mascot, Prop } from '../Art';
import { go, scrollToId } from '../../lib/router';
import { Magnetic } from '../layout/Magnetic';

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

      // The header stays still once it has appeared: no scroll or mouse parallax.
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

    return () => ctx.revert();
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
        <img className="venue-flow" src={IMG['hero-venue']} alt="" />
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
          <div
            key={id}
            className={`hero-mascot hm-${id}`}
            data-hover
            data-cursor="poke"
            role="button"
            tabIndex={0}
            aria-label={`Poke ${id === 'advocate' ? "Devil's Advocate" : id === 'mastermind' ? 'Mastermind' : 'Workhorse'}`}
            onClick={(e) => poke(e.currentTarget, id)}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); poke(e.currentTarget, id); } }}
          >
            <span className={`bubble b-${id === 'workhorse' ? 'mint' : id === 'mastermind' ? 'amber' : 'coral'}`}>{LINES[id][0]}</span>
            <Mascot id={id} />
          </div>
        ))}
      </div>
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
