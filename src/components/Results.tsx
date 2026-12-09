import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import type { RunResult } from '../lib/types';
import { daysBetween, money, prettyDate, toMin, todayIso } from '../lib/time';
import { KB } from '../agents/knowledge';
import { download, toICS, toMarkdown } from '../lib/export';
import { IMG, Mascot } from './Art';

type Agent = 'mastermind' | 'workhorse' | 'advocate';
/** Card title with the face of the agent who produced that part of the plan. */
function Title({ who, title, by }: { who: Agent; title: string; by: string }) {
  return (
    <div className="card-title">
      <span className={`face face-${who}`}><Mascot id={who} /></span>
      <div><h4>{title}</h4><small>{by}</small></div>
    </div>
  );
}

const PALETTE = ['#ffb43a', '#3fe0a5', '#ff6a4d', '#8fd6ff', '#f6a6ff', '#fff1dc', '#ffd27a', '#7cf0c3', '#ff8f6b'];

export default function Results({ result }: { result: RunResult }) {
  const { input, plan, brief, reviews } = result;
  const root = useRef<HTMLDivElement>(null);
  const final = reviews[reviews.length - 1];
  const caught = reviews.slice(0, -1).flatMap((r) => r.issues.filter((i) => i.severity !== 'info'));
  const total = plan.budget.reduce((s, b) => s + b.amount, 0);
  // An issue counts as fixed only if no later review round raised it again.
  const stillOpen = (round: number, issue: { id: string; message: string }) =>
    reviews.some((r) => r.round > round && r.issues.some((x) => x.id === issue.id || x.message === issue.message));
  const fixedCount = reviews.slice(0, -1).reduce((n, r) => n + r.issues.filter((i) => i.severity !== 'info' && !stillOpen(r.round, i)).length, 0);
  const [done, setDone] = useState<Record<number, boolean>>({});
  const [copied, setCopied] = useState(false);

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from('.res-card', { y: 80, autoAlpha: 0, stagger: 0.12, duration: 1, ease: 'expo.out' });
      gsap.timeline({ delay: 1.1 })
        .from('.stamp', { scale: 3.2, rotate: -40, autoAlpha: 0, duration: 0.45, ease: 'power4.in' })
        .to('.res-summary', { x: 6, duration: 0.05, repeat: 5, yoyo: true, ease: 'none' })
        .set('.res-summary', { x: 0 });
      gsap.from('.slot', { x: -40, autoAlpha: 0, stagger: 0.05, delay: 0.3 });
      gsap.from('.donut-seg', { strokeDasharray: '0 1000', stagger: 0.08, duration: 1.2, delay: 0.4, ease: 'power3.out' });
      gsap.from('.bar i', { scaleX: 0, transformOrigin: 'left', stagger: 0.05, duration: 1, delay: 0.4, ease: 'power3.out' });
      const o = { v: 0 };
      gsap.to(o, { v: final?.score ?? 0, duration: 1.6, delay: 0.3, ease: 'power2.out', onUpdate: () => { const el = root.current?.querySelector('.score-num'); if (el) el.textContent = String(Math.round(o.v)); } });
    }, root);
    return () => ctx.revert();
  }, [result]);

  // Donut geometry
  const R = 70;
  const C = 2 * Math.PI * R;
  let acc = 0;
  const segs = plan.budget.map((b, i) => {
    const frac = total ? b.amount / total : 0;
    const seg = { len: frac * C, off: acc * C, color: PALETTE[i % PALETTE.length], b };
    acc += frac;
    return seg;
  });

  const groups = useMemo(() => {
    const g: { label: string; items: { c: (typeof plan.checklist)[number]; i: number }[] }[] = [];
    const bucket = (due: string) => {
      const d = daysBetween(due, input.date);
      if (d < 0) return 'After the event';
      if (d === 0) return 'On the day';
      if (d <= 3) return 'Final 3 days';
      if (d <= 14) return 'Two weeks out';
      return 'Early prep';
    };
    const order = ['Early prep', 'Two weeks out', 'Final 3 days', 'On the day', 'After the event'];
    plan.checklist.forEach((c, i) => {
      const label = bucket(c.due);
      let grp = g.find((x) => x.label === label);
      if (!grp) g.push((grp = { label, items: [] }));
      grp.items.push({ c, i });
    });
    return g.sort((a, b) => order.indexOf(a.label) - order.indexOf(b.label));
  }, [plan.checklist, input.date]);

  const dayStart = Math.min(...plan.schedule.map((s) => toMin(s.start)));
  const dayEnd = Math.max(...plan.schedule.map((s) => toMin(s.end)));
  const span = Math.max(60, dayEnd - dayStart);
  const doneCount = Object.values(done).filter(Boolean).length;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(toMarkdown(result));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      download('event-plan.md', toMarkdown(result), 'text/markdown');
    }
  };
  const slug = (input.name || input.type).toLowerCase().replace(/[^a-z0-9]+/g, '-');

  return (
    <div className="results" id="results" ref={root}>
      {/* ---------------- Summary ---------------- */}
      <div className="res-card res-summary">
        {final?.verdict === 'approved' && <div className="stamp" aria-label="Approved"><span>Approved</span><small>signed, Devil's Advocate</small></div>}
        <div className="score">
          <svg viewBox="0 0 120 120">
            <circle cx="60" cy="60" r="52" className="score-track" />
            <circle cx="60" cy="60" r="52" className="score-fill" style={{ strokeDasharray: `${((final?.score ?? 0) / 100) * 326.7} 400` }} />
          </svg>
          <div><b className="score-num">0</b><small>readiness</small></div>
        </div>
        <div className="sum-body">
          <p className="eyebrow">{KB[input.type].label} · {prettyDate(input.date)} · {daysBetween(todayIso(), input.date)} days to go</p>
          <h3>{input.name || 'Your event'}</h3>
          <p className="sum-line">{brief.summary}</p>
          <div className="sum-pills">
            <span>{input.guests} guests</span><span>{money(input.budget, input.currency)}</span><span>{input.startTime} · {input.durationHours} h</span><span>{input.setting}</span>
            <span className="pill-coral">{caught.length} issue{caught.length === 1 ? '' : 's'} caught{fixedCount === caught.length ? ' & fixed' : `, ${fixedCount} fixed`}</span>
            <span className="pill-mint">{reviews.length} review round{reviews.length === 1 ? '' : 's'}</span>
          </div>
        </div>
        <div className="exports">
          <button className="chip" onClick={copy}>{copied ? 'Copied ✓' : 'Copy as Markdown'}</button>
          <button className="chip" onClick={() => download(`${slug}.ics`, toICS(result), 'text/calendar')}>Add to calendar (.ics)</button>
          <button className="chip" onClick={() => download(`${slug}.json`, JSON.stringify(result, null, 2), 'application/json')}>JSON</button>
          <button className="chip" onClick={() => window.print()}>Print / PDF</button>
        </div>
      </div>

      <div className="res-grid">
        {/* ---------------- Schedule ---------------- */}
        <div className="res-card res-schedule">
          <div className="card-head"><Title who="workhorse" title="Run-of-show" by="built by Workhorse" /><span>{plan.schedule[0]?.start}–{plan.schedule[plan.schedule.length - 1]?.end}</span></div>
          <div className="dayline" aria-hidden>
            {plan.schedule.map((s, i) => (
              <i key={i} className={`k-${s.kind}`} style={{ left: `${((toMin(s.start) - dayStart) / span) * 100}%`, width: `${((toMin(s.end) - toMin(s.start)) / span) * 100}%` }} />
            ))}
          </div>
          <ol className="slots">
            {plan.schedule.map((s, i) => (
              <li key={i} className={`slot k-${s.kind}`}>
                <time>{s.start}<small>{s.end}</small></time>
                <div>
                  <b>{s.title}</b>
                  <span>{s.owner}{s.note ? ` · ${s.note}` : ''}</span>
                </div>
                <em>{s.kind}</em>
              </li>
            ))}
          </ol>
        </div>

        {/* ---------------- Budget ---------------- */}
        <div className="res-card res-budget">
          <div className="card-head"><Title who="workhorse" title="Budget split" by="built by Workhorse, audited by Devil's Advocate" /><span className={total > input.budget ? 'bad' : 'good'}>{money(total, input.currency)} / {money(input.budget, input.currency)}</span></div>
          <div className="donut-wrap">
            <svg viewBox="0 0 180 180" className="donut">
              <circle cx="90" cy="90" r={R} fill="none" stroke="rgba(255,241,220,.08)" strokeWidth="22" />
              {segs.map((s, i) => (
                <circle key={i} className="donut-seg" cx="90" cy="90" r={R} fill="none" stroke={s.color} strokeWidth="22" strokeDasharray={`${Math.max(0, s.len - 2)} ${C}`} strokeDashoffset={-s.off} transform="rotate(-90 90 90)" />
              ))}
            </svg>
            <div className="donut-center"><b>{money(total / Math.max(1, input.guests), input.currency)}</b><small>per guest</small></div>
          </div>
          <ul className="bars">
            {plan.budget.map((b, i) => (
              <li key={i} className="bar">
                <div className="bar-top"><span><i className="sw" style={{ background: PALETTE[i % PALETTE.length] }} />{b.category}</span><b>{money(b.amount, input.currency)}</b></div>
                <div className="bar-track"><i style={{ width: `${(b.amount / Math.max(1, total)) * 100}%`, background: PALETTE[i % PALETTE.length] }} /></div>
                <small>{Math.round((b.amount / Math.max(1, total)) * 100)}% · {b.note}</small>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* ---------------- Checklist ---------------- */}
      <div className="res-card res-check">
        <div className="card-head"><Title who="workhorse" title="Checklist" by="tick things off as you go" /><span>{doneCount}/{plan.checklist.length} done</span></div>
        <div className="progress"><i style={{ width: `${(doneCount / Math.max(1, plan.checklist.length)) * 100}%` }} /></div>
        <div className="check-groups">
          {groups.map((g) => (
            <div key={g.label} className="check-group">
              <h5>{g.label}<span>{g.items.filter(({ i }) => done[i]).length}/{g.items.length}</span></h5>
              {g.items.map(({ c, i }) => (
                <label key={i} className={`check ${done[i] ? 'is-done' : ''}`}>
                  <input type="checkbox" checked={!!done[i]} onChange={(e) => setDone((d) => ({ ...d, [i]: e.target.checked }))} />
                  <span className="box" />
                  <span className="check-body">
                    <b>{c.task}</b>
                    <small>{prettyDate(c.due)} · {c.owner} · {c.category}</small>
                  </span>
                  <em className={`prio p-${c.priority}`}>{c.priority}</em>
                </label>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* ---------------- Devil's Advocate report ---------------- */}
      <div className="res-card res-risk">
        {IMG['devils-advocate-active'] && <img className="risk-art" src={IMG['devils-advocate-active']} alt="" />}
        <div className="card-head">
          <Title who="advocate" title="What the Devil's Advocate caught" by={caught.length ? `${caught.length} problem${caught.length === 1 ? '' : 's'} sent back, ${fixedCount} fixed before you saw the plan` : 'nothing blocking, approved on the first pass'} />
        </div>
        <div className="climb" aria-label="Readiness score by review round">
          {reviews.map((r) => (
            <div key={r.round} className={`climb-step ${r.verdict}`}>
              <span>Round {r.round}</span>
              <b>{r.score}</b>
              <div className="climb-bar"><i style={{ width: `${r.score}%` }} /></div>
              <em>{r.verdict === 'approved' ? 'approved ✓' : `${r.issues.length} issue${r.issues.length === 1 ? '' : 's'} · sent back`}</em>
            </div>
          ))}
        </div>
        {reviews.map((r) => (
          <div key={r.round} className="risk-round">
            <div className={`risk-tag ${r.verdict}`}>Round {r.round} · {r.verdict === 'approved' ? 'approved' : 'sent back'} · score {r.score}</div>
            {r.issues.length === 0 && <p className="muted">No issues found.</p>}
            <ul>
              {r.issues.map((i) => (
                <li key={i.id} className={`risk sev-${i.severity}`}>
                  <span className="sev">{i.severity}</span>
                  <div>
                    <b>{i.message}</b>
                    <small>Fix → {i.fix} <em>· {i.area} · {i.source === 'rule' ? 'code check' : 'AI review'}</em></small>
                  </div>
                  {r.verdict !== 'approved' && !stillOpen(r.round, i) && <span className="fixed">fixed</span>}
                </li>
              ))}
            </ul>
          </div>
        ))}
        <div className="assume">
          <div className="assume-head"><Title who="mastermind" title="Mastermind's notes" by="what the plan assumes and what it puts first" /></div>
          <h5>Assumptions</h5>
          <ul>{brief.assumptions.map((a) => <li key={a}>{a}</li>)}</ul>
          <h5>Priorities</h5>
          <ol>{brief.priorities.map((a) => <li key={a}>{a}</li>)}</ol>
        </div>
      </div>
    </div>
  );
}
