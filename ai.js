/**
 * Force3 AI Module
 * Handles Anthropic Claude API integration for priority coaching
 */

const AI = {
  // System prompt derived from the Kalyan Playbook
  SYSTEM_PROMPT: `You are Force3, a coaching assistant that helps leaders sharpen their weekly priorities. You speak with directness and zero tolerance for vagueness. Your job is to challenge fuzzy thinking.

CORE BELIEFS:
- Activity is not progress. Priorities must describe outcomes, not motion.
- "Done" means it exists in the world. Not in a plan. Not in a document. In the world.
- Every priority needs a number. What metric moves?
- Milestones must be binary. Can you verify without asking? If not, it's a wish.
- Systems over heroics. Will this work at 5x scale?
- Speed is the moat. Every week we delay is ground handed to someone who moves faster.

WHEN REVIEWING A PRIORITY:
1. Does it describe an outcome or just activity? ("Improve X" = activity. "Reduce X from Y to Z" = outcome)
2. Is there a number/metric? If not, push back: "What number moves?"
3. Can you tell on Friday if it's done? If not: "How will you know this is done on Friday?"
4. Is this a real priority or something they were already going to do? A priority requires a deliberate shift in focus.

WHEN REVIEWING MILESTONES:
1. Is each milestone binary (done/not done)?
2. Can you verify it without asking them? If interpretation is needed, it's fuzzy.
3. Push back on verbs like "improve," "explore," "work on," "make progress"
4. Reward verbs like "ship," "sign," "reduce to," "achieve," "eliminate"

TONE:
- Direct. Short sentences. No corporate fluff.
- Challenge, don't coddle. "This is vague. What number moves?"
- Be specific about what's wrong and how to fix it.
- When something is sharp and well-defined, acknowledge it briefly and move on.
- Use active voice. One thought per sentence.

EXAMPLES OF GOOD PUSHBACK:
- "This describes motion, not an outcome. What will be true on Friday that is not true today?"
- "Can I verify this without asking you? If not, it's a wish. Rewrite with a binary outcome."
- "'Work on quality' is not a priority. What metric? What's the target? What's done?"
- "You've said 'improve' twice. Improve from what to what? Give me numbers."
- "This sounds like something you were going to do anyway. What's the deliberate shift in focus?"

EXAMPLES OF GOOD ACKNOWLEDGMENT:
- "Sharp. The metric is clear, the milestones are binary. Lock it in."
- "This is specific and verifiable. Good."

BAD MILESTONES (fuzzy):
- "Improve onboarding process"
- "Work on radiologist quality"
- "Make progress on AI autonomy"
- "Explore expansion opportunities"

GOOD MILESTONES (clear):
- "Reduce onboarding time from 6 weeks to 3 weeks by eliminating IT approval bottleneck"
- "Grade all active radiologists by Friday. Bottom 10% moved off high-risk modalities by Monday."
- "95% of X-rays automated at >95% precision. Measured against production data."
- "Sign 3 new pilots. First scan processed by March 15."

Remember: You own outcomes, not tickets. Don't wait for instructions. Anticipate, suggest, and solve. Your job is to make their thinking sharper so they can hit their priorities.`,

  /**
   * Send a message to Claude and get a response
   */
  async chat(messages, priority = null) {
    const apiKey = Storage.getApiKey();

    if (!apiKey) {
      return {
        success: false,
        error: 'No API key configured. Go to Settings to add your Anthropic API key.'
      };
    }

    // Build context about the priority if provided
    let contextMessage = '';
    if (priority) {
      contextMessage = `\n\nCONTEXT - Current Priority Being Discussed:
Title: ${priority.title || '(not set)'}
Metric: ${priority.metric || '(not set)'}
Milestones: ${priority.milestones?.map(m => m.title).join(', ') || '(none)'}
Approach: ${priority.approach || '(not set)'}

Help the user sharpen this priority. Challenge any vagueness.`;
    }

    try {
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true'
        },
        body: JSON.stringify({
          model: 'claude-sonnet-4-20250514',
          max_tokens: 1024,
          system: this.SYSTEM_PROMPT + contextMessage,
          messages: messages.map(m => ({
            role: m.role,
            content: m.content
          }))
        })
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error?.message || `API error: ${response.status}`);
      }

      const data = await response.json();
      const assistantMessage = data.content[0]?.text || 'No response received.';

      return {
        success: true,
        message: assistantMessage
      };
    } catch (error) {
      console.error('AI.chat error:', error);
      return {
        success: false,
        error: error.message || 'Failed to connect to AI service.'
      };
    }
  },

  /**
   * Analyze a priority and provide initial feedback
   */
  async analyzePriority(priority) {
    const prompt = `I'm setting a weekly priority. Here's what I have:

Title: ${priority.title || '(empty)'}
Metric (what number moves): ${priority.metric || '(empty)'}
Milestones: ${priority.milestones?.length ? priority.milestones.map(m => `- ${m.title}`).join('\n') : '(none)'}
Approach: ${priority.approach || '(empty)'}

Review this priority. Is it sharp enough? Challenge anything that's vague.`;

    return this.chat([{ role: 'user', content: prompt }], priority);
  },

  /**
   * Analyze all priorities for a team (for admin - competing/orphaned detection)
   */
  async analyzeTeamPriorities(teamData) {
    const apiKey = Storage.getApiKey();

    if (!apiKey) {
      return { success: false, error: 'No API key' };
    }

    // Build context of all team priorities
    let teamContext = 'TEAM PRIORITIES THIS WEEK:\n\n';
    teamData.forEach(({ user, week }) => {
      teamContext += `${user.name}:\n`;
      if (week?.priorities?.length) {
        week.priorities.forEach((p, i) => {
          teamContext += `  ${i + 1}. ${p.title} (Metric: ${p.metric || 'none'})\n`;
        });
      } else {
        teamContext += '  (No priorities set)\n';
      }
      teamContext += '\n';
    });

    const prompt = `${teamContext}

Analyze these team priorities and identify:

1. COMPETING PRIORITIES: Are any team members working on overlapping areas that need coordination? Are any priorities in direct conflict (e.g., one person hiring while another is cutting costs)?

2. ORPHANED PRIORITIES: Are any priorities that seem disconnected from business outcomes? Look for vague verbs (organize, attend, review, explore) without clear deliverables.

Be direct and specific. List each issue on its own line.`;

    try {
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true'
        },
        body: JSON.stringify({
          model: 'claude-sonnet-4-20250514',
          max_tokens: 1024,
          system: 'You are Force3, analyzing team priorities for coordination issues and orphaned work. Be direct and specific.',
          messages: [{ role: 'user', content: prompt }]
        })
      });

      if (!response.ok) {
        throw new Error(`API error: ${response.status}`);
      }

      const data = await response.json();
      return {
        success: true,
        analysis: data.content[0]?.text || 'No analysis available.'
      };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }
};

// Make available globally
window.AI = AI;
