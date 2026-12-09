# TRIO — the AI event planner with three agents

> **Plan it. Build it. Break it.** Tell TRIO your event type, date, budget and guest count. Three AI agents work as a team and hand you a **schedule, budget split and checklist** that have already survived an argument.

**Live demo → https://viktor-nedev.github.io/trio-ai-event-planner/**

Built solo for **PromptWars × Syntax Squad** (Hack2skill, 9 Dec 2026) — problem statement *"The Agent Trio (AI Event Planner)"*.

![TRIO hero](docs/hero.jpg)

| Curtain transition to the planner | The planner page |
|---|---|
| ![Theatre-curtain page transition](docs/curtain.jpg) | ![Planner page](docs/planner-page.jpg) |
| **The agents at work** | **The checked plan** |
| ![Live agent stage](docs/planner.jpg) | ![Results](docs/results.jpg) |
| **What the Devil's Advocate caught** | **Approved: the trio celebrates** |
| ![Review rounds and fixed issues](docs/review.jpg) | ![The trio celebrating an approved plan](docs/celebrate.jpg) |

---

## Chosen vertical

**The Agent Trio (AI Event Planner)** — a smart, dynamic assistant persona made of three agents: a strategist that plans, a builder that executes and a critic that checks and sends work back. The user gives the event type, date, budget and guest count; the trio returns a schedule, a budget split and a checklist.

## The problem

Organising a college fest, workshop or birthday means juggling a schedule, a limited budget and dozens of small tasks. Mistakes — overspending, clashing timings, forgotten items — show up too late. A single AI can draft a plan fast, but it rarely catches its own mistakes (ask one for a budget split and it will often sum to 104 %).

## The solution: three agents with opposite jobs

| Agent | Job | What it actually does |
|---|---|---|
| 🦉 **Mastermind** | Strategist | Restates the request with hard numbers, lists its assumptions (lead time, no-shows, weather), sets three priorities, and assigns **three steps** to Workhorse — schedule, budget, checklist — each with the constraints it must respect. |
| 🐴 **Workhorse** | Builder | Completes each step: a minute-level run-of-show with setup and teardown, a budget split that sums **exactly** to the limit with a contingency line, and a dated checklist with one owner per task. |
| 😈 **Devil's Advocate** | Critic | Runs **22 deterministic checks** in code (sums, overlaps, curfews, dates in the past, missing essentials, food per guest, weather backup…) **plus** an LLM judgment review for things code can't see. Anything blocking is **sent back to Workhorse** — only the broken area — for up to 3 rounds until the plan is approved. |

```
 request ──► Mastermind ──brief + 3 steps──► Workhorse ──plan──► Devil's Advocate
                                                 ▲                      │
                                                 └──── issues per area ─┘   (≤ 3 rounds)
                                                                        │
                                                                 approved plan + readiness score
```

