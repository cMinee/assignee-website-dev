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
      <div class="user-profile">
        <div class="user-pill">
          <i class="fa-solid fa-circle-user profile-icon"></i>
          <span class="user-name" id="nav-user-name">Super Admin</span>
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
