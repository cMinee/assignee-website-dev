document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('login-form');
  const emailInput = document.getElementById('email');
  const passwordInput = document.getElementById('password');
  const errorBox = document.getElementById('login-error');
  const fillBtn = document.getElementById('fill-demo');

  const existing = getCurrentUser();
  if (existing) {
    window.location.href = 'dashboard.html';
    return;
  }

  if (fillBtn && emailInput && passwordInput) {
    fillBtn.addEventListener('click', () => {
      emailInput.value = 'admin@example.com';
      passwordInput.value = '123456';
      emailInput.focus();
    });
  }

  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!emailInput || !passwordInput) return;

      errorBox.textContent = '';
      const email = emailInput.value.trim();
      const password = passwordInput.value.trim();

      const result = await loginMock(email, password);
      if (result.ok) {
        window.location.href = 'dashboard.html';
      } else {
        errorBox.textContent = 'Invalid credentials. Try the demo account above.';
      }
    });
  }
});
