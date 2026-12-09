import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { Cursor, Footer, Hero, LoopSection, Marquee, Nav, Preloader, ScrollProgress, Showtime, TrioSection } from './components/Landing';
import PlanPage from './components/Planner';
import Curtain, { type CurtainHandle } from './components/Curtain';

gsap.registerPlugin(ScrollTrigger);

export type Route = 'home' | 'plan';
const parseRoute = (): Route => (location.hash.startsWith('#/plan') ? 'plan' : 'home');

export const lenisRef: { current: Lenis | null } = { current: null };
export const scrollToId = (id: string, immediate = false) => {
  const el = document.getElementById(id);
  if (!el) return;
  if (lenisRef.current) lenisRef.current.scrollTo(el, { offset: -20, duration: 1.6, immediate });
  else el.scrollIntoView({ behavior: immediate ? 'auto' : 'smooth' });
};
const scrollTop = () => {
  if (lenisRef.current) lenisRef.current.scrollTo(0, { immediate: true, force: true });
  window.scrollTo(0, 0);
};

/** Page navigation with the curtain transition. Set by <App/>; safe to call from anywhere. */
export const router: { go: (to: Route, anchor?: string) => void; route: Route } = { go: () => {}, route: parseRoute() };
export const go = (to: Route, anchor?: string) => router.go(to, anchor);

export default function App() {
  const [loaded, setLoaded] = useState(false);
  const [route, setRoute] = useState<Route>(parseRoute);
  const [revealed, setRevealed] = useState(false);
  const curtain = useRef<CurtainHandle>(null);
  const busy = useRef(false);

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return;
    const lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
    lenisRef.current = lenis;
    lenis.on('scroll', ScrollTrigger.update);
    const tick = (t: number) => lenis.raf(t * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('is-loading', !loaded);
    if (loaded) {
      setRevealed(true);
      setTimeout(() => ScrollTrigger.refresh(), 100);
    }
  }, [loaded]);

  const navigate = useCallback((to: Route, anchor?: string, push = true) => {
    if (busy.current) return;
    if (to === router.route) {
      if (anchor) scrollToId(anchor);
      else scrollTop();
      return;
    }
    busy.current = true;
    curtain.current!.play(to, {
      covered: () => {
        router.route = to;
        if (push) history.pushState(null, '', to === 'plan' ? '#/plan' : location.pathname + location.search);
        setRevealed(false);
        setRoute(to);
        scrollTop();
      },
      settle: () => {
        ScrollTrigger.refresh();
        if (anchor) scrollToId(anchor, true);
      },
      opening: () => setRevealed(true),
      done: () => {
        busy.current = false;
      },
    });
  }, []);

  useEffect(() => {
    router.go = (to, anchor) => navigate(to, anchor);
    const onPop = () => navigate(parseRoute(), undefined, false);
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [navigate]);

  useEffect(() => {
    document.title = route === 'plan' ? 'Plan an event — TRIO' : 'TRIO — the AI event planner with three agents';
  }, [route]);

  return (
    <>
      <Preloader onDone={() => setLoaded(true)} />
      <Curtain ref={curtain} />
      <Cursor />
      <ScrollProgress />
      <div className="grain" aria-hidden />
      <Nav route={route} />
      {route === 'home' ? (
        <main key="home">
          <Hero ready={revealed} />
          <Marquee />
          <TrioSection />
          <LoopSection />
          <Showtime />
        </main>
      ) : (
        <main key="plan">
          <PlanPage ready={revealed} />
        </main>
      )}
      <Footer route={route} />
    </>
  );
}
