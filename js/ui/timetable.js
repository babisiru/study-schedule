import { state, escapeHtml, timeStringToMinutes } from '../store.js';
import { openAddBlockModal } from './modals.js';

let currentDayFilter = 'all';
let currentSubjectFilter = 'all';

export function populateTimetableFilters() {
  const select = document.getElementById('filterSubjectSelect');
  if (!select) return;

  const current = select.value;
  select.innerHTML = '<option value="all">All Subjects</option>';
  state.subjects.forEach(s => {
    const opt = document.createElement('option');
    opt.value = s.id;
    opt.textContent = s.name;
    select.appendChild(opt);
  });
  if (current) select.value = current;
}

export function renderWeeklyTimetable() {
  const container = document.getElementById('weeklyGridContainer');
  if (!container) return;

  const today = new Date();
  const currentDayOfWeek = today.getDay();

  const days = [
    { dayIndex: 1, name: 'Monday' },
    { dayIndex: 2, name: 'Tuesday' },
    { dayIndex: 3, name: 'Wednesday' },
    { dayIndex: 4, name: 'Thursday' },
    { dayIndex: 5, name: 'Friday' },
    { dayIndex: 6, name: 'Saturday' },
    { dayIndex: 0, name: 'Sunday' },
  ];

  const visibleDays =
    currentDayFilter === 'all'
      ? days
      : days.filter(d => d.dayIndex === parseInt(currentDayFilter, 10));

  container.style.gridTemplateColumns = `repeat(${visibleDays.length}, 1fr)`;

  container.innerHTML = visibleDays
    .map(d => {
      const isToday = d.dayIndex === currentDayOfWeek;

      const daySessions = state.schedule
        .filter(s => s.dayOfWeek === d.dayIndex)
        .filter(s => currentSubjectFilter === 'all' || s.subjectId === currentSubjectFilter)
        .sort((a, b) => timeStringToMinutes(a.startTime) - timeStringToMinutes(b.startTime));

      return `
        <div class="weekly-day-col ${isToday ? 'is-today' : ''}">
          <div class="day-col-header">
            <div class="day-col-name">${d.name} ${isToday ? '• Today' : ''}</div>
            <div class="day-col-date">${daySessions.length} session${daySessions.length !== 1 ? 's' : ''}</div>
          </div>

          <div class="day-col-sessions">
            ${daySessions
              .map(session => {
                const subj = state.subjects.find(s => s.id === session.subjectId) || { name: 'Subject', color: '#2563eb' };
                const isCompletedToday = isToday && state.completedBlockIdsToday.includes(session.id);

                return `
                  <div class="timetable-block ${isCompletedToday ? 'is-completed' : ''}"
                       style="--block-color: ${subj.color}"
                       data-action="edit-block"
                       data-id="${session.id}"
                       title="${escapeHtml(session.notes || '')}">
                    <div class="block-time">${session.startTime} - ${session.endTime}</div>
                    <div class="block-name">${escapeHtml(session.title)}</div>
                    <span class="subject-pill" style="background-color: ${subj.color}; margin-top: 0.35rem; display:inline-block;">${escapeHtml(subj.name)}</span>
                  </div>
                `;
              })
              .join('')}

            <div class="add-block-placeholder" data-action="add-block" data-day="${d.dayIndex}">
              + Add Session
            </div>
          </div>
        </div>
      `;
    })
    .join('');
}

export function initTimetable() {
  document.querySelectorAll('.day-tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.day-tab-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentDayFilter = btn.dataset.day;
      renderWeeklyTimetable();
    });
  });

  document.getElementById('filterSubjectSelect')?.addEventListener('change', (e) => {
    currentSubjectFilter = e.target.value;
    renderWeeklyTimetable();
  });

  document.getElementById('weeklyGridContainer')?.addEventListener('click', (e) => {
    const target = e.target.closest('[data-action]');
    if (!target) return;

    const { action, id, day } = target.dataset;
    if (action === 'edit-block' && id) {
      openAddBlockModal(id);
    } else if (action === 'add-block') {
      const parsedDay = day !== undefined ? parseInt(day, 10) : null;
      openAddBlockModal(null, parsedDay);
    }
  });
}
