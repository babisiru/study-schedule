import {
  STORAGE_KEY,
  DEFAULT_SUBJECTS,
  generateSampleSchedule,
  generateSampleTasks,
  generateSampleLogs,
} from './config.js';

export let state = {
  subjects: [],
  schedule: [],
  tasks: [],
  studyLogs: [],
  completedBlockIdsToday: [],
  completedBlockDate: new Date().toISOString().split('T')[0],
  settings: {
    theme: 'dark',
    dailyTargetHours: 4.5,
  },
};

let refreshHandler = null;
let toastTimeout = null;

export function registerRefreshHandler(fn) {
  refreshHandler = fn;
}

export function refreshAllViews() {
  if (typeof refreshHandler === 'function') {
    refreshHandler();
  }
}

export function replaceState(nextState) {
  state = {
    subjects: nextState.subjects || [],
    schedule: nextState.schedule || [],
    tasks: nextState.tasks || [],
    studyLogs: nextState.studyLogs || [],
    completedBlockIdsToday: nextState.completedBlockIdsToday || [],
    completedBlockDate: nextState.completedBlockDate || new Date().toISOString().split('T')[0],
    settings: {
      theme: nextState.settings?.theme || 'dark',
      dailyTargetHours: nextState.settings?.dailyTargetHours || 4.5,
    },
  };
}

export function loadState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      replaceState(JSON.parse(saved));
      const todayStr = new Date().toISOString().split('T')[0];
      if (state.completedBlockDate !== todayStr) {
        state.completedBlockIdsToday = [];
        state.completedBlockDate = todayStr;
      }
    } else {
      seedDefaultData();
    }
  } catch (err) {
    console.error('Error loading state from localStorage:', err);
    seedDefaultData();
  }
}

export function seedDefaultData() {
  replaceState({
    subjects: DEFAULT_SUBJECTS.map(s => ({ ...s })),
    schedule: generateSampleSchedule(),
    tasks: generateSampleTasks(),
    studyLogs: generateSampleLogs(),
    completedBlockIdsToday: [],
    completedBlockDate: new Date().toISOString().split('T')[0],
    settings: {
      theme: state.settings?.theme || 'dark',
      dailyTargetHours: 4.5,
    },
  });
  saveState();
}

export function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.error('Error saving state to localStorage:', err);
  }
}

export function showToast(message) {
  const toast = document.getElementById('toastNotification');
  if (!toast) return;

  toast.textContent = message;
  toast.classList.remove('hidden');

  if (toastTimeout) clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    toast.classList.add('hidden');
  }, 2800);
}

export function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export function timeStringToMinutes(timeStr) {
  const [h, m] = timeStr.split(':').map(Number);
  return h * 60 + m;
}

export function getDaysRemainingMeta(dueDateStr) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(dueDateStr + 'T00:00:00');
  const diffTime = due.getTime() - today.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    return { text: `${Math.abs(diffDays)}d overdue`, badgeClass: 'badge-urgent' };
  }
  if (diffDays === 0) {
    return { text: 'Today!', badgeClass: 'badge-urgent' };
  }
  if (diffDays === 1) {
    return { text: 'Tomorrow', badgeClass: 'badge-soon' };
  }
  if (diffDays <= 3) {
    return { text: `${diffDays} days left`, badgeClass: 'badge-soon' };
  }
  return { text: `${diffDays} days`, badgeClass: 'badge-future' };
}

export function calculateStudyStreak(studyLogs) {
  const loggedDates = new Set(
    (studyLogs || [])
      .filter(log => log && log.dateStr && log.durationMinutes > 0)
      .map(log => log.dateStr)
  );
  if (loggedDates.size === 0) return 0;

  const toDateKey = (d) => d.toISOString().split('T')[0];
  const cursor = new Date();
  const todayKey = toDateKey(cursor);

  // Keep yesterday's streak alive if nothing has been logged today yet
  if (!loggedDates.has(todayKey)) {
    cursor.setDate(cursor.getDate() - 1);
    if (!loggedDates.has(toDateKey(cursor))) {
      return 0;
    }
  }

  let streak = 0;
  while (loggedDates.has(toDateKey(cursor))) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}
