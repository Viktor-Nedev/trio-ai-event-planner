import { useEffect, useRef } from 'react';
import gsap from 'gsap';

const fine = () => window.matchMedia('(pointer: fine) and (prefers-reduced-motion: no-preference)').matches;

/** 3D tilt toward the pointer, with a moving glare via --gx/--gy custom properties. */
export function useTilt<T extends HTMLElement>(max = 10) {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !fine()) return;
    gsap.set(el, { transformPerspective: 900 });
    const rx = gsap.quickTo(el, 'rotationX', { duration: 0.6, ease: 'power3' });
    const ry = gsap.quickTo(el, 'rotationY', { duration: 0.6, ease: 'power3' });
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      ry(x * max * 2);
      rx(-y * max * 2);
      el.style.setProperty('--gx', `${(x + 0.5) * 100}%`);
      el.style.setProperty('--gy', `${(y + 0.5) * 100}%`);
    };
    const leave = () => { rx(0); ry(0); };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', leave);
    return () => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', leave); };
  }, [max]);
  return ref;
}

const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*+=/';

/** Decode-style text reveal on the last text node of an element. */
export function scramble(el: HTMLElement, duration = 0.9) {
  const node = [...el.childNodes].reverse().find((n) => n.nodeType === Node.TEXT_NODE && n.textContent?.trim());
  if (!node || el.dataset.scrambled) return;
  el.dataset.scrambled = '1';
  const final = node.textContent ?? '';
  const o = { p: 0 };
  gsap.to(o, {
    p: 1, duration, ease: 'power1.inOut',
    onUpdate: () => {
      const n = Math.floor(final.length * o.p);
      node.textContent = final.slice(0, n) + final.slice(n).replace(/[^\s·×]/g, () => GLYPHS[(Math.random() * GLYPHS.length) | 0]);
    },
    onComplete: () => { node.textContent = final; },
  });
}
