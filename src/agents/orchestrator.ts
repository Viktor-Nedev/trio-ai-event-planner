import type { Area, Brief, EventInput, Issue, Plan, Review, RunHooks, RunResult } from '../lib/types';
import { money } from '../lib/time';
import { callJSON, getKey } from './gemini';
import { localBrief, localBudget, localChecklist, localRevise, localSchedule } from './local';
import {
  ADVOCATE_SYSTEM, AREA_SCHEMA, BRIEF_SCHEMA, MASTERMIND_SYSTEM, REVIEW_SCHEMA, WORKHORSE_SYSTEM,
  advocateUser, mastermindUser, workhorseFixUser, workhorseUser,
} from './prompts';
import { blocking, ruleCheck, scoreOf } from './validators';

const MAX_ROUNDS = 3;
const AREAS: Area[] = ['schedule', 'budget', 'checklist'];
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * The team loop:
 *   Mastermind → brief + 3 assigned steps
 *   Workhorse  → completes each step
 *   Devil's Advocate → rule checks (code) + judgment review (LLM)
 *   ↺ issues are sent back to Workhorse per area, up to MAX_ROUNDS, until approved.
 */
export async function runTrio(input: EventInput, hooks: RunHooks, opts: { engine: 'gemini' | 'offline'; signal?: AbortSignal; paceMs?: number }): Promise<RunResult> {
  const t0 = performance.now();
  const live = opts.engine === 'gemini' && !!getKey();
  const pace = live ? 0 : opts.paceMs ?? 520; // offline mode is instant; pace it so the handoffs are watchable
  let model: string | undefined;
  const { log } = hooks;

  const ai = async <T>(system: string, user: string, schema: object, fallback: () => T, who: 'mastermind' | 'workhorse' | 'advocate'): Promise<T> => {
    if (!live) {
      await wait(pace);
      return fallback();
    }
    try {
      const r = await callJSON<T>({ system, user, schema, signal: opts.signal });
      model = r.model;
      return r.data;
    } catch (e) {
      if ((e as Error).name === 'AbortError') throw e;
      log(who, `Gemini hiccup (${(e as Error).message.slice(0, 80)}). Falling back to the offline playbook for this step.`, 'bad');
      return fallback();
    }
  };

  // ---------------- 1. Mastermind ----------------
  hooks.phase('mastermind');
  log('mastermind', `New request: ${input.type} for ${input.guests} guests, ${money(input.budget, input.currency)}, ${input.date} at ${input.startTime}. Breaking it down.`);
  let brief = await ai<Brief>(MASTERMIND_SYSTEM, mastermindUser(input), BRIEF_SCHEMA, () => localBrief(input), 'mastermind');
  brief = sanitizeBrief(brief, input);
  hooks.brief(brief);
  log('mastermind', brief.summary);
  for (const s of brief.steps) log('mastermind', `→ Workhorse, step ${s.id}: ${s.title}.`, 'handoff');

  // ---------------- 2. Workhorse ----------------
  hooks.phase('workhorse');
  const plan: Plan = { schedule: [], budget: [], checklist: [] };
  const localFor: Record<Area, () => Partial<Plan>> = {
    schedule: () => ({ schedule: localSchedule(input) }),
    budget: () => ({ budget: localBudget(input) }),
    checklist: () => ({ checklist: localChecklist(input) }),
  };
  const doStep = async (step: Brief['steps'][number]) => {
    hooks.phase('workhorse', step.id);
    log('workhorse', `On it: ${step.title.toLowerCase()}…`);
    const out = await ai<Partial<Plan>>(WORKHORSE_SYSTEM, workhorseUser(input, brief, step.area, plan), AREA_SCHEMA[step.area], localFor[step.area], 'workhorse');
    plan[step.area] = normalise({ ...plan, ...out })[step.area] as never;
    hooks.stepDone(step.id);
    log('workhorse', describe(step.area, plan, input), 'good');
  };
  if (live) {
    // The three deliverables are independent, so Workhorse builds them in parallel.
    log('workhorse', 'Three independent steps — working on all of them in parallel.');
    await Promise.all(brief.steps.map(doStep));
  } else {
    for (const step of brief.steps) await doStep(step);
  }

  // ---------------- 3. Devil's Advocate loop ----------------
  const reviews: Review[] = [];
  let current = plan;
  for (let round = 1; round <= MAX_ROUNDS; round++) {
    hooks.phase('advocate', String(round));
    log('advocate', round === 1 ? 'Let me poke holes in this. Running hard checks on sums, clocks and dates…' : `Round ${round}. Re-checking everything, not just what changed…`);
    const rules = ruleCheck(input, current);
    await wait(pace);
    const aiIssues = live
      ? (await ai<{ issues: Omit<Issue, 'id' | 'source'>[] }>(ADVOCATE_SYSTEM, advocateUser(input, current, rules), REVIEW_SCHEMA, () => ({ issues: [] }), 'advocate')).issues ?? []
      : [];
    const issues: Issue[] = [...rules, ...aiIssues.slice(0, 5).map((i, k) => ({ ...i, id: `a${round}-${k}`, source: 'ai' as const }))];
    const block = blocking(issues);
    // Judgment-only warnings should not loop forever: after round 2 only rule failures block.
    const mustFix = round >= 2 ? block.filter((i) => i.source === 'rule' || i.severity === 'critical') : block;
    const review: Review = { round, verdict: mustFix.length ? 'revise' : 'approved', score: scoreOf(issues), issues };
    reviews.push(review);
    hooks.review(review);

    if (!mustFix.length) {
      log('advocate', issues.length ? `Only minor notes left (${issues.length}). I approve this plan. Readiness ${review.score}/100.` : `I tried hard to break it and couldn't. Approved — readiness ${review.score}/100.`, 'good');
      break;
    }
    for (const i of mustFix.slice(0, 6)) log('advocate', `✗ [${i.area}] ${i.message}`, 'bad');
    const areas = AREAS.filter((a) => mustFix.some((i) => i.area === a));
    log('advocate', `Sending ${areas.join(' + ')} back to Workhorse.`, 'handoff');
    hooks.phase('revise', String(round));
    const base = current;
    const fixes = await Promise.all(
      areas.map(async (area) => {
        const its = mustFix.filter((i) => i.area === area);
        log('workhorse', `Fixing ${its.length} ${area} issue${its.length > 1 ? 's' : ''}…`);
        const fixed = await ai<Partial<Plan>>(
          WORKHORSE_SYSTEM,
          workhorseFixUser(input, brief, area, base, its),
          AREA_SCHEMA[area],
          () => ({ [area]: localRevise(input, base, its)[area] }),
          'workhorse',
        );
        return [area, normalise({ ...base, ...fixed })[area]] as const;
      }),
    );
    current = { ...base };
    for (const [area, value] of fixes) {
      (current as Record<Area, unknown>)[area] = value;
      log('workhorse', `${cap(area)} revised. ${describe(area, current, input)}`, 'good');
    }

    if (round === MAX_ROUNDS) {
      // Final gate: no more debate, the code checks decide. Anything still broken is repaired deterministically.
      hooks.phase('advocate', 'final');
      log('advocate', 'Last round is over — locking the plan with the hard checks only.');
      let final = ruleCheck(input, current);
      if (blocking(final).length) {
        log('advocate', `${blocking(final).length} rule failure(s) left. Applying deterministic repairs.`, 'bad');
        current = normalise(localRevise(input, current, blocking(final)));
        final = ruleCheck(input, current);
      }
      const r: Review = { round: round + 1, verdict: 'approved', score: scoreOf(final), issues: final };
      reviews.push(r);
      hooks.review(r);
      log('advocate', `Final gate passed. Approved — readiness ${r.score}/100.`, 'good');
    }
  }

  hooks.phase('done');
  log('mastermind', 'Plan is checked and ready to use. Nice work, team.', 'good');
  return { input, brief, plan: current, reviews, engine: live ? 'gemini' : 'offline', model, elapsedMs: performance.now() - t0 };
}

