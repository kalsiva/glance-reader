/**
 * Force3 Main Application
 * Handles all screen rendering, state management, and user interactions
 */

class Force3App {
  constructor() {
    this.state = {
      currentScreen: null,
      editingPriority: null,
      aiMessages: [],
      aiLoading: false,
    };

    this.elements = {};
    this.init();
  }

  // ==========================================
  // Initialization
  // ==========================================

  init() {
    this.cacheElements();
    this.bindEvents();
    this.setupRoutes();
    Router.init();
  }

  cacheElements() {
    this.elements = {
      loginScreen: document.getElementById('login-screen'),
      appShell: document.getElementById('app-shell'),
      mainContent: document.getElementById('main-content'),
      loginForm: document.getElementById('login-form'),
      loginError: document.getElementById('login-error'),
      weekIndicator: document.getElementById('week-indicator'),
      userName: document.getElementById('user-name'),
      settingsBtn: document.getElementById('settings-btn'),
      logoutBtn: document.getElementById('logout-btn'),
      settingsModal: document.getElementById('settings-modal'),
      aiModal: document.getElementById('ai-modal'),
      confirmModal: document.getElementById('confirm-modal'),
      apiKeyInput: document.getElementById('api-key'),
      weekStartSelect: document.getElementById('week-start'),
      saveSettingsBtn: document.getElementById('save-settings'),
      aiMessages: document.getElementById('ai-messages'),
      aiInput: document.getElementById('ai-input'),
      aiSendBtn: document.getElementById('ai-send'),
      confirmTitle: document.getElementById('confirm-title'),
      confirmMessage: document.getElementById('confirm-message'),
      confirmAction: document.getElementById('confirm-action'),
    };
  }

