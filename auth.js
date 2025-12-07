const FALLBACK_USERS = [
  { email: 'admin@example.com', password: '123456', name: 'Super Admin', role: 'Super Admin', permission: 'full' },
  { email: 'manager@example.com', password: 'letmein', name: 'Project Manager', role: 'Project Manager', permission: 'export' }
];

const STORAGE_KEY = 'mockUser';

function getCurrentUser() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : null;
  } catch (err) {
    console.warn('Failed to read user from storage', err);
    return null;
  }
}

function setCurrentUser(user) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
  } catch (err) {
    console.warn('Failed to persist user', err);
  }
}

async function loginMock(email, password) {
  let users = [];
  try {
    if (window.sharedData && typeof window.sharedData.loadUsersData === 'function') {
      users = await window.sharedData.loadUsersData();
    }
  } catch (err) {
    console.warn('Failed to load users from sharedData, falling back to defaults', err);
  }
  if (!Array.isArray(users) || users.length === 0) users = FALLBACK_USERS;

  const user = users.find(
    (u) => u.email.toLowerCase() === email.toLowerCase() && u.password === password
  );

  if (user) {
    const { password: _pw, ...safeUser } = user;
    setCurrentUser(safeUser);
    return { ok: true, user: safeUser };
  }

  return { ok: false };
}

function logout() {
  localStorage.removeItem(STORAGE_KEY);
  window.location.href = 'index.html';
}

function requireAuth() {
  const user = getCurrentUser();
  if (!user) {
    window.location.href = 'index.html';
  }
  return user;
}

function hydrateUserUI() {
  const user = getCurrentUser();
  if (!user) return;

  const navName = document.getElementById('nav-user-name');
  const welcomeName = document.getElementById('user-name');
  const sideName = document.getElementById('sidebar-user-name');
  
  if (navName) navName.textContent = user.name;
  if (welcomeName) welcomeName.textContent = user.name;
  if (sideName) sideName.textContent = user.name;
}

// function wireLogoutButtons() {
//   const btn = document.getElementById('logout-btn');
//   if (btn) {
//     btn.addEventListener('click', logout);
//   }
// }

function wireLogoutButtons() {
  const btns = document.querySelectorAll('#logout-btn, #logout-btn-mobile');
  btns.forEach(btn => btn.addEventListener('click', logout));
}

function getCurrentPermission() {
  const user = getCurrentUser();
  return user?.permission || 'full';
}

function isSuperAdmin() {
  const user = getCurrentUser();
  return (user?.role || '').toLowerCase() === 'super admin' || user?.permission === 'super';
}

function enforcePermissionUI() {
  const permRaw = getCurrentPermission() || 'full';
  const perm = typeof permRaw === 'string' ? permRaw.toLowerCase() : 'full';
  const showWrite = ['full', 'super', 'fullnosettings'].includes(perm);
  const showExport = perm === 'export' || showWrite;

  const toggleVisibility = (selector, show) => {
    document.querySelectorAll(selector).forEach((el) => {
      el.style.display = show ? '' : 'none';
      if (!show && 'disabled' in el) el.disabled = true;
    });
  };

  toggleVisibility('[data-permission="write"]', showWrite);
  toggleVisibility('[data-permission="export"]', showExport);
  if (!isSuperAdmin()) {
    document.querySelectorAll('.settings-link').forEach(el => el.style.display = 'none');
  }
}

document.addEventListener('DOMContentLoaded', () => {
  wireLogoutButtons();
  hydrateUserUI();
  enforcePermissionUI();
});
