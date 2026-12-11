import {
  state,
  saveState,
  showToast,
  escapeHtml,
  timeStringToMinutes,
  getDaysRemainingMeta,
  calculateStudyStreak,
  refreshAllViews,
} from '../store.js';
import { playChime, triggerConfetti } from '../audio.js';
import { syncToCloud } from '../db.js';
import { openAddBlockModal } from './modals.js';

function checkActiveSession(now) {
  const currentDay = now.getDay();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  const todayBlocks = state.schedule.filter(b => b.dayOfWeek === currentDay);

  let activeBlock = null;
  let nextBlock = null;

  for (const block of todayBlocks) {
    const startMins = timeStringToMinutes(block.startTime);
    const endMins = timeStringToMinutes(block.endTime);

    if (currentMinutes >= startMins && currentMinutes <= endMins) {
      activeBlock = block;
      break;
    }
    if (currentMinutes < startMins) {
      if (!nextBlock || startMins < timeStringToMinutes(nextBlock.startTime)) {
        nextBlock = block;
      }
    }
  }

  const titleEl = document.getElementById('currentSessionTitle');
  const timeEl = document.getElementById('currentSessionTime');
  const card = document.getElementById('currentSessionCard');

  if (activeBlock) {
    const subj = state.subjects.find(s => s.id === activeBlock.subjectId);
    if (titleEl) titleEl.textContent = activeBlock.title;
    if (timeEl) timeEl.textContent = `${activeBlock.startTime} - ${activeBlock.endTime} (${subj ? subj.name : 'Study'})`;
    if (card && subj) card.style.borderLeftColor = subj.color;
  } else if (nextBlock) {
    const subj = state.subjects.find(s => s.id === nextBlock.subjectId);
    if (titleEl) titleEl.textContent = `Up Next: ${nextBlock.title}`;
    if (timeEl) timeEl.textContent = `Starts at ${nextBlock.startTime} (${subj ? subj.name : 'Study'})`;
    if (card) card.style.borderLeftColor = 'var(--border-color)';
  } else {
    if (titleEl) titleEl.textContent = 'All Done For Today!';
    if (timeEl) timeEl.textContent = 'No more scheduled study sessions today';
    if (card) card.style.borderLeftColor = 'var(--border-color)';
  }
}

export function startLiveEngine() {
  const clockEl = document.getElementById('liveClockDisplay');
  const dateEl = document.getElementById('currentLiveDate');
  const dayOfWeekLabel = document.getElementById('currentDayOfWeekLabel');

  function tick() {
    const now = new Date();
    const hours = String(now.getHours()).padStart(2, '0');
    const mins = String(now.getMinutes()).padStart(2, '0');
    const secs = String(now.getSeconds()).padStart(2, '0');
    if (clockEl) clockEl.textContent = `${hours}:${mins}:${secs}`;

    const options = { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' };
    if (dateEl) dateEl.textContent = now.toLocaleDateString(undefined, options);

    if (dayOfWeekLabel) {
      const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      dayOfWeekLabel.textContent = days[now.getDay()];
    }

    checkActiveSession(now);
  }

  tick();
  setInterval(tick, 1000);
}

function toggleBlockCompleted(blockId) {
  const idx = state.completedBlockIdsToday.indexOf(blockId);
  if (idx >= 0) {
    state.completedBlockIdsToday.splice(idx, 1);
  } else {
    state.completedBlockIdsToday.push(blockId);
    playChime('success');
    triggerConfetti();
  }
  saveState();
  refreshAllViews();
}

function renderMiniDeadlines() {
  const container = document.getElementById('miniDeadlinesList');
  if (!container) return;

  const pendingTasks = state.tasks
    .filter(t => !t.completed)
    .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))
    .slice(0, 4);

  if (!pendingTasks.length) {
    container.innerHTML = '<p class="text-secondary text-sm" style="text-align:center; padding:1.5rem 0;">No upcoming deadlines! Great job.</p>';
    return;
  }

  container.innerHTML = pendingTasks
    .map(task => {
      const subj = state.subjects.find(s => s.id === task.subjectId);
      const deadlineMeta = getDaysRemainingMeta(task.dueDate);

      return `
        <div class="deadline-mini-item">
          <div class="deadline-left">
            <div class="custom-checkbox ${task.completed ? 'checked' : ''}" data-action="toggle-task" data-id="${task.id}">
              ${task.completed ? '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"></polyline></svg>' : ''}
            </div>
            <div>
              <div class="deadline-title">${escapeHtml(task.title)}</div>
              <span class="text-muted text-sm">${subj ? escapeHtml(subj.name) : 'General'}</span>
            </div>
          </div>
          <span class="deadline-days-badge ${deadlineMeta.badgeClass}">${deadlineMeta.text}</span>
        </div>
      `;
    })
    .join('');
}

