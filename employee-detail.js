document.addEventListener('DOMContentLoaded', () => {
    const state = {
        employees: [],
        projects: [],
        allocations: [],
        employee: null
    };

    const openModalBtn = document.getElementById('open-emp-allocation');
    const modal = document.getElementById('emp-allocation-modal');
    const closeModalBtn = modal ? modal.querySelector('.close-modal-btn') : null;
    const form = document.getElementById('emp-allocation-form');
    const projectSelect = document.getElementById('alloc-project-select');
    const reporterSelect = document.getElementById('alloc-reporter-select');
    const roleInput = document.getElementById('alloc-role-input');
    const startInput = document.getElementById('alloc-start-input');
    const progressInput = document.getElementById('alloc-progress-input');
    const workExperienceEl = document.getElementById('work-experience');
    const toggleWorkHistoryBtn = document.getElementById('toggle-work-history');

    function getQueryParam(name) {
        const url = new URL(window.location.href);
        return url.searchParams.get(name);
    }

    function setText(id, value) {
        const el = document.getElementById(id);
        if (el) el.textContent = value ?? '';
    }

    function renderList(id, items) {
        const el = document.getElementById(id);
        if (!el) return;
        if (!items || items.length === 0) {
            el.innerHTML = '<div style="color:#666">-</div>';
            return;
        }
        el.innerHTML = '<ul>' + items.map(i => `<li>${escapeHtml(i)}</li>`).join('') + '</ul>';
    }

    function escapeHtml(str) {
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function pickEmployee(employees, id) {
        if (!Array.isArray(employees) || employees.length === 0) return null;
        if (id) {
            const match = employees.find(e => String(e.id) === String(id));
            if (match) return match;
        }
        return employees[0];
    }

    function populateEmployeeUI(emp) {
        setText('emp-name', emp?.name || '-');
        setText('emp-id', emp?.id || '-');
        setText('emp-start', emp?.startDate || '-');
        setText('emp-role', emp?.role || '-');
        setText('emp-dept', emp?.department || '-');
        setText('emp-supervisor', emp?.supervisor || '-');

        const contactHtml = `
            <p><strong>Email:</strong> <a href="mailto:${escapeHtml(emp?.email || '')}">${escapeHtml(emp?.email || '')}</a></p>
            <p><strong>Phone:</strong> ${escapeHtml(emp?.phone || '-')}</p>
            <p><strong>Address:</strong> ${escapeHtml(emp?.address || '-')}</p>
        `;
        const contactEl = document.getElementById('contact-info');
        if (contactEl) contactEl.innerHTML = contactHtml;

        const personalHtml = `
            <p><strong>Employment Type:</strong> ${escapeHtml(emp?.employmentType || '-')}</p>
            <p><strong>Status:</strong> ${escapeHtml(emp?.status || '-')}</p>
        `;
        const personalEl = document.getElementById('personal-info');
        if (personalEl) personalEl.innerHTML = personalHtml;

        renderList('skills-content', emp?.skills || []);
        const expEl = document.getElementById('experience-content');
        if (expEl) expEl.innerHTML = `<p>${escapeHtml(emp?.experience || '-')}</p>`;

        if (emp?.image) {
            const avatar = document.querySelector('.profile-avatar-large');
            if (avatar) {
                avatar.innerHTML = '';
                avatar.style.backgroundImage = `url(${emp.image})`;
                avatar.style.backgroundSize = 'cover';
                avatar.style.backgroundPosition = 'center';
            }
        }
    }

    function populateProjectsDropdown() {
        if (!projectSelect) return;
        const options = ['<option value="">Select a project</option>']
            .concat(
                state.projects.map(p => `<option value="${escapeHtml(p.id)}">${escapeHtml(p.name || p.id)}</option>`)
            );
        projectSelect.innerHTML = options.join('');
    }

    function populateReporterDropdown() {
        if (!reporterSelect) return;
        const options = ['<option value="">Select reporter</option>']
            .concat(
                state.employees.map(emp => `<option value="${escapeHtml(emp.id)}">${escapeHtml(emp.name || emp.id)}</option>`)
            );
        reporterSelect.innerHTML = options.join('');
    }

    function openModal() {
        if (!modal) return;
        modal.classList.add('active');
        roleInput.value = '';
        startInput.value = '';
        progressInput.value = 0;
        projectSelect.value = '';
        reporterSelect.value = '';
    }

    function closeModal() {
        if (!modal) return;
        modal.classList.remove('active');
    }

    function deriveStatus(progress) {
        const val = Number(progress) || 0;
        if (val >= 100) return 'Completed';
        if (val <= 0) return 'Planned';
        return 'In Progress';
    }

    function saveAllocations(list) {
        if (window.sharedData && typeof window.sharedData.saveAllocationsData === 'function') {
            window.sharedData.saveAllocationsData(list);
        }
    }

    function renderWorkHistory(collapsedCount = 3) {
        if (!workExperienceEl || !state.employee) return;
        const collapsed = workExperienceEl.dataset.collapsed !== 'false';
        const history = state.allocations
            .filter(a => String(a.employeeId) === String(state.employee.id))
            .sort((a, b) => new Date(b.start || 0) - new Date(a.start || 0));

        if (history.length === 0) {
            workExperienceEl.innerHTML = '<p class="muted-label">No allocation history</p>';
        } else {
            const items = collapsed ? history.slice(0, collapsedCount) : history;
            workExperienceEl.innerHTML = items.map(a => {
                const period = [a.start, a.end].filter(Boolean).join(' - ');
                const status = a.status || 'Planned';
                const progress = a.progress !== undefined && a.progress !== null ? ` • ${a.progress}%` : '';
                return `
                    <div class="assignment-item">
                        <div>
                            <div class="assignment-title">${escapeHtml(a.projectName || a.projectId || '')}</div>
                            <div class="assignment-meta">${escapeHtml(a.role || '')}${period ? ` • ${escapeHtml(period)}` : ''}</div>
                        </div>
                        <span class="pill soft">${escapeHtml(status)}${progress}</span>
                    </div>
                `;
            }).join('');
        }

        if (toggleWorkHistoryBtn) {
            const icon = toggleWorkHistoryBtn.querySelector('i');
            const needsToggle = history.length > collapsedCount;
            toggleWorkHistoryBtn.style.display = needsToggle ? 'inline-flex' : 'none';
            if (icon) icon.className = collapsed ? 'fa-solid fa-chevron-down' : 'fa-solid fa-chevron-up';
        }
    }

    function generateId(prefix) {
        if (window.sharedData && typeof window.sharedData.generateId === 'function') {
            return window.sharedData.generateId(prefix, state.allocations, 3);
        }
        const next = state.allocations.length + 1;
        return `${prefix}${String(next).padStart(3, '0')}`;
    }

    async function initData() {
        try {
            if (window.sharedData) {
                state.employees = await window.sharedData.loadEmployeesData();
                state.projects = await window.sharedData.loadProjectsData();
                state.allocations = await window.sharedData.loadAllocationsData();
            }
            const empId = getQueryParam('id');
            state.employee = pickEmployee(state.employees, empId);
            populateEmployeeUI(state.employee || {});
            populateProjectsDropdown();
            populateReporterDropdown();
            renderWorkHistory();
        } catch (err) {
            console.error('Failed to load data', err);
        }
    }

    function handleFormSubmit() {
        if (!form) return;
        form.addEventListener('submit', (e) => {
            e.preventDefault();
            if (!state.employee) {
                alert('ไม่พบข้อมูลพนักงาน');
                return;
            }
            const projectId = projectSelect.value;
            const project = state.projects.find(p => String(p.id) === String(projectId));
            const reporterId = reporterSelect.value;
            const reporter = state.employees.find(emp => String(emp.id) === String(reporterId));
            const progress = Number(progressInput.value || 0);

            const payload = {
                id: generateId('AL'),
                projectId: project?.id || projectId,
                projectName: project?.name || projectId || '',
                employeeId: state.employee.id,
                employeeName: state.employee.name || '',
                role: roleInput.value.trim(),
                start: startInput.value,
                reporterId: reporter?.id || '',
                reporterName: reporter?.name || '',
                progress,
                status: deriveStatus(progress)
            };

            if (!payload.projectName) {
                alert('โปรดเลือกโปรเจค');
                return;
            }
            if (!payload.role) {
                alert('โปรดกรอก Role');
                return;
            }
            if (!payload.start) {
                alert('โปรดระบุวันเริ่มต้น');
                return;
            }
            if (!payload.reporterId) {
                alert('โปรดเลือกรายงานไปหาใคร');
                return;
            }

            state.allocations.unshift(payload);
            saveAllocations(state.allocations);
            renderWorkHistory();
            closeModal();
            form.reset();
            alert('สร้าง allocation สำเร็จ');
        });
    }

    function wireModal() {
        if (openModalBtn) openModalBtn.addEventListener('click', openModal);
        if (closeModalBtn) closeModalBtn.addEventListener('click', closeModal);
        window.addEventListener('click', (e) => {
            if (e.target === modal) closeModal();
        });

        const perm = (typeof getCurrentPermission === 'function' ? getCurrentPermission() : 'full') || 'full';
        if (String(perm).toLowerCase() !== 'full' && openModalBtn) {
            openModalBtn.style.display = 'none';
        }
    }

    function wireHistoryToggle() {
        if (!toggleWorkHistoryBtn || !workExperienceEl) return;
        toggleWorkHistoryBtn.addEventListener('click', () => {
            const collapsed = workExperienceEl.dataset.collapsed !== 'false';
            workExperienceEl.dataset.collapsed = collapsed ? 'false' : 'true';
            renderWorkHistory();
        });
    }

    wireModal();
    wireHistoryToggle();
    handleFormSubmit();
    initData();
});