Why the critic uses code *and* an LLM: language models are bad at arithmetic, clock maths and calendar maths, and good at judgment. So the hard checks are deterministic (they can't be talked out of a 112 % budget), and the LLM review is told which issues code already found so it only adds new ones.

## Features

- **Live agent stage** — watch the three agents hand work to each other, see each step tick off, and see exactly what the Devil's Advocate sends back in each round. Whoever is working switches to an action pose: Mastermind gets a light bulb over a blueprint, Workhorse hauls boxes, Devil's Advocate reaches for the rubber stamp.
- **Results that are ready to use** — run-of-show timeline, budget donut + per-guest cost, checklist grouped by phase (early prep → after the event) with progress, and a full risk report: a score-climb card per review round, every issue with its fix, a "fixed" badge only when a later round stopped raising it, and Mastermind's assumptions on a blueprint sheet. Every card carries the face of the agent who made it.
- **Export** — copy as Markdown, add the schedule and every task to your calendar (`.ics`), download JSON, or print / save as PDF.
- **Two brains** — *Gemini live* (Gemini 3.5 Flash with structured JSON output) or an *Offline playbook* that runs the same three-agent loop from built-in knowledge for 6 event types. The hosted demo ships with a demo Gemini key, so it runs live with one click; **Use my own key** swaps in yours (kept only in your browser). If a Gemini call fails mid-run, that step falls back to the playbook instead of crashing.
- **Two pages, one show** — the landing page tells the story; the planner lives on its own page (`#/plan`). Every "Plan an event" button closes a theatre curtain over the page, the trio takes a bow, and the curtain opens backstage on the planner. Browser back/forward plays the same transition.
- **Award-site styling** — illustrated festival hero with sweeping stage spotlights (the copy and artwork stay put, so the text is always readable), the three mascots who talk when you poke them, agent panels that swap to the action pose on hover, a dimmed backstage room behind the planner, preloader, smooth scroll, pinned horizontal agent showcase with 3D-tilt mascots, scroll-velocity marquee, scroll-drawn loop diagram, a golden ticket that turns in 3D as you scroll, decoding labels, magnetic buttons, cursor with context labels, scroll progress bar, confetti and an "Approved" stamp when the critic signs off. Respects `prefers-reduced-motion`.

## Key prompts

All agent prompts live in [`src/agents/prompts.ts`](src/agents/prompts.ts). Each follows the same structure — **ROLE → CONTEXT → TASK → CONSTRAINTS → EXAMPLE → OUTPUT FORMAT** — and every response is locked to a JSON schema with Gemini's `responseSchema`, so there is no free-text parsing.

**Mastermind (abridged)**
```text
ROLE  You are MASTERMIND, the lead strategist of an event-planning team of three AI agents.
      You never do the detailed work yourself... DEVIL'S ADVOCATE will later audit the result,
      so your brief must make success measurable.
TASK  1. summary with numbers  2. 3–5 explicit assumptions  3. 3 priorities
      4. exactly three steps (schedule, budget, checklist) assigned to "workhorse", each with the
         hard numbers WORKHORSE must respect (start time, duration, exact budget, today's date).
CONSTRAINTS  Use the per-guest budget to set ambition... If lead time < 14 days, tell WORKHORSE to
      compress the checklist. If outdoor, require a weather backup.
EXAMPLE  Input: birthday, 30 guests, 15000 INR ... Output: {"summary": ..., "steps": [...]}
```

**Workhorse (abridged)**
```text
ROLE  You are WORKHORSE, the builder... DEVIL'S ADVOCATE will check your arithmetic, clock maths
      and dates with code, so precision beats creativity.
TASK  schedule: setup slot ending exactly at start time, back-to-back slots with NO overlaps,
      food/break every ≤ 3 h, teardown at the end.
      budget: 5–9 lines summing EXACTLY to the total, 5–10 % contingency, no line above 50 %.
      checklist: 8–14 dated tasks between today and the event, one owner role each.
CONSTRAINTS  Add the budget amounts yourself before answering... If you receive DEVIL'S ADVOCATE
      feedback, fix EVERY listed issue and keep everything else that was already correct.
```

**Devil's Advocate (abridged)**
```text
ROLE  You are DEVIL'S ADVOCATE, the sceptical reviewer... You are fair: you do not nitpick wording,
      you flag things that would actually hurt the event.
CONTEXT  Code has already run hard checks; their findings are in "rule_findings". Do NOT repeat them.
TASK  Up to 5 NEW issues: severity (critical|warning|info), area, message with specific numbers,
      and one concrete fix WORKHORSE can apply directly.
CONSTRAINTS  If the plan is genuinely ready, return an empty array. Do not invent problems to look busy.
```

Prompts used to build the project (with an AI coding assistant) are in [`prompts/BUILD_PROMPTS.md`](prompts/BUILD_PROMPTS.md); the prompts used to generate the artwork are in [`prompts/IMAGE_PROMPTS.md`](prompts/IMAGE_PROMPTS.md).

## Assumptions

- Budgets are in one currency per event (INR by default, USD/EUR/GBP selectable); amounts are planning estimates, not quotes.
- About 10 % of invited guests do not show up; food is still planned for 95 % of the guest count as a safety margin.
- Tasks need lead time: nothing is scheduled in the past, and with less than 14 days to go the checklist is compressed.
- Outdoor events need a weather backup; events over ~3 hours need a food or break slot; every plan keeps a 5–10 % contingency line.
- Six event types (college fest, workshop, birthday party, wedding, conference, meetup) cover the common cases, each with its own playbook of run-of-show blocks, budget splits and essential tasks.
- The plan runs entirely in the browser: no account, no backend, nothing stored except an optional own API key in localStorage.

## How it's built

- **React + TypeScript + Vite**, deployed as a static site on **GitHub Pages** — no backend.
- **Gemini API** called directly from the browser with structured output (`responseMimeType: application/json` + `responseSchema`), low thinking level for speed, and model fallback (`gemini-3.5-flash → gemini-2.5-flash → gemini-flash-latest`).
- **GSAP + ScrollTrigger + Lenis** for motion.
- **Vitest** tests that prove the loop works: the critic catches overspending, clashes and late tasks, and for every event type the final plan sums exactly to the budget, has no overlapping slots and no critical issues.

```
src/
  agents/
    prompts.ts        system prompts + JSON schemas for the three agents
    orchestrator.ts   the Mastermind → Workhorse → Devil's Advocate loop
    validators.ts     the 22 deterministic checks
    local.ts          offline playbook engine + deterministic repairs
    knowledge.ts      event playbooks (6 types): run-of-show blocks, budget splits, tasks, essentials
    gemini.ts         Gemini REST client with schema output and fallbacks
  components/         landing page, planner, results
scripts/              image generation + purple chroma-key background removal
```

## Run it locally

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # unit tests for the agent loop
npm run build      # production build in dist/
```

**Gemini key:** in the app, *Brain → Gemini live → Use my own key* stores your key only in your browser's localStorage and takes priority over the demo key. For local development put `VITE_GEMINI_API_KEY=...` in `.env.local`. No key is committed to this repository: the hosted demo key lives in an encrypted GitHub Actions secret and is injected only at build time. Without any key, choose *Offline playbook*.

**Deploy:** every push to `main` runs [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) — type-check, tests, build — and publishes the build to GitHub Pages as an artifact, so the repository keeps a single branch.

**Artwork:** generate images from `prompts/IMAGE_PROMPTS.md` on a solid purple background, save them as `assets-raw/<id>.png`, then run `python scripts/remove_bg.py` — it keys out the purple, trims and writes transparent WebP files to `src/assets/img/`, which the site picks up automatically (SVG fallbacks are used for anything missing).

---

#PromptWars #SyntaxSquad #VibeCoding #BuildWithAI #Hack2skill
