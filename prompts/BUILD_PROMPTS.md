# Build prompts

The key prompts I gave the AI coding assistant while building TRIO during the 4-hour build window, in order. The agents' own runtime prompts are in [`src/agents/prompts.ts`](../src/agents/prompts.ts) and summarised in the README.

---

### 1. Kick-off — scope, constraints, deliverables

```text
Build the PromptWars "Agent Trio (AI Event Planner)" project.
User inputs: event type, date, budget, number of guests.
Three agents work as a team to produce a schedule, a budget split and a checklist:
- Mastermind breaks the task into steps and assigns them,
- Workhorse completes each step,
- Devil's Advocate checks for mistakes and risks and sends work back to be fixed.
The goal is a plan that is practical, checked and ready to use.

Constraints:
- Read the hackathon rules first (Devpost + Hack2skill pages) and follow the submission requirements.
- Public GitHub repo, deployed on GitHub Pages (static site, no backend). Never commit API keys.
- Visual style in the spirit of illustrated hackathon sites (warm illustrated scene, mascots, parallax),
  with award-site level animation and effects. Study a few Awwwards winners for motion patterns.
- Custom images will be generated separately: write the image prompts; anything that needs its
  background removed must be rendered on a solid purple background so it can be keyed out.
```

### 2. Architecture decision

```text
Use Gemini (structured JSON output with responseSchema) called from the browser with a user-supplied key,
plus an offline engine that runs the same three-agent loop from built-in event playbooks so the live demo
works for judges without a key. If a Gemini call fails mid-run, fall back to the offline engine for that
step only — never crash the run.
```

### 3. Make the critic trustworthy

```text
LLMs are bad at arithmetic, clock maths and calendar maths. Make Devil's Advocate two-layered:
1) deterministic rule checks in code — budget sums exactly to the limit, contingency ≥ 5 %, no line > 50 %,
   food per guest realistic for the event type, no overlapping slots, setup before / teardown after,
   breaks at least every 3 h, curfew, tasks not in the past or after the event, essentials per event type,
   duplicate tasks, missing owners, outdoor weather backup, safety for big crowds;
2) an LLM judgment review that is TOLD what the code already found so it only adds new issues.
Only blocking issues go back to Workhorse, grouped per area, for at most 3 rounds; after that apply
deterministic repairs so a broken plan can never be shown as approved.
```

### 4. Agent prompt craft

```text
Write the three system prompts with the same structure: ROLE, CONTEXT, TASK, CONSTRAINTS, EXAMPLE,
OUTPUT FORMAT. Put every hard number (start time, duration, exact budget, today's date, event date,
budget per guest) into the request context so no agent has to guess. Tell Workhorse that its output
will be verified by code, and to add up the budget itself before answering. Tell Devil's Advocate to be
fair, not to invent problems, and to return an empty list when the plan is ready.
```

### 5. Speed

```text
The live run is too slow. Use a low thinking level for every agent turn, add a per-call timeout with
model fallback, and let Workhorse build the three independent deliverables in parallel (and fix
multiple sent-back areas in parallel).
```

### 6. Proof that it works

```text
Add unit tests: the critic must catch overspending, a timing clash and tasks dated after the event;
for every event type the full offline loop must end approved, sum exactly to the budget, have no
overlapping slots, no task dated in the past, and the first review must have found something.
```

### 7. Results UX

```text
Results must be ready to use, not just pretty: run-of-show timeline with a day bar, budget donut with
per-guest cost and notes per line, checklist grouped by phase with check-off progress, a risk report
showing what was caught in each round and how it was fixed, plus export to Markdown, .ics calendar,
JSON and print/PDF.
```

### 8. Artwork, separate planner page and page transition

```text
Here are the generated images on a solid #8000FF background. Key out the purple, trim them and wire
them in: sky and venue as parallax layers in the hero, the three mascots in the hero, agent panels,
live stage and footer, the event-type icons in the form tiles and the marquee, the props as floating
parallax objects. Move the planner to its own page (hash route #/plan so it works on GitHub Pages).
Every "Plan an event" button plays a theatre-curtain transition: red velvet halves close, the trio
takes a bow in a spotlight, the page swaps underneath, the curtain opens and the planner's entrance
animation starts as it lifts. Back/forward must play the same transition. Then add more motion:
sweeping stage spotlights, mascots that talk when clicked and lean toward the cursor, a 3D golden
ticket CTA that turns with scroll, scroll-velocity marquee, decoding eyebrow labels, cursor labels,
scroll progress, confetti and an "Approved" stamp when the critic signs off.
```
