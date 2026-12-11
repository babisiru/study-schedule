import {
  state,
  replaceState,
  saveState,
  seedDefaultData,
  showToast,
  escapeHtml,
  timeStringToMinutes,
  refreshAllViews,
} from '../store.js';
import { syncToCloud } from '../db.js';

export function openModal(id) {
  const el = document.getElementById(id);
  if (el) el.classList.remove('hidden');
}

export function closeModal(id) {
  const el = document.getElementById(id);
  if (el) el.classList.add('hidden');
}

export function openAddBlockModal(blockId = null, defaultDay = null) {
  const title = document.getElementById('blockModalTitle');
  const idInput = document.getElementById('blockId');
  const titleInput = document.getElementById('blockTitle');
  const subjectSelect = document.getElementById('blockSubject');
  const daySelect = document.getElementById('blockDay');
  const startInput = document.getElementById('blockStartTime');
  const endInput = document.getElementById('blockEndTime');
  const notesInput = document.getElementById('blockNotes');
  const deleteBtn = document.getElementById('deleteBlockBtn');

  subjectSelect.innerHTML = state.subjects
    .map(s => `<option value="${s.id}">${escapeHtml(s.name)}</option>`)
    .join('');

  if (blockId) {
    const b = state.schedule.find(item => item.id === blockId);
    if (!b) return;

    title.textContent = 'Edit Study Session';
    idInput.value = b.id;
    titleInput.value = b.title;
    subjectSelect.value = b.subjectId;
    daySelect.value = b.dayOfWeek;
    startInput.value = b.startTime;
    endInput.value = b.endTime;
    notesInput.value = b.notes || '';
    deleteBtn.classList.remove('hidden');
  } else {
    title.textContent = 'Add Study Session';
    idInput.value = '';
    titleInput.value = '';
    daySelect.value = defaultDay !== null ? defaultDay : new Date().getDay();
    startInput.value = '10:00';
    endInput.value = '11:30';
    notesInput.value = '';
    deleteBtn.classList.add('hidden');
  }

  openModal('blockModal');
}

function handleBlockFormSubmit(e) {
  e.preventDefault();

  const id = document.getElementById('blockId').value;
  const title = document.getElementById('blockTitle').value.trim();
  const subjectId = document.getElementById('blockSubject').value;
  const dayOfWeek = parseInt(document.getElementById('blockDay').value, 10);
  const startTime = document.getElementById('blockStartTime').value;
  const endTime = document.getElementById('blockEndTime').value;
  const notes = document.getElementById('blockNotes').value.trim();

  if (timeStringToMinutes(startTime) >= timeStringToMinutes(endTime)) {
    alert('End time must be after start time.');
    return;
  }

  if (id) {
    const block = state.schedule.find(b => b.id === id);
    if (block) {
      block.title = title;
      block.subjectId = subjectId;
      block.dayOfWeek = dayOfWeek;
      block.startTime = startTime;
      block.endTime = endTime;
      block.notes = notes;
      syncToCloud('schedule', 'upsert', block);
    }
    showToast('Session updated successfully!');
  } else {
    const newBlock = {
      id: 'sch-' + Date.now(),
      title,
      subjectId,
      dayOfWeek,
      startTime,
      endTime,
      notes,
    };
    state.schedule.push(newBlock);
    syncToCloud('schedule', 'upsert', newBlock);
    showToast('Study session created!');
  }

  saveState();
  closeModal('blockModal');
  refreshAllViews();
}

function handleBlockDelete() {
  const id = document.getElementById('blockId').value;
  if (!id) return;

  if (confirm('Are you sure you want to delete this study block?')) {
    state.schedule = state.schedule.filter(b => b.id !== id);
    state.completedBlockIdsToday = state.completedBlockIdsToday.filter(bId => bId !== id);
    saveState();
    syncToCloud('schedule', 'delete', id);
    closeModal('blockModal');
    refreshAllViews();
    showToast('Session deleted.');
  }
}

