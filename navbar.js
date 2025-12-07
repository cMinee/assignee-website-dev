function renderNavbar(options = {}) {
  const { titleText = '' } = options;
  const mainContent = document.querySelector('.main-content');
  if (!mainContent) return;

  // remove existing navbar to avoid duplicates
  const existing = mainContent.querySelector('.navbar');
  if (existing) existing.remove();

  const navbarHTML = `
    <header class="navbar">
      <button class="icon-btn nav-toggle" type="button" aria-label="Toggle menu">
        <i class="fa-solid fa-bars"></i>
      </button>
      <div class="page-title">
        ${titleText ? `<h2>${titleText}</h2>` : ''}
      </div>
      <div class="user-profile" id="nav-user-profile">
        <button class="user-pill" type="button" id="user-pill-btn">
          <i class="fa-solid fa-circle-user profile-icon"></i>
          <span class="user-name" id="nav-user-name">Super Admin</span>
        </button>
        <div class="user-dropdown" id="user-dropdown" aria-hidden="true">
          <p class="user-dropdown-name" id="nav-user-name-dd">Super Admin</p>
          <p class="user-dropdown-email" id="nav-user-email-dd">-</p>
          <p class="user-dropdown-role" id="nav-user-role-dd">-</p>
        </div>
        <button class="ghost-btn logout-btn" type="button" id="logout-btn">
          <i class="fa-solid fa-arrow-right-from-bracket"></i>
          <span>Logout</span>
        </button>
      </div>
    </header>
    <div class="sidebar-backdrop"></div>
  `;


  mainContent.insertAdjacentHTML('afterbegin', navbarHTML);

  // re-wire logout to new button and refresh username display if available
  if (typeof wireLogoutButtons === 'function') {
    wireLogoutButtons();
  }
  if (typeof hydrateUserUI === 'function') {
    hydrateUserUI();
  }

  // user dropdown data + toggle
  const currentUser = typeof getCurrentUser === 'function' ? getCurrentUser() : null;
  if (currentUser) {
    const emailEl = mainContent.querySelector('#nav-user-email-dd');
    const roleEl = mainContent.querySelector('#nav-user-role-dd');
    const nameEl = mainContent.querySelector('#nav-user-name-dd');
    if (nameEl) nameEl.textContent = currentUser.name || currentUser.email || 'User';
    if (emailEl) emailEl.textContent = currentUser.email || '-';
    if (roleEl) roleEl.textContent = currentUser.role || (currentUser.permission || '-');
  }

  const userProfile = mainContent.querySelector('#nav-user-profile');
  const pillBtn = mainContent.querySelector('#user-pill-btn');
  const dropdown = mainContent.querySelector('#user-dropdown');

  const closeDropdown = () => dropdown?.classList.remove('open');
  pillBtn?.addEventListener('click', () => {
    dropdown?.classList.toggle('open');
  });
  document.addEventListener('click', (e) => {
    if (!userProfile) return;
    if (userProfile.contains(e.target)) return;
    closeDropdown();
  });

  const sidebar = document.querySelector('.sidebar');
  const navToggle = mainContent.querySelector('.nav-toggle');
  const backdrop = document.querySelector('.sidebar-backdrop');

  const toggleSidebar = () => {
    const open = sidebar?.classList.toggle('is-open');
    backdrop?.classList.toggle('is-active', open);
    document.body.classList.toggle('no-scroll', open);
  };

  navToggle?.addEventListener('click', toggleSidebar);
  backdrop?.addEventListener('click', toggleSidebar);

}
