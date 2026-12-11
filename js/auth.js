import { GUEST_AVATAR_SVG } from './config.js';
import { showToast, refreshAllViews } from './store.js';
import {
  getSupabaseClient,
  getCurrentUser,
  setCurrentUser,
  syncFromCloud,
  updateCloudStatus,
} from './db.js';
import { openModal, closeModal } from './ui/modals.js';

let authMode = 'signin';
let landingAuthMode = 'signin';

export function updateAuthUI() {
  const landingView = document.getElementById('landingAuthView');
  const appContainer = document.getElementById('appContainer');
  const displayNameEl = document.getElementById('userDisplayName');
  const statusSubEl = document.getElementById('userStatusSub');
  const actionBtn = document.getElementById('authActionBtn');
  const avatarCircle = document.getElementById('userAvatarCircle');
  const user = getCurrentUser();

  if (user) {
    if (landingView) landingView.classList.add('hidden');
    if (appContainer) appContainer.classList.remove('hidden');

    const shortName = user.email.split('@')[0];
    if (displayNameEl) displayNameEl.textContent = shortName;
    if (statusSubEl) statusSubEl.textContent = 'Account Synced';
    if (actionBtn) actionBtn.textContent = 'Sign Out';
    if (avatarCircle) avatarCircle.textContent = shortName.charAt(0).toUpperCase();
  } else {
    if (landingView) landingView.classList.remove('hidden');
    if (appContainer) appContainer.classList.add('hidden');

    if (displayNameEl) displayNameEl.textContent = 'Guest Student';
    if (statusSubEl) statusSubEl.textContent = 'Sign In to Access';
    if (actionBtn) actionBtn.textContent = 'Sign In';
    if (avatarCircle) avatarCircle.innerHTML = GUEST_AVATAR_SVG;
  }
}

export async function initAuth() {
  const supabaseClient = getSupabaseClient();
  if (!supabaseClient) return;

  try {
    const { data: { session } } = await supabaseClient.auth.getSession();
    if (session && session.user) {
      setCurrentUser(session.user);
    }
  } catch (err) {
    console.warn('Session check failed:', err);
  }

  updateAuthUI();

  if (getCurrentUser()) {
    await syncFromCloud();
  } else {
    updateCloudStatus('offline', 'Sign in to sync');
  }

  supabaseClient.auth.onAuthStateChange(async (event, session) => {
    if (event === 'INITIAL_SESSION') return;

    if (session && session.user) {
      setCurrentUser(session.user);
      showToast(`Welcome, ${session.user.email.split('@')[0]}`);
      closeModal('authModal');
      updateAuthUI();
      await syncFromCloud();
    } else {
      setCurrentUser(null);
      updateAuthUI();
      updateCloudStatus('offline', 'Sign in to sync');
      refreshAllViews();
    }
  });
}

export async function handleSignOut() {
  const supabaseClient = getSupabaseClient();
  if (supabaseClient) {
    await supabaseClient.auth.signOut();
    setCurrentUser(null);
    updateAuthUI();
    updateCloudStatus('offline', 'Sign in to sync');
    showToast('Logged out of your account');
    refreshAllViews();
  }
}

