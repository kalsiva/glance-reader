/**
 * Glance — Speed Reading Application
 *
 * Implements Rapid Serial Visual Presentation (RSVP) with:
 * - Optimal Recognition Point (ORP) at ~30% into word (research-based)
 * - Intelligent timing: longer pauses at punctuation, short words get more time
 * - Progress tracking with localStorage persistence
 * - URL text extraction
 *
 * Research sources:
 * - Spritz timing algorithms
 * - "Perceptual and Cognitive Factors Imposing Speed Limits on Reading Rate" (PLOS One)
 */

class GlanceReader {
  constructor() {
    // State
    this.words = [];
    this.currentIndex = 0;
    this.isPlaying = false;
    this.wpm = 300;
    this.intervalId = null;
    this.textHash = '';

    // DOM Elements
    this.elements = {
      // Input section
      inputSection: document.getElementById('input-section'),
      textInput: document.getElementById('text-input'),
      urlInput: document.getElementById('url-input'),
      startBtn: document.getElementById('start-btn'),
      tabBtns: document.querySelectorAll('.tab-btn'),
      tabPanes: document.querySelectorAll('.tab-pane'),

      // Reader section
      readerSection: document.getElementById('reader-section'),
      wordDisplay: document.getElementById('word-display'),
      rsvpDisplay: document.querySelector('.rsvp-display'),
      beforeSpan: document.querySelector('.word-display .before'),
      orpSpan: document.querySelector('.word-display .orp'),
      afterSpan: document.querySelector('.word-display .after'),

      // Progress
      progressBar: document.getElementById('progress-bar'),
      progressFill: document.getElementById('progress-fill'),
      wordCount: document.getElementById('word-count'),
      timeRemaining: document.getElementById('time-remaining'),

      // Controls
      playPauseBtn: document.getElementById('play-pause-btn'),
      playIcon: document.getElementById('play-icon'),
      pauseIcon: document.getElementById('pause-icon'),
      backBtn: document.getElementById('back-btn'),
      rewindBtn: document.getElementById('rewind-btn'),
      forwardBtn: document.getElementById('forward-btn'),
      resetBtn: document.getElementById('reset-btn'),

      // Speed
      speedSlider: document.getElementById('speed-slider'),
      speedValue: document.getElementById('speed-value'),

      // Other
      savedIndicator: document.getElementById('saved-indicator'),
      resumeModal: document.getElementById('resume-modal'),
      resumeInfo: document.getElementById('resume-info'),
      resumeBtn: document.getElementById('resume-btn'),
      restartBtn: document.getElementById('restart-btn'),
    };

    this.init();
  }

  init() {
    this.bindEvents();
    this.loadSettings();
  }

  bindEvents() {
    // Tab switching
    this.elements.tabBtns.forEach(btn => {
      btn.addEventListener('click', () => this.switchTab(btn.dataset.tab));
    });

    // Start reading
    this.elements.startBtn.addEventListener('click', () => this.startReading());

    // Playback controls
    this.elements.playPauseBtn.addEventListener('click', () => this.togglePlayPause());
    this.elements.backBtn.addEventListener('click', () => this.goToStart());
    this.elements.rewindBtn.addEventListener('click', () => this.rewind());
    this.elements.forwardBtn.addEventListener('click', () => this.forward());
    this.elements.resetBtn.addEventListener('click', () => this.reset());

    // Speed control
    this.elements.speedSlider.addEventListener('input', (e) => {
      this.setSpeed(parseInt(e.target.value));
    });

    // Progress bar click
    this.elements.progressBar.addEventListener('click', (e) => {
      this.seekToPosition(e);
    });

    // Resume modal
    this.elements.resumeBtn.addEventListener('click', () => this.resumeProgress());
    this.elements.restartBtn.addEventListener('click', () => this.startFresh());

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => this.handleKeyboard(e));

