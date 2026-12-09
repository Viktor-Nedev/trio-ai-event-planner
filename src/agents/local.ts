import type { BudgetLine, Brief, ChecklistItem, EventInput, Issue, Plan, ScheduleItem } from '../lib/types';
import { addDays, daysBetween, round15, toHHMM, toMin, todayIso } from '../lib/time';
import { INR_PER, KB } from './knowledge';

/**
 * Offline engine: the same three roles, driven by an event-planning knowledge base
 * instead of an LLM. Used when no Gemini key is present, and as a per-step fallback.
 */

export function localBrief(input: EventInput): Brief {
  const kb = KB[input.type];
  const perGuest = Math.round(input.budget / Math.max(1, input.guests));
  const lead = daysBetween(todayIso(), input.date);
  return {
    summary: `${kb.label} "${input.name || 'Untitled'}" for ${input.guests} guests on ${input.date}, ${input.startTime} for ~${input.durationHours} h, ${input.setting}, budget ${input.budget} ${input.currency} (≈ ${perGuest} ${input.currency}/guest).`,
    assumptions: [
      `${input.setting === 'outdoor' ? 'Outdoor venue — weather is a live risk.' : 'Indoor venue with power and basic seating.'}`,
      `${lead} day(s) of lead time${lead < 14 ? ' — a compressed timeline' : ''}.`,
      `Expect ~10 % no-shows; cater for ${Math.ceil(input.guests * 0.95)} people.`,
      ...(perGuest * (INR_PER[input.currency] ?? 1) < kb.minFoodPerGuestINR * 2
        ? [`Budget is tight for a ${kb.label.toLowerCase()} — food first, DIY decor, no paid entertainment.`]
        : []),
    ],
    priorities: ['Guest experience first', 'Never exceed the budget', 'Every task has one owner and a deadline'],
    steps: [
      { id: 's1', area: 'schedule', assignee: 'workhorse', title: 'Draft the run-of-show', instructions: `Build a minute-level schedule starting ${input.startTime}, ~${input.durationHours} h, including crew setup and teardown.` },
      { id: 's2', area: 'budget', assignee: 'workhorse', title: 'Split the budget', instructions: `Allocate exactly ${input.budget} ${input.currency} across categories with a contingency reserve.` },
      { id: 's3', area: 'checklist', assignee: 'workhorse', title: 'Write the checklist', instructions: `Dated tasks from today (${todayIso()}) to the day after the event, one owner each.` },
    ],
  };
}

export function localSchedule(input: EventInput): ScheduleItem[] {
  const kb = KB[input.type];
  const start = toMin(input.startTime);
  const span = input.durationHours * 60;
  const totalW = kb.blocks.reduce((s, b) => s + b.weight, 0);
  const out: ScheduleItem[] = [
    { start: toHHMM(start - 90), end: toHHMM(start), title: 'Crew call: setup, decor, AV & food check', kind: 'setup', owner: 'All leads' },
  ];
  let t = start;
  kb.blocks.forEach((b, i) => {
    const isLast = i === kb.blocks.length - 1;
    const len = isLast ? start + span - t : Math.max(15, round15((b.weight / totalW) * span));
    out.push({ start: toHHMM(t), end: toHHMM(t + len), title: b.title, kind: b.kind === 'food' ? 'food' : b.kind === 'break' ? 'break' : 'program', owner: b.owner });
    t += len;
  });
  return out;
}

export function localBudget(input: EventInput): BudgetLine[] {
  const kb = KB[input.type];
  const unit = input.budget >= 20000 ? 100 : 10;
  const lines = Object.entries(kb.split).map(([category, share]) => ({
    category,
    amount: Math.floor((input.budget * share) / unit) * unit,
    note: noteFor(category, input),
  }));
  settle(lines, input.budget);
  return lines;
}

export function localChecklist(input: EventInput): ChecklistItem[] {
  const kb = KB[input.type];
  return kb.tasks.map((t) => ({
    task: t.task,
    due: addDays(input.date, -t.daysBefore),
    owner: t.owner,
    priority: t.priority,
    category: t.category,
  }));
}

