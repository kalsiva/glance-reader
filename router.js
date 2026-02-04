/**
 * Force3 Router
 * Simple hash-based routing for SPA
 */

const Router = {
  routes: {},
  currentRoute: null,

  /**
   * Register a route handler
   */
  on(path, handler) {
    this.routes[path] = handler;
  },

  /**
   * Navigate to a path
   */
  navigate(path) {
    window.location.hash = path;
  },

  /**
   * Get current path
   */
  getPath() {
    return window.location.hash.slice(1) || '/';
  },

  /**
   * Parse path and extract params
   * e.g., /priority/1 matches /priority/:id and returns { id: '1' }
   */
  matchRoute(path) {
    // Try exact match first
    if (this.routes[path]) {
      return { handler: this.routes[path], params: {} };
    }

    // Try pattern matching
    for (const [pattern, handler] of Object.entries(this.routes)) {
      const patternParts = pattern.split('/');
      const pathParts = path.split('/');

      if (patternParts.length !== pathParts.length) continue;

      const params = {};
      let match = true;

      for (let i = 0; i < patternParts.length; i++) {
        if (patternParts[i].startsWith(':')) {
          // Parameter
          params[patternParts[i].slice(1)] = pathParts[i];
        } else if (patternParts[i] !== pathParts[i]) {
          match = false;
          break;
        }
      }

      if (match) {
        return { handler, params };
      }
    }

    return null;
  },

  /**
   * Handle route change
   */
  handleRoute() {
    const path = this.getPath();

    // Check if user is logged in
    if (!Auth.isLoggedIn()) {
      this.currentRoute = 'login';
      if (window.Force3App) {
        window.Force3App.showLogin();
      }
      return;
    }

    const match = this.matchRoute(path);

    if (match) {
      this.currentRoute = path;
      match.handler(match.params);
    } else {
      // Default route based on user role and week state
      this.navigateToDefault();
    }
  },

  /**
   * Navigate to default route based on state
   */
  navigateToDefault() {
    const userId = Auth.getUserId();
    const currentWeek = Storage.getCurrentWeek(userId);
    const isAdmin = Auth.isAdmin();

    // Admin goes to admin dashboard by default
    if (isAdmin) {
      this.navigate('/admin');
      return;
    }

    // Determine route based on week state
    if (!currentWeek || currentWeek.status === 'planning') {
      this.navigate('/planning');
    } else if (currentWeek.status === 'reflecting') {
      this.navigate('/reflection');
    } else {
      this.navigate('/dashboard');
    }
  },

  /**
   * Initialize router
   */
  init() {
    // Listen for hash changes
    window.addEventListener('hashchange', () => this.handleRoute());

    // Handle initial route
    this.handleRoute();
  }
};

// Make available globally
window.Router = Router;
