import type { RunResult } from './types';
import { KB } from '../agents/knowledge';

export function toMarkdown(r: RunResult) {
  const { input, plan, brief, reviews } = r;
  const last = reviews[reviews.length - 1];
  const lines = [
    `# ${input.name || KB[input.type].label} — event plan`,
    '',
    `**${KB[input.type].label}** · ${input.date} · ${input.startTime} · ${input.guests} guests · ${input.budget} ${input.currency} · ${input.setting}${input.city ? ` · ${input.city}` : ''}`,
    '',
    `> ${brief.summary}`,
    '',
    `Readiness score: **${last?.score ?? '—'}/100** after ${reviews.length} review round(s).`,
    '',
    '## Schedule',
    '| Time | Slot | Owner |',
    '|---|---|---|',
    ...plan.schedule.map((s) => `| ${s.start}–${s.end} | ${s.title} | ${s.owner} |`),
    '',
    '## Budget',
    '| Category | Amount | Note |',
    '|---|---:|---|',
    ...plan.budget.map((b) => `| ${b.category} | ${b.amount} | ${b.note} |`),
    `| **Total** | **${plan.budget.reduce((s, b) => s + b.amount, 0)}** | |`,
    '',
    '## Checklist',
    ...plan.checklist.map((c) => `- [ ] **${c.due}** — ${c.task} _(${c.owner}, ${c.priority})_`),
    '',
    '## Risks the Devil\'s Advocate caught',
    ...reviews.flatMap((rv) => rv.issues.map((i) => `- Round ${rv.round} · ${i.severity} · ${i.area}: ${i.message} → ${i.fix}`)),
  ];
  return lines.join('\n');
}

export function toICS(r: RunResult) {
  const { input, plan } = r;
  const d = input.date.replace(/-/g, '');
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const esc = (s: string) => s.replace(/[,;\\]/g, (m) => `\\${m}`).replace(/\n/g, '\\n');
  const ev = plan.schedule.map((s, i) => [
    'BEGIN:VEVENT',
    `UID:trio-${d}-${i}@trio.plan`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${d}T${s.start.replace(':', '')}00`,
    `DTEND:${s.end < s.start ? d : d}T${s.end.replace(':', '')}00`,
    `SUMMARY:${esc(s.title)}`,
    `DESCRIPTION:${esc(`Owner: ${s.owner}${s.note ? ` — ${s.note}` : ''}`)}`,
    'END:VEVENT',
  ].join('\r\n'));
  const tasks = plan.checklist.map((c, i) => [
    'BEGIN:VEVENT',
    `UID:trio-task-${d}-${i}@trio.plan`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${c.due.replace(/-/g, '')}`,
    `SUMMARY:${esc(`☐ ${c.task}`)}`,
    `DESCRIPTION:${esc(`Owner: ${c.owner} · priority ${c.priority}`)}`,
    'END:VEVENT',
  ].join('\r\n'));
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//trio//event planner//EN', ...ev, ...tasks, 'END:VCALENDAR'].join('\r\n');
}

export function download(name: string, text: string, type: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