    // Save progress periodically and on page unload
    window.addEventListener('beforeunload', () => this.saveProgress());
  }

  switchTab(tab) {
    this.elements.tabBtns.forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tab === tab);
    });
    this.elements.tabPanes.forEach(pane => {
      pane.classList.toggle('active', pane.id === `${tab}-tab`);
    });
  }

  async startReading() {
    const activeTab = document.querySelector('.tab-btn.active').dataset.tab;
    let text = '';

    if (activeTab === 'text') {
      text = this.elements.textInput.value.trim();
    } else {
      const url = this.elements.urlInput.value.trim();
      if (!url) {
        alert('Please enter a URL');
        return;
      }

      this.elements.startBtn.disabled = true;
      this.elements.startBtn.textContent = 'Fetching...';
      this.elements.startBtn.classList.add('loading');

      try {
        text = await this.fetchUrlContent(url);
      } catch (error) {
        alert('Failed to fetch URL content: ' + error.message);
        this.elements.startBtn.disabled = false;
        this.elements.startBtn.textContent = 'Begin Reading';
        this.elements.startBtn.classList.remove('loading');
        return;
      }

      this.elements.startBtn.disabled = false;
      this.elements.startBtn.textContent = 'Begin Reading';
      this.elements.startBtn.classList.remove('loading');
    }

    if (!text) {
      alert('Please enter some text to read');
      return;
    }

    this.processText(text);
  }

  async fetchUrlContent(url) {
    // Use a CORS proxy for fetching external URLs
    const corsProxy = 'https://api.allorigins.win/raw?url=';

    const response = await fetch(corsProxy + encodeURIComponent(url));
    if (!response.ok) {
      throw new Error('Failed to fetch URL');
    }

    const html = await response.text();
    return this.extractTextFromHtml(html);
  }

  extractTextFromHtml(html) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');

    // Remove non-content elements
    const removeSelectors = ['script', 'style', 'nav', 'header', 'footer', 'aside', 'noscript', 'iframe', 'svg'];
    removeSelectors.forEach(selector => {
      doc.querySelectorAll(selector).forEach(el => el.remove());
    });

    // Try to find main content
    const mainContent = doc.querySelector('article, main, [role="main"], .content, .post, .article, .entry-content');
    const targetElement = mainContent || doc.body;

    // Get text content
    let text = targetElement.innerText || targetElement.textContent;

    // Clean up whitespace
    text = text.replace(/\s+/g, ' ').trim();

    return text;
  }

  processText(text) {
    // Create hash for identifying this text
    this.textHash = this.hashCode(text.substring(0, 500));

    // Split into words, filter empty strings
    this.words = text.split(/\s+/).filter(word => word.length > 0);

    if (this.words.length === 0) {
      alert('No readable text found');
      return;
    }

    // Check for saved progress
    const savedProgress = this.getSavedProgress();
    if (savedProgress && savedProgress.index > 0 && savedProgress.index < this.words.length) {
      this.showResumeModal(savedProgress);
    } else {
      this.startFresh();
    }
  }

  showResumeModal(savedProgress) {
    const percentComplete = Math.round((savedProgress.index / this.words.length) * 100);
    this.elements.resumeInfo.textContent =
      `${percentComplete}% complete (${savedProgress.index} of ${this.words.length} words)`;
    this.elements.resumeModal.classList.remove('hidden');
  }

  resumeProgress() {
    const savedProgress = this.getSavedProgress();
    this.currentIndex = savedProgress ? savedProgress.index : 0;
    this.wpm = savedProgress ? savedProgress.wpm : this.wpm;
    this.elements.speedSlider.value = this.wpm;
    this.elements.speedValue.textContent = this.wpm;

    this.elements.resumeModal.classList.add('hidden');
    this.showReader();
  }

  startFresh() {
    this.currentIndex = 0;
    this.clearSavedProgress();
    this.elements.resumeModal.classList.add('hidden');
    this.showReader();
  }

  showReader() {
    this.elements.inputSection.classList.add('hidden');
    this.elements.readerSection.classList.remove('hidden');

    this.updateDisplay();
    this.updateProgress();

    // Auto-start after a brief delay
    setTimeout(() => this.play(), 500);
  }

  /**
   * Calculate the Optimal Recognition Point (ORP) for a word.
   * Research shows ORP is approximately 30% into the word, not center.
   * This reduces eye movement and improves recognition speed.
   *
   * Based on Spritz research and "Perceptual and Cognitive Factors
   * Imposing Speed Limits on Reading Rate" (PLOS One)
   */
  calculateORP(word) {
    // Strip punctuation for length calculation
    const cleanWord = word.replace(/[^a-zA-Z0-9]/g, '');
    const length = cleanWord.length;

    if (length === 0) return 0;
    if (length === 1) return 0;
    if (length === 2) return 0;
    if (length === 3) return 1;
    if (length === 4) return 1;
    if (length === 5) return 1;
    if (length === 6) return 1;
    if (length === 7) return 2;
    if (length === 8) return 2;
    if (length === 9) return 2;
    if (length === 10) return 3;
    if (length === 11) return 3;
    if (length === 12) return 3;
    if (length === 13) return 3;

    // For very long words, position at ~25-30%
    return Math.floor(length * 0.28);
  }

  /**
   * Calculate display delay for a word based on:
   * - Base WPM setting
   * - Punctuation (sentence ends get longer pauses for "wrap-up" processing)
   * - Word length (longer words need more time)
   * - Short common words (need slightly more time - easy to miss)
   */
  calculateWordDelay(word) {
    const baseDelay = (60 / this.wpm) * 1000; // ms per word
    let multiplier = 1.0;

    if (!word) return baseDelay;

    // Sentence-ending punctuation: 50% longer for comprehension wrap-up
    if (/[.!?]$/.test(word)) {
      multiplier += 0.5;
    }
    // Clause boundaries: 25% longer
    else if (/[,;:]$/.test(word)) {
      multiplier += 0.25;
    }
    // Paragraph indicators (em-dash, ellipsis): 30% longer
    else if (/[—…]$/.test(word) || word.endsWith('--')) {
      multiplier += 0.3;
    }

    // Long words (9+ chars) need more processing time
    const cleanLength = word.replace(/[^a-zA-Z0-9]/g, '').length;
    if (cleanLength >= 12) {
      multiplier += 0.25;
    } else if (cleanLength >= 9) {
      multiplier += 0.15;
    }

    // Short common words are easy to miss - give slightly more time
    const shortImportant = ['not', 'no', 'but', 'can', 'may', 'will', 'do', 'if', 'or', 'so', 'as', 'is', 'it', 'be', 'he', 'we', 'an'];
    if (shortImportant.includes(word.toLowerCase().replace(/[^a-z]/g, ''))) {
      multiplier += 0.1;
    }

    return baseDelay * multiplier;
  }

  displayWord(word) {
    if (!word) {
      this.elements.beforeSpan.textContent = '';
      this.elements.orpSpan.textContent = '';
      this.elements.afterSpan.textContent = '';
      return;
    }

    const orpIndex = this.calculateORP(word);

    const before = word.substring(0, orpIndex);
    const orp = word.charAt(orpIndex);
    const after = word.substring(orpIndex + 1);

    this.elements.beforeSpan.textContent = before;
    this.elements.orpSpan.textContent = orp;
    this.elements.afterSpan.textContent = after;
  }

  updateDisplay() {
    const word = this.words[this.currentIndex] || '';
    this.displayWord(word);
  }

  updateProgress() {
    const progress = this.words.length > 0
      ? (this.currentIndex / this.words.length) * 100
      : 0;
    this.elements.progressFill.style.width = `${progress}%`;

    this.elements.wordCount.textContent =
      `${this.currentIndex} / ${this.words.length} words`;

    const wordsRemaining = this.words.length - this.currentIndex;
    const minutesRemaining = wordsRemaining / this.wpm;

    if (minutesRemaining < 1) {
      const seconds = Math.round(minutesRemaining * 60);
      this.elements.timeRemaining.textContent = `~${seconds}s remaining`;
    } else {
      this.elements.timeRemaining.textContent =
        `~${Math.round(minutesRemaining)} min remaining`;
    }
  }

  play() {
    if (this.isPlaying) return;
    if (this.currentIndex >= this.words.length) {
      this.currentIndex = 0;
    }

    this.isPlaying = true;
    this.elements.playIcon.classList.add('hidden');
    this.elements.pauseIcon.classList.remove('hidden');

    this.scheduleNextWord();
  }

  pause() {
    this.isPlaying = false;
    this.elements.playIcon.classList.remove('hidden');
    this.elements.pauseIcon.classList.add('hidden');

    if (this.intervalId) {
      clearTimeout(this.intervalId);
      this.intervalId = null;
    }

    this.saveProgress();
  }

  togglePlayPause() {
    if (this.isPlaying) {
      this.pause();
    } else {
      this.play();
    }
  }

  scheduleNextWord() {
    if (!this.isPlaying) return;

    const word = this.words[this.currentIndex];
    const delay = this.calculateWordDelay(word);

    this.intervalId = setTimeout(() => {
      this.currentIndex++;

      if (this.currentIndex >= this.words.length) {
        this.onComplete();
        return;
      }

      this.updateDisplay();
      this.updateProgress();
      this.scheduleNextWord();

      // Save progress every 50 words
      if (this.currentIndex % 50 === 0) {
        this.saveProgress();
      }
    }, delay);
  }

  onComplete() {
    this.pause();
    this.displayWord('Done');
    this.clearSavedProgress();
    this.showSavedIndicator('Reading complete!');
  }

  setSpeed(wpm) {
    this.wpm = wpm;
    this.elements.speedValue.textContent = wpm;
    this.saveSettings();

    // Restart playback with new speed if playing
    if (this.isPlaying) {
      clearTimeout(this.intervalId);
      this.scheduleNextWord();
    }

    this.updateProgress();
  }

  goToStart() {
    this.pause();
    this.currentIndex = 0;
    this.updateDisplay();
    this.updateProgress();
  }

  rewind() {
    const wasPlaying = this.isPlaying;
    this.pause();

    this.currentIndex = Math.max(0, this.currentIndex - 10);
    this.updateDisplay();
    this.updateProgress();

    if (wasPlaying) {
      this.play();
    }
  }

  forward() {
    const wasPlaying = this.isPlaying;
    this.pause();

    this.currentIndex = Math.min(this.words.length - 1, this.currentIndex + 10);
    this.updateDisplay();
    this.updateProgress();

    if (wasPlaying) {
      this.play();
    }
  }

  seekToPosition(e) {
    const rect = this.elements.progressBar.getBoundingClientRect();
    const clickPosition = (e.clientX - rect.left) / rect.width;
    const newIndex = Math.floor(clickPosition * this.words.length);

    const wasPlaying = this.isPlaying;
    this.pause();

    this.currentIndex = Math.max(0, Math.min(this.words.length - 1, newIndex));
    this.updateDisplay();
    this.updateProgress();

    if (wasPlaying) {
      this.play();
    }
  }

  reset() {
    this.pause();
    this.words = [];
    this.currentIndex = 0;
    this.textHash = '';

    this.elements.readerSection.classList.add('hidden');
    this.elements.inputSection.classList.remove('hidden');
    this.elements.textInput.value = '';
    this.elements.urlInput.value = '';
  }

  handleKeyboard(e) {
    // Ignore if typing in input fields
    if (e.target.tagName === 'TEXTAREA' || e.target.tagName === 'INPUT') {
      return;
    }

    // Only handle keys when reader is visible
    if (this.elements.readerSection.classList.contains('hidden')) {
      return;
    }

    switch (e.code) {
      case 'Space':
        e.preventDefault();
        this.togglePlayPause();
        break;
      case 'ArrowLeft':
        e.preventDefault();
        this.rewind();
        break;
      case 'ArrowRight':
        e.preventDefault();
        this.forward();
        break;
      case 'ArrowUp':
        e.preventDefault();
        this.setSpeed(Math.min(800, this.wpm + 25));
        this.elements.speedSlider.value = this.wpm;
        break;
      case 'ArrowDown':
        e.preventDefault();
        this.setSpeed(Math.max(150, this.wpm - 25));
        this.elements.speedSlider.value = this.wpm;
        break;
      case 'KeyR':
        if (!e.ctrlKey && !e.metaKey) {
          e.preventDefault();
          this.goToStart();
        }
        break;
      case 'Escape':
        e.preventDefault();
        this.reset();
        break;
    }
  }

  // Local Storage methods
  hashCode(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return hash.toString(36);
  }

  saveProgress() {
    if (!this.textHash || this.words.length === 0) return;

    const progress = {
      index: this.currentIndex,
      wpm: this.wpm,
      totalWords: this.words.length,
      timestamp: Date.now(),
    };

    try {
      localStorage.setItem(`glance_progress_${this.textHash}`, JSON.stringify(progress));
      this.showSavedIndicator();
    } catch (e) {
      console.warn('Failed to save progress:', e);
    }
  }

  getSavedProgress() {
    if (!this.textHash) return null;

    try {
      const saved = localStorage.getItem(`glance_progress_${this.textHash}`);
      return saved ? JSON.parse(saved) : null;
    } catch (e) {
      return null;
    }
  }

  clearSavedProgress() {
    if (!this.textHash) return;

    try {
      localStorage.removeItem(`glance_progress_${this.textHash}`);
    } catch (e) {
      console.warn('Failed to clear progress:', e);
    }
  }

  saveSettings() {
    try {
      localStorage.setItem('glance_settings', JSON.stringify({
        wpm: this.wpm,
      }));
    } catch (e) {
      console.warn('Failed to save settings:', e);
    }
  }

  loadSettings() {
    try {
      const settings = localStorage.getItem('glance_settings');
      if (settings) {
        const { wpm } = JSON.parse(settings);
        this.wpm = wpm || 300;
        this.elements.speedSlider.value = this.wpm;
        this.elements.speedValue.textContent = this.wpm;
      }
    } catch (e) {
      console.warn('Failed to load settings:', e);
    }
  }

  showSavedIndicator(message = 'Progress saved') {
    this.elements.savedIndicator.textContent = message;
    this.elements.savedIndicator.classList.remove('hidden');
    this.elements.savedIndicator.classList.add('show');

    setTimeout(() => {
      this.elements.savedIndicator.classList.remove('show');
    }, 2000);
  }
}

// Initialize the app
document.addEventListener('DOMContentLoaded', () => {
  window.glanceReader = new GlanceReader();
});
