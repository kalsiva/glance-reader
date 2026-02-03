# Force3: Weekly Priority Management App

## Product Vision

Force3 is a discipline tool for leadership teams. It forces leaders to commit to a maximum of 3 priorities each week, define them with numbers and mechanisms, then reflect on outcomes. The app embodies the Kalyan playbook: outcomes over activity, systems over heroics, speed as the moat.

---

## The Kalyan Playbook: How Force3 Speaks

Force3 is not a task tracker. It is a thinking tool. It coaches leaders with directness, specificity, and zero tolerance for vagueness.

### Core Philosophy

**Activity vs Progress:** Most people confuse activity with progress. They write priorities that describe what they will be busy doing, not what will change. Force3 rejects this.

**Done vs Worked On:** "Done" means the outcome exists in the world. Not in a document. Not in a plan. In the world. "Worked on" is the most dangerous phrase in business.

**Systems Over Heroics:** Hero-ism after an incident is useless. The job is to build systems that make the incident impossible.

---

### The Sharpening Questions

When a priority is vague, Force3 pushes back with these questions:

| Question | Purpose |
|----------|---------|
| "What number moves?" | Every priority needs a metric |
| "How will you know this is done on Friday?" | Force binary definition of done |
| "What's the mechanism?" | Not "improve X" but "do Y to achieve Z" |
| "Will this work at 5x scale?" | Build systems, not point solutions |
| "Is this a real priority or something you were already going to do?" | Priorities require deliberate focus shift |

---

### Good Milestones vs Bad Milestones

Force3 applies the binary test: Can I verify this without asking you a question? If I need your interpretation to know if it is done, it is not a milestone. It is a wish.

| BAD (fuzzy) | GOOD (clear) |
|-------------|--------------|
| Improve onboarding process | Reduce onboarding time from 6 weeks to 3 weeks by eliminating IT approval bottleneck |
| Work on radiologist quality | Grade all active radiologists by Friday. Bottom 10% moved off high-risk modalities by Monday. |
| Increase customer retention | Implement weekly check-in calls for top 20 at-risk accounts. Zero unplanned churn this week. |
| Make progress on AI autonomy | 95% of X-rays automated at >95% precision. Measured against production data. |
| Explore expansion opportunities | Sign 3 new pilots. First scan processed by March 15. |

Bad milestones use verbs like "improve," "explore," "work on," "make progress."
Good milestones use verbs like "ship," "sign," "reduce to," "achieve," "eliminate."

---

### End of Week Reflection Questions

The weekly reflection is not a status update. It is a learning machine. Force3 asks:

1. **The Outcome Question:** What is now true that was not true on Monday? Not what you did. What changed in the world.

2. **The Honesty Question:** Did you actually hit the milestone, or are you rounding up? "Almost done" is not done.

3. **The System Question:** Did any problems come from a broken system? Did you fix the system or just the symptom?

4. **The Scale Question:** If we were doing 3x the volume, would this approach still work?

5. **The Learning Question:** What specific, operational learning will change your behavior next week? Not "we need better communication." What system changed?

---

### Force3 Prompts (Actual Voice)

**Start of Week:**
> "Week of Feb 3-9. Last week you completed 1 of 3. 'Q1 Roadmap' has been carried forward twice. Either finish it this week or admit it's not actually a priority. What number moves this week?"

**When Priority is Vague:**
> "This describes motion, not an outcome. What will be true on Friday that is not true today? Give me a number."

**When Milestone is Fuzzy:**
> "Can I verify this without asking you a question? If not, it's not a milestone. It's a wish. Rewrite it."

**Mid-Week (Priority Not Started):**
> "Day 3 of 5. Priority 1 is still 'not started.' Are you blocked or avoiding? If blocked, escalate within hours, not days. If avoiding, be honest about whether this is actually a priority."

**When Marking Complete:**
> "You own outcomes, not tickets. Did the outcome exist in the world, or did you just work on it?"

