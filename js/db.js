import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from './config.js';
import { state, saveState, refreshAllViews } from './store.js';

let supabaseClient = null;
let currentUser = null;
let isSyncingCloud = false;

export function getSupabaseClient() {
  return supabaseClient;
}

export function getCurrentUser() {
  return currentUser;
}

export function setCurrentUser(user) {
  currentUser = user;
}

export function updateCloudStatus(status, text) {
  const pill = document.getElementById('cloudStatusPill');
  const indicator = pill ? pill.querySelector('.cloud-indicator') : null;
  const label = document.getElementById('cloudStatusText');
  if (!indicator || !label) return;

  indicator.className = 'cloud-indicator ' + status;
  label.textContent = text;
}

export function initSupabase(onInitialized) {
  try {
    if (window.supabase && typeof window.supabase.createClient === 'function') {
      supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
      if (typeof onInitialized === 'function') {
        onInitialized();
      }
    } else {
      updateCloudStatus('offline', 'Local Mode');
    }
  } catch (err) {
    console.warn('Could not initialize Supabase:', err);
    updateCloudStatus('offline', 'Local Mode');
  }
}

export async function syncFromCloud() {
  if (!supabaseClient || !currentUser) {
    updateCloudStatus('offline', currentUser ? 'Local Only' : 'Sign in to sync');
    return;
  }
  if (isSyncingCloud) return;

  isSyncingCloud = true;
  updateCloudStatus('syncing', 'Syncing Cloud...');

  try {
    const [subjRes, schedRes, tasksRes, logsRes] = await Promise.all([
      supabaseClient.from('subjects').select('*').eq('userId', currentUser.id),
      supabaseClient.from('schedule').select('*').eq('userId', currentUser.id),
      supabaseClient.from('tasks').select('*').eq('userId', currentUser.id),
      supabaseClient.from('study_logs').select('*').eq('userId', currentUser.id),
    ]);

    if (subjRes.error || schedRes.error || tasksRes.error || logsRes.error) {
      const err = subjRes.error || schedRes.error || tasksRes.error || logsRes.error;
      console.warn('Supabase query failed:', err);
      updateCloudStatus('offline', 'Run SQL in Supabase');
      return;
    }

    const remoteSubjects = subjRes.data || [];
    const remoteSchedule = schedRes.data || [];
    const remoteTasks = tasksRes.data || [];
    const remoteLogs = logsRes.data || [];

    if (remoteSubjects.length === 0 && remoteSchedule.length === 0) {
      await seedCloudDatabase();
      updateCloudStatus('online', 'Cloud Ready');
    } else {
      state.subjects = remoteSubjects;
      state.schedule = remoteSchedule;
      state.tasks = remoteTasks;
      state.studyLogs = remoteLogs;
      saveState();
      refreshAllViews();
      updateCloudStatus('online', 'Cloud Synced');
    }
  } catch (err) {
    console.error('Cloud sync error:', err);
    updateCloudStatus('offline', 'Offline Mode');
  } finally {
    isSyncingCloud = false;
  }
}

export async function seedCloudDatabase() {
  if (!supabaseClient || !currentUser) return;
  try {
    const withUser = (items) => items.map(item => ({ ...item, userId: currentUser.id }));

    if (state.subjects.length) {
      await supabaseClient.from('subjects').upsert(withUser(state.subjects));
    }
    if (state.schedule.length) {
      await supabaseClient.from('schedule').upsert(withUser(state.schedule));
    }
    if (state.tasks.length) {
      await supabaseClient.from('tasks').upsert(withUser(state.tasks));
    }
    if (state.studyLogs.length) {
      await supabaseClient.from('study_logs').upsert(withUser(state.studyLogs));
    }
  } catch (e) {
    console.warn('Error seeding cloud database:', e);
  }
}

export async function syncToCloud(table, action, recordOrId) {
  if (!supabaseClient || !currentUser) return;

  try {
    updateCloudStatus('syncing', 'Saving...');
    if (action === 'upsert' || action === 'insert') {
      const payload = { ...recordOrId, userId: currentUser.id };
      const { error } = await supabaseClient.from(table).upsert(payload);
      if (error) throw error;
    } else if (action === 'delete') {
      const { error } = await supabaseClient
        .from(table)
        .delete()
        .eq('id', recordOrId)
        .eq('userId', currentUser.id);
      if (error) throw error;
    }
    updateCloudStatus('online', 'Cloud Synced');
  } catch (err) {
    console.warn(`Failed to sync ${table} to cloud:`, err);
    updateCloudStatus('offline', 'Local Saved');
  }
}
