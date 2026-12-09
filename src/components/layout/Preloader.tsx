import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';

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