export function openSubjectModal(subjectId = null) {
  const title = document.getElementById('subjectModalTitle');
  const idInput = document.getElementById('subjectId');
  const nameInput = document.getElementById('subjectName');
  const goalInput = document.getElementById('subjectGoalHours');
  const colorInput = document.getElementById('subjectColor');
  const hexDisplay = document.getElementById('colorHexDisplay');
  const deleteBtn = document.getElementById('deleteSubjectBtn');

  if (subjectId) {
    const s = state.subjects.find(sub => sub.id === subjectId);
    if (!s) return;

    title.textContent = 'Edit Subject';
    idInput.value = s.id;
    nameInput.value = s.name;
    goalInput.value = s.goalHoursWeek;
    colorInput.value = s.color;
    hexDisplay.textContent = s.color;
    deleteBtn.classList.remove('hidden');
  } else {
    title.textContent = 'Add Course / Subject';
    idInput.value = '';
    nameInput.value = '';
    goalInput.value = '6.0';
    colorInput.value = '#3b82f6';
    hexDisplay.textContent = '#3b82f6';
    deleteBtn.classList.add('hidden');
  }

  openModal('subjectModal');
}

function handleSubjectFormSubmit(e) {
  e.preventDefault();

  const id = document.getElementById('subjectId').value;
  const name = document.getElementById('subjectName').value.trim();
  const goalHoursWeek = parseFloat(document.getElementById('subjectGoalHours').value) || 6;
  const color = document.getElementById('subjectColor').value;

  if (id) {
    const s = state.subjects.find(sub => sub.id === id);
    if (s) {
      s.name = name;
      s.goalHoursWeek = goalHoursWeek;
      s.color = color;
      syncToCloud('subjects', 'upsert', s);
    }
    showToast('Subject updated!');
  } else {
    const newSubject = {
      id: 'subj-' + Date.now(),
      name,
      color,
      goalHoursWeek,
    };
    state.subjects.push(newSubject);
    syncToCloud('subjects', 'upsert', newSubject);
    showToast('New subject added!');
  }

  saveState();
  closeModal('subjectModal');
  refreshAllViews();
}

function handleSubjectDelete() {
  const id = document.getElementById('subjectId').value;
  if (!id) return;

  if (state.subjects.length <= 1) {
    alert('You must keep at least one subject in your study schedule.');
    return;
  }

  if (confirm('Delete this subject? Scheduled sessions for this subject will also be affected.')) {
    state.subjects = state.subjects.filter(s => s.id !== id);
    saveState();
    syncToCloud('subjects', 'delete', id);
    closeModal('subjectModal');
    refreshAllViews();
    showToast('Subject deleted.');
  }
}

export function openAddTaskModal(taskId = null) {
  const title = document.getElementById('taskModalTitle');
  const idInput = document.getElementById('taskId');
  const titleInput = document.getElementById('taskTitle');
  const subjectSelect = document.getElementById('taskSubject');
  const prioritySelect = document.getElementById('taskPriority');
  const dueInput = document.getElementById('taskDueDate');
  const typeSelect = document.getElementById('taskType');
  const deleteBtn = document.getElementById('deleteTaskBtn');

  subjectSelect.innerHTML = state.subjects
    .map(s => `<option value="${s.id}">${escapeHtml(s.name)}</option>`)
    .join('');

  if (taskId) {
    const t = state.tasks.find(item => item.id === taskId);
    if (!t) return;

    title.textContent = 'Edit Task / Deadline';
    idInput.value = t.id;
    titleInput.value = t.title;
    subjectSelect.value = t.subjectId;
    prioritySelect.value = t.priority || 'medium';
    dueInput.value = t.dueDate;
    typeSelect.value = t.type || 'assignment';
    deleteBtn.classList.remove('hidden');
  } else {
    title.textContent = 'Add Task / Deadline';
    idInput.value = '';
    titleInput.value = '';
    prioritySelect.value = 'medium';

    const d = new Date();
    d.setDate(d.getDate() + 1);
    dueInput.value = d.toISOString().split('T')[0];

    typeSelect.value = 'assignment';
    deleteBtn.classList.add('hidden');
  }

  openModal('taskModal');
}

