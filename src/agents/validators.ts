import type { EventInput, Issue, Plan } from '../lib/types';
import { addDays, daysBetween, parseDate, toMin, todayIso } from '../lib/time';
import { INR_PER, KB } from './knowledge';

/**
 * The Devil's Advocate's hard checks. These are deterministic, so they catch the
 * mistakes language models are bad at: arithmetic, clock maths and calendar maths.
 */
export function ruleCheck(input: EventInput, plan: Plan): Issue[] {
  const issues: Issue[] = [];
  let n = 0;
  const add = (i: Omit<Issue, 'id' | 'source'>) => issues.push({ ...i, id: `r${++n}`, source: 'rule' });
  const kb = KB[input.type];
  const cur = input.currency;

  // ---------- Budget ----------
  const total = plan.budget.reduce((s, l) => s + (Number(l.amount) || 0), 0);
  if (plan.budget.length === 0) {
    add({ severity: 'critical', area: 'budget', message: 'The budget split is empty.', fix: 'Allocate the full budget across categories.' });
  } else {
    if (total > input.budget * 1.005) {
      add({ severity: 'critical', area: 'budget', message: `Budget lines add up to ${Math.round(total)} ${cur} but the limit is ${input.budget} ${cur} (over by ${Math.round(total - input.budget)}).`, fix: 'Scale lines down so they sum exactly to the budget.' });
    } else if (total < input.budget * 0.97) {
      add({ severity: 'warning', area: 'budget', message: `${Math.round(input.budget - total)} ${cur} of the budget is unallocated.`, fix: 'Put the remainder into a contingency line.' });
    }
    if (plan.budget.some((l) => !(Number(l.amount) >= 0))) {
      add({ severity: 'critical', area: 'budget', message: 'A budget line has a negative or missing amount.', fix: 'Every line needs a positive amount.' });
    }
    const contingency = plan.budget.find((l) => /contingenc|buffer|emergenc|reserve/i.test(l.category));
    if (!contingency || contingency.amount < input.budget * 0.05) {
      add({ severity: 'warning', area: 'budget', message: 'No contingency reserve (≥ 5 %) for surprises like extra guests or price changes.', fix: 'Add a "Contingency" line of 5–10 % of the budget.' });
    }
    const biggest = [...plan.budget].sort((a, b) => b.amount - a.amount)[0];
    if (biggest && biggest.amount > input.budget * 0.55) {
      add({ severity: 'warning', area: 'budget', message: `"${biggest.category}" eats ${Math.round((biggest.amount / input.budget) * 100)} % of the budget.`, fix: 'Rebalance so no single category exceeds ~50 %.' });
    }
    const food = plan.budget.filter((l) => /food|cater|snack|drink|lunch|dinner|refresh|cake/i.test(l.category)).reduce((s, l) => s + l.amount, 0);
    const foodPerGuestINR = (food / Math.max(1, input.guests)) * (INR_PER[cur] ?? 1);
    if (food === 0) {
      add({ severity: 'critical', area: 'budget', message: 'Nothing is budgeted for food or drinks.', fix: 'Add a food & refreshments line.' });
    } else if (foodPerGuestINR < kb.minFoodPerGuestINR * 0.8) {
      const need = Math.ceil(((kb.minFoodPerGuestINR * input.guests) / (INR_PER[cur] ?? 1)) / 10) * 10;
      add({ severity: 'warning', area: 'budget', message: `Food works out to ~${Math.round(food / input.guests)} ${cur} per guest — too thin for a ${kb.label.toLowerCase()} of ${input.guests}.`, fix: `Raise food to ≈ ${need} ${cur}, funded from decor/marketing.` });
    }
  }

  // ---------- Schedule ----------
  const sched = [...plan.schedule].sort((a, b) => toMin(a.start) - toMin(b.start));
  sched.forEach((it) => {
    if (toMin(it.end) <= toMin(it.start)) {
      add({ severity: 'critical', area: 'schedule', message: `"${it.title}" ends (${it.end}) before it starts (${it.start}).`, fix: 'Give every slot a positive duration.' });
    }
  });
  for (let i = 1; i < sched.length; i++) {
    const prev = sched[i - 1];
    const cur2 = sched[i];
    if (toMin(cur2.start) < toMin(prev.end)) {
      add({ severity: 'critical', area: 'schedule', message: `Timing clash: "${prev.title}" (until ${prev.end}) overlaps "${cur2.title}" (from ${cur2.start}).`, fix: 'Shift or shorten slots so they do not overlap.' });
    }
  }
  if (sched.length) {
    const startMin = toMin(input.startTime);
    const programme = sched.filter((s) => s.kind !== 'setup' && s.kind !== 'wrapup');
    if (programme.length && Math.abs(toMin(programme[0].start) - startMin) > 30) {
      add({ severity: 'warning', area: 'schedule', message: `The programme starts at ${programme[0].start}, not at the requested ${input.startTime}.`, fix: 'Anchor the first guest-facing slot to the start time.' });
    }
    if (!sched.some((s) => s.kind === 'setup')) {
      add({ severity: 'warning', area: 'schedule', message: 'No setup / crew-call slot before guests arrive.', fix: 'Add a 60–120 min setup slot before the start.' });
    }
    if (!sched.some((s) => s.kind === 'wrapup')) {
      add({ severity: 'info', area: 'schedule', message: 'No teardown slot after the event.', fix: 'Add a cleanup & vendor checkout slot.' });
    }
    const last = sched[sched.length - 1];
    if (toMin(last.end) > 23 * 60 + 30 || toMin(last.end) < toMin(sched[0].start)) {
      add({ severity: 'warning', area: 'schedule', message: `The day runs until ${last.end} — past typical venue / noise curfews.`, fix: 'End by 23:00 or confirm a late licence.' });
    }
    // Long stretch without food or break.
    let since = toMin(programme[0]?.start ?? input.startTime);
    for (const s of programme) {
      if (s.kind === 'break' || s.kind === 'food') since = toMin(s.end);
      else if (toMin(s.end) - since > 200) {
        add({ severity: 'warning', area: 'schedule', message: `Guests go ${Math.round((toMin(s.end) - since) / 60 * 10) / 10} h without a break by the end of "${s.title}".`, fix: 'Insert a short break or refreshments.' });
        break;
      }
    }
  }

  // ---------- Checklist ----------
  const today = todayIso();
  const lead = daysBetween(today, input.date);
  const late = plan.checklist.filter((c) => daysBetween(input.date, c.due) > 7);
  if (late.length) {
    add({ severity: 'critical', area: 'checklist', message: `${late.length} task(s) are due well after the event (e.g. "${late[0].task}").`, fix: 'Move preparation tasks before the event date.' });
  }
  const past = plan.checklist.filter((c) => daysBetween(today, c.due) < 0);
  if (past.length) {
    add({ severity: 'warning', area: 'checklist', message: `${past.length} task(s) have deadlines that are already in the past (event is ${lead} day(s) away).`, fix: 'Compress the timeline: re-date overdue tasks between today and the event.' });
  }
  const invalid = plan.checklist.filter((c) => isNaN(parseDate(c.due).getTime()));
  if (invalid.length) {
    add({ severity: 'critical', area: 'checklist', message: `${invalid.length} task(s) have no valid due date.`, fix: 'Use YYYY-MM-DD dates.' });
  }
  const blob = plan.checklist.map((c) => c.task).join(' | ');
  for (const e of kb.essentials) {
    if (!e.keyword.test(blob)) {
      add({ severity: 'warning', area: 'checklist', message: `Nothing in the checklist covers ${e.label}.`, fix: `Add a task for ${e.label}.` });
    }
  }
  const seen = new Set<string>();
  for (const c of plan.checklist) {
    const k = c.task.toLowerCase().trim();
    if (seen.has(k)) {
      add({ severity: 'info', area: 'checklist', message: `Duplicate task "${c.task}".`, fix: 'Merge duplicates.' });
      break;
    }
    seen.add(k);
  }
  if (plan.checklist.some((c) => !c.owner?.trim())) {
    add({ severity: 'info', area: 'checklist', message: 'Some tasks have no owner — "everyone" means no one.', fix: 'Assign one owner per task.' });
  }

  // ---------- Context risks ----------
  const month = parseDate(input.date).getMonth();
  if (input.setting === 'outdoor' && !/rain|weather|backup|tent|canopy/i.test(blob)) {
    const season = month >= 5 && month <= 8 ? 'monsoon / summer-storm season' : month === 11 || month <= 1 ? 'winter' : 'changeable weather';
    add({ severity: 'warning', area: 'checklist', message: `Outdoor event in ${season} with no weather backup.`, fix: 'Add a rain plan (tent / indoor fallback) and a decision deadline.' });
  }
  if (input.guests > 150 && !/security|first.?aid|safety|medical/i.test(blob)) {
    add({ severity: 'warning', area: 'checklist', message: `${input.guests} guests but no safety / first-aid task.`, fix: 'Add crowd management and a first-aid point.' });
  }
  return issues;
}

/** Turns issue list into a 0–100 readiness score. */
export function scoreOf(issues: Issue[]) {
  const penalty = issues.reduce((s, i) => s + (i.severity === 'critical' ? 18 : i.severity === 'warning' ? 7 : 2), 0);
  return Math.max(0, Math.min(100, 100 - penalty));
}

export const blocking = (issues: Issue[]) => issues.filter((i) => i.severity !== 'info');

export { addDays };