  bindEvents() {
    // Login form
    this.elements.loginForm.addEventListener('submit', (e) => this.handleLogin(e));

    // Header buttons
    this.elements.settingsBtn.addEventListener('click', () => this.showSettings());
    this.elements.logoutBtn.addEventListener('click', () => this.handleLogout());

    // Settings modal
    this.elements.saveSettingsBtn.addEventListener('click', () => this.saveSettings());

    // AI modal
    this.elements.aiSendBtn.addEventListener('click', () => this.sendAiMessage());
    this.elements.aiInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        this.sendAiMessage();
      }
    });

    // Modal close buttons
    document.querySelectorAll('.modal-close').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const modal = e.target.closest('.modal');
        if (modal) this.hideModal(modal);
      });
    });

    // Modal backdrop clicks
    document.querySelectorAll('.modal-backdrop').forEach(backdrop => {
      backdrop.addEventListener('click', (e) => {
        const modal = e.target.closest('.modal');
        if (modal) this.hideModal(modal);
      });
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        document.querySelectorAll('.modal:not(.hidden)').forEach(m => this.hideModal(m));
      }
    });
  }

  setupRoutes() {
    Router.on('/', () => Router.navigateToDefault());
    Router.on('/planning', () => this.showPlanning());
    Router.on('/planning/priority/:position', (params) => this.showPriorityEditor(params.position));
    Router.on('/planning/confirm', () => this.showConfirmation());
    Router.on('/dashboard', () => this.showDashboard());
    Router.on('/reflection', () => this.showReflection());
    Router.on('/reflection/priority/:position', (params) => this.showPriorityReflection(params.position));
    Router.on('/reflection/summary', () => this.showReflectionSummary());
    Router.on('/history', () => this.showHistory());
    Router.on('/history/:weekId', (params) => this.showWeekDetail(params.weekId));
    Router.on('/admin', () => this.showAdminDashboard());
    Router.on('/admin/user/:userId', (params) => this.showUserDetail(params.userId));
  }

  // ==========================================
  // Authentication
  // ==========================================

  showLogin() {
    this.elements.loginScreen.classList.remove('hidden');
    this.elements.appShell.classList.add('hidden');
    this.elements.loginError.classList.add('hidden');
    this.elements.loginForm.reset();
  }

  handleLogin(e) {
    e.preventDefault();
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;

    const result = Auth.login(username, password);

    if (result.success) {
      this.elements.loginScreen.classList.add('hidden');
      this.elements.appShell.classList.remove('hidden');
      this.updateHeader();
      Router.navigateToDefault();
    } else {
      this.elements.loginError.textContent = result.error;
      this.elements.loginError.classList.remove('hidden');
    }
  }

  handleLogout() {
    Auth.logout();
    Router.navigate('/');
    this.showLogin();
  }

  updateHeader() {
    const user = Auth.getCurrentUser();
    if (user) {
      this.elements.userName.textContent = user.name;
      this.elements.weekIndicator.textContent = `Week of ${DateUtils.formatWeekRange()}`;
    }
  }

  // ==========================================
  // Settings
  // ==========================================

  showSettings() {
    const settings = Storage.getSettings();
    this.elements.apiKeyInput.value = settings.apiKey || '';
    this.elements.weekStartSelect.value = settings.weekStart || 'monday';
    this.showModal(this.elements.settingsModal);
  }

  saveSettings() {
    Storage.updateSettings({
      apiKey: this.elements.apiKeyInput.value,
      weekStart: this.elements.weekStartSelect.value
    });
    this.hideModal(this.elements.settingsModal);
  }

  // ==========================================
  // Modal Helpers
  // ==========================================

  showModal(modal) {
    modal.classList.remove('hidden');
  }

  hideModal(modal) {
    modal.classList.add('hidden');
  }

  showConfirm(title, message, onConfirm) {
    this.elements.confirmTitle.textContent = title;
    this.elements.confirmMessage.textContent = message;
    this.elements.confirmAction.onclick = () => {
      this.hideModal(this.elements.confirmModal);
      onConfirm();
    };
    this.showModal(this.elements.confirmModal);
  }

  // ==========================================
  // AI Chat
  // ==========================================

  showAiChat(priority) {
    this.state.editingPriority = priority;
    this.state.aiMessages = priority.aiConversation || [];

    if (this.state.aiMessages.length === 0) {
      // Start with initial analysis
      this.state.aiMessages.push({
        role: 'system',
        content: 'Share your priority and I\'ll help you sharpen it. What number moves? How will you know it\'s done on Friday?'
      });
    }

    this.renderAiMessages();
    this.elements.aiInput.value = '';
    this.showModal(this.elements.aiModal);
    this.elements.aiInput.focus();
  }

  renderAiMessages() {
    this.elements.aiMessages.innerHTML = this.state.aiMessages.map(msg => `
      <div class="ai-message ${msg.role}">
        ${this.escapeHtml(msg.content)}
      </div>
    `).join('');

    if (this.state.aiLoading) {
      this.elements.aiMessages.innerHTML += `
        <div class="ai-loading">
          <div class="ai-loading-dots">
            <span></span><span></span><span></span>
          </div>
          Thinking...
        </div>
      `;
    }

    this.elements.aiMessages.scrollTop = this.elements.aiMessages.scrollHeight;
  }

  async sendAiMessage() {
    const content = this.elements.aiInput.value.trim();
    if (!content || this.state.aiLoading) return;

    // Add user message
    this.state.aiMessages.push({ role: 'user', content, timestamp: new Date().toISOString() });
    this.elements.aiInput.value = '';
    this.state.aiLoading = true;
    this.renderAiMessages();

    // Filter out system messages for API call
    const apiMessages = this.state.aiMessages.filter(m => m.role !== 'system');

    const result = await AI.chat(apiMessages, this.state.editingPriority);

    this.state.aiLoading = false;

    if (result.success) {
      this.state.aiMessages.push({
        role: 'assistant',
        content: result.message,
        timestamp: new Date().toISOString()
      });

      // Save conversation to priority
      if (this.state.editingPriority) {
        this.state.editingPriority.aiConversation = this.state.aiMessages.filter(m => m.role !== 'system');
        this.saveCurrentWeek();
      }
    } else {
      this.state.aiMessages.push({
        role: 'system',
        content: `Error: ${result.error}`
      });
    }

    this.renderAiMessages();
  }

  // ==========================================
  // Planning Flow
  // ==========================================

  showPlanning() {
    this.state.currentScreen = 'planning';
    const userId = Auth.getUserId();
    let week = Storage.getCurrentWeek(userId);

    // Create new week if needed
    if (!week) {
      week = this.createNewWeek(userId);
    }

    // Check if we should redirect to dashboard (week already active)
    if (week.status === 'active') {
      Router.navigate('/dashboard');
      return;
    }

    // Check if reflection is needed
    if (DateUtils.isReflectionTime() && week.status === 'active') {
      week.status = 'reflecting';
      Storage.saveWeek(userId, week);
      Router.navigate('/reflection');
      return;
    }

    const lastWeekSummary = Analytics.getLastWeekSummary(userId);
    const priorities = week.priorities || [];

    let lastWeekHtml = '';
    if (lastWeekSummary) {
      lastWeekHtml = `
        <div class="last-week-summary">
          <h4>Last Week</h4>
          <div class="summary-stat">
            <span class="stat-value">${lastWeekSummary.completed}/${lastWeekSummary.total}</span>
            <span>priorities completed</span>
          </div>
          ${lastWeekSummary.toCarryForward.length > 0 ? `
            <div class="mt-md">
              <p class="text-secondary">To carry forward:</p>
              ${lastWeekSummary.toCarryForward.map(p => `
                <div class="summary-stat">
                  <span>• ${this.escapeHtml(p.title)}</span>
                  ${p.carryCount >= 2 ? '<span class="flag flag-warning">Carried ${p.carryCount}x</span>' : ''}
                </div>
              `).join('')}
            </div>
          ` : ''}
        </div>
      `;
    }

    this.elements.mainContent.innerHTML = `
      <div class="page-header">
        <h1 class="page-title">Plan Your Week</h1>
        <p class="page-subtitle">${DateUtils.formatWeekRange()}</p>
      </div>

      ${lastWeekHtml}

      <div class="card welcome-card">
        <h2>What are your priorities this week?</h2>
        <p class="text-secondary mt-sm">Set 1-3 priorities. Each needs a metric and milestones.</p>

        <div class="quote">
          "Three priorities. Not five. Not ten. Three. If everything is a priority, nothing is."
        </div>

        <div class="priority-list mt-xl">
          ${[1, 2, 3].map(position => {
            const priority = priorities.find(p => p.position === position);
            return this.renderPrioritySlot(position, priority);
          }).join('')}
        </div>

        <div class="editor-actions">
          ${priorities.length >= 1 ? `
            <button class="btn btn-primary btn-lg" onclick="Force3App.goToConfirmation()">
              Review & Lock Priorities
            </button>
          ` : `
            <button class="btn btn-secondary btn-lg" disabled>
              Add at least 1 priority to continue
            </button>
          `}
        </div>
      </div>
    `;
  }

  renderPrioritySlot(position, priority) {
    if (priority) {
      const milestoneCount = priority.milestones?.length || 0;
      return `
        <div class="priority-card" onclick="Router.navigate('/planning/priority/${position}')">
          <div class="priority-header">
            <div class="priority-number p${position}">${position}</div>
            <div class="priority-info">
              <div class="priority-title">${this.escapeHtml(priority.title)}</div>
              <div class="priority-metric">${priority.metric ? this.escapeHtml(priority.metric) : 'No metric set'}</div>
            </div>
            <span class="text-secondary">${milestoneCount} milestone${milestoneCount !== 1 ? 's' : ''} →</span>
          </div>
        </div>
      `;
    } else {
      return `
        <div class="priority-card" onclick="Router.navigate('/planning/priority/${position}')" style="border-style: dashed;">
          <div class="priority-header">
            <div class="priority-number p${position}" style="opacity: 0.5;">${position}</div>
            <div class="priority-info">
              <div class="priority-title text-tertiary">Add Priority ${position}</div>
              <div class="priority-metric text-muted">${position === 1 ? 'Required' : 'Optional'}</div>
            </div>
            <span class="text-tertiary">+ Add</span>
          </div>
        </div>
      `;
    }
  }

  showPriorityEditor(position) {
    this.state.currentScreen = 'priority-editor';
    const pos = parseInt(position);
    const userId = Auth.getUserId();
    const week = Storage.getCurrentWeek(userId);
    let priority = week?.priorities?.find(p => p.position === pos);

    if (!priority) {
      priority = {
        id: Storage.generateId(),
        position: pos,
        title: '',
        metric: '',
        milestones: [],
        approach: '',
        status: 'not_started',
        notes: [],
        aiConversation: [],
        carryCount: 0,
        carryForward: false
      };
    }

    this.state.editingPriority = priority;

    this.elements.mainContent.innerHTML = `
      <div class="page-header">
        <button class="btn btn-ghost" onclick="Router.navigate('/planning')">← Back</button>
      </div>

      <div class="priority-editor">
        <div class="editor-header">
          <div class="editor-number p${pos}">${pos}</div>
          <div>
            <h2>Priority ${pos}</h2>
            <p class="text-secondary">${pos === 1 ? 'Required' : 'Optional'}</p>
          </div>
        </div>

        <div class="form-group">
          <label for="priority-title">What is the priority?</label>
          <input type="text" id="priority-title" value="${this.escapeHtml(priority.title)}"
            placeholder="e.g., Launch customer onboarding v2" maxlength="100">
          <p class="hint">Be specific. What outcome will exist on Friday that doesn't exist today?</p>
        </div>

        <div class="form-group">
          <label for="priority-metric">What number moves?</label>
          <input type="text" id="priority-metric" value="${this.escapeHtml(priority.metric)}"
            placeholder="e.g., Reduce onboarding time from 6 weeks to 3 weeks">
          <p class="hint">Every priority needs a metric. If there's no number, it's a wish.</p>
        </div>

        <button class="btn btn-secondary ai-button" onclick="Force3App.openAiChat()">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M12 2a10 10 0 1 0 10 10H12V2z"></path>
            <path d="M12 2a10 10 0 0 1 10 10"></path>
            <circle cx="12" cy="12" r="3"></circle>
          </svg>
          Sharpen with AI
        </button>

        <div class="priority-section">
          <div class="priority-section-title">Milestones</div>
          <p class="hint mb-md">Binary checkpoints. Can you verify each without asking? If not, it's not a milestone.</p>

          <div id="milestones-list" class="milestone-list">
            ${priority.milestones.map((m, i) => `
              <div class="milestone-item" data-index="${i}">
                <div class="milestone-checkbox ${m.completed ? 'checked' : ''}" onclick="Force3App.toggleMilestone(${i})"></div>
                <input type="text" class="milestone-text" value="${this.escapeHtml(m.title)}"
                  onchange="Force3App.updateMilestone(${i}, this.value)" placeholder="Milestone ${i + 1}">
                <button class="btn-icon" onclick="Force3App.removeMilestone(${i})" title="Remove">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <line x1="18" y1="6" x2="6" y2="18"></line>
                    <line x1="6" y1="6" x2="18" y2="18"></line>
                  </svg>
                </button>
              </div>
            `).join('')}
          </div>

          <div class="milestone-input-row mt-sm">
            <input type="text" id="new-milestone" placeholder="Add milestone (press Enter)"
              onkeydown="if(event.key==='Enter'){Force3App.addMilestone();event.preventDefault();}">
            <button class="btn btn-secondary" onclick="Force3App.addMilestone()">Add</button>
          </div>
        </div>

        <div class="form-group mt-lg">
          <label for="priority-approach">Approach (optional)</label>
          <textarea id="priority-approach" placeholder="How will you tackle this? What's your strategy?"
            rows="3">${this.escapeHtml(priority.approach || '')}</textarea>
          <p class="hint">What's the mechanism? Not "improve X" but "do Y to achieve Z".</p>
        </div>

        <div class="editor-actions">
          <button class="btn btn-secondary" onclick="Force3App.deletePriority(${pos})">Delete</button>
          <button class="btn btn-primary" onclick="Force3App.savePriority(${pos})">Save Priority</button>
        </div>
      </div>
    `;
  }

  openAiChat() {
    // Gather current form values
    this.state.editingPriority.title = document.getElementById('priority-title').value;
    this.state.editingPriority.metric = document.getElementById('priority-metric').value;
    this.state.editingPriority.approach = document.getElementById('priority-approach').value;

    this.showAiChat(this.state.editingPriority);
  }

  addMilestone() {
    const input = document.getElementById('new-milestone');
    const title = input.value.trim();
    if (!title) return;

    this.state.editingPriority.milestones.push({
      id: Storage.generateId(),
      title,
      completed: false
    });

    input.value = '';
    this.refreshMilestonesList();
  }

  updateMilestone(index, value) {
    if (this.state.editingPriority.milestones[index]) {
      this.state.editingPriority.milestones[index].title = value;
    }
  }

  toggleMilestone(index) {
    if (this.state.editingPriority.milestones[index]) {
      this.state.editingPriority.milestones[index].completed = !this.state.editingPriority.milestones[index].completed;
      this.refreshMilestonesList();
    }
  }

  removeMilestone(index) {
    this.state.editingPriority.milestones.splice(index, 1);
    this.refreshMilestonesList();
  }

  refreshMilestonesList() {
    const container = document.getElementById('milestones-list');
    container.innerHTML = this.state.editingPriority.milestones.map((m, i) => `
      <div class="milestone-item" data-index="${i}">
        <div class="milestone-checkbox ${m.completed ? 'checked' : ''}" onclick="Force3App.toggleMilestone(${i})"></div>
        <input type="text" class="milestone-text" value="${this.escapeHtml(m.title)}"
          onchange="Force3App.updateMilestone(${i}, this.value)" placeholder="Milestone ${i + 1}">
        <button class="btn-icon" onclick="Force3App.removeMilestone(${i})" title="Remove">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="18" y1="6" x2="6" y2="18"></line>
            <line x1="6" y1="6" x2="18" y2="18"></line>
          </svg>
        </button>
      </div>
    `).join('');
  }

  savePriority(position) {
    const userId = Auth.getUserId();
    let week = Storage.getCurrentWeek(userId);
    if (!week) week = this.createNewWeek(userId);

    // Get form values
    const title = document.getElementById('priority-title').value.trim();
    const metric = document.getElementById('priority-metric').value.trim();
    const approach = document.getElementById('priority-approach').value.trim();

    if (!title) {
      alert('Priority title is required');
      return;
    }

    // Update priority
    this.state.editingPriority.title = title;
    this.state.editingPriority.metric = metric;
    this.state.editingPriority.approach = approach;

    // Save to week
    if (!week.priorities) week.priorities = [];
    const existingIndex = week.priorities.findIndex(p => p.position === position);

    if (existingIndex >= 0) {
      week.priorities[existingIndex] = this.state.editingPriority;
    } else {
      week.priorities.push(this.state.editingPriority);
    }

    // Sort by position
    week.priorities.sort((a, b) => a.position - b.position);

    Storage.saveWeek(userId, week);
    Router.navigate('/planning');
  }

  deletePriority(position) {
    this.showConfirm('Delete Priority', 'Are you sure you want to delete this priority?', () => {
      const userId = Auth.getUserId();
      const week = Storage.getCurrentWeek(userId);
      if (week?.priorities) {
        week.priorities = week.priorities.filter(p => p.position !== position);
        Storage.saveWeek(userId, week);
      }
      Router.navigate('/planning');
    });
  }

  goToConfirmation() {
    Router.navigate('/planning/confirm');
  }

  showConfirmation() {
    this.state.currentScreen = 'confirmation';
    const userId = Auth.getUserId();
    const week = Storage.getCurrentWeek(userId);
    const priorities = week?.priorities || [];

    if (priorities.length === 0) {
      Router.navigate('/planning');
      return;
    }

    this.elements.mainContent.innerHTML = `
      <div class="page-header">
        <button class="btn btn-ghost" onclick="Router.navigate('/planning')">← Back</button>
        <h1 class="page-title">Confirm Your Week</h1>
      </div>

      <div class="card">
        <h2>Your ${priorities.length} Priorities</h2>
        <p class="text-secondary mt-sm">${DateUtils.formatWeekRange()}</p>

        <div class="priority-list mt-xl">
          ${priorities.map(p => `
            <div class="priority-card">
              <div class="priority-header" onclick="Router.navigate('/planning/priority/${p.position}')">
                <div class="priority-number p${p.position}">${p.position}</div>
                <div class="priority-info">
                  <div class="priority-title">${this.escapeHtml(p.title)}</div>
                  <div class="priority-metric">${p.metric || 'No metric'} • ${p.milestones?.length || 0} milestones</div>
                </div>
                <span class="text-secondary">Edit →</span>
              </div>
            </div>
          `).join('')}
        </div>

        <div class="quote mt-xl">
          "Once confirmed, priorities cannot be changed this week. You can mark them blocked if circumstances change, but you cannot add new ones. This is intentional."
        </div>

        <div class="editor-actions">
          <button class="btn btn-secondary" onclick="Router.navigate('/planning')">Edit Priorities</button>
          <button class="btn btn-primary btn-lg" onclick="Force3App.lockWeek()">
            Lock & Start Week
          </button>
        </div>
      </div>
    `;
  }

  lockWeek() {
    const userId = Auth.getUserId();
    const week = Storage.getCurrentWeek(userId);

    week.status = 'active';
    week.confirmedAt = new Date().toISOString();

    Storage.saveWeek(userId, week);
    Router.navigate('/dashboard');
  }

  // ==========================================
  // Dashboard
  // ==========================================

  showDashboard() {
    this.state.currentScreen = 'dashboard';
    const userId = Auth.getUserId();
    let week = Storage.getCurrentWeek(userId);

    if (!week || week.status === 'planning') {
      Router.navigate('/planning');
      return;
    }

    // Check if reflection time
    if (DateUtils.isReflectionTime() && week.status === 'active') {
      week.status = 'reflecting';
      Storage.saveWeek(userId, week);
    }

    if (week.status === 'reflecting') {
      Router.navigate('/reflection');
      return;
    }

    const priorities = week.priorities || [];
    const dayOfWeek = DateUtils.getWorkDay();
    const progress = DateUtils.getWeekProgress();
    const insights = Analytics.getInsights(userId);

    this.elements.mainContent.innerHTML = `
      <div class="page-header">
        <h1 class="page-title">This Week</h1>
        <p class="page-subtitle">${DateUtils.formatWeekRange()}</p>
      </div>

      <div class="day-indicator">
        <span class="day-text">Day ${Math.min(dayOfWeek, 5)} of 5</span>
        <div class="day-progress">
          <div class="day-progress-fill" style="width: ${progress * 100}%"></div>
        </div>
        ${dayOfWeek >= 4 ? '<span class="text-warning">Reflection Friday</span>' : ''}
      </div>

      <div class="priority-list">
        ${priorities.map(p => this.renderDashboardPriority(p)).join('')}
      </div>

      ${insights.length > 0 ? `
        <div class="mt-xl">
          <h3 class="mb-md">Insights</h3>
          ${insights.map(i => `
            <div class="attention-item ${i.type}">
              ${i.message}
            </div>
          `).join('')}
        </div>
      ` : ''}

      <div class="mt-xl">
        <button class="btn btn-ghost" onclick="Router.navigate('/history')">View History →</button>
      </div>
    `;
  }

  renderDashboardPriority(priority) {
    const completedMilestones = priority.milestones?.filter(m => m.completed).length || 0;
    const totalMilestones = priority.milestones?.length || 0;

    return `
      <div class="priority-card ${this.state.expandedPriority === priority.id ? 'expanded' : ''}">
        <div class="priority-header" onclick="Force3App.togglePriorityExpand('${priority.id}')">
          <div class="priority-number p${priority.position}">${priority.position}</div>
          <div class="priority-info">
            <div class="priority-title">${this.escapeHtml(priority.title)}</div>
            <div class="priority-metric">
              ${priority.metric || 'No metric'} • ${completedMilestones}/${totalMilestones} milestones
            </div>
          </div>
          <select class="priority-status status-${priority.status}" onchange="Force3App.updatePriorityStatus('${priority.id}', this.value)" onclick="event.stopPropagation()">
            <option value="not_started" ${priority.status === 'not_started' ? 'selected' : ''}>Not Started</option>
            <option value="in_progress" ${priority.status === 'in_progress' ? 'selected' : ''}>In Progress</option>
            <option value="completed" ${priority.status === 'completed' ? 'selected' : ''}>Completed</option>
            <option value="blocked" ${priority.status === 'blocked' ? 'selected' : ''}>Blocked</option>
          </select>
        </div>

        <div class="priority-body" id="priority-body-${priority.id}" style="display: ${this.state.expandedPriority === priority.id ? 'block' : 'none'};">
          ${priority.approach ? `
            <div class="priority-section">
              <div class="priority-section-title">Approach</div>
              <p class="text-secondary">${this.escapeHtml(priority.approach)}</p>
            </div>
          ` : ''}

          <div class="priority-section">
            <div class="priority-section-title">Milestones</div>
            <div class="milestone-list">
              ${priority.milestones?.map((m, i) => `
                <div class="milestone-item">
                  <div class="milestone-checkbox ${m.completed ? 'checked' : ''}"
                    onclick="Force3App.toggleDashboardMilestone('${priority.id}', ${i})"></div>
                  <span class="milestone-text ${m.completed ? 'completed' : ''}">${this.escapeHtml(m.title)}</span>
                </div>
              `).join('') || '<p class="text-tertiary">No milestones</p>'}
            </div>
          </div>

          <div class="priority-section">
            <div class="priority-section-title">Notes</div>
            <div class="notes-list">
              ${priority.notes?.map(n => `
                <div class="note-item">
                  <div class="note-content">${this.escapeHtml(n.content)}</div>
                  <div class="note-date">${DateUtils.formatRelative(n.createdAt)}</div>
                </div>
              `).join('') || ''}
            </div>
            <div class="add-note-form">
              <input type="text" id="note-input-${priority.id}" placeholder="Add a note...">
              <button class="btn btn-secondary btn-sm" onclick="Force3App.addNote('${priority.id}')">Add</button>
            </div>
          </div>

          ${priority.status === 'blocked' ? `
            <div class="priority-section">
              <div class="priority-section-title">Blocked Reason</div>
              <input type="text" id="blocked-reason-${priority.id}"
                value="${this.escapeHtml(priority.blockedReason || '')}"
                placeholder="What's blocking this?"
                onchange="Force3App.updateBlockedReason('${priority.id}', this.value)">
            </div>
          ` : ''}
        </div>
      </div>
    `;
  }

  togglePriorityExpand(priorityId) {
    this.state.expandedPriority = this.state.expandedPriority === priorityId ? null : priorityId;
    const body = document.getElementById(`priority-body-${priorityId}`);
    const card = body?.closest('.priority-card');

    if (body) {
      body.style.display = this.state.expandedPriority === priorityId ? 'block' : 'none';
    }
    if (card) {
      card.classList.toggle('expanded', this.state.expandedPriority === priorityId);
    }
  }

  updatePriorityStatus(priorityId, status) {
    const userId = Auth.getUserId();
    const week = Storage.getCurrentWeek(userId);
    const priority = week?.priorities?.find(p => p.id === priorityId);

    if (priority) {
      priority.status = status;
      if (status === 'completed') {
        priority.milestones?.forEach(m => m.completed = true);
      }
      Storage.saveWeek(userId, week);
      this.showDashboard(); // Refresh
    }
  }

  toggleDashboardMilestone(priorityId, index) {
    const userId = Auth.getUserId();
    const week = Storage.getCurrentWeek(userId);
    const priority = week?.priorities?.find(p => p.id === priorityId);

    if (priority?.milestones?.[index]) {
      priority.milestones[index].completed = !priority.milestones[index].completed;
      if (priority.milestones[index].completed) {
        priority.milestones[index].completedAt = new Date().toISOString();
      }

      // Auto-update status
      const allCompleted = priority.milestones.every(m => m.completed);
      const someCompleted = priority.milestones.some(m => m.completed);
      if (allCompleted) {
        priority.status = 'completed';
      } else if (someCompleted && priority.status === 'not_started') {
        priority.status = 'in_progress';
      }

      Storage.saveWeek(userId, week);
      this.showDashboard();
    }
  }

  addNote(priorityId) {
    const input = document.getElementById(`note-input-${priorityId}`);
    const content = input?.value.trim();
    if (!content) return;

    const userId = Auth.getUserId();
    const week = Storage.getCurrentWeek(userId);
    const priority = week?.priorities?.find(p => p.id === priorityId);

    if (priority) {
      if (!priority.notes) priority.notes = [];
      priority.notes.push({
        id: Storage.generateId(),
        content,
        createdAt: new Date().toISOString()
      });
      Storage.saveWeek(userId, week);
      input.value = '';
      this.showDashboard();
    }
  }

  updateBlockedReason(priorityId, reason) {
    const userId = Auth.getUserId();
    const week = Storage.getCurrentWeek(userId);
    const priority = week?.priorities?.find(p => p.id === priorityId);

    if (priority) {
      priority.blockedReason = reason;
      Storage.saveWeek(userId, week);
    }
  }

  // ==========================================
  // Reflection
  // ==========================================

  showReflection() {
    this.state.currentScreen = 'reflection';
    const userId = Auth.getUserId();
    const week = Storage.getCurrentWeek(userId);

    if (!week || week.status === 'planning') {
      Router.navigate('/planning');
      return;
    }

    const priorities = week.priorities || [];
    const unreflected = priorities.filter(p => !p.outcome);

    if (unreflected.length > 0) {
      Router.navigate(`/reflection/priority/${unreflected[0].position}`);
      return;
    }

    Router.navigate('/reflection/summary');
  }

  showPriorityReflection(position) {
    this.state.currentScreen = 'reflection';
    const pos = parseInt(position);
    const userId = Auth.getUserId();
    const week = Storage.getCurrentWeek(userId);
    const priority = week?.priorities?.find(p => p.position === pos);

    if (!priority) {
      Router.navigate('/reflection');
      return;
    }

    const completedMilestones = priority.milestones?.filter(m => m.completed).length || 0;
    const totalMilestones = priority.milestones?.length || 0;

    this.elements.mainContent.innerHTML = `
      <div class="page-header">
        <h1 class="page-title">Week Reflection</h1>
        <p class="page-subtitle">Priority ${pos} of ${week.priorities.length}</p>
      </div>

      <div class="reflection-card">
        <div class="editor-header">
          <div class="editor-number p${pos}">${pos}</div>
          <div>
            <h2>${this.escapeHtml(priority.title)}</h2>
            <p class="text-secondary">${priority.metric || 'No metric'} • ${completedMilestones}/${totalMilestones} milestones completed</p>
          </div>
        </div>

        <div class="priority-section">
          <div class="priority-section-title">How did it go?</div>
          <div class="outcome-options">
            <div class="outcome-option ${priority.outcome === 'completed' ? 'selected' : ''}"
              onclick="Force3App.selectOutcome(${pos}, 'completed')">
              <div class="outcome-label">✓ Completed</div>
              <div class="outcome-desc">Achieved the outcome</div>
            </div>
            <div class="outcome-option ${priority.outcome === 'partial' ? 'selected' : ''}"
              onclick="Force3App.selectOutcome(${pos}, 'partial')">
              <div class="outcome-label">◐ Partial</div>
              <div class="outcome-desc">Made progress, not finished</div>
            </div>
            <div class="outcome-option ${priority.outcome === 'blocked' ? 'selected' : ''}"
              onclick="Force3App.selectOutcome(${pos}, 'blocked')">
              <div class="outcome-label">⊘ Blocked</div>
              <div class="outcome-desc">External factors prevented progress</div>
            </div>
            <div class="outcome-option ${priority.outcome === 'dropped' ? 'selected' : ''}"
              onclick="Force3App.selectOutcome(${pos}, 'dropped')">
              <div class="outcome-label">✗ Dropped</div>
              <div class="outcome-desc">Deprioritized intentionally</div>
            </div>
          </div>
        </div>

        <div class="form-group">
          <label>What is now true that was not true on Monday?</label>
          <textarea id="reflection-learnings" rows="3" placeholder="Be specific. What changed in the world?">${this.escapeHtml(priority.learnings || '')}</textarea>
        </div>

        <div class="form-group">
          <label>What system did you change?</label>
          <textarea id="reflection-system" rows="2" placeholder="Did you fix the system or just the symptom?">${this.escapeHtml(priority.systemChange || '')}</textarea>
          <p class="hint">Fixing the symptom means the same problem returns next week.</p>
        </div>

        ${priority.outcome !== 'completed' ? `
          <div class="priority-section">
            <div class="carry-forward-toggle ${priority.carryForward ? 'active' : ''}"
              onclick="Force3App.toggleCarryForward(${pos})">
              <div class="toggle-switch"></div>
              <div>
                <div>Carry forward to next week</div>
                <div class="text-secondary text-sm">Continue working on this priority</div>
              </div>
            </div>
            ${priority.carryCount >= 2 ? `
              <div class="carry-warning">
                This priority has been carried forward ${priority.carryCount} times.
                Consider breaking it into smaller pieces or admitting it's not actually a priority.
              </div>
            ` : ''}
          </div>
        ` : ''}

        <div class="editor-actions">
          <button class="btn btn-primary" onclick="Force3App.saveReflection(${pos})">
            ${this.getNextReflectionButton(week.priorities, pos)}
          </button>
        </div>
      </div>
    `;
  }

  getNextReflectionButton(priorities, currentPos) {
    const remaining = priorities.filter(p => p.position > currentPos && !p.outcome);
    if (remaining.length > 0) {
      return `Continue to Priority ${remaining[0].position} →`;
    }
    return 'View Summary →';
  }

  selectOutcome(position, outcome) {
    const userId = Auth.getUserId();
    const week = Storage.getCurrentWeek(userId);
    const priority = week?.priorities?.find(p => p.position === position);

    if (priority) {
      priority.outcome = outcome;
      Storage.saveWeek(userId, week);

      // Update UI
      document.querySelectorAll('.outcome-option').forEach(el => {
        el.classList.remove('selected');
        if (el.onclick.toString().includes(`'${outcome}'`)) {
          el.classList.add('selected');
        }
      });
    }
  }

  toggleCarryForward(position) {
    const userId = Auth.getUserId();
    const week = Storage.getCurrentWeek(userId);
    const priority = week?.priorities?.find(p => p.position === position);

    if (priority) {
      priority.carryForward = !priority.carryForward;
      Storage.saveWeek(userId, week);

      const toggle = document.querySelector('.carry-forward-toggle');
      if (toggle) {
        toggle.classList.toggle('active', priority.carryForward);
      }
    }
  }

  saveReflection(position) {
    const userId = Auth.getUserId();
    const week = Storage.getCurrentWeek(userId);
    const priority = week?.priorities?.find(p => p.position === position);

    if (!priority) return;

    if (!priority.outcome) {
      alert('Please select an outcome');
      return;
    }

    priority.learnings = document.getElementById('reflection-learnings')?.value || '';
    priority.systemChange = document.getElementById('reflection-system')?.value || '';

    Storage.saveWeek(userId, week);

    // Find next unreflected priority
    const unreflected = week.priorities.filter(p => p.position > position && !p.outcome);
    if (unreflected.length > 0) {
      Router.navigate(`/reflection/priority/${unreflected[0].position}`);
    } else {
      Router.navigate('/reflection/summary');
    }
  }

  showReflectionSummary() {
    this.state.currentScreen = 'reflection-summary';
    const userId = Auth.getUserId();
    const week = Storage.getCurrentWeek(userId);
    const priorities = week?.priorities || [];

    const completed = priorities.filter(p => p.outcome === 'completed').length;
    const partial = priorities.filter(p => p.outcome === 'partial').length;
    const blocked = priorities.filter(p => p.outcome === 'blocked').length;
    const dropped = priorities.filter(p => p.outcome === 'dropped').length;

    const completedMilestones = priorities.reduce((sum, p) => sum + (p.milestones?.filter(m => m.completed).length || 0), 0);
    const totalMilestones = priorities.reduce((sum, p) => sum + (p.milestones?.length || 0), 0);

    const rate4Week = Analytics.get4WeekRate(userId);

    this.elements.mainContent.innerHTML = `
      <div class="page-header">
        <h1 class="page-title">Week Complete</h1>
        <p class="page-subtitle">${DateUtils.formatWeekRange()}</p>
      </div>

      <div class="summary-stats">
        <div class="summary-stat-card">
          <div class="summary-stat-value">${completed}/${priorities.length}</div>
          <div class="summary-stat-label">Priorities Completed</div>
        </div>
        <div class="summary-stat-card">
          <div class="summary-stat-value">${completedMilestones}/${totalMilestones}</div>
          <div class="summary-stat-label">Milestones Hit</div>
        </div>
        <div class="summary-stat-card">
          <div class="summary-stat-value">${rate4Week}%</div>
          <div class="summary-stat-label">4-Week Rate</div>
        </div>
      </div>

      <div class="card">
        <h3>Outcomes</h3>
        <div class="summary-outcomes mt-md">
          ${priorities.map(p => `
            <div class="outcome-item">
              <div class="outcome-icon ${p.outcome}">
                ${p.outcome === 'completed' ? '✓' : p.outcome === 'partial' ? '◐' : p.outcome === 'blocked' ? '⊘' : '✗'}
              </div>
              <div>
                <div>${this.escapeHtml(p.title)}</div>
                <div class="text-secondary text-sm">
                  ${p.outcome === 'completed' ? 'Completed' : p.outcome === 'partial' ? 'Partial progress' : p.outcome === 'blocked' ? 'Blocked' : 'Dropped'}
                  ${p.carryForward ? ' • Carrying forward' : ''}
                </div>
              </div>
            </div>
          `).join('')}
        </div>

        ${completed === priorities.length ? `
          <div class="quote mt-lg">
            "${priorities.length} of ${priorities.length} completed. Keep compounding. 1% better beats 100% once."
          </div>
        ` : completed === 0 ? `
          <div class="quote mt-lg">
            "Zero completed. Be honest: were these actual priorities, or wishes? What needs to change?"
          </div>
        ` : `
          <div class="quote mt-lg">
            "${completed} of ${priorities.length} completed. Progress compounds. What will you do differently next week?"
          </div>
        `}

        <div class="editor-actions">
          <button class="btn btn-primary btn-lg" onclick="Force3App.completeWeek()">
            Start Next Week →
          </button>
        </div>
      </div>
    `;
  }

  completeWeek() {
    const userId = Auth.getUserId();
    const week = Storage.getCurrentWeek(userId);

    // Mark week as completed
    week.status = 'completed';
    week.completedAt = new Date().toISOString();
    week.reflection = {
      prioritiesSet: week.priorities?.length || 0,
      prioritiesCompleted: week.priorities?.filter(p => p.outcome === 'completed').length || 0,
      milestonesTotal: week.priorities?.reduce((sum, p) => sum + (p.milestones?.length || 0), 0) || 0,
      milestonesCompleted: week.priorities?.reduce((sum, p) => sum + (p.milestones?.filter(m => m.completed).length || 0), 0) || 0,
      submittedAt: new Date().toISOString()
    };

    Storage.saveWeek(userId, week);

    // Create new week with carry-forward priorities
    const newWeek = this.createNewWeek(userId);
    const toCarry = week.priorities?.filter(p => p.carryForward && p.outcome !== 'completed') || [];

    toCarry.forEach((p, i) => {
      newWeek.priorities.push({
        ...p,
        id: Storage.generateId(),
        position: i + 1,
        status: 'not_started',
        notes: [],
        outcome: null,
        learnings: null,
        systemChange: null,
        carryForward: false,
        carryCount: (p.carryCount || 0) + 1,
        carriedFromId: p.id,
        milestones: p.milestones?.map(m => ({ ...m, completed: false, completedAt: null })) || []
      });
    });

    Storage.saveWeek(userId, newWeek);
    Router.navigate('/planning');
  }

  // ==========================================
  // History
  // ==========================================

  showHistory() {
    this.state.currentScreen = 'history';
    const userId = Auth.getUserId();
    const weeks = Storage.getCompletedWeeks(userId);

    this.elements.mainContent.innerHTML = `
      <div class="page-header">
        <h1 class="page-title">History</h1>
        <p class="page-subtitle">${weeks.length} weeks tracked</p>
      </div>

      ${weeks.length === 0 ? `
        <div class="empty-state">
          <div class="empty-state-icon">📊</div>
          <div class="empty-state-title">No history yet</div>
          <div class="empty-state-text">Complete your first week to start building your track record.</div>
        </div>
      ` : `
        <div class="priority-list">
          ${weeks.map(w => {
            const completed = w.priorities?.filter(p => p.outcome === 'completed').length || 0;
            const total = w.priorities?.length || 0;
            const rate = total > 0 ? Math.round((completed / total) * 100) : 0;

            return `
              <div class="priority-card" onclick="Router.navigate('/history/${w.id}')">
                <div class="priority-header">
                  <div class="priority-info">
                    <div class="priority-title">Week ${w.weekNumber}, ${w.year}</div>
                    <div class="priority-metric">${completed}/${total} completed • ${rate}%</div>
                  </div>
                  <div class="progress-bar" style="width: 100px;">
                    <div class="progress-fill ${rate >= 80 ? 'success' : rate >= 50 ? '' : 'warning'}"
                      style="width: ${rate}%"></div>
                  </div>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `}
    `;
  }

  showWeekDetail(weekId) {
    const userId = Auth.getUserId();
    const week = Storage.getWeek(userId, weekId);

    if (!week) {
      Router.navigate('/history');
      return;
    }

    const priorities = week.priorities || [];

    this.elements.mainContent.innerHTML = `
      <div class="page-header">
        <button class="btn btn-ghost" onclick="Router.navigate('/history')">← Back</button>
        <h1 class="page-title">Week ${week.weekNumber}, ${week.year}</h1>
      </div>

      <div class="priority-list">
        ${priorities.map(p => `
          <div class="priority-card">
            <div class="priority-header">
              <div class="priority-number p${p.position}">${p.position}</div>
              <div class="priority-info">
                <div class="priority-title">${this.escapeHtml(p.title)}</div>
                <div class="priority-metric">${p.metric || 'No metric'}</div>
              </div>
              <span class="priority-status status-${p.outcome || 'not_started'}">
                ${p.outcome || 'No outcome'}
              </span>
            </div>
            ${p.learnings ? `
              <div class="priority-body" style="display: block;">
                <div class="priority-section">
                  <div class="priority-section-title">Learnings</div>
                  <p class="text-secondary">${this.escapeHtml(p.learnings)}</p>
                </div>
              </div>
            ` : ''}
          </div>
        `).join('')}
      </div>
    `;
  }

  // ==========================================
  // Admin Dashboard
  // ==========================================

  showAdminDashboard() {
    if (!Auth.isAdmin()) {
      Router.navigate('/dashboard');
      return;
    }

    this.state.currentScreen = 'admin';
    const data = Analytics.getAdminDashboard();
    const dayOfWeek = DateUtils.getWorkDay();

    this.elements.mainContent.innerHTML = `
      <div class="admin-header">
        <div>
          <h1 class="page-title">Team Dashboard</h1>
          <p class="page-subtitle">${DateUtils.formatWeekRange()} • Day ${Math.min(dayOfWeek, 5)} of 5</p>
        </div>
        <button class="btn btn-primary" onclick="Router.navigate('/planning')">
          My Priorities →
        </button>
      </div>

      <div class="summary-stats mb-xl">
        <div class="summary-stat-card">
          <div class="summary-stat-value">${data.teamStats.usersWithPriorities}/${data.teamStats.totalUsers}</div>
          <div class="summary-stat-label">Set Priorities</div>
        </div>
        <div class="summary-stat-card">
          <div class="summary-stat-value">${data.teamStats.avgCompletionRate}%</div>
          <div class="summary-stat-label">Avg Completion Rate</div>
        </div>
        <div class="summary-stat-card">
          <div class="summary-stat-value">${data.attentionItems.length}</div>
          <div class="summary-stat-label">Items Need Attention</div>
        </div>
      </div>

      <table class="team-table">
        <thead>
          <tr>
            <th>Name</th>
            <th>Status</th>
            <th>Priorities</th>
            <th>4-Wk Rate</th>
            <th>Flags</th>
          </tr>
        </thead>
        <tbody>
          ${data.users.map(({ user, week, completionRate }) => {
            const flags = Analytics.getFlags(user.id);
            const priorityCount = week?.priorities?.length || 0;
            const blockedCount = week?.priorities?.filter(p => p.status === 'blocked').length || 0;

            return `
              <tr class="clickable" onclick="Router.navigate('/admin/user/${user.id}')">
                <td><strong>${this.escapeHtml(user.name)}</strong></td>
                <td>
                  <span class="priority-status status-${week?.status || 'planning'}">
                    ${week?.status || 'Not started'}
                  </span>
                </td>
                <td>${priorityCount} set${blockedCount > 0 ? ` (${blockedCount} blocked)` : ''}</td>
                <td>${completionRate}%</td>
                <td>
                  ${flags.map(f => `<span class="flag flag-${f.type}">${f.message}</span>`).join('')}
                  ${flags.length === 0 ? '-' : ''}
                </td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>

      ${data.attentionItems.length > 0 ? `
        <div class="attention-section">
          <div class="attention-title">⚠️ Attention Needed</div>
          <div class="attention-list">
            ${data.attentionItems.slice(0, 5).map(item => `
              <div class="attention-item ${item.type}">
                <strong>${item.user}:</strong> ${item.message}
              </div>
            `).join('')}
          </div>
        </div>
      ` : ''}

      ${data.competingPriorities.length > 0 ? `
        <div class="attention-section">
          <div class="attention-title">🔀 Competing Priorities</div>
          <div class="attention-list">
            ${data.competingPriorities.map(cp => `
              <div class="attention-item info">
                ${cp.message}
              </div>
            `).join('')}
          </div>
        </div>
      ` : ''}

      ${data.orphanedPriorities.length > 0 ? `
        <div class="attention-section">
          <div class="attention-title">❓ Orphaned Priorities</div>
          <div class="attention-list">
            ${data.orphanedPriorities.map(op => `
              <div class="attention-item warning">
                <strong>${op.user}:</strong> "${this.escapeHtml(op.priority)}" - ${op.reason}
              </div>
            `).join('')}
          </div>
        </div>
      ` : ''}

      <div class="mt-xl">
        <button class="btn btn-secondary" onclick="Force3App.runTeamAnalysis()">
          Run AI Analysis
        </button>
      </div>
    `;
  }

  async runTeamAnalysis() {
    const data = Analytics.getAdminDashboard();
    const result = await AI.analyzeTeamPriorities(data.users);

    if (result.success) {
      alert(result.analysis);
    } else {
      alert('Error: ' + result.error);
    }
  }

  showUserDetail(userId) {
    if (!Auth.isAdmin()) {
      Router.navigate('/dashboard');
      return;
    }

    const user = Storage.getUser(userId);
    const week = Storage.getCurrentWeek(userId);
    const completionRate = Analytics.get4WeekRate(userId);

    if (!user) {
      Router.navigate('/admin');
      return;
    }

    const priorities = week?.priorities || [];

    this.elements.mainContent.innerHTML = `
      <div class="page-header">
        <button class="btn btn-ghost" onclick="Router.navigate('/admin')">← Back</button>
        <h1 class="page-title">${this.escapeHtml(user.name)}</h1>
        <p class="page-subtitle">${completionRate}% completion rate (4-week)</p>
      </div>

      ${priorities.length === 0 ? `
        <div class="empty-state">
          <div class="empty-state-icon">📋</div>
          <div class="empty-state-title">No priorities set</div>
          <div class="empty-state-text">${user.name} has not set priorities for this week yet.</div>
        </div>
      ` : `
        <div class="priority-list">
          ${priorities.map(p => `
            <div class="priority-card">
              <div class="priority-header">
                <div class="priority-number p${p.position}">${p.position}</div>
                <div class="priority-info">
                  <div class="priority-title">${this.escapeHtml(p.title)}</div>
                  <div class="priority-metric">${p.metric || 'No metric'} • ${p.milestones?.length || 0} milestones</div>
                </div>
                <span class="priority-status status-${p.status}">${p.status.replace('_', ' ')}</span>
              </div>
              ${p.status === 'blocked' && p.blockedReason ? `
                <div class="priority-body" style="display: block;">
                  <div class="attention-item error">
                    <strong>Blocked:</strong> ${this.escapeHtml(p.blockedReason)}
                  </div>
                </div>
              ` : ''}
            </div>
          `).join('')}
        </div>
      `}
    `;
  }

  // ==========================================
  // Helpers
  // ==========================================

  createNewWeek(userId) {
    const now = new Date();
    const week = {
      id: DateUtils.getWeekId(),
      userId,
      year: DateUtils.getISOWeekYear(),
      weekNumber: DateUtils.getISOWeek(),
      startDate: DateUtils.getWeekStart().toISOString(),
      endDate: DateUtils.getWeekEnd().toISOString(),
      status: 'planning',
      priorities: [],
      reflection: null,
      confirmedAt: null,
      completedAt: null
    };

    Storage.saveWeek(userId, week);
    return week;
  }

  saveCurrentWeek() {
    const userId = Auth.getUserId();
    const week = Storage.getCurrentWeek(userId);
    if (week) {
      Storage.saveWeek(userId, week);
    }
  }

  escapeHtml(str) {
    if (!str) return '';
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }
}

// Initialize app
window.Force3App = new Force3App();
