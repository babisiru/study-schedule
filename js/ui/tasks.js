import {
  state,
  saveState,
  escapeHtml,
  getDaysRemainingMeta,
  refreshAllViews,
} from '../store.js';
import { playChime, triggerConfetti } from '../audio.js';
import { syncToCloud } from '../db.js';
import { openAddTaskModal } from './modals.js';

let taskStatusFilter = 'all';
let taskSubjectFilter = 'all';

export function populateTaskFilterDropdown() {
  const select = document.getElementById('taskSubjectFilterSelect');
  if (!select) return;

  const cur = select.value;
  select.innerHTML = '<option value="all">All Subjects</option>';
  state.subjects.forEach(s => {
    const opt = document.createElement('option');
    opt.value = s.id;
    opt.textContent = s.name;
    select.appendChild(opt);
  });
  if (cur) select.value = cur;
}

export function toggleTaskStatus(taskId) {
  const task = state.tasks.find(t => t.id === taskId);
  if (task) {
    task.completed = !task.completed;
    if (task.completed) {
      playChime('success');
      triggerConfetti();
    }
    saveState();
    syncToCloud('tasks', 'upsert', task);
    refreshAllViews();
  }
}

export function renderTasksList() {
  const container = document.getElementById('tasksListContainer');
  if (!container) return;

  const filteredTasks = state.tasks
    .filter(t => {
      if (taskStatusFilter === 'pending') return !t.completed;
      if (taskStatusFilter === 'completed') return t.completed;
      return true;
    })
    .filter(t => taskSubjectFilter === 'all' || t.subjectId === taskSubjectFilter)
    .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));

  const pendingCount = state.tasks.filter(t => !t.completed).length;
  const badge = document.getElementById('pendingTasksBadge');
  if (badge) badge.textContent = pendingCount;

  if (!filteredTasks.length) {
    container.innerHTML = `
      <div class="empty-state" style="grid-column: 1 / -1;">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 14 14"></polyline></svg>
        <p>No tasks found in this view.</p>
        <button class="primary-btn" style="margin-top:0.8rem" data-action="add-task">Create Task</button>
      </div>
    `;
    return;
  }

  container.innerHTML = filteredTasks
    .map(task => {
      const subj = state.subjects.find(s => s.id === task.subjectId) || { name: 'General', color: '#2563eb' };
      const deadlineMeta = getDaysRemainingMeta(task.dueDate);

      return `
        <div class="task-card ${task.completed ? 'is-completed' : ''}">
          <div class="task-card-header">
            <div class="custom-checkbox ${task.completed ? 'checked' : ''}" data-action="toggle-task" data-id="${task.id}">
              ${task.completed ? '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"></polyline></svg>' : ''}
            </div>
            <div class="task-card-title">${escapeHtml(task.title)}</div>
            <button class="icon-action-btn" title="Edit Task" data-action="edit-task" data-id="${task.id}">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
            </button>
          </div>

          <div style="display:flex; gap:0.5rem; align-items:center;">
            <span class="subject-pill" style="background-color: ${subj.color}">${escapeHtml(subj.name)}</span>
            <span class="task-priority-pill priority-${task.priority || 'medium'}">${task.priority ? task.priority.toUpperCase() : 'MEDIUM'}</span>
          </div>

          <div class="task-card-meta">
            <span>Due: ${task.dueDate}</span>
            <span class="deadline-days-badge ${deadlineMeta.badgeClass}">${deadlineMeta.text}</span>
          </div>
        </div>
      `;
    })
    .join('');
}

export function initTasks({ onSwitchTab } = {}) {
  document.querySelectorAll('#taskStatusFilter .seg-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#taskStatusFilter .seg-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      taskStatusFilter = btn.dataset.filter;
      renderTasksList();
    });
  });

  document.getElementById('taskSubjectFilterSelect')?.addEventListener('change', (e) => {
    taskSubjectFilter = e.target.value;
    renderTasksList();
  });

  document.getElementById('openAddTaskModalBtn')?.addEventListener('click', () => openAddTaskModal());

  document.getElementById('goToDeadlinesTabBtn')?.addEventListener('click', () => {
    if (typeof onSwitchTab === 'function') {
      onSwitchTab('deadlines');
    }
  });

  document.getElementById('tasksListContainer')?.addEventListener('click', (e) => {
    const target = e.target.closest('[data-action]');
    if (!target) return;

    const { action, id } = target.dataset;
    if (action === 'toggle-task' && id) {
      toggleTaskStatus(id);
    } else if (action === 'edit-task' && id) {
      openAddTaskModal(id);
    } else if (action === 'add-task') {
      openAddTaskModal();
    }
  });
}
