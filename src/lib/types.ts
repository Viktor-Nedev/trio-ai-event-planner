export type EventType = 'fest' | 'workshop' | 'birthday' | 'wedding' | 'conference' | 'meetup';
export type AgentId = 'mastermind' | 'workhorse' | 'advocate' | 'system';
export type Area = 'schedule' | 'budget' | 'checklist';

export interface EventInput {
  type: EventType;
  name: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:MM
  durationHours: number;
  budget: number;
  currency: string;
  guests: number;
  setting: 'indoor' | 'outdoor';
  city: string;
  notes: string;
}

export interface Step {
  id: string;
  area: Area;
  title: string;
  assignee: 'workhorse';
  instructions: string;
}

export interface Brief {
  summary: string;
  assumptions: string[];
  priorities: string[];
  steps: Step[];
}

export interface ScheduleItem {
  start: string; // HH:MM
  end: string; // HH:MM
  title: string;
  kind: 'setup' | 'program' | 'break' | 'food' | 'wrapup';
  owner: string;
  note?: string;
}

export interface BudgetLine {
  category: string;
  amount: number;
  note: string;
}

export interface ChecklistItem {
  task: string;
  due: string; // YYYY-MM-DD
  owner: string;
  priority: 'high' | 'medium' | 'low';
  category: string;
}

export interface Plan {
  schedule: ScheduleItem[];
  budget: BudgetLine[];
  checklist: ChecklistItem[];
}

export interface Issue {
  id: string;
  severity: 'critical' | 'warning' | 'info';
  area: Area;
  message: string;
  fix: string;
  source: 'rule' | 'ai';
}

export interface Review {
  round: number;
  verdict: 'approved' | 'revise';
  score: number;
  issues: Issue[];
}

export interface LogEntry {
  id: number;
  agent: AgentId;
  text: string;
  tone?: 'normal' | 'good' | 'bad' | 'handoff';
  at: number;
}

export interface RunResult {
  input: EventInput;
  brief: Brief;
  plan: Plan;
  reviews: Review[];
  engine: 'gemini' | 'offline';
  model?: string;
  elapsedMs: number;
}

export type Phase = 'idle' | 'mastermind' | 'workhorse' | 'advocate' | 'revise' | 'done' | 'error';

export interface RunHooks {
  log: (agent: AgentId, text: string, tone?: LogEntry['tone']) => void;
  phase: (p: Phase, detail?: string) => void;
  brief: (b: Brief) => void;
  stepDone: (stepId: string) => void;
  review: (r: Review) => void;
}