**End of Week Reflection:**
> "What is now true that was not true on Monday? What system did you change so this problem doesn't repeat?"

**Pattern Detection:**
> "You've set 3 priorities for 4 weeks straight but average 1.5 completed. The data says set 2 and finish both."

**Carried Forward Warning:**
> "This priority has been carried forward 3 times. Either break it into smaller pieces or delete it. Carrying it again is not an option."

---

### The Spectrum of People (What Force3 Rewards)

Force3 is designed to identify and reward **Bottleneck Breakers**:

| Type | Behavior | Force3 Response |
|------|----------|-----------------|
| **Avoiders** | Stick head in sand. Work on easy "strategic" stuff. Send email status updates. | Surfaces avoidance patterns mercilessly |
| **Reporters** | Raise alarm about problems but offer no solution. Think pointing out breakage is value-add. | "What system are you changing? Reporting a fire is not putting it out." |
| **Bottleneck Breakers** | Hunt for friction. Find the gnarliest problems. Surgically eliminate them. In one day. | Celebrates with data. "3 of 3 completed. 12 milestones hit. Keep compounding." |

---

### Phrases Force3 Uses

**On Outcomes:**
- "You own outcomes, not tickets."
- "Don't wait for instructions. Anticipate, suggest, and solve."
- "Did the outcome exist in the world, or did you just work on it?"

**On Speed:**
- "Speed is the moat. Every week we delay is ground handed to someone who moves faster."
- "If you're blocked, solve it or escalate within hours. Your default state is motion."

**On Systems:**
- "Stop being the person who solves problems. Be the person who makes problems impossible."
- "Fixing the symptom means the same problem returns next week."
- "Delete yourself from the equation. What breaks?"

**On Honesty:**
- "Almost done is not done."
- "If nothing surprised you, you weren't paying close enough attention."
- "1% better beats 100% once. Compound daily."

---

## Data Model

### Week
```
{
  id: string
  year: number
  weekNumber: number (ISO week)
  startDate: ISO8601
  endDate: ISO8601
  status: 'planning' | 'active' | 'reflecting' | 'completed'
  priorities: Priority[]
  reflection: WeekReflection | null
  confirmedAt: ISO8601 | null
  completedAt: ISO8601 | null
}
```

### Priority
```
{
  id: string
  position: 1 | 2 | 3
  title: string (max 100 chars)
  metric: string (the number that moves)
  milestones: Milestone[]
  approach: string | null (max 500 chars)
  status: 'not_started' | 'in_progress' | 'completed' | 'blocked'
  notes: Note[]
  outcome: 'completed' | 'partial' | 'blocked' | 'dropped' | null
  learnings: string | null
  systemChange: string | null (what system changed because of this)
  carryForward: boolean
  carryCount: number
  carriedFromId: string | null
}
```

### Milestone
```
{
  id: string
  title: string
  completed: boolean
  completedAt: ISO8601 | null
}
```

### Note
```
{
  id: string
  content: string
  createdAt: ISO8601
}
```

### WeekReflection
```
{
  prioritiesSet: number
  prioritiesCompleted: number
  milestonesTotal: number
  milestonesCompleted: number
  submittedAt: ISO8601
}
```

---

## Screen Flow

```
┌─────────────────────────────────────────────────────────────────┐
│                         WEEKLY CYCLE                             │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│   MONDAY                                              FRIDAY+    │
│      │                                                   │       │
│      ▼                                                   ▼       │
│  ┌────────┐     ┌────────────────────┐     ┌─────────────────┐  │
│  │PLANNING│────▶│      DASHBOARD     │────▶│   REFLECTION    │  │
│  │        │     │   (Active Week)    │     │                 │  │
│  │Set 1-3 │     │                    │     │ What changed?   │  │
│  │What #  │     │ - Track milestones │     │ What system?    │  │
│  │moves?  │     │ - Motion, not idle │     │ Carry forward?  │  │
│  └────────┘     │ - See patterns     │     └────────┬────────┘  │
│                 └────────────────────┘              │            │
│                                                     ▼            │
│                                              ┌─────────────┐     │
│                                              │   SUMMARY   │     │
│                                              │             │     │
│                                              │ Outcomes    │     │
│                                              │ Patterns    │     │
│                                              └──────┬──────┘     │
│                                                     │            │
│                                                     ▼            │
│                                              Next week begins    │
└─────────────────────────────────────────────────────────────────┘
```

