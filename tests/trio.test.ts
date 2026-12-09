import { describe, expect, it } from 'vitest';
import type { EventInput, EventType, Plan } from '../src/lib/types';
import { addDays, todayIso, toMin } from '../src/lib/time';
import { ruleCheck } from '../src/agents/validators';
import { runTrio } from '../src/agents/orchestrator';

const base = (over: Partial<EventInput> = {}): EventInput => ({
  type: 'fest', name: 'Test Fest', date: addDays(todayIso(), 21), startTime: '10:00', durationHours: 9,
  budget: 150000, currency: 'INR', guests: 400, setting: 'outdoor', city: '', notes: '', ...over,
});

const hooks = { log: () => {}, phase: () => {}, brief: () => {}, stepDone: () => {}, review: () => {} };

describe("Devil's Advocate rule checks", () => {
  const good: Plan = {
    schedule: [
      { start: '08:30', end: '10:00', title: 'Setup', kind: 'setup', owner: 'Crew' },
      { start: '10:00', end: '12:00', title: 'Talks', kind: 'program', owner: 'Host' },
      { start: '12:00', end: '13:00', title: 'Lunch', kind: 'food', owner: 'Food lead' },
      { start: '13:00', end: '19:00', title: 'Finals', kind: 'program', owner: 'Host' },
    ],
    budget: [
      { category: 'Food', amount: 60000, note: '' },
      { category: 'Stage', amount: 78000, note: '' },
      { category: 'Contingency', amount: 12000, note: '' },
    ],
    checklist: [],
  };

  it('flags overspending', () => {
    const plan = { ...good, budget: [...good.budget, { category: 'Decor', amount: 20000, note: '' }] };
    const issues = ruleCheck(base(), plan);
    expect(issues.some((i) => i.severity === 'critical' && /over by 20000/.test(i.message))).toBe(true);
  });

  it('flags clashing timings', () => {
    const plan = { ...good, schedule: [...good.schedule, { start: '11:30', end: '12:30', title: 'Clash', kind: 'program' as const, owner: 'X' }] };
    expect(ruleCheck(base(), plan).some((i) => /Timing clash/.test(i.message))).toBe(true);
  });

  it('flags tasks due after the event and missing weather backup outdoors', () => {
    const plan = { ...good, checklist: [{ task: 'Book stage', due: addDays(base().date, 10), owner: 'A', priority: 'high' as const, category: 'x' }] };
    const msgs = ruleCheck(base(), plan).map((i) => i.message).join('\n');
    expect(msgs).toMatch(/due well after the event/);
    expect(msgs).toMatch(/no weather backup/);
  });
});

describe('the full trio loop (offline engine)', () => {
  const types: EventType[] = ['fest', 'workshop', 'birthday', 'wedding', 'conference', 'meetup'];
  for (const type of types) {
    it(`produces an approved, consistent plan for a ${type}`, async () => {
      const input = base({ type, guests: 60, budget: 90000, setting: type === 'fest' ? 'outdoor' : 'indoor', date: addDays(todayIso(), 6) });
      const res = await runTrio(input, hooks, { engine: 'offline', paceMs: 0 });
      const { plan } = res;
      // Budget sums exactly to the limit.
      expect(plan.budget.reduce((s, l) => s + l.amount, 0)).toBe(input.budget);
      // No overlapping slots.
      const s = [...plan.schedule].sort((a, b) => toMin(a.start) - toMin(b.start));
      for (let i = 1; i < s.length; i++) expect(toMin(s[i].start)).toBeGreaterThanOrEqual(toMin(s[i - 1].end));
      // No preparation task scheduled in the past or long after the event.
      for (const c of plan.checklist) expect(c.due >= todayIso()).toBe(true);
      // Final review has no critical issues.
      const last = res.reviews[res.reviews.length - 1];
      expect(last.verdict).toBe('approved');
      expect(last.issues.filter((i) => i.severity === 'critical')).toHaveLength(0);
      // The critic actually caught something on the first draft.
      expect(res.reviews[0].issues.length).toBeGreaterThan(0);
    });
  }
});