function handleTaskFormSubmit(e) {
  e.preventDefault();

  const id = document.getElementById('taskId').value;
  const title = document.getElementById('taskTitle').value.trim();
  const subjectId = document.getElementById('taskSubject').value;
  const priority = document.getElementById('taskPriority').value;
  const dueDate = document.getElementById('taskDueDate').value;
  const type = document.getElementById('taskType').value;

  if (id) {
    const t = state.tasks.find(item => item.id === id);
    if (t) {
      t.title = title;
      t.subjectId = subjectId;
      t.priority = priority;
      t.dueDate = dueDate;
      t.type = type;
      syncToCloud('tasks', 'upsert', t);
    }
    showToast('Task updated!');
  } else {
    const newTask = {
      id: 'task-' + Date.now(),
      title,
      subjectId,
      priority,
      dueDate,
      type,
      completed: false,
    };
    state.tasks.push(newTask);
    syncToCloud('tasks', 'upsert', newTask);
    showToast('New deadline saved!');
  }

  saveState();
  closeModal('taskModal');
  refreshAllViews();
}

function handleTaskDelete() {
  const id = document.getElementById('taskId').value;
  if (!id) return;

  if (confirm('Delete this task or deadline?')) {
    state.tasks = state.tasks.filter(t => t.id !== id);
    saveState();
    syncToCloud('tasks', 'delete', id);
    closeModal('taskModal');
    refreshAllViews();
    showToast('Task deleted.');
  }
}

function exportDataAsJson() {
  const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(state, null, 2));
  const downloadAnchor = document.createElement('a');
  downloadAnchor.setAttribute('href', dataStr);
  downloadAnchor.setAttribute('download', `study_schedule_backup_${new Date().toISOString().split('T')[0]}.json`);
  document.body.appendChild(downloadAnchor);
  downloadAnchor.click();
  downloadAnchor.remove();
}

function importDataFromJson(e) {
  const file = e.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (event) => {
    try {
      const imported = JSON.parse(event.target.result);
      if (imported.subjects && imported.schedule) {
        replaceState(imported);
        saveState();
        closeModal('backupModal');
        refreshAllViews();
        showToast('Schedule restored from JSON!');
      } else {
        alert('Invalid file format. Please upload a valid StudySync JSON backup.');
      }
    } catch (err) {
      alert('Error parsing JSON backup file.');
    } finally {
      e.target.value = '';
    }
  };
  reader.readAsText(file);
}

export function initModals() {
  document.querySelectorAll('[data-close]').forEach(btn => {
    btn.addEventListener('click', () => closeModal(btn.dataset.close));
  });

  document.querySelectorAll('.modal-backdrop').forEach(modal => {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        closeModal(modal.id);
      }
    });
  });

  document.getElementById('openAddBlockModalBtn')?.addEventListener('click', () => openAddBlockModal());
  document.getElementById('openAddSubjectModalBtn')?.addEventListener('click', () => openSubjectModal());

  document.getElementById('blockForm')?.addEventListener('submit', handleBlockFormSubmit);
  document.getElementById('deleteBlockBtn')?.addEventListener('click', handleBlockDelete);

  document.getElementById('subjectForm')?.addEventListener('submit', handleSubjectFormSubmit);
  document.getElementById('deleteSubjectBtn')?.addEventListener('click', handleSubjectDelete);

  document.getElementById('taskForm')?.addEventListener('submit', handleTaskFormSubmit);
  document.getElementById('deleteTaskBtn')?.addEventListener('click', handleTaskDelete);

  const colorInput = document.getElementById('subjectColor');
  const hexDisplay = document.getElementById('colorHexDisplay');
  colorInput?.addEventListener('input', (e) => {
    if (hexDisplay) hexDisplay.textContent = e.target.value;
  });

  document.getElementById('backupDataBtn')?.addEventListener('click', () => openModal('backupModal'));

  document.getElementById('resetDemoBtn')?.addEventListener('click', () => {
    if (confirm('Load sample study schedule and subjects? (This will restore default demo data)')) {
      seedDefaultData();
      refreshAllViews();
      showToast('Loaded sample study schedule!');
    }
  });

  document.getElementById('confirmResetBtn')?.addEventListener('click', () => {
    if (confirm('Are you sure you want to reset everything back to the sample demo data?')) {
      seedDefaultData();
      closeModal('backupModal');
      refreshAllViews();
      showToast('Reset back to sample data.');
    }
  });

  document.getElementById('exportJsonBtn')?.addEventListener('click', exportDataAsJson);
  document.getElementById('importJsonInput')?.addEventListener('change', importDataFromJson);
}
