import { state, escapeHtml } from '../store.js';
import { openSubjectModal } from './modals.js';

function renderSubjectsList() {
  const container = document.getElementById('subjectsListContainer');
  if (!container) return;

  container.innerHTML = state.subjects
    .map(s => {
      const subjectLogs = state.studyLogs.filter(l => l.subjectId === s.id);
      const totalMinutes = subjectLogs.reduce((acc, curr) => acc + curr.durationMinutes, 0);
      const totalHours = (totalMinutes / 60).toFixed(1);

      return `
        <div class="subject-item-card">
          <div class="subject-meta-left">
            <span class="subject-color-badge" style="background-color: ${s.color};"></span>
            <span class="subject-name-text">${escapeHtml(s.name)}</span>
          </div>
          <div class="subject-stats-right">
            <span>${totalHours} hrs studied</span>
            <span>Goal: ${s.goalHoursWeek}h/wk</span>
            <button class="icon-action-btn" title="Edit Subject" data-action="edit-subject" data-id="${s.id}">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
            </button>
          </div>
        </div>
      `;
    })
    .join('');
}

function renderDistributionChart() {
  const container = document.getElementById('studyDistributionChart');
  if (!container) return;

  const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const recentLogs = state.studyLogs.filter(l => l.timestamp >= sevenDaysAgo);
  const totalMins = recentLogs.reduce((acc, l) => acc + l.durationMinutes, 0);

  if (totalMins === 0) {
    container.innerHTML = '<p class="text-secondary text-sm">No study sessions logged in the last 7 days. Start the timer to track progress!</p>';
    return;
  }

  container.innerHTML = state.subjects
    .map(subj => {
      const subjLogs = recentLogs.filter(l => l.subjectId === subj.id);
      const subjMins = subjLogs.reduce((acc, l) => acc + l.durationMinutes, 0);
      const percentage = Math.round((subjMins / totalMins) * 100) || 0;
      const hours = (subjMins / 60).toFixed(1);

      return `
        <div class="subject-bar-row">
          <div class="subject-bar-label">
            <span>${escapeHtml(subj.name)}</span>
            <span>${hours} hrs (${percentage}%)</span>
          </div>
          <div class="subject-progress-bg">
            <div class="subject-progress-bar" style="width: ${percentage}%; background-color: ${subj.color}"></div>
          </div>
        </div>
      `;
    })
    .join('');
}

function renderRecentLogs() {
  const container = document.getElementById('recentStudyLogsList');
  if (!container) return;

  const recent = state.studyLogs.slice(0, 8);
  if (!recent.length) {
    container.innerHTML = '<p class="text-secondary text-sm">No logs yet.</p>';
    return;
  }

  container.innerHTML = recent
    .map(log => {
      const subj = state.subjects.find(s => s.id === log.subjectId) || { name: 'Subject', color: '#2563eb' };
      const dateFormatted = new Date(log.timestamp).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });

      return `
        <div class="history-item">
          <div style="display:flex; align-items:center; gap:0.5rem;">
            <span class="subject-color-badge" style="background-color: ${subj.color}"></span>
            <strong>${escapeHtml(subj.name)}</strong>
          </div>
          <div style="display:flex; align-items:center; gap:1rem;">
            <span class="text-muted text-sm">${dateFormatted}</span>
            <span class="badge" style="background:var(--accent-glow); color:var(--accent-primary)">+${log.durationMinutes} min</span>
          </div>
        </div>
      `;
    })
    .join('');
}

export function renderAnalytics() {
  renderSubjectsList();
  renderDistributionChart();
  renderRecentLogs();
}

export function initAnalytics() {
  document.getElementById('subjectsListContainer')?.addEventListener('click', (e) => {
    const target = e.target.closest('[data-action="edit-subject"]');
    if (!target) return;

    const { id } = target.dataset;
    if (id) openSubjectModal(id);
  });
}
