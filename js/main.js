import {
  state,
  loadState,
  saveState,
  showToast,
  registerRefreshHandler,
  refreshAllViews,
} from './store.js';
import { initSupabase } from './db.js';
import { initAuth, initAuthModal, initLandingAuth } from './auth.js';
import { initAmbientSounds } from './audio.js';
import { initTimer, populateTimerSubjectPicker, toggleTimer, resetTimerTo } from './timer.js';
import { initDashboard, renderDashboard, startLiveEngine } from './ui/dashboard.js';
import { initTimetable, renderWeeklyTimetable, populateTimetableFilters } from './ui/timetable.js';
import { initTasks, renderTasksList, populateTaskFilterDropdown } from './ui/tasks.js';
import { initAnalytics, renderAnalytics } from './ui/analytics.js';
import { initModals } from './ui/modals.js';

function switchTab(tabId) {
  document.querySelectorAll('.nav-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.tab === tabId);
  });

  document.querySelectorAll('.tab-pane').forEach(p => {
    p.classList.toggle('active', p.id === `tab-${tabId}`);
  });

  const tabTitles = {
    today: "Today's Schedule",
    timetable: 'Weekly Timetable',
    pomodoro: 'Focus Timer',
    deadlines: 'Tasks & Deadlines',
    analytics: 'Subjects & Analytics',
  };
  const pageTitle = document.getElementById('pageTitle');
  if (pageTitle) pageTitle.textContent = tabTitles[tabId] || 'Schedule';

  if (tabId === 'today') renderDashboard();
  if (tabId === 'timetable') renderWeeklyTimetable();
  if (tabId === 'deadlines') renderTasksList();
  if (tabId === 'analytics') renderAnalytics();
}

function initNavigation() {
  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });
}

function applyTheme(theme) {
  const moonIcon = document.getElementById('themeMoon');
  const sunIcon = document.getElementById('themeSun');
  const landingMoon = document.getElementById('landingThemeMoon');
  const landingSun = document.getElementById('landingThemeSun');

  const isLight = theme === 'light';
  document.body.classList.toggle('theme-light', isLight);
  document.body.classList.toggle('theme-dark', !isLight);

  if (moonIcon) moonIcon.classList.toggle('hidden', isLight);
  if (sunIcon) sunIcon.classList.toggle('hidden', !isLight);
  if (landingMoon) landingMoon.classList.toggle('hidden', isLight);
  if (landingSun) landingSun.classList.toggle('hidden', !isLight);
}

function toggleTheme() {
  const newTheme = document.body.classList.contains('theme-light') ? 'dark' : 'light';
  state.settings.theme = newTheme;
  saveState();
  applyTheme(newTheme);
}

function initTheme() {
  applyTheme(state.settings?.theme || 'dark');
  document.getElementById('themeToggleBtn')?.addEventListener('click', toggleTheme);
}

function initKeyboardShortcuts() {
  window.addEventListener('keydown', (e) => {
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) {
      return;
    }

    if (e.code === 'Space') {
      e.preventDefault();
      toggleTimer();
    } else if (e.key === 'r' || e.key === 'R') {
      const activeModeBtn = document.querySelector('.mode-btn.active');
      const mins = activeModeBtn ? parseInt(activeModeBtn.dataset.duration, 10) : 25;
      resetTimerTo(mins);
      showToast('Timer reset');
    } else if (e.key === 'Escape') {
      document.querySelectorAll('.modal-backdrop').forEach(m => m.classList.add('hidden'));
    }
  });
}

function renderAll() {
  populateTimerSubjectPicker();
  populateTimetableFilters();
  populateTaskFilterDropdown();
  renderDashboard();
  renderWeeklyTimetable();
  renderTasksList();
  renderAnalytics();
}

document.addEventListener('DOMContentLoaded', () => {
  loadState();
  registerRefreshHandler(renderAll);

  initTheme();
  initNavigation();
  initModals();
  initAuthModal();
  initLandingAuth({ onToggleTheme: toggleTheme });
  initAmbientSounds();
  initKeyboardShortcuts();

  initTimer({ onSwitchTab: switchTab });
  initDashboard();
  initTimetable();
  initTasks({ onSwitchTab: switchTab });
  initAnalytics();

  startLiveEngine();
  refreshAllViews();
  initSupabase(initAuth);
});