export function renderDashboard() {
  const today = new Date();
  const currentDay = today.getDay();
  const todayStr = today.toISOString().split('T')[0];

  const todayBlocks = state.schedule
    .filter(b => b.dayOfWeek === currentDay)
    .sort((a, b) => timeStringToMinutes(a.startTime) - timeStringToMinutes(b.startTime));

  const todayLogs = state.studyLogs.filter(l => l.dateStr === todayStr);
  const totalMinsToday = todayLogs.reduce((acc, curr) => acc + curr.durationMinutes, 0);
  const totalHoursToday = (totalMinsToday / 60).toFixed(1);
  const targetHours = state.settings.dailyTargetHours || 4.5;
  const percentDone = Math.min(100, Math.round((totalHoursToday / targetHours) * 100));

  document.getElementById('todayStudiedHours').textContent = totalHoursToday;
  document.getElementById('todayTargetHours').textContent = targetHours.toFixed(1);
  document.getElementById('goalPercentTag').textContent = `${percentDone}%`;
  document.getElementById('dailyGoalProgressBar').style.width = `${percentDone}%`;

  const completedCount = state.completedBlockIdsToday.length;
  document.getElementById('completedSessionsCount').textContent = completedCount;
  document.getElementById('sessionsStatusSub').textContent = `${todayBlocks.length} planned today`;

  const dotsContainer = document.getElementById('sessionDotsContainer');
  if (dotsContainer) {
    dotsContainer.innerHTML = '';
    todayBlocks.forEach(b => {
      const dot = document.createElement('div');
      dot.className = 'session-dot';
      dot.classList.add(state.completedBlockIdsToday.includes(b.id) ? 'done' : 'pending');
      dotsContainer.appendChild(dot);
    });
  }

  const timelineEl = document.getElementById('todayTimelineList');
  const countBadge = document.getElementById('todayBlocksCount');
  if (countBadge) countBadge.textContent = `${todayBlocks.length} blocks`;

  if (!todayBlocks.length) {
    timelineEl.innerHTML = `
      <div class="empty-state">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="10"></circle><path d="M8 12h8"></path></svg>
        <p>No study blocks scheduled for today!</p>
        <button class="secondary-btn" style="margin-top:0.8rem" data-action="add-block" data-day="${currentDay}">+ Add a session for today</button>
      </div>
    `;
  } else {
    const currentMins = today.getHours() * 60 + today.getMinutes();

    timelineEl.innerHTML = todayBlocks
      .map(block => {
        const subj = state.subjects.find(s => s.id === block.subjectId) || { name: 'Subject', color: '#2563eb' };
        const startMins = timeStringToMinutes(block.startTime);
        const endMins = timeStringToMinutes(block.endTime);
        const duration = endMins - startMins;

        const isActive = currentMins >= startMins && currentMins <= endMins;
        const isCompleted = state.completedBlockIdsToday.includes(block.id);

        return `
          <div class="timeline-card ${isActive ? 'is-active' : ''} ${isCompleted ? 'is-completed' : ''}" style="--card-color: ${subj.color}">
            <div class="card-time-col">
              <span class="time-slot">${block.startTime} - ${block.endTime}</span>
              <span class="time-duration">${duration} mins</span>
            </div>
            <div class="card-info-col">
              <div class="card-title">${escapeHtml(block.title)}</div>
              <div class="card-tags">
                <span class="subject-pill" style="background-color: ${subj.color}">${escapeHtml(subj.name)}</span>
                ${block.notes ? `<span class="notes-preview">"${escapeHtml(block.notes)}"</span>` : ''}
              </div>
            </div>
            <div class="card-actions">
              <button class="icon-action-btn check-btn ${isCompleted ? 'checked' : ''}" title="${isCompleted ? 'Mark Pending' : 'Mark Completed'}" data-action="toggle-block" data-id="${block.id}">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>
              </button>
              <button class="icon-action-btn" title="Edit Session" data-action="edit-block" data-id="${block.id}">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
              </button>
            </div>
          </div>
        `;
      })
      .join('');
  }

  renderMiniDeadlines();

  document.getElementById('todayCountBadge').textContent = todayBlocks.length;

  const streak = calculateStudyStreak(state.studyLogs);
  const streakDisplay = document.getElementById('studyStreakDisplay');
  const streakSub = document.getElementById('studyStreakSub');
  if (streakDisplay) streakDisplay.textContent = `${streak} Day Streak`;
  if (streakSub) streakSub.textContent = streak > 0 ? 'Keep the momentum!' : 'Log a session to start';
}

function setupQuickTask() {
  const input = document.getElementById('quickTaskInput');
  const btn = document.getElementById('quickTaskAddBtn');
  if (!input || !btn) return;

  function handleAdd() {
    const val = input.value.trim();
    if (!val) return;

    const todayStr = new Date().toISOString().split('T')[0];
    const newTask = {
      id: 'task-' + Date.now(),
      title: val,
      subjectId: state.subjects[0]?.id || 'subj-1',
      dueDate: todayStr,
      priority: 'medium',
      type: 'assignment',
      completed: false,
    };

    state.tasks.push(newTask);
    saveState();
    syncToCloud('tasks', 'insert', newTask);
    input.value = '';
    refreshAllViews();
    showToast('Task added to today!');
  }

  btn.addEventListener('click', handleAdd);
  input.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') handleAdd();
  });
}

export function initDashboard() {
  setupQuickTask();

  document.getElementById('todayTimelineList')?.addEventListener('click', (e) => {
    const target = e.target.closest('[data-action]');
    if (!target) return;

    const { action, id, day } = target.dataset;
    if (action === 'toggle-block' && id) {
      toggleBlockCompleted(id);
    } else if (action === 'edit-block' && id) {
      openAddBlockModal(id);
    } else if (action === 'add-block') {
      const parsedDay = day !== undefined ? parseInt(day, 10) : null;
      openAddBlockModal(null, parsedDay);
    }
  });

  document.getElementById('miniDeadlinesList')?.addEventListener('click', (e) => {
    const target = e.target.closest('[data-action="toggle-task"]');
    if (!target) return;

    const task = state.tasks.find(t => t.id === target.dataset.id);
    if (!task) return;

    task.completed = !task.completed;
    if (task.completed) {
      playChime('success');
      triggerConfetti();
    }
    saveState();
    syncToCloud('tasks', 'upsert', task);
    refreshAllViews();
  });
}
