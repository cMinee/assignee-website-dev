const MOCK_USERS = [
  { email: 'admin@example.com', password: '123456', name: 'Super Admin', role: 'Administrator' },
  { email: 'manager@example.com', password: 'letmein', name: 'Project Manager', role: 'Project Manager' }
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

function loginMock(email, password) {
  const user = MOCK_USERS.find(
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

document.addEventListener('DOMContentLoaded', () => {
  wireLogoutButtons();
  hydrateUserUI();
});
