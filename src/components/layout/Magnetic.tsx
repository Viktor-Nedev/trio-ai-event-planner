import { useRef } from 'react';
import gsap from 'gsap';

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
