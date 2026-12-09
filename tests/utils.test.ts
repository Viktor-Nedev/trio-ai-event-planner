import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { EventInput } from '../src/lib/types';
import { addDays, daysBetween, money, round15, toHHMM, toMin, todayIso } from '../src/lib/time';
import { toICS, toMarkdown } from '../src/lib/export';
import { runTrio } from '../src/agents/orchestrator';

const input = (over: Partial<EventInput> = {}): EventInput => ({
  type: 'workshop', name: 'Intro, to AI', date: addDays(todayIso(), 30), startTime: '10:00', durationHours: 5,
  budget: 25000, currency: 'INR', guests: 40, setting: 'indoor', city: 'Pune', notes: '', ...over,
});
const hooks = { log: () => {}, phase: () => {}, brief: () => {}, stepDone: () => {}, review: () => {} };

describe('time helpers', () => {
  it('converts between HH:MM and minutes, wrapping past midnight', () => {
    expect(toMin('08:30')).toBe(510);
    expect(toHHMM(510)).toBe('08:30');
    expect(toHHMM(1440 + 75)).toBe('01:15');
    expect(toHHMM(-30)).toBe('23:30');
  });

  it('rounds to the nearest quarter hour', () => {
    expect(round15(37)).toBe(30);
    expect(round15(38)).toBe(45);
  });

  it('adds days across month and year boundaries', () => {
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
    expect(daysBetween('2026-12-09', '2026-12-30')).toBe(21);
  });

  it('formats money and survives an unknown currency code', () => {
    expect(money(150000, 'INR')).toContain('1,50,000');
    expect(money(1200, 'NOT-A-CODE')).toContain('1');
  });
});

describe('exports', async () => {
  const result = await runTrio(input(), hooks, { engine: 'offline' });

  it('writes a Markdown plan with every section and the exact budget total', () => {
    const md = toMarkdown(result);
    for (const heading of ['## Schedule', '## Budget', '## Checklist', "## Risks the Devil's Advocate caught"]) expect(md).toContain(heading);
    expect(md).toContain('**25000**');
    expect(md.match(/^- \[ \] /gm)?.length).toBe(result.plan.checklist.length);
  });

  it('writes a valid calendar with one event per slot and per task, escaping commas', () => {
    const ics = toICS(result);
    expect(ics.startsWith('BEGIN:VCALENDAR')).toBe(true);
    expect(ics.trimEnd().endsWith('END:VCALENDAR')).toBe(true);
    expect(ics.match(/BEGIN:VEVENT/g)?.length).toBe(result.plan.schedule.length + result.plan.checklist.length);
    const tricky = toICS({ ...result, plan: { ...result.plan, schedule: [{ ...result.plan.schedule[0], title: 'Lunch, coffee; cake' }] } });
    expect(tricky).toContain(String.raw`SUMMARY:Lunch\, coffee\; cake`);
  });
});

describe('Gemini client', () => {
  const store = new Map<string, string>();
  beforeEach(() => {
    store.clear();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
    });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  it("lets a visitor's own key win over the built-in key, and forgets it again", async () => {
    const g = await import('../src/agents/gemini');
    g.setKey('  my-own-key  ');
    expect(g.hasOwnKey()).toBe(true);
    expect(g.getKey()).toBe('my-own-key');
    g.setKey('');
    expect(g.hasOwnKey()).toBe(false);
    expect(g.getKey()).toBe(g.hasBuildKey() ? import.meta.env.VITE_GEMINI_API_KEY : '');
  });

  it('falls back to the next model when one is unavailable', async () => {
    const g = await import('../src/agents/gemini');
    g.setKey('test-key');
    const calls: string[] = [];
    vi.stubGlobal('fetch', vi.fn(async (url: string) => {
      calls.push(url);
      if (calls.length === 1) return new Response('not found', { status: 404 });
      return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: '```json\n{"ok":true}\n```' }] } }] }), { status: 200 });
    }));
    const res = await g.callJSON<{ ok: boolean }>({ system: 's', user: 'u', schema: {} });
    expect(res.data.ok).toBe(true);
    expect(calls[0]).toContain(g.DEFAULT_MODEL);
    expect(res.model).toBe(g.FALLBACK_MODELS[0]);
  });

  it('stops immediately when the key is rejected', async () => {
    const g = await import('../src/agents/gemini');
    g.setKey('bad-key');
    const fetchMock = vi.fn(async () => new Response('denied', { status: 403 }));
    vi.stubGlobal('fetch', fetchMock);
    await expect(g.callJSON({ system: 's', user: 'u', schema: {} })).rejects.toThrow(/rejected the key/);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
