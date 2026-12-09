import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import type { AgentId, Brief, EventInput, EventType, LogEntry, Phase, Review, RunResult } from '../lib/types';
import { addDays, money, todayIso } from '../lib/time';
import { KB } from '../agents/knowledge';
import { runTrio } from '../agents/orchestrator';
import { getKey, hasBuildKey, hasOwnKey, setKey } from '../agents/gemini';
import { IMG, Mascot, Prop } from './Art';
import { Magnetic } from './Landing';
import Results from './Results';
import { go, scrollToId } from '../App';
import { confetti } from '../lib/confetti';

const TYPES: EventType[] = ['fest', 'workshop', 'birthday', 'wedding', 'conference', 'meetup'];
const CURRENCIES = ['INR', 'USD', 'EUR', 'GBP'];

const PRESETS: { label: string; input: Partial<EventInput> }[] = [
  { label: 'College fest · 400 guests · ₹1.5L', input: { type: 'fest', guests: 400, budget: 150000, currency: 'INR', durationHours: 9, startTime: '10:00', setting: 'outdoor', name: 'Spectrum Tech Fest' } },
  { label: 'AI workshop · 40 seats · ₹25k', input: { type: 'workshop', guests: 40, budget: 25000, currency: 'INR', durationHours: 5, startTime: '10:00', setting: 'indoor', name: 'Build with Gemini Workshop' } },
  { label: 'Birthday · 25 friends · ₹15k · in 5 days', input: { type: 'birthday', guests: 25, budget: 15000, currency: 'INR', durationHours: 4, startTime: '18:00', setting: 'indoor', name: "Aarav's 21st", date: addDays(todayIso(), 5) } },
];

const defaultInput = (): EventInput => ({
  type: 'fest', name: 'Spectrum Tech Fest', date: addDays(todayIso(), 21), startTime: '10:00', durationHours: 9,
  budget: 150000, currency: 'INR', guests: 400, setting: 'outdoor', city: '', notes: '',
});

const AGENT_META: Record<AgentId, { name: string; color: string }> = {
  mastermind: { name: 'Mastermind', color: 'amber' },
  workhorse: { name: 'Workhorse', color: 'mint' },
  advocate: { name: "Devil's Advocate", color: 'coral' },
  system: { name: 'System', color: 'cream' },
};

