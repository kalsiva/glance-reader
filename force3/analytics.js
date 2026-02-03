/**
 * Force3 Analytics Module
 * Pattern detection and insights generation
 */

const Analytics = {
  /**
   * Calculate completion rate for a set of weeks
   */
  getCompletionRate(weeks) {
    if (!weeks || weeks.length === 0) return 0;

    let totalSet = 0;
    let totalCompleted = 0;

    weeks.forEach(week => {
      if (week.priorities) {
        totalSet += week.priorities.length;
        totalCompleted += week.priorities.filter(p => p.outcome === 'completed').length;
      }
    });

    return totalSet > 0 ? Math.round((totalCompleted / totalSet) * 100) : 0;
  },

  /**
   * Get 4-week rolling completion rate
   */
  get4WeekRate(userId) {
    const weeks = Storage.getCompletedWeeks(userId).slice(0, 4);
    return this.getCompletionRate(weeks);
  },

  /**
   * Get all-time completion rate
   */
  getAllTimeRate(userId) {
    const weeks = Storage.getCompletedWeeks(userId);
    return this.getCompletionRate(weeks);
  },

  /**
   * Find priorities carried forward multiple times
   */
  getCarriedPriorities(userId) {
    const currentWeek = Storage.getCurrentWeek(userId);
    if (!currentWeek?.priorities) return [];

    return currentWeek.priorities.filter(p => p.carryCount >= 2);
  },

  /**
   * Get insights for a user
   */
  getInsights(userId) {
    const insights = [];
    const weeks = Storage.getCompletedWeeks(userId);
    const currentWeek = Storage.getCurrentWeek(userId);

    if (weeks.length === 0) {
      return [{
        type: 'info',
        message: 'Complete your first week to start seeing patterns.'
      }];
    }

    // Completion rate trend
    const recent4Week = this.get4WeekRate(userId);
    const allTime = this.getAllTimeRate(userId);

    if (recent4Week < allTime - 15 && weeks.length >= 4) {
      insights.push({
        type: 'warning',
        message: `Your completion rate dropped from ${allTime}% to ${recent4Week}% in the last 4 weeks. Consider setting fewer priorities.`
      });
    }

    // Carried priorities warning
    const carried = this.getCarriedPriorities(userId);
    carried.forEach(p => {
      insights.push({
        type: 'warning',
        message: `"${p.title}" has been carried forward ${p.carryCount} times. Break it into smaller pieces or admit it's not actually a priority.`
      });
    });

    // Optimal priority count
    if (weeks.length >= 4) {
      const avgSet = weeks.slice(0, 8).reduce((sum, w) => sum + (w.priorities?.length || 0), 0) / Math.min(weeks.length, 8);
      const roundedAvg = Math.round(avgSet);

      // Check completion by priority count
      const by2 = weeks.filter(w => w.priorities?.length === 2);
      const by3 = weeks.filter(w => w.priorities?.length === 3);

      const rate2 = this.getCompletionRate(by2);
      const rate3 = this.getCompletionRate(by3);

      if (by2.length >= 2 && by3.length >= 2 && rate2 > rate3 + 15) {
        insights.push({
          type: 'suggestion',
          message: `You complete ${rate2}% when setting 2 priorities vs ${rate3}% with 3. Consider limiting to 2 this week.`
        });
      }
    }

    // Blocked patterns
    const blockedCount = weeks.slice(0, 4).reduce((sum, w) => {
      return sum + (w.priorities?.filter(p => p.outcome === 'blocked').length || 0);
    }, 0);

    if (blockedCount >= 3) {
      insights.push({
        type: 'warning',
        message: `${blockedCount} priorities blocked in the last 4 weeks. Identify the recurring blockers and eliminate them.`
      });
    }

    // Success recognition
    if (recent4Week >= 80 && weeks.length >= 4) {
      insights.push({
        type: 'success',
        message: `${recent4Week}% completion rate. Keep compounding.`
      });
    }

    return insights;
  },

  /**
   * Get last week summary
   */
  getLastWeekSummary(userId) {
    const lastWeek = Storage.getLastWeek(userId);
    if (!lastWeek) return null;

    const priorities = lastWeek.priorities || [];
    const completed = priorities.filter(p => p.outcome === 'completed').length;
    const partial = priorities.filter(p => p.outcome === 'partial').length;
    const blocked = priorities.filter(p => p.outcome === 'blocked').length;
    const dropped = priorities.filter(p => p.outcome === 'dropped').length;

    const toCarryForward = priorities.filter(p => p.carryForward && p.outcome !== 'completed');

    return {
      weekId: lastWeek.id,
      total: priorities.length,
      completed,
      partial,
      blocked,
      dropped,
      completionRate: priorities.length > 0 ? Math.round((completed / priorities.length) * 100) : 0,
      toCarryForward
    };
  },

  /**
   * Check for flags (for admin dashboard)
   */
  getFlags(userId) {
    const flags = [];
    const currentWeek = Storage.getCurrentWeek(userId);
    const dayOfWeek = DateUtils.getDayOfWeek();

    // Late planning (Day 2+ and still in planning)
    if (dayOfWeek >= 2 && (!currentWeek || currentWeek.status === 'planning')) {
      flags.push({
        type: 'warning',
        code: 'late_planning',
        message: 'Has not set priorities'
      });
    }

    // Low completion rate
    const rate = this.get4WeekRate(userId);
    if (rate < 50 && Storage.getCompletedWeeks(userId).length >= 2) {
      flags.push({
        type: 'error',
        code: 'low_completion',
        message: `${rate}% completion rate`
      });
    }

    // Has blocked priority
    if (currentWeek?.priorities?.some(p => p.status === 'blocked')) {
      flags.push({
        type: 'warning',
        code: 'blocked',
        message: 'Has blocked priority'
      });
    }

    // Carried forward 2+ times
    const carried = this.getCarriedPriorities(userId);
    if (carried.length > 0) {
      flags.push({
        type: 'warning',
        code: 'carried',
        message: `${carried.length} priority carried 2+ times`
      });
    }

    return flags;
  },

  /**
   * Get admin dashboard data
   */
  getAdminDashboard() {
    const allUsersData = Storage.getAllUsersCurrentWeeks();
    const dayOfWeek = DateUtils.getDayOfWeek();

    const attentionItems = [];
    const competingPriorities = [];
    const orphanedPriorities = [];

    // Process each user
    allUsersData.forEach(({ user, week, completionRate }) => {
      const flags = this.getFlags(user.id);

      // Add attention items
      flags.forEach(flag => {
        attentionItems.push({
          user: user.name,
          userId: user.id,
          ...flag
        });
      });

      // Collect priorities for cross-analysis
      if (week?.priorities) {
        week.priorities.forEach(p => {
          // Check for orphaned (no metric)
          if (!p.metric || p.metric.trim() === '') {
            orphanedPriorities.push({
              user: user.name,
              userId: user.id,
              priority: p.title,
              reason: 'No metric defined'
            });
          }

          // Check for vague verbs
          const vagueVerbs = ['improve', 'explore', 'review', 'organize', 'attend', 'work on', 'make progress'];
          const titleLower = p.title.toLowerCase();
          const hasVagueVerb = vagueVerbs.some(v => titleLower.includes(v));
          if (hasVagueVerb && !orphanedPriorities.find(o => o.priority === p.title)) {
            orphanedPriorities.push({
              user: user.name,
              userId: user.id,
              priority: p.title,
              reason: 'Uses vague language'
            });
          }
        });
      }
    });

    // Detect competing priorities (simple keyword matching)
    const priorityKeywords = {};
    allUsersData.forEach(({ user, week }) => {
      if (week?.priorities) {
        week.priorities.forEach(p => {
          // Extract keywords (simple approach: words > 4 chars, excluding common words)
          const excludeWords = ['this', 'that', 'with', 'from', 'have', 'will', 'been', 'were', 'being', 'their', 'would', 'could', 'should', 'about', 'which', 'there', 'these', 'those', 'after', 'before', 'during', 'through'];
          const words = p.title.toLowerCase()
            .replace(/[^a-z0-9\s]/g, '')
            .split(/\s+/)
            .filter(w => w.length > 4 && !excludeWords.includes(w));

          words.forEach(word => {
            if (!priorityKeywords[word]) {
              priorityKeywords[word] = [];
            }
            priorityKeywords[word].push({
              user: user.name,
              userId: user.id,
              priority: p.title
            });
          });
        });
      }
    });

    // Find overlapping keywords
    Object.entries(priorityKeywords).forEach(([keyword, entries]) => {
      if (entries.length > 1) {
        // Multiple users have this keyword
        const uniqueUsers = [...new Set(entries.map(e => e.userId))];
        if (uniqueUsers.length > 1) {
          competingPriorities.push({
            keyword,
            entries,
            message: `${entries.map(e => e.user).join(' & ')} both working on "${keyword}"`
          });
        }
      }
    });

    return {
      users: allUsersData,
      attentionItems,
      competingPriorities: competingPriorities.slice(0, 5), // Limit to top 5
      orphanedPriorities: orphanedPriorities.slice(0, 5),
      teamStats: {
        totalUsers: allUsersData.length,
        usersWithPriorities: allUsersData.filter(d => d.week?.priorities?.length > 0).length,
        avgCompletionRate: Math.round(allUsersData.reduce((sum, d) => sum + d.completionRate, 0) / allUsersData.length) || 0
      }
    };
  }
};

// Make available globally
window.Analytics = Analytics;
