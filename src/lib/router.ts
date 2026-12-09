import type Lenis from 'lenis';

/** Hash routing for GitHub Pages: '#/plan' is the planner page, anything else is home. */
export type Route = 'home' | 'plan';
export const parseRoute = (): Route => (location.hash.startsWith('#/plan') ? 'plan' : 'home');

export const lenisRef: { current: Lenis | null } = { current: null };
export const scrollToId = (id: string, immediate = false) => {
  const el = document.getElementById(id);
  if (!el) return;
  if (lenisRef.current) lenisRef.current.scrollTo(el, { offset: -20, duration: 1.6, immediate });
  else el.scrollIntoView({ behavior: immediate ? 'auto' : 'smooth' });
};
export const scrollTop = () => {
  if (lenisRef.current) lenisRef.current.scrollTo(0, { immediate: true, force: true });
  window.scrollTo(0, 0);
};

/** Page navigation with the curtain transition. Set by <App/>; safe to call from anywhere. */
export const router: { go: (to: Route, anchor?: string) => void; route: Route } = { go: () => {}, route: parseRoute() };
export const go = (to: Route, anchor?: string) => router.go(to, anchor);
