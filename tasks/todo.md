# Force3: Weekly Priority Management App

## Product Vision

Force3 is a discipline tool for leadership teams. It forces leaders to commit to a maximum of 3 priorities each week, define them properly with milestones and approach, then reflect on outcomes. The app embodies a no-nonsense philosophy: plan first, execute with focus, verify results.

---

## Your Voice in Force3

Force3 speaks to your team the way you would. Here's how the app communicates:

### Guiding Principles (What Force3 Teaches)

1. **Plan First, Then Execute**
   > "Write down your priorities before the week starts. If you don't know where you're going, you'll end up somewhere else."

2. **Simplicity Through Constraint**
   > "Three priorities. Not five. Not ten. Three. If everything is a priority, nothing is."

3. **No Lazy Thinking**
   > "What does success look like? If you can't define the milestones, you haven't thought hard enough."

4. **Verify Before Done**
   > "Did you actually complete it, or did you just work on it? There's a difference."

5. **Learn From Patterns**
   > "You've carried this priority forward 3 weeks in a row. Either break it down smaller or admit it's not actually a priority."

6. **Demand Elegance**
   > "Is this the right priority, or just the obvious one? Pause and think."

### Force3's Tone

| Instead of... | Force3 says... |
|---------------|----------------|
| "Great job!" | "Completed. What did you learn?" |
| "You might want to consider..." | "You've missed this 3 times. Change your approach." |
| "Please enter your priorities" | "What are your 3 priorities this week?" |
| "Task completed successfully" | "Done. 2 of 3 completed this week." |
| "Would you like to add more?" | "You have 2 priorities. Add a third or start the week." |

### Example Prompts in Force3

**Start of Week:**
> "Week of Feb 3-9. Last week you completed 2 of 3 priorities. 'Q1 Roadmap' has been carried forward twice—either finish it this week or break it into smaller pieces. What are your priorities?"

**Defining a Priority:**
> "What does success look like for this priority? Define 1-5 concrete milestones. No milestones = fuzzy thinking."

**Mid-Week Dashboard:**
> "Day 3 of 5. Priority 1 is still 'not started.' You have 2 days left."

**When Marking Complete:**
> "Before marking this complete: Did you achieve the outcome, or just do some work? Be honest."

**End of Week Reflection:**
> "Time to reflect. For each priority: What actually happened? What did you learn? Should this carry forward?"

**Pattern Detection:**
> "You set 3 priorities but average 1.5 completed. Consider setting 2 next week and finishing both."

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
  milestones: Milestone[]
  approach: string | null (max 500 chars)
  status: 'not_started' | 'in_progress' | 'completed' | 'blocked'
  notes: Note[]
  outcome: 'completed' | 'partial' | 'blocked' | 'dropped' | null
  learnings: string | null
  carryForward: boolean
  carryCount: number (how many times carried)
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
│  │Set 1-3 │     │                    │     │ Review outcomes │  │
│  │priority│     │ - Track milestones │     │ Capture learns  │  │
│  │        │     │ - Add notes        │     │ Carry forward?  │  │
│  └────────┘     │ - See insights     │     └────────┬────────┘  │
│                 └────────────────────┘              │            │
│                                                     ▼            │
│                                              ┌─────────────┐     │
│                                              │   SUMMARY   │     │
│                                              │             │     │
│                                              │ Week stats  │     │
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
  - [ ] Title input with guidance
  - [ ] Milestone list (add/remove)
  - [ ] Approach textarea
- [ ] Priority validation (1-3 required)
- [ ] Confirmation screen with lock warning
- [ ] Week activation (planning → active)

### Phase 3: Dashboard
- [ ] Active week view with day indicator
- [ ] Priority cards (expandable)
- [ ] Milestone checkboxes
- [ ] Add note functionality
- [ ] Mark as blocked functionality
- [ ] Status updates (not_started → in_progress → completed)

### Phase 4: Reflection
- [ ] End of week trigger (Friday detection)
- [ ] Priority reflection form
  - [ ] Outcome selector (completed/partial/blocked/dropped)
  - [ ] Learnings textarea
  - [ ] Carry forward toggle
- [ ] Week summary screen
- [ ] Archive week to history

### Phase 5: Intelligence
- [ ] History screen with past weeks
- [ ] Completion rate calculation
- [ ] Pattern detection
  - [ ] Frequently carried priorities
  - [ ] Optimal priority count
  - [ ] Completion trends
- [ ] Insight cards on dashboard

### Phase 6: Polish
- [ ] Empty states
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

## Review Section

*To be filled after implementation*

- [ ] All screens functional
- [ ] Weekly cycle works end-to-end
- [ ] Data persists correctly
- [ ] Patterns detected accurately
- [ ] Voice/tone matches spec
