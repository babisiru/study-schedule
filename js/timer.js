import { state, saveState, showToast, refreshAllViews } from './store.js';
import { playChime, triggerConfetti } from './audio.js';
import { syncToCloud } from './db.js';

let timerInterval = null;
let timerEndTime = null;
let timerRemainingSeconds = 25 * 60;
let timerTotalSeconds = 25 * 60;
let isTimerRunning = false;
let currentTimerMode = 'pomodoro';

const ringCircumference = 2 * Math.PI * 140;

export function updateTimerDisplay() {
  const mins = Math.floor(timerRemainingSeconds / 60);
  const secs = timerRemainingSeconds % 60;
  const timeFormatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  const timerDigits = document.getElementById('timerDigits');
  if (timerDigits) timerDigits.textContent = timeFormatted;

  const progressCircle = document.getElementById('timerRingProgress');
  if (progressCircle) {
    const fraction = timerRemainingSeconds / timerTotalSeconds;
    const offset = ringCircumference * (1 - fraction);
    progressCircle.style.strokeDashoffset = offset;
  }

  const todayStr = new Date().toISOString().split('T')[0];
  const todayLogs = state.studyLogs.filter(l => l.dateStr === todayStr);
  const totalMins = todayLogs.reduce((acc, curr) => acc + curr.durationMinutes, 0);

  const completedTodayEl = document.getElementById('timerSessionsCompletedToday');
  const minsTodayEl = document.getElementById('timerMinutesFocusedToday');
  if (completedTodayEl) completedTodayEl.textContent = todayLogs.length;
  if (minsTodayEl) minsTodayEl.textContent = `${totalMins}m`;
}

export function populateTimerSubjectPicker() {
  const select = document.getElementById('timerSubjectSelect');
  if (!select) return;

  const currentVal = select.value;
  select.innerHTML = '';

  state.subjects.forEach(s => {
    const opt = document.createElement('option');
    opt.value = s.id;
    opt.textContent = s.name;
    select.appendChild(opt);
  });

  if (currentVal && state.subjects.some(s => s.id === currentVal)) {
    select.value = currentVal;
  }

  const selectedSubj = state.subjects.find(s => s.id === select.value) || state.subjects[0];
  const pill = document.getElementById('timerCurrentSubjectPill');
  if (selectedSubj && pill) {
    pill.textContent = selectedSubj.name;
    pill.style.borderColor = selectedSubj.color;
    pill.style.color = selectedSubj.color;
  }
}

export function resetTimerTo(minutes) {
  pauseTimer();
  timerEndTime = null;
  timerTotalSeconds = minutes * 60;
  timerRemainingSeconds = timerTotalSeconds;
  const actionText = document.getElementById('timerActionText');
  if (actionText) actionText.textContent = 'Start Focus';
  updateTimerDisplay();
}

export function startTimer() {
  if (isTimerRunning) return;
  isTimerRunning = true;
  // Anchor end time to wall clock so background tab throttling cannot cause drift
  timerEndTime = Date.now() + timerRemainingSeconds * 1000;
  document.getElementById('timerPlayIcon')?.classList.add('hidden');
  document.getElementById('timerPauseIcon')?.classList.remove('hidden');
  const actionText = document.getElementById('timerActionText');
  if (actionText) actionText.textContent = 'Pause';
  playChime('click');

  timerInterval = setInterval(() => {
    const nextRemaining = Math.max(0, Math.ceil((timerEndTime - Date.now()) / 1000));
    if (nextRemaining !== timerRemainingSeconds) {
      timerRemainingSeconds = nextRemaining;
      updateTimerDisplay();
    }
    if (timerRemainingSeconds <= 0) {
      finishTimerSession();
    }
  }, 250);
}

export function pauseTimer() {
  if (!isTimerRunning) return;
  if (timerEndTime) {
    timerRemainingSeconds = Math.max(0, Math.ceil((timerEndTime - Date.now()) / 1000));
    timerEndTime = null;
  }
  isTimerRunning = false;
  clearInterval(timerInterval);
  timerInterval = null;
  document.getElementById('timerPlayIcon')?.classList.remove('hidden');
  document.getElementById('timerPauseIcon')?.classList.add('hidden');
  const actionText = document.getElementById('timerActionText');
  if (actionText) actionText.textContent = 'Resume';
  updateTimerDisplay();
}

export function toggleTimer() {
  if (isTimerRunning) {
    pauseTimer();
  } else {
    startTimer();
  }
}

export function finishTimerSession() {
  pauseTimer();
  timerEndTime = null;
  playChime('success');

  const isFocusSession = currentTimerMode === 'pomodoro' || currentTimerMode === 'deep';
  const durationCompletedMinutes =
    Math.round((timerTotalSeconds - timerRemainingSeconds) / 60) || Math.round(timerTotalSeconds / 60);

  if (isFocusSession && durationCompletedMinutes >= 1) {
    const subjectSelect = document.getElementById('timerSubjectSelect');
    const selectedSubjId = subjectSelect ? subjectSelect.value : state.subjects[0]?.id;

    const newLog = {
      id: 'log-' + Date.now(),
      subjectId: selectedSubjId,
      durationMinutes: durationCompletedMinutes,
      timestamp: Date.now(),
      dateStr: new Date().toISOString().split('T')[0],
    };
    state.studyLogs.unshift(newLog);
    saveState();
    syncToCloud('study_logs', 'insert', newLog);

    showToast(`Focus session logged: +${durationCompletedMinutes} mins`);
    triggerConfetti();
  } else {
    showToast('Break completed. Ready for the next session.');
  }

  const activeModeBtn = document.querySelector('.mode-btn.active');
  const mins = activeModeBtn ? parseInt(activeModeBtn.dataset.duration, 10) : 25;
  resetTimerTo(mins);
  refreshAllViews();
}

export function initTimer({ onSwitchTab } = {}) {
  updateTimerDisplay();
  populateTimerSubjectPicker();

  document.querySelectorAll('.mode-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      const durationMinutes = parseInt(btn.dataset.duration, 10);
      currentTimerMode = btn.dataset.mode;
      resetTimerTo(durationMinutes);

      const modeTitles = {
        pomodoro: 'Focus Session',
        deep: 'Deep Work Sprint',
        'short-break': 'Short Recharge',
        'long-break': 'Extended Break',
      };
      const tag = document.getElementById('timerModeTag');
      if (tag) tag.textContent = modeTitles[currentTimerMode] || 'Focus Session';
    });
  });

  document.getElementById('timerToggleBtn')?.addEventListener('click', toggleTimer);

  document.getElementById('timerResetBtn')?.addEventListener('click', () => {
    const activeModeBtn = document.querySelector('.mode-btn.active');
    const mins = activeModeBtn ? parseInt(activeModeBtn.dataset.duration, 10) : 25;
    resetTimerTo(mins);
  });

  document.getElementById('timerSkipBtn')?.addEventListener('click', () => {
    if (confirm('Complete and log this focus session now?')) {
      finishTimerSession();
    }
  });

  document.getElementById('quickTimerBtn')?.addEventListener('click', () => {
    if (typeof onSwitchTab === 'function') {
      onSwitchTab('pomodoro');
    }
    if (!isTimerRunning) {
      toggleTimer();
    }
  });

  document.getElementById('timerSubjectSelect')?.addEventListener('change', (e) => {
    const subj = state.subjects.find(s => s.id === e.target.value);
    const pill = document.getElementById('timerCurrentSubjectPill');
    if (subj && pill) {
      pill.textContent = subj.name;
      pill.style.borderColor = subj.color;
      pill.style.color = subj.color;
    }
  });
}
