/**
 * Force3 Date Utilities
 * Handles ISO week calculations and date formatting
 */

const DateUtils = {
  /**
   * Get the Monday of the week containing the given date
   */
  getWeekStart(date = new Date()) {
    const d = new Date(date);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    d.setDate(diff);
    d.setHours(0, 0, 0, 0);
    return d;
  },

  /**
   * Get the Sunday of the week containing the given date
   */
  getWeekEnd(date = new Date()) {
    const start = this.getWeekStart(date);
    const end = new Date(start);
    end.setDate(end.getDate() + 6);
    end.setHours(23, 59, 59, 999);
    return end;
  },

  /**
   * Get Friday of the week containing the given date
   */
  getFriday(date = new Date()) {
    const start = this.getWeekStart(date);
    const friday = new Date(start);
    friday.setDate(friday.getDate() + 4);
    return friday;
  },

  /**
   * Get the ISO week number for a date
   */
  getISOWeek(date = new Date()) {
    const d = new Date(date);
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() + 4 - (d.getDay() || 7));
    const yearStart = new Date(d.getFullYear(), 0, 1);
    const weekNumber = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
    return weekNumber;
  },

  /**
   * Get the year for ISO week (can differ from calendar year at year boundaries)
   */
  getISOWeekYear(date = new Date()) {
    const d = new Date(date);
    d.setDate(d.getDate() + 4 - (d.getDay() || 7));
    return d.getFullYear();
  },

  /**
   * Generate a unique week ID
   */
  getWeekId(date = new Date()) {
    const year = this.getISOWeekYear(date);
    const week = this.getISOWeek(date);
    return `${year}-W${week.toString().padStart(2, '0')}`;
  },

  /**
   * Format date as "Feb 3"
   */
  formatShort(date) {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${months[date.getMonth()]} ${date.getDate()}`;
  },

  /**
   * Format date range as "Feb 3 - Feb 9"
   */
  formatWeekRange(date = new Date()) {
    const start = this.getWeekStart(date);
    const end = this.getWeekEnd(date);
    return `${this.formatShort(start)} - ${this.formatShort(end)}`;
  },

  /**
   * Get current day of week (1=Monday, 5=Friday, etc.)
   */
  getDayOfWeek(date = new Date()) {
    const day = date.getDay();
    return day === 0 ? 7 : day;
  },

  /**
   * Get which day of the work week we're on (1-5 for Mon-Fri, 6-7 for weekend)
   */
  getWorkDay(date = new Date()) {
    return this.getDayOfWeek(date);
  },

  /**
   * Check if it's Friday or later in the week
   */
  isReflectionTime(date = new Date()) {
    return this.getDayOfWeek(date) >= 5;
  },

  /**
   * Check if a date is in the current week
   */
  isCurrentWeek(date) {
    return this.getWeekId(date) === this.getWeekId(new Date());
  },

  /**
   * Check if a date is in the past week
   */
  isPastWeek(date) {
    const now = new Date();
    const weekStart = this.getWeekStart(now);
    return new Date(date) < weekStart;
  },

  /**
   * Get the start of the previous week
   */
  getPreviousWeekStart(date = new Date()) {
    const start = this.getWeekStart(date);
    start.setDate(start.getDate() - 7);
    return start;
  },

  /**
   * Format date as ISO string (YYYY-MM-DD)
   */
  toISODateString(date) {
    return date.toISOString().split('T')[0];
  },

  /**
   * Format timestamp as relative time (e.g., "2 days ago")
   */
  formatRelative(date) {
    const now = new Date();
    const diff = now - new Date(date);
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return 'just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;
    return this.formatShort(new Date(date));
  },

  /**
   * Format full date with time
   */
  formatFull(date) {
    const d = new Date(date);
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const hours = d.getHours();
    const minutes = d.getMinutes().toString().padStart(2, '0');
    const ampm = hours >= 12 ? 'PM' : 'AM';
    const hour12 = hours % 12 || 12;
    return `${months[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()} at ${hour12}:${minutes} ${ampm}`;
  },

  /**
   * Get number of days until Friday
   */
  daysUntilFriday(date = new Date()) {
    const day = this.getDayOfWeek(date);
    if (day >= 5) return 0;
    return 5 - day;
  },

  /**
   * Get progress through the work week (0-1)
   */
  getWeekProgress(date = new Date()) {
    const day = this.getDayOfWeek(date);
    // Cap at 5 days (Mon-Fri)
    return Math.min(day, 5) / 5;
  }
};

// Make available globally
window.DateUtils = DateUtils;
