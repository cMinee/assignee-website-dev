document.addEventListener('DOMContentLoaded', () => {
    const tableBody = document.getElementById('settings-table-body');
    const openModalBtn = document.getElementById('open-create-user');
    const modal = document.getElementById('settings-modal');
    const closeModalBtn = modal ? modal.querySelector('.close-modal-btn') : null;
    const form = document.getElementById('settings-form');
    const titleEl = document.getElementById('settings-modal-title');

    const emailInput = document.getElementById('user-email');
    const nameInput = document.getElementById('user-name');
    const roleInput = document.getElementById('user-role');
    const permSelect = document.getElementById('user-permission');
    const passwordInput = document.getElementById('user-password');

    let users = [];
    let editingEmail = null;

    function ensureSuperAdmin() {
        if (!isSuperAdmin()) {
            alert('This page is for Super Admin only');
            window.location.href = 'dashboard.html';
        }
    }

    function loadUsers() {
        if (window.sharedData && typeof window.sharedData.loadUsersData === 'function') {
            window.sharedData.loadUsersData().then(list => {
                users = Array.isArray(list) ? list : [];
                renderTable();
            });
        }
    }

    function saveUsers() {
        if (window.sharedData && typeof window.sharedData.saveUsersData === 'function') {
            window.sharedData.saveUsersData(users);
        }
    }

    function openModal(mode = 'create', user = null) {
        editingEmail = mode === 'edit' ? user?.email : null;
        if (titleEl) titleEl.textContent = mode === 'edit' ? 'Edit Admin' : 'Create Admin';
        emailInput.value = user?.email || '';
        nameInput.value = user?.name || '';
        roleInput.value = user?.role || '';
        permSelect.value = user?.permission || 'full';
        passwordInput.value = user ? user.password || '' : '';
        modal.classList.add('active');
    }

    function closeModal() {
        modal.classList.remove('active');
        editingEmail = null;
        form.reset();
    }

    function renderTable() {
        if (!tableBody) return;
        if (!users || users.length === 0) {
            tableBody.innerHTML = '<tr><td colspan="5" style="text-align:center; padding: 16px;">No admin accounts</td></tr>';
            return;
        }
        tableBody.innerHTML = users.map(u => `
            <tr>
                <td>${escapeHtml(u.email || '')}</td>
                <td>${escapeHtml(u.name || '')}</td>
                <td>${escapeHtml(u.role || '')}</td>
                <td>
                    <select data-email="${escapeHtml(u.email)}" class="permission-select" data-permission="write">
                        <option value="full" ${u.permission === 'full' ? 'selected' : ''}>Create/Edit/Delete/Import/Export</option>
                        <option value="export" ${u.permission === 'export' ? 'selected' : ''}>Export only</option>
                        <option value="readOnly" ${u.permission === 'readOnly' ? 'selected' : ''}>Read only</option>
                    </select>
                </td>
                <td>
                    <div class="action-buttons">
                        <button class="action-btn edit" data-email="${escapeHtml(u.email)}" data-permission="write" title="Edit"><i class="fa-regular fa-pen-to-square"></i></button>
                        <button class="action-btn delete" data-email="${escapeHtml(u.email)}" data-permission="write" title="Delete"><i class="fa-solid fa-trash"></i></button>
                    </div>
                </td>
            </tr>
        `).join('');
        enforcePermissionUI();
    }

    function escapeHtml(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function handleFormSubmit() {
        form.addEventListener('submit', (e) => {
            e.preventDefault();
            const email = emailInput.value.trim().toLowerCase();
            const name = nameInput.value.trim();
            const role = roleInput.value.trim();
            const permission = permSelect.value;
            const password = passwordInput.value;
            if (!email || !password || !name) {
                alert('Please fill email, name, and password');
                return;
            }
            const payload = { id: email, email, name, role, permission, password };

            if (editingEmail) {
                const idx = users.findIndex(u => u.email === editingEmail);
                if (idx !== -1) users[idx] = { ...users[idx], ...payload };
            } else {
                users.unshift(payload);
            }
            saveUsers();
            renderTable();
            closeModal();
        });
    }

    function wireTableActions() {
        tableBody.addEventListener('click', (e) => {
            const editBtn = e.target.closest('.action-btn.edit');
            const deleteBtn = e.target.closest('.action-btn.delete');
            if (editBtn) {
                const email = editBtn.dataset.email;
                const user = users.find(u => u.email === email);
                if (user) openModal('edit', user);
            }
            if (deleteBtn) {
                const email = deleteBtn.dataset.email;
                if (email === 'admin@example.com') {
                    alert('Cannot delete Super Admin');
                    return;
                }
                if (confirm('Delete this admin account?')) {
                    users = users.filter(u => u.email !== email);
                    saveUsers();
                    renderTable();
                }
            }
        });

        tableBody.addEventListener('change', (e) => {
            const select = e.target.closest('.permission-select');
            if (select) {
                const email = select.dataset.email;
                const user = users.find(u => u.email === email);
                if (user) {
                    user.permission = select.value;
                    saveUsers();
                }
            }
        });
    }

    function wireModalButtons() {
        if (openModalBtn) openModalBtn.addEventListener('click', () => openModal('create'));
        if (closeModalBtn) closeModalBtn.addEventListener('click', closeModal);
        window.addEventListener('click', (e) => {
            if (e.target === modal) closeModal();
        });
    }

    ensureSuperAdmin();
    loadUsers();
    handleFormSubmit();
    wireTableActions();
    wireModalButtons();
});