function noteFor(category: string, input: EventInput) {
  const per = (amt: number) => `${Math.round(amt / input.guests)} ${input.currency}/guest`;
  if (/food|cater|snack|drink/i.test(category)) return `≈ ${per(input.budget * (KB[input.type].split[category] ?? 0.25))}, incl. water & veg/non-veg split`;
  if (/venue/i.test(category)) return input.setting === 'outdoor' ? 'Ground booking + power generator' : 'Hall booking incl. cleaning deposit';
  if (/contingenc/i.test(category)) return 'Untouched until the day — covers surprises';
  if (/decor/i.test(category)) return 'Reusable pieces first; theme colours only';
  if (/market|promo|print/i.test(category)) return 'Digital-first, print only what is needed on site';
  return 'Get 2 quotes before committing';
}

/** Make amounts sum exactly to `target` by adjusting the largest line. */
function settle(lines: BudgetLine[], target: number) {
  const sum = lines.reduce((s, l) => s + l.amount, 0);
  const diff = Math.round(target - sum);
  if (!lines.length || diff === 0) return;
  const big = lines.reduce((a, b) => (b.amount > a.amount ? b : a));
  big.amount += diff;
}

/** Deterministic repairs for every issue the rule engine can raise. */
export function localRevise(input: EventInput, plan: Plan, issues: Issue[]): Plan {
  const next: Plan = structuredClone(plan);
  const has = (re: RegExp, area?: string) => issues.some((i) => re.test(i.message) && (!area || i.area === area));

  // ----- Budget -----
  if (issues.some((i) => i.area === 'budget')) {
    let lines = next.budget.filter((l) => Number(l.amount) > 0).map((l) => ({ ...l, amount: Number(l.amount) }));
    if (!lines.some((l) => /contingenc|buffer|reserve/i.test(l.category)) || has(/contingency/i)) {
      lines = lines.filter((l) => !/contingenc|buffer|reserve/i.test(l.category));
      const others = lines.reduce((s, l) => s + l.amount, 0) || 1;
      lines.forEach((l) => (l.amount *= (input.budget * 0.92) / others));
      lines.push({ category: 'Contingency', amount: input.budget * 0.08, note: 'Untouched until the day — covers surprises' });
    }
    if (has(/food|refresh/i, 'budget')) {
      const kb = KB[input.type];
      const need = (kb.minFoodPerGuestINR * input.guests) / (INR_PER[input.currency] ?? 1);
      let food = lines.find((l) => /food|cater|snack|drink|refresh/i.test(l.category));
      if (!food) lines.push((food = { category: 'Food & refreshments', amount: 0, note: '' }));
      const gap = Math.max(0, need - food.amount);
      const donors = lines.filter((l) => /decor|market|promo|swag|gift|print|entertain/i.test(l.category));
      const pool = donors.reduce((s, l) => s + l.amount, 0);
      const take = Math.min(gap, pool * 0.6);
      donors.forEach((d) => (d.amount -= take * (d.amount / (pool || 1))));
      food.amount += take;
      food.note = `Raised to ≈ ${Math.round(food.amount / input.guests)} ${input.currency}/guest (moved from decor/marketing)`;
    }
    // Cap any single line at 50 %, then normalise to the exact budget.
    lines.forEach((l) => (l.amount = Math.min(l.amount, input.budget * 0.5)));
    const sum = lines.reduce((s, l) => s + l.amount, 0) || 1;
    const unit = input.budget >= 20000 ? 100 : 10;
    lines.forEach((l) => (l.amount = Math.floor((l.amount * input.budget) / sum / unit) * unit));
    settle(lines, input.budget);
    next.budget = lines;
  }

  // ----- Schedule -----
  if (issues.some((i) => i.area === 'schedule')) {
    let items = [...next.schedule].sort((a, b) => toMin(a.start) - toMin(b.start));
    const setup = items.filter((s) => s.kind === 'setup');
    const wrap = items.filter((s) => s.kind === 'wrapup');
    let prog = items.filter((s) => s.kind !== 'setup' && s.kind !== 'wrapup');
    const startMin = toMin(input.startTime);
    // Re-pack programme slots back-to-back from the requested start, keeping durations.
    let t = startMin;
    prog = prog.map((p) => {
      const len = Math.max(15, toMin(p.end) - toMin(p.start) > 0 ? toMin(p.end) - toMin(p.start) : 30);
      const res = { ...p, start: toHHMM(t), end: toHHMM(t + len) };
      t += len;
      return res;
    });
    // Insert a break if guests go too long without one.
    if (has(/without a break/i)) {
      let since = startMin;
      for (let i = 0; i < prog.length; i++) {
        const p = prog[i];
        if (p.kind === 'break' || p.kind === 'food') since = toMin(p.end);
        else if (toMin(p.end) - since > 180) {
          const at = toMin(p.end);
          prog.splice(i + 1, 0, { start: toHHMM(at), end: toHHMM(at + 20), title: 'Refreshment break', kind: 'break', owner: 'Food lead' });
          for (let j = i + 2; j < prog.length; j++) {
            prog[j] = { ...prog[j], start: toHHMM(toMin(prog[j].start) + 20), end: toHHMM(toMin(prog[j].end) + 20) };
          }
          since = at + 20;
        }
      }
    }
    // Curfew: squeeze programme to end by 23:00.
    const end = toMin(prog[prog.length - 1]?.end ?? toHHMM(startMin));
    if (end > 23 * 60 && end > startMin) {
      const factor = (23 * 60 - startMin) / (end - startMin);
      let s = startMin;
      prog = prog.map((p) => {
        const len = Math.max(15, round15((toMin(p.end) - toMin(p.start)) * factor));
        const r = { ...p, start: toHHMM(s), end: toHHMM(s + len) };
        s += len;
        return r;
      });
    }
    const first = toMin(prog[0]?.start ?? input.startTime);
    const last = toMin(prog[prog.length - 1]?.end ?? input.startTime);
    const setupItem = setup[0] ?? { title: 'Crew call: setup, decor, AV & food check', kind: 'setup' as const, owner: 'All leads', start: '', end: '' };
    const wrapItem = wrap[0] ?? { title: 'Teardown, vendor checkout & lost-and-found', kind: 'wrapup' as const, owner: 'All leads', start: '', end: '' };
    items = [
      { ...setupItem, start: toHHMM(first - 90), end: toHHMM(first) },
      ...prog,
      { ...wrapItem, start: toHHMM(last), end: toHHMM(Math.min(last + 60, 23 * 60 + 59)) },
    ];
    next.schedule = items;
  }

  // ----- Checklist -----
  if (issues.some((i) => i.area === 'checklist')) {
    const today = todayIso();
    const lead = Math.max(0, daysBetween(today, input.date));
    let list = next.checklist.map((c) => ({ ...c }));
    const kb = KB[input.type];
    for (const e of kb.essentials) {
      if (!e.keyword.test(list.map((c) => c.task).join(' | '))) {
        const tpl = kb.tasks.find((t) => e.keyword.test(t.task));
        list.push({ task: tpl?.task ?? `Confirm ${e.label}`, due: addDays(input.date, -(tpl?.daysBefore ?? 3)), owner: tpl?.owner ?? 'Organizer', priority: 'high', category: tpl?.category ?? 'Planning' });
      }
    }
    if (has(/weather backup/i)) {
      list.push({ task: 'Book a rain backup (tent / indoor hall) and set a go/no-go weather call', due: addDays(input.date, -5), owner: 'Venue lead', priority: 'high', category: 'Venue' });
    }
    if (has(/safety|first-aid/i)) {
      list.push({ task: 'Arrange crowd management, security and a first-aid point', due: addDays(input.date, -3), owner: 'Safety lead', priority: 'high', category: 'Safety' });
    }
    // Compress the timeline into the real lead time (keep post-event tasks after the date).
    const pre = list.filter((c) => daysBetween(c.due, input.date) >= 0);
    const maxBefore = Math.max(1, ...pre.map((c) => daysBetween(c.due, input.date)));
    list = list.map((c) => {
      const before = daysBetween(c.due, input.date);
      if (before < 0) return { ...c, due: addDays(input.date, Math.min(3, -before)) };
      if (maxBefore > lead) {
        const scaled = Math.floor((before / maxBefore) * lead);
        return { ...c, due: addDays(input.date, -scaled), priority: before > lead ? 'high' : c.priority };
      }
      return c;
    });
    const seen = new Set<string>();
    list = list.filter((c) => {
      const k = c.task.toLowerCase().trim();
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
    list.forEach((c) => (c.owner = c.owner?.trim() || 'Organizer'));
    list.sort((a, b) => a.due.localeCompare(b.due));
    next.checklist = list;
  }
  return next;
}