const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

function describe(area: Area, plan: Plan, input: EventInput) {
  if (area === 'schedule') return `Run-of-show has ${plan.schedule.length} slots, ${plan.schedule[0]?.start ?? '?'}–${plan.schedule[plan.schedule.length - 1]?.end ?? '?'}.`;
  if (area === 'budget') {
    const sum = plan.budget.reduce((s, l) => s + l.amount, 0);
    return `${plan.budget.length} budget lines totalling ${money(sum, input.currency)} of ${money(input.budget, input.currency)}.`;
  }
  return `${plan.checklist.length} dated tasks, ${plan.checklist.filter((c) => c.priority === 'high').length} high-priority.`;
}

function sanitizeBrief(b: Brief, input: EventInput): Brief {
  const fallback = localBrief(input);
  const steps = AREAS.map((area, i) => b?.steps?.find((s) => s.area === area) ?? fallback.steps[i]).map((s, i) => ({ ...s, id: `s${i + 1}`, assignee: 'workhorse' as const }));
  return {
    summary: b?.summary || fallback.summary,
    assumptions: b?.assumptions?.length ? b.assumptions.slice(0, 5) : fallback.assumptions,
    priorities: b?.priorities?.length ? b.priorities.slice(0, 4) : fallback.priorities,
    steps,
  };
}

/** Coerce whatever came back into well-typed arrays so validators never crash. */
function normalise(p: Partial<Plan>): Plan {
  return {
    schedule: (p.schedule ?? []).filter(Boolean).map((s) => ({ ...s, start: hhmm(s.start), end: hhmm(s.end), kind: s.kind ?? 'program', owner: s.owner || 'Organizer', title: s.title || 'Untitled slot' })),
    budget: (p.budget ?? []).filter(Boolean).map((l) => ({ ...l, amount: Math.round(Number(l.amount) || 0), category: l.category || 'Misc', note: l.note || '' })),
    checklist: (p.checklist ?? []).filter(Boolean).map((c) => ({ ...c, due: String(c.due).slice(0, 10), owner: c.owner || '', priority: c.priority ?? 'medium', category: c.category || 'General' })),
  };
}

const hhmm = (t: string) => {
  const m = /(\d{1,2}):(\d{2})/.exec(String(t));
  return m ? `${m[1].padStart(2, '0')}:${m[2]}` : '00:00';
};
