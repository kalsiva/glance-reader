/**
 * Force3 Authentication Module
 * Simple username/password auth with role-based access
 */

const Auth = {
  /**
   * Attempt to login with username and password
   * Returns { success: boolean, user?: User, error?: string }
   */
  login(username, password) {
    if (!username || !password) {
      return { success: false, error: 'Username and password required' };
    }

    const user = Storage.getUserByUsername(username);

    if (!user) {
      return { success: false, error: 'User not found' };
    }

    // Simple password check (MVP - in production, use proper hashing)
    if (user.password !== password) {
      return { success: false, error: 'Invalid password' };
    }

    // Set current user in storage
    Storage.setCurrentUser(user.id);

    return { success: true, user };
  },

  /**
   * Logout current user
   */
  logout() {
    Storage.clearCurrentUser();
  },

  /**
   * Get currently logged-in user
   */
  getCurrentUser() {
    return Storage.getCurrentUser();
  },

  /**
   * Check if user is logged in
   */
  isLoggedIn() {
    return !!this.getCurrentUser();
  },

  /**
   * Check if current user is admin
   */
  isAdmin() {
    const user = this.getCurrentUser();
    return user?.role === 'admin';
  },

  /**
   * Get user's display name
   */
  getUserName() {
    const user = this.getCurrentUser();
    return user?.name || 'User';
  },

  /**
   * Get user ID
   */
  getUserId() {
    const user = this.getCurrentUser();
    return user?.id;
  }
};

// Make available globally
window.Auth = Auth;
