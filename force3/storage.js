/**
 * Force3 Storage Module
 * Handles localStorage persistence with user-keyed data
 */

const Storage = {
  KEYS: {
    USERS: 'force3_users',
    CURRENT_USER: 'force3_current_user',
    SETTINGS: 'force3_settings',
    WEEKS: 'force3_weeks', // Will be suffixed with userId
  },

  // Default users for MVP
  DEFAULT_USERS: [
    { id: 'admin', username: 'kalyan', name: 'Kalyan', role: 'admin', password: 'force3admin' },
    { id: 'user1', username: 'sarah', name: 'Sarah Chen', role: 'user', password: 'force3' },
    { id: 'user2', username: 'raj', name: 'Raj Patel', role: 'user', password: 'force3' },
    { id: 'user3', username: 'mike', name: 'Mike Torres', role: 'user', password: 'force3' },
    { id: 'user4', username: 'lisa', name: 'Lisa Wang', role: 'user', password: 'force3' },
    { id: 'user5', username: 'james', name: 'James Kim', role: 'user', password: 'force3' },
  ],

  /**
   * Initialize storage with default users if not present
   */
  init() {
    if (!this.get(this.KEYS.USERS)) {
      this.set(this.KEYS.USERS, this.DEFAULT_USERS);
    }
    if (!this.get(this.KEYS.SETTINGS)) {
      this.set(this.KEYS.SETTINGS, {
        apiKey: '',
        weekStart: 'monday'
      });
    }
  },

  /**
   * Get item from localStorage
   */
  get(key) {
    try {
      const item = localStorage.getItem(key);
      return item ? JSON.parse(item) : null;
    } catch (e) {
      console.error('Storage.get error:', e);
      return null;
    }
  },

  /**
   * Set item in localStorage
   */
  set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      console.error('Storage.set error:', e);
      return false;
    }
  },

  /**
   * Remove item from localStorage
   */
  remove(key) {
    try {
      localStorage.removeItem(key);
      return true;
    } catch (e) {
      console.error('Storage.remove error:', e);
      return false;
    }
  },

  // ==========================================
  // User Methods
  // ==========================================

  /**
   * Get all users
   */
  getUsers() {
    return this.get(this.KEYS.USERS) || [];
  },

  /**
   * Get user by ID
   */
  getUser(userId) {
    const users = this.getUsers();
    return users.find(u => u.id === userId);
  },

  /**
   * Get user by username
   */
  getUserByUsername(username) {
    const users = this.getUsers();
    return users.find(u => u.username.toLowerCase() === username.toLowerCase());
  },

  /**
   * Get current logged-in user
   */
  getCurrentUser() {
    const userId = this.get(this.KEYS.CURRENT_USER);
    return userId ? this.getUser(userId) : null;
  },

  /**
   * Set current logged-in user
   */
  setCurrentUser(userId) {
    return this.set(this.KEYS.CURRENT_USER, userId);
  },

  /**
   * Clear current user (logout)
   */
  clearCurrentUser() {
    return this.remove(this.KEYS.CURRENT_USER);
  },

  // ==========================================
  // Settings Methods
  // ==========================================

  /**
   * Get settings
   */
  getSettings() {
    return this.get(this.KEYS.SETTINGS) || { apiKey: '', weekStart: 'monday' };
  },

  /**
   * Update settings
   */
  updateSettings(updates) {
    const settings = this.getSettings();
    return this.set(this.KEYS.SETTINGS, { ...settings, ...updates });
  },

  /**
   * Get API key
   */
  getApiKey() {
    return this.getSettings().apiKey || '';
  },

  /**
   * Set API key
   */
  setApiKey(key) {
    return this.updateSettings({ apiKey: key });
  },

  // ==========================================
  // Week Methods
  // ==========================================

  /**
   * Get weeks key for a user
   */
  getWeeksKey(userId) {
    return `${this.KEYS.WEEKS}_${userId}`;
  },

  /**
   * Get all weeks for a user
   */
  getWeeks(userId) {
    return this.get(this.getWeeksKey(userId)) || [];
  },

  /**
   * Get current week for a user
   */
  getCurrentWeek(userId) {
    const weeks = this.getWeeks(userId);
    const currentWeekId = DateUtils.getWeekId();
    return weeks.find(w => w.id === currentWeekId);
  },

  /**
   * Get week by ID for a user
   */
  getWeek(userId, weekId) {
    const weeks = this.getWeeks(userId);
    return weeks.find(w => w.id === weekId);
  },

  /**
   * Save or update a week for a user
   */
  saveWeek(userId, week) {
    const weeks = this.getWeeks(userId);
    const index = weeks.findIndex(w => w.id === week.id);

    if (index >= 0) {
      weeks[index] = week;
    } else {
      weeks.unshift(week); // Add to beginning (newest first)
    }

    // Keep only last 52 weeks
    const trimmedWeeks = weeks.slice(0, 52);
    return this.set(this.getWeeksKey(userId), trimmedWeeks);
  },

  /**
   * Get completed weeks (for history)
   */
  getCompletedWeeks(userId) {
    const weeks = this.getWeeks(userId);
    return weeks.filter(w => w.status === 'completed');
  },

  /**
   * Get last week's data for a user
   */
  getLastWeek(userId) {
    const weeks = this.getWeeks(userId);
    const currentWeekId = DateUtils.getWeekId();
    // Find most recent completed week that's not current
    return weeks.find(w => w.id !== currentWeekId && w.status === 'completed');
  },

  // ==========================================
  // Cross-user Methods (for Admin)
  // ==========================================

  /**
   * Get all users' current weeks (for admin dashboard)
   */
  getAllUsersCurrentWeeks() {
    const users = this.getUsers().filter(u => u.role !== 'admin');
    const currentWeekId = DateUtils.getWeekId();

    return users.map(user => {
      const week = this.getCurrentWeek(user.id);
      const completedWeeks = this.getCompletedWeeks(user.id);

      // Calculate 4-week completion rate
      const recentWeeks = completedWeeks.slice(0, 4);
      let completionRate = 0;
      if (recentWeeks.length > 0) {
        const totalSet = recentWeeks.reduce((sum, w) => sum + (w.priorities?.length || 0), 0);
        const totalCompleted = recentWeeks.reduce((sum, w) => {
          return sum + (w.priorities?.filter(p => p.outcome === 'completed').length || 0);
        }, 0);
        completionRate = totalSet > 0 ? Math.round((totalCompleted / totalSet) * 100) : 0;
      }

      return {
        user,
        week,
        completionRate,
        weeksHistory: completedWeeks.length
      };
    });
  },

  /**
   * Generate a unique ID
   */
  generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }
};

// Initialize on load
Storage.init();

// Make available globally
window.Storage = Storage;
