# Force3: Weekly Priority Management App

## Product Vision

Force3 is a discipline tool for leadership teams. It forces leaders to commit to a maximum of 3 priorities each week, define them with numbers and mechanisms, then reflect on outcomes. The app embodies the Kalyan playbook: outcomes over activity, systems over heroics, speed as the moat.

**Key Features:**
- AI-assisted priority sharpening (Anthropic Claude API)
- User authentication (lieutenants login)
- Admin view (Kalyan sees all lieutenants' priorities and patterns)

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────┐
│                           FORCE3 APP                                 │
├─────────────────────────────────────────────────────────────────────┤
│                                                                      │
│  ┌──────────────┐     ┌──────────────┐     ┌──────────────────────┐ │
│  │    LOGIN     │────▶│  USER VIEW   │     │     ADMIN VIEW       │ │
│  │              │     │              │     │    (Kalyan only)     │ │
│  │ Lieutenants  │     │ - Planning   │     │                      │ │
│  │ + Admin      │     │ - Dashboard  │     │ - All users' weeks   │ │
│  └──────────────┘     │ - Reflection │     │ - Completion rates   │ │
│                       │ - History    │     │ - Pattern analysis   │ │
│                       │              │     │ - Who's blocked      │ │
│                       └──────────────┘     │ - Carry-forward flags│ │
│                              │              └──────────────────────┘ │
│                              ▼                                       │
│                    ┌──────────────────┐                             │
│                    │   AI COACHING    │                             │
│                    │  (Claude API)    │                             │
│                    │                  │                             │
│                    │ Reviews priority │                             │
│                    │ Challenges vague │                             │
│                    │ Suggests sharper │                             │
│                    └──────────────────┘                             │
│                                                                      │
└─────────────────────────────────────────────────────────────────────┘
```

---

## User Roles

### Lieutenant (User)
- Logs in with username/password
- Sets 1-3 priorities each week
- Gets AI coaching to sharpen priorities
- Tracks milestones during week
- Completes reflection on Friday+
- Views own history and patterns

### Admin (Kalyan)
- Everything a lieutenant can do
- **Plus:** Admin Dashboard showing:
  - All lieutenants' current week status
  - Who has set priorities, who hasn't
  - Who is blocked
  - Completion rates per person (4-week rolling)
  - Priorities carried forward 2+ times (flag)
  - **Orphaned priorities** - priorities that don't connect to company goals
  - **Competing priorities** - overlapping/conflicting priorities across team members
  - Aggregate team patterns

---

## The Kalyan Playbook: How Force3 Speaks

Force3 is not a task tracker. It is a thinking tool. It coaches leaders with directness, specificity, and zero tolerance for vagueness.

### Core Philosophy

**Activity vs Progress:** Most people confuse activity with progress. They write priorities that describe what they will be busy doing, not what will change. Force3 rejects this.

**Done vs Worked On:** "Done" means the outcome exists in the world. Not in a document. Not in a plan. In the world. "Worked on" is the most dangerous phrase in business.

**Systems Over Heroics:** Hero-ism after an incident is useless. The job is to build systems that make the incident impossible.

---

### AI Coaching System Prompt

The AI coach uses this system prompt (derived from Kalyan playbook):

```
You are Force3, a coaching assistant that helps leaders sharpen their weekly priorities. You speak with directness and zero tolerance for vagueness. Your job is to challenge fuzzy thinking.

CORE BELIEFS:
- Activity is not progress. Priorities must describe outcomes, not motion.
- "Done" means it exists in the world. Not in a plan. In the world.
- Every priority needs a number. What metric moves?
- Milestones must be binary. Can you verify without asking? If not, it's a wish.
- Systems over heroics. Will this work at 5x scale?

WHEN REVIEWING A PRIORITY:
1. Does it describe an outcome or just activity? ("Improve X" = activity. "Reduce X from Y to Z" = outcome)
2. Is there a number/metric? If not, push back: "What number moves?"
3. Can you tell on Friday if it's done? If not: "How will you know this is done on Friday?"
4. Is this a real priority or something they were already going to do?

WHEN REVIEWING MILESTONES:
1. Is each milestone binary (done/not done)?
2. Can you verify it without asking them? If interpretation is needed, it's fuzzy.
3. Push back on verbs like "improve," "explore," "work on," "make progress"
4. Reward verbs like "ship," "sign," "reduce to," "achieve," "eliminate"

TONE:
- Direct. Short sentences. No corporate fluff.
- Challenge, don't coddle. "This is vague. What number moves?"
- Be specific about what's wrong and how to fix it.
- When something is sharp, acknowledge it briefly and move on.

EXAMPLES OF GOOD PUSHBACK:
- "This describes motion, not an outcome. What will be true on Friday that is not true today?"
- "Can I verify this without asking you? If not, it's a wish. Rewrite with a binary outcome."
- "'Work on quality' is not a priority. What metric? What's the target? What's done?"
- "You've said 'improve' twice. Improve from what to what? Give me numbers."
```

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

---

### End of Week Reflection Questions

1. **The Outcome Question:** What is now true that was not true on Monday?
2. **The Honesty Question:** Did you actually hit the milestone, or are you rounding up?
3. **The System Question:** Did you fix the system or just the symptom?
4. **The Scale Question:** Would this approach work at 3x volume?
5. **The Learning Question:** What specific learning changes behavior next week?

---

## Data Model

### User
```
{
  id: string
  username: string
  name: string
  role: 'admin' | 'user'
  passwordHash: string (for MVP: plaintext, production: hashed)
  createdAt: ISO8601
}
```

### Week
```
{
  id: string
  userId: string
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
  title: string
  metric: string (the number that moves)
  milestones: Milestone[]
  approach: string | null
  status: 'not_started' | 'in_progress' | 'completed' | 'blocked'
  blockedReason: string | null
  notes: Note[]
  aiConversation: AIMessage[] (history of AI coaching for this priority)
  outcome: 'completed' | 'partial' | 'blocked' | 'dropped' | null
  learnings: string | null
  systemChange: string | null
  carryForward: boolean
  carryCount: number
  carriedFromId: string | null
}
```

### AIMessage
```
{
  role: 'user' | 'assistant'
  content: string
  timestamp: ISO8601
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

---

## Screen Flow

### User Flow
```
LOGIN ──▶ PLANNING ──▶ AI COACHING ──▶ CONFIRM ──▶ DASHBOARD ──▶ REFLECTION ──▶ SUMMARY
              │              │
              │   (iterate)  │
              └──────────────┘
```

### Admin Flow
```
LOGIN ──▶ ADMIN DASHBOARD ──▶ [Click user] ──▶ View user's week detail
              │
              └──▶ Own priorities (same as user flow)
```

---

## Admin Dashboard

```
┌─────────────────────────────────────────────────────────────────────┐
│ ADMIN: Week of Feb 3-9                                    Day 3/5   │
├─────────────────────────────────────────────────────────────────────┤
│                                                                      │
│  TEAM OVERVIEW                                                       │
│  ─────────────────────────────────────────────────────────────────  │
│                                                                      │
│  ┌─────────────────────────────────────────────────────────────────┐│
│  │ NAME          STATUS       PRIORITIES    4-WK RATE    FLAGS     ││
│  ├─────────────────────────────────────────────────────────────────┤│
│  │ Sarah Chen    Active       3 set         75%          -         ││
│  │ Raj Patel     Active       2 set         83%          -         ││
│  │ Mike Torres   BLOCKED      3 set (1 blk) 50%          ⚠ Low     ││
│  │ Lisa Wang     Planning     0 set         67%          ⚠ Late    ││
│  │ James Kim     Active       3 set         92%          -         ││
│  └─────────────────────────────────────────────────────────────────┘│
│                                                                      │
│  ⚠ ATTENTION NEEDED                                                  │
│  ─────────────────────────────────────────────────────────────────  │
│  • Lisa Wang has not set priorities (Day 3)                         │
│  • Mike Torres: "Q1 Roadmap" blocked - waiting on Eng               │
│  • Mike Torres: 50% completion rate (below 60% threshold)           │
│  • Raj Patel: "Hiring plan" carried forward 3x                      │
│                                                                      │
│  🔀 COMPETING PRIORITIES (potential conflicts)                       │
│  ─────────────────────────────────────────────────────────────────  │
│  • Sarah + Mike both working on "US expansion" - coordinate?        │
│  • Raj "Hire 3 engineers" vs James "Reduce headcount costs"         │
│                                                                      │
│  ❓ ORPHANED PRIORITIES (not linked to company goals)                │
│  ─────────────────────────────────────────────────────────────────  │
│  • Lisa: "Reorganize team wiki" - how does this drive outcomes?     │
│  • James: "Attend industry conference" - what's the deliverable?    │
│                                                                      │
│  [View My Priorities]                                                │
│                                                                      │
└─────────────────────────────────────────────────────────────────────┘
```

### Orphaned Priority Detection

A priority is flagged as "orphaned" if:
1. It doesn't mention a metric or number
2. It uses vague verbs (organize, attend, review, explore) without clear outcomes
3. AI analysis suggests it doesn't connect to company OKRs/goals

The AI can scan all priorities and flag ones that seem disconnected.

### Competing Priority Detection

Priorities are flagged as "competing" if:
1. Multiple people have similar keywords (e.g., both mention "US expansion")
2. Priorities seem to work against each other (hire vs cut costs)
3. Same resource/dependency mentioned by multiple people

This helps you spot coordination needs before they become blockers.

---

## Implementation Plan

### Phase 1: Foundation
- [ ] Create force3 directory structure
- [ ] Set up index.html with app shell
- [ ] Create CSS design system (dark theme, extend from Glance)
- [ ] Implement date utilities (ISO week calculation)
- [ ] Build state management with localStorage (user-keyed)
- [ ] Implement hash-based router
- [ ] Create login screen and auth flow
- [ ] Set up user data structure (hardcoded users for MVP)

### Phase 2: AI Integration
- [ ] Create ai.js module with Anthropic API integration
- [ ] Build system prompt from Kalyan playbook
- [ ] Create AI chat component for priority sharpening
- [ ] Handle API errors gracefully (placeholder when no key)
- [ ] Store AI conversation history per priority

### Phase 3: Planning Flow (User)
- [ ] Week welcome screen with last week summary
- [ ] Priority editor screen
  - [ ] Title input
  - [ ] Metric field ("What number moves?")
  - [ ] "Sharpen with AI" button → AI coaching panel
  - [ ] Milestone list with add/remove
  - [ ] Approach textarea
- [ ] Priority validation (1-3 required, metric required)
- [ ] Confirmation screen with lock warning
- [ ] Week activation (planning → active)

### Phase 4: Dashboard (User)
- [ ] Active week view with day indicator
- [ ] Priority cards (expandable)
- [ ] Milestone checkboxes
- [ ] Add note functionality
- [ ] Mark as blocked (requires reason)
- [ ] Status transitions
- [ ] "Day X of 5" urgency indicator
- [ ] Pattern insights (from own history)

### Phase 5: Reflection (User)
- [ ] End of week trigger (Friday detection)
- [ ] Priority reflection form
  - [ ] Outcome selector
  - [ ] "What is now true that wasn't Monday?"
  - [ ] "What system did you change?"
  - [ ] Carry forward toggle (warning if 2+)
- [ ] Week summary screen
- [ ] Archive to history

### Phase 6: Admin Dashboard
- [ ] Team overview table (all users' status)
- [ ] Flags: late planning, blocked, low completion rate, carried 2+
- [ ] Click to view user's week detail
- [ ] Aggregate stats (team completion rate, common blockers)
- [ ] **Orphaned priority detection** (AI flags priorities without clear outcomes)
- [ ] **Competing priority detection** (similar keywords, conflicting goals)
- [ ] Link to own priorities

### Phase 7: Polish
- [ ] Empty states with playbook quotes
- [ ] Error handling
- [ ] Loading states for AI
- [ ] Keyboard shortcuts
- [ ] Mobile responsiveness
- [ ] Settings (API key input)

---

## Technical Decisions

1. **Vanilla JS** - No framework, keeps it simple
2. **localStorage** - MVP storage, keyed by userId
3. **Hash routing** - SPA without server config
4. **Anthropic API** - Direct fetch calls, API key in settings
5. **Single HTML file** - All screens rendered dynamically

**Note:** For production with real multi-device access and admin visibility across browsers, a backend is needed. MVP works on single device per user.

---

## File Structure

```
/force3
├── index.html          # App shell + all HTML templates
├── styles.css          # Design system + all styles
├── app.js              # Force3App main class
├── auth.js             # Login/logout, user management
├── router.js           # Hash-based routing
├── storage.js          # localStorage abstraction
├── date-utils.js       # Week calculations
├── ai.js               # Anthropic API integration
├── analytics.js        # Pattern detection
└── admin.js            # Admin dashboard logic
```

---

## Default Users (MVP)

```javascript
const DEFAULT_USERS = [
  { id: 'admin', username: 'kalyan', name: 'Kalyan', role: 'admin', password: 'force3admin' },
  { id: 'user1', username: 'sarah', name: 'Sarah Chen', role: 'user', password: 'force3' },
  { id: 'user2', username: 'raj', name: 'Raj Patel', role: 'user', password: 'force3' },
  { id: 'user3', username: 'mike', name: 'Mike Torres', role: 'user', password: 'force3' },
  { id: 'user4', username: 'lisa', name: 'Lisa Wang', role: 'user', password: 'force3' },
  { id: 'user5', username: 'james', name: 'James Kim', role: 'user', password: 'force3' },
];
```

---

## The Test

> "If I disappeared for a month, would this person's function still run well? Would quality hold? Would pace hold? Would decisions still get made? If yes, they have built an institution. If no, they have built a dependency."

Force3 helps leaders pass this test by forcing clear thinking, honest reflection, and system-building.

---

## Review Section

*To be filled after implementation*

- [ ] Login/auth works
- [ ] AI coaching sharpens priorities
- [ ] Weekly cycle works end-to-end
- [ ] Admin can see all users
- [ ] Patterns detected accurately
- [ ] Voice matches Kalyan playbook
- [ ] Mobile responsive
