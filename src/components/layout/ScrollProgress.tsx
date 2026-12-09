import { useEffect, useRef } from 'react';
import gsap from 'gsap';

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