export function initAuthModal() {
  const title = document.getElementById('authModalTitle');
  const tabSignIn = document.getElementById('authTabSignIn');
  const tabSignUp = document.getElementById('authTabSignUp');
  const submitText = document.getElementById('authSubmitText');
  const switchNote = document.getElementById('authSwitchNote');
  const authForm = document.getElementById('authForm');
  const errorMsg = document.getElementById('authErrorMessage');
  const actionBtn = document.getElementById('authActionBtn');

  function bindSwitchLink() {
    document.getElementById('authSwitchLink')?.addEventListener('click', (e) => {
      e.preventDefault();
      setMode(authMode === 'signin' ? 'signup' : 'signin');
    });
  }

  function setMode(mode) {
    authMode = mode;
    errorMsg?.classList.add('hidden');
    if (mode === 'signin') {
      if (title) title.textContent = 'Sign In to StudySync';
      tabSignIn?.classList.add('active');
      tabSignUp?.classList.remove('active');
      if (submitText) submitText.textContent = 'Sign In';
      if (switchNote) {
        switchNote.innerHTML = 'Don\'t have an account yet? <a href="#" id="authSwitchLink">Create one here</a>';
      }
    } else {
      if (title) title.textContent = 'Create StudySync Account';
      tabSignIn?.classList.remove('active');
      tabSignUp?.classList.add('active');
      if (submitText) submitText.textContent = 'Create Account';
      if (switchNote) {
        switchNote.innerHTML = 'Already have an account? <a href="#" id="authSwitchLink">Sign In here</a>';
      }
    }
    bindSwitchLink();
  }

  tabSignIn?.addEventListener('click', () => setMode('signin'));
  tabSignUp?.addEventListener('click', () => setMode('signup'));
  bindSwitchLink();

  actionBtn?.addEventListener('click', () => {
    if (getCurrentUser()) {
      if (confirm('Log out of StudySync?')) {
        handleSignOut();
      }
    } else {
      openModal('authModal');
    }
  });

  authForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('authEmail').value.trim();
    const password = document.getElementById('authPassword').value;
    const supabaseClient = getSupabaseClient();

    errorMsg?.classList.add('hidden');
    if (submitText) submitText.textContent = 'Processing...';

    try {
      if (!supabaseClient) throw new Error('Supabase is not initialized');

      if (authMode === 'signin') {
        const { error } = await supabaseClient.auth.signInWithPassword({ email, password });
        if (error) throw error;
        showToast('Signed in successfully');
        closeModal('authModal');
      } else {
        const { error } = await supabaseClient.auth.signUp({ email, password });
        if (error) throw error;
        showToast('Account created');
        closeModal('authModal');
      }
    } catch (err) {
      if (errorMsg) {
        errorMsg.textContent = err.message || 'Authentication error. Please try again.';
        errorMsg.classList.remove('hidden');
      }
    } finally {
      if (submitText) submitText.textContent = authMode === 'signin' ? 'Sign In' : 'Create Account';
    }
  });
}

export function initLandingAuth({ onToggleTheme } = {}) {
  const tabSignIn = document.getElementById('landingTabSignIn');
  const tabSignUp = document.getElementById('landingTabSignUp');
  const title = document.getElementById('landingAuthTitle');
  const sub = document.getElementById('landingAuthSub');
  const submitBtnText = document.getElementById('landingSubmitBtnText');
  const form = document.getElementById('landingAuthForm');
  const errorMsg = document.getElementById('landingAuthErrorMessage');
  const themeBtn = document.getElementById('landingThemeBtn');

  if (themeBtn && typeof onToggleTheme === 'function') {
    themeBtn.addEventListener('click', onToggleTheme);
  }

  function setMode(mode) {
    landingAuthMode = mode;
    errorMsg?.classList.add('hidden');
    if (mode === 'signin') {
      tabSignIn?.classList.add('active');
      tabSignUp?.classList.remove('active');
      if (title) title.textContent = 'Sign in to your study space';
      if (sub) sub.textContent = 'Track courses, time your study sessions, and hit all your assignment deadlines.';
      if (submitBtnText) submitBtnText.textContent = 'Sign In to Dashboard';
    } else {
      tabSignIn?.classList.remove('active');
      tabSignUp?.classList.add('active');
      if (title) title.textContent = 'Create your free account';
      if (sub) sub.textContent = 'Your courses and schedule will be saved to your private account across all devices.';
      if (submitBtnText) submitBtnText.textContent = 'Create Account & Enter';
    }
  }

  tabSignIn?.addEventListener('click', () => setMode('signin'));
  tabSignUp?.addEventListener('click', () => setMode('signup'));

  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('landingEmail').value.trim();
    const password = document.getElementById('landingPassword').value;
    const supabaseClient = getSupabaseClient();

    errorMsg?.classList.add('hidden');
    if (submitBtnText) submitBtnText.textContent = 'Connecting...';

    try {
      if (!supabaseClient) throw new Error('Connecting to cloud... please try again in a second.');

      if (landingAuthMode === 'signin') {
        const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password });
        if (error) throw error;
        setCurrentUser(data.user);
        updateAuthUI();
        showToast('Signed in successfully');
        await syncFromCloud();
      } else {
        const { data, error } = await supabaseClient.auth.signUp({ email, password });
        if (error) throw error;
        if (data.session && data.user) {
          setCurrentUser(data.user);
          updateAuthUI();
          showToast('Account created');
          await syncFromCloud();
        } else {
          showToast('Account created. Check your email to confirm.');
        }
      }
    } catch (err) {
      if (errorMsg) {
        errorMsg.textContent = err.message || 'Authentication error. Please check your credentials.';
        errorMsg.classList.remove('hidden');
      }
    } finally {
      if (submitBtnText) {
        submitBtnText.textContent = landingAuthMode === 'signin' ? 'Sign In to Dashboard' : 'Create Account & Enter';
      }
    }
  });
}
