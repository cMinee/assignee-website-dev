function renderSidebar(activePage) {
    const sidebarHTML = `
        <aside class="sidebar">
            <div class="logo-container">
                <h4>LOGO</h4>
            </div>
            <div class="sidebar-user mobile-only">
                <i class="fa-solid fa-circle-user"></i>
                <div>
                <p class="user-label">Signed in</p>
                <p class="user-name" id="sidebar-user-name">Super Admin</p>
                </div>
            </div>
            <nav class="sidebar-menu">
                <a href="dashboard.html" class="menu-item ${activePage === 'dashboard' ? 'active' : ''}">
                    <i class="fa-solid fa-chart-line"></i>
                    <span>Dashboard</span>
                </a>
                <a href="employee.html" class="menu-item ${activePage === 'employee' ? 'active' : ''}">
                    <i class="fa-solid fa-users"></i>
                    <span>Employee</span>
                </a>
                <a href="project.html" class="menu-item ${activePage === 'project' ? 'active' : ''}">
                    <i class="fa-solid fa-folder-open"></i>
                    <span>Project</span>
                </a>
                <a href="allocation.html" class="menu-item ${activePage === 'allocation' ? 'active' : ''}">
                    <i class="fa-solid fa-diagram-project"></i>
                    <span>Allocation</span>
                </a>
                <a href="settings.html" class="menu-item settings-link ${activePage === 'settings' ? 'active' : ''}">
                    <i class="fa-solid fa-gear"></i>
                    <span>Settings</span>
                </a>
            </nav>
            <button class="menu-item sidebar-logout mobile-only" type="button" id="logout-btn-mobile">
                <i class="fa-solid fa-arrow-right-from-bracket"></i>
                <span>Logout</span>
            </button>
        </aside>
    `;

    const appContainer = document.querySelector('.app-container');
    if (!appContainer) return;

    // ใส่ sidebar เข้าไปก่อน
    appContainer.insertAdjacentHTML('afterbegin', sidebarHTML);
}