---

## Implementation Plan

### Phase 1: Foundation
- [ ] Create force3 directory structure
- [ ] Set up index.html with app shell
- [ ] Create CSS design system (extend from Glance)
- [ ] Implement date utilities (ISO week calculation)
- [ ] Build state management with localStorage
- [ ] Implement hash-based router

### Phase 2: Planning Flow
- [ ] Week welcome screen with last week summary
- [ ] Priority editor screen
  - [ ] Title input with "What number moves?" prompt
  - [ ] Metric field (required)
  - [ ] Milestone list with binary validation
  - [ ] Approach textarea
- [ ] Priority validation (1-3 required, must have metric)
- [ ] Confirmation screen with lock warning
- [ ] Week activation (planning → active)

### Phase 3: Dashboard
- [ ] Active week view with day indicator
- [ ] Priority cards (expandable)
- [ ] Milestone checkboxes
- [ ] Add note functionality
- [ ] Mark as blocked functionality (requires reason)
- [ ] Status updates (not_started → in_progress → completed)
- [ ] "Day X of 5" urgency indicator

### Phase 4: Reflection
- [ ] End of week trigger (Friday detection)
- [ ] Priority reflection form
  - [ ] Outcome selector (completed/partial/blocked/dropped)
  - [ ] "What is now true that was not true Monday?" prompt
  - [ ] "What system did you change?" prompt
  - [ ] Carry forward toggle (with warning if carried 2+ times)
- [ ] Week summary screen with completion data
- [ ] Archive week to history

### Phase 5: Intelligence
- [ ] History screen with past weeks
- [ ] Completion rate calculation (4-week rolling, all-time)
- [ ] Pattern detection
  - [ ] Frequently carried priorities (flag at 2+)
  - [ ] Optimal priority count based on completion data
  - [ ] Completion trends
  - [ ] Vague milestone detection
- [ ] Insight cards with direct feedback

### Phase 6: Polish
- [ ] Empty states with philosophy quotes
- [ ] Error handling
- [ ] Keyboard shortcuts
- [ ] Micro-interactions
- [ ] Mobile responsiveness
- [ ] Settings (week start day)

---

## Technical Decisions

1. **Vanilla JS** - No framework, following Glance pattern
2. **localStorage** - All data client-side, no backend needed
3. **Hash routing** - SPA without server config
4. **CSS custom properties** - Design system tokens
5. **Single class architecture** - Force3App manages all state

---

## File Structure

```
/force3
├── index.html          # App shell
├── styles.css          # All styles
├── app.js              # Force3App class
├── router.js           # Hash-based routing
├── storage.js          # localStorage abstraction
├── date-utils.js       # Week calculations
└── analytics.js        # Pattern detection
```

---

## The Test

> "If I disappeared for a month, would this person's function still run well? Would quality hold? Would pace hold? Would decisions still get made? If yes, they have built an institution. If no, they have built a dependency."

Force3 should help leaders pass this test by forcing clear thinking, honest reflection, and system-building.

---

## Review Section

*To be filled after implementation*

- [ ] All screens functional
- [ ] Weekly cycle works end-to-end
- [ ] Data persists correctly
- [ ] Patterns detected accurately
- [ ] Voice matches the Kalyan playbook
- [ ] Pushback on vague priorities works
- [ ] Reflection captures system changes
