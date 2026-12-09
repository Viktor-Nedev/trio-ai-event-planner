import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { IMG } from '../Art';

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