export default function Planner({ ready }: { ready: boolean }) {
  const [input, setInput] = useState<EventInput>(defaultInput);
  const [engine, setEngine] = useState<'gemini' | 'offline'>(getKey() ? 'gemini' : 'offline');
  const [keyDraft, setKeyDraft] = useState('');
  const [hasKey, setHasKey] = useState(!!getKey());
  const [ownKey, setOwnKey] = useState(hasOwnKey());
  const [showKey, setShowKey] = useState(false);
  const [phase, setPhase] = useState<Phase>('idle');
  const [phaseDetail, setPhaseDetail] = useState('');
  const [log, setLog] = useState<LogEntry[]>([]);
  const [brief, setBrief] = useState<Brief | null>(null);
  const [doneSteps, setDoneSteps] = useState<string[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [result, setResult] = useState<RunResult | null>(null);
  const [error, setError] = useState('');
  const abort = useRef<AbortController | null>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const idc = useRef(0);

  const set = <K extends keyof EventInput>(k: K, v: EventInput[K]) => setInput((p) => ({ ...p, [k]: v }));
  const pickType = (t: EventType) => setInput((p) => ({ ...p, type: t, startTime: KB[t].defaultStart, durationHours: KB[t].defaultHours }));

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      gsap.set('.ph-title .tw > span', { yPercent: 120, rotate: 6 });
      gsap.set(['.ph-eyebrow', '.ph-sub', '.presets > *'], { autoAlpha: 0, y: 26 });
      gsap.set('.ph-mascot', { yPercent: 80, autoAlpha: 0 });
      gsap.set('.ph-prop', { scale: 0, autoAlpha: 0 });
      gsap.set(['.ticket', '.stage'], { y: 140, autoAlpha: 0 });
    }, root);
    return () => ctx.revert();
  }, []);

  useEffect(() => {
    if (!ready) return;
    const ctx = gsap.context(() => {
      gsap.timeline({ delay: 0.25 })
        .to('.ph-eyebrow', { autoAlpha: 1, y: 0, duration: 0.6 })
        .to('.ph-title .tw > span', { yPercent: 0, rotate: 0, duration: 1.1, stagger: 0.07, ease: 'expo.out' }, '-=0.4')
        .to('.ph-sub', { autoAlpha: 1, y: 0, duration: 0.7 }, '-=0.8')
        .to('.presets > *', { autoAlpha: 1, y: 0, stagger: 0.06, duration: 0.5, ease: 'back.out(2)' }, '-=0.5')
        .to('.ph-prop', { scale: 1, autoAlpha: 1, stagger: 0.08, duration: 0.9, ease: 'elastic.out(1,0.55)' }, '-=0.9')
        .to('.ph-mascot', { yPercent: 0, autoAlpha: 1, stagger: 0.1, duration: 1, ease: 'back.out(1.5)' }, '-=1')
        .to('.ticket', { y: 0, autoAlpha: 1, duration: 1.1, ease: 'expo.out' }, '-=0.9')
        .to('.stage', { y: 0, autoAlpha: 1, duration: 1.1, ease: 'expo.out' }, '-=0.95');
    }, root);
    return () => ctx.revert();
  }, [ready]);

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: 'smooth' });
  }, [log]);

  const errors: string[] = [];
  if (!input.date) errors.push('Pick a date.');
  else if (input.date < todayIso()) errors.push('That date is in the past.');
  if (!(input.budget > 0)) errors.push('Budget must be above zero.');
  if (!(input.guests > 0)) errors.push('Add at least one guest.');
  if (!(input.durationHours >= 1 && input.durationHours <= 16)) errors.push('Duration should be 1–16 hours.');

  const running = phase !== 'idle' && phase !== 'done' && phase !== 'error';

  async function start() {
    if (errors.length || running) return;
    if (engine === 'gemini' && keyDraft.trim()) {
      setKey(keyDraft.trim());
      setHasKey(true);
      setKeyDraft('');
      setOwnKey(true);
      setShowKey(false);
    }
    abort.current?.abort();
    abort.current = new AbortController();
    setLog([]); setBrief(null); setDoneSteps([]); setReviews([]); setResult(null); setError('');
    scrollToId('stage');
    try {
      const res = await runTrio(input, {
        log: (agent, text, tone) => setLog((l) => [...l, { id: ++idc.current, agent, text, tone, at: Date.now() }]),
        phase: (p, d) => { setPhase(p); setPhaseDetail(d ?? ''); },
        brief: setBrief,
        stepDone: (id) => setDoneSteps((s) => [...s, id]),
        review: (r) => setReviews((rs) => [...rs, r]),
      }, { engine: engine === 'gemini' && (hasKey || !!keyDraft.trim()) ? 'gemini' : 'offline', signal: abort.current.signal });
      setResult(res);
      const btn = document.querySelector('.stage-head');
      const r = btn?.getBoundingClientRect();
      confetti(r ? { x: r.left + r.width / 2, y: r.top + 40 } : undefined);
      setTimeout(() => scrollToId('results'), 1100);
    } catch (e) {
      if ((e as Error).name === 'AbortError') return;
      setPhase('error');
      setError((e as Error).message);
    }
  }

  const active: AgentId | null = phase === 'mastermind' ? 'mastermind' : phase === 'workhorse' || phase === 'revise' ? 'workhorse' : phase === 'advocate' ? 'advocate' : null;
  const perGuest = input.guests > 0 ? input.budget / input.guests : 0;

  return (
    <div className="plan-page" ref={root}>
    <section className="plan-hero">
      <div className="ph-sky" style={IMG['hero-sky'] ? { backgroundImage: `url(${IMG['hero-sky']})` } : undefined} />
      <div className="beams" aria-hidden><i /><i /><i /></div>
      <div className="ph-prop pp1"><Prop id="prop-gift" /></div>
      <div className="ph-prop pp2"><Prop id="prop-calendar" /></div>
      <div className="ph-prop pp3"><Prop id="prop-balloon" /></div>
      <div className="ph-prop pp4"><Prop id="prop-coins" /></div>
      {IMG['prop-clipboard'] && <div className="ph-prop pp5"><Prop id="prop-clipboard" /></div>}
      <div className="ph-copy">
        <p className="eyebrow ph-eyebrow"><span className="pulse" /> Backstage · the planner</p>
        <h1 className="display ph-title" aria-label="Hand the trio your event.">
          {['Hand', 'the', 'trio', 'your', 'event.'].map((w, i) => (
            <span key={i} className={`tw ${w === 'your' ? 'tw-em' : ''}`}><span>{w === 'your' ? <em>your</em> : w}</span></span>
          ))}
        </h1>
        <p className="ph-sub">Fill in the ticket. <b className="t-amber">Mastermind</b> plans, <b className="t-mint">Workhorse</b> builds, <b className="t-coral">Devil's Advocate</b> tries to break it — live, right next to the form.</p>
        <div className="presets">
          <span>Try:</span>
          {PRESETS.map((p) => (
            <button key={p.label} className="chip" onClick={() => { setInput((cur) => ({ ...cur, ...p.input, date: p.input.date ?? addDays(todayIso(), 21) })); scrollToId('plan'); }}>{p.label}</button>
          ))}
        </div>
      </div>
      {IMG['hero-venue'] && <img className="ph-venue" src={IMG['hero-venue']} alt="" />}
      <div className="ph-mascots">
        {(['workhorse', 'mastermind', 'advocate'] as const).map((a) => (
          <div key={a} className={`ph-mascot pm-${a}`}><Mascot id={a} /></div>
        ))}
      </div>
      <button className="ph-down" onClick={() => scrollToId('plan')} aria-label="Scroll to the form">↓</button>
    </section>

    <section className="plan" id="plan" style={IMG['backstage'] ? { '--backstage': `url(${IMG['backstage']})` } as React.CSSProperties : undefined}>
      <div className="plan-grid">
        {/* ---------------- Ticket form ---------------- */}
        <form className="ticket" onSubmit={(e) => { e.preventDefault(); start(); }}>
          <div className="ticket-top">
            <span>ADMIT ONE · EVENT BRIEF</span>
            <span>No. {String(input.guests).padStart(4, '0')}</span>
          </div>

          <fieldset className="types">
            <legend>Event type</legend>
            <div className="type-grid">
              {TYPES.map((t) => (
                <button type="button" key={t} className={`type ${input.type === t ? 'on' : ''}`} onClick={() => pickType(t)} aria-pressed={input.type === t}>
                  <Prop id={`type-${t}`} />
                  <span>{KB[t].label}</span>
                </button>
              ))}
            </div>
          </fieldset>

          <label className="field full">
            <span>Event name</span>
            <input value={input.name} onChange={(e) => set('name', e.target.value)} placeholder="e.g. Spectrum Tech Fest" maxLength={60} />
          </label>

          <div className="row">
            <label className="field">
              <span>Date</span>
              <input type="date" value={input.date} min={todayIso()} onChange={(e) => set('date', e.target.value)} required />
            </label>
            <label className="field">
              <span>Starts</span>
              <input type="time" value={input.startTime} onChange={(e) => set('startTime', e.target.value)} required />
            </label>
            <label className="field">
              <span>Hours</span>
              <input type="number" min={1} max={16} step={0.5} value={input.durationHours} onChange={(e) => set('durationHours', Number(e.target.value))} />
            </label>
          </div>

          <div className="field full">
            <span className="field-label">Guests <b>{input.guests}</b></span>
            <input type="range" min={5} max={1500} step={5} value={input.guests} onChange={(e) => set('guests', Number(e.target.value))} aria-label="Guests" style={{ '--p': `${(input.guests / 1500) * 100}%` } as React.CSSProperties} />
          </div>

          <div className="row">
            <label className="field grow">
              <span>Budget</span>
              <input type="number" min={0} step={500} value={input.budget} onChange={(e) => set('budget', Number(e.target.value))} required />
            </label>
            <label className="field">
              <span>Currency</span>
              <select value={input.currency} onChange={(e) => set('currency', e.target.value)}>
                {CURRENCIES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </label>
          </div>
          <p className="per-guest">≈ <b>{money(perGuest, input.currency)}</b> per guest</p>

          <div className="row">
            <div className="field shrink">
              <span className="field-label">Setting</span>
              <div className="seg">
                {(['indoor', 'outdoor'] as const).map((s) => (
                  <button type="button" key={s} className={input.setting === s ? 'on' : ''} onClick={() => set('setting', s)}>{s}</button>
                ))}
              </div>
            </div>
            <label className="field grow">
              <span>City (optional)</span>
              <input value={input.city} onChange={(e) => set('city', e.target.value)} placeholder="e.g. Pune" maxLength={40} />
            </label>
          </div>

          <label className="field full">
            <span>Anything else? (optional)</span>
            <textarea rows={2} value={input.notes} onChange={(e) => set('notes', e.target.value)} placeholder="e.g. mostly vegetarian, chief guest arrives at 11, need a DJ" maxLength={300} />
          </label>

          <div className="engine">
            <span className="field-label">Brain</span>
            <div className="seg">
              <button type="button" className={engine === 'gemini' ? 'on' : ''} onClick={() => setEngine('gemini')}>Gemini live</button>
              <button type="button" className={engine === 'offline' ? 'on' : ''} onClick={() => setEngine('offline')}>Offline playbook</button>
            </div>
            {engine === 'gemini' && (
              <div className="key-box">
                {ownKey ? (
                  <p className="engine-note"><i className="key-dot" /> Using your own Gemini key.{' '}
                    <button type="button" className="link" onClick={() => { setKey(''); setOwnKey(false); setHasKey(!!getKey()); }}>{hasBuildKey() ? 'Switch back to the demo key' : 'Forget key'}</button>
                  </p>
                ) : hasBuildKey() ? (
                  <p className="engine-note"><i className="key-dot" /> Demo key built in. Just press the button.{' '}
                    <button type="button" className="link" onClick={() => setShowKey((v) => !v)}>{showKey ? 'Cancel' : 'Use my own key'}</button>
                  </p>
                ) : null}
                {!ownKey && (showKey || !hasBuildKey()) && (
                  <input className="key-input" type="password" placeholder="Paste a Gemini API key. It stays in your browser." value={keyDraft} onChange={(e) => setKeyDraft(e.target.value)} autoComplete="off" />
                )}
              </div>
            )}
            {engine === 'offline' && <p className="engine-note">Same three agents, driven by built-in event playbooks. No key needed.</p>}
          </div>

          {errors.length > 0 && <p className="form-error">{errors[0]}</p>}
          <div className="ticket-cut" aria-hidden />
          <Magnetic type="submit" className={`btn--primary btn--wide ${running ? 'is-busy' : ''}`}>
            {running ? 'The trio is working…' : 'Assemble the trio →'}
          </Magnetic>
        </form>

        {/* ---------------- Stage: live agents ---------------- */}
        <div className="stage" id="stage">
          <div className="stage-head">
            <span className={`live-dot ${running ? 'on' : phase === 'done' ? 'ok' : ''}`} /> {running ? 'LIVE — agents at work' : phase === 'done' ? 'Plan approved' : 'Backstage — waiting for a brief'}
            {result && <span className="stage-time">{(result.elapsedMs / 1000).toFixed(1)}s · {result.engine === 'gemini' ? result.model : 'offline'}</span>}
          </div>
          <div className="crew">
            {(['mastermind', 'workhorse', 'advocate'] as const).map((a, i) => (
              <div key={a} className={`crew-member cm-${AGENT_META[a].color} ${active === a ? 'active' : ''} ${phase === 'done' ? 'done' : ''}`}>
                <div className="crew-avatar"><Mascot id={a} active={active === a} /></div>
                <b>{AGENT_META[a].name}</b>
                <small>{active === a ? (a === 'advocate' ? `reviewing · round ${phaseDetail}` : a === 'workhorse' && phase === 'revise' ? 'fixing issues' : 'thinking…') : phase === 'done' ? 'done' : 'idle'}</small>
                {i < 2 && <span className={`crew-link ${(i === 0 && (phase === 'workhorse' || phase === 'advocate' || phase === 'revise' || phase === 'done')) || (i === 1 && (phase === 'advocate' || phase === 'revise' || phase === 'done')) ? 'lit' : ''}`} />}
              </div>
            ))}
            {phase === 'revise' && <div className="sendback">↺ sent back</div>}
          </div>

          {brief && (
            <div className="steps">
              {brief.steps.map((s) => (
                <div key={s.id} className={`step ${doneSteps.includes(s.id) ? 'done' : ''} ${phase === 'workhorse' && phaseDetail === s.id ? 'now' : ''}`}>
                  <span className="step-id">{s.id}</span>
                  <span className="step-title">{s.title}</span>
                  <span className="step-who">→ Workhorse</span>
                </div>
              ))}
            </div>
          )}

          <div className="log" ref={logRef} data-lenis-prevent>
            {log.length === 0 && (
              <div className="log-empty">
                <p>The three agents will talk here while they plan.</p>
                <p className="muted">Fill in the ticket, then hit <b>Assemble the trio</b>.</p>
              </div>
            )}
            {log.map((m) => (
              <div key={m.id} className={`msg msg-${AGENT_META[m.agent].color} tone-${m.tone ?? 'normal'}`}>
                <span className="msg-who">{AGENT_META[m.agent].name}</span>
                <span className="msg-text">{m.text}</span>
              </div>
            ))}
            {running && <div className={`msg typing msg-${active ? AGENT_META[active].color : 'cream'}`}><span /><span /><span /></div>}
          </div>

          {reviews.length > 0 && (
            <div className="rounds">
              {reviews.map((r) => (
                <span key={r.round} className={`round ${r.verdict}`}>R{r.round} · {r.verdict === 'approved' ? '✓' : `${r.issues.filter((i) => i.severity !== 'info').length} issues`} · {r.score}</span>
              ))}
            </div>
          )}
          {error && <p className="form-error">Something broke: {error}</p>}
        </div>
      </div>

      {result && <Results result={result} />}
      {result && (
        <div className="plan-again">
          {IMG['trio-celebrate'] && <img className="celebrate" src={IMG['trio-celebrate']} alt="The trio celebrating the approved plan" />}
          <div className="plan-again-btns">
            <button className="btn-ghost" onClick={() => scrollToId('plan')}>↑ Tweak the brief and run again</button>
            <button className="btn-ghost" onClick={() => go('home', 'agents')}>Meet the agents properly →</button>
          </div>
        </div>
      )}
    </section>
    </div>
  );
}
