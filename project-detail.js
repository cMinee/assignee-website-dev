document.addEventListener('DOMContentLoaded', () => {
    let currentProject = null;
    let employees = [];
    let allocations = [];
    const getQueryParam = (name) => new URL(window.location.href).searchParams.get(name);

    const setText = (id, value) => {
        const el = document.getElementById(id);
        if (el) el.textContent = value ?? '-';
    };

    const renderList = (id, items, emptyText) => {
        const el = document.getElementById(id);
        if (!el) return;
        const list = Array.isArray(items) ? items : [];
        if (list.length === 0) {
            el.innerHTML = `<li><i class="fa-regular fa-circle"></i><span>${emptyText || '-'}</span></li>`;
            return;
        }
        el.innerHTML = list.map(item => `<li><i class="fa-regular fa-circle-check"></i><span>${escapeHtml(item)}</span></li>`).join('');
    };

    const escapeHtml = (str) => String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');

    const parseDate = (val) => {
        if (!val) return null;
        const parts = val.split(/[\\/\\-]/);
        if (parts.length < 3) return null;
        const [first, second, third] = parts.map(p => parseInt(p, 10));
        // Try dd/mm/yyyy then yyyy/mm/dd
        const yearFirst = first > 1900 ? first : third;
        const month = first > 1900 ? second - 1 : second - 1;
        const day = first > 1900 ? third : first;
        const d = new Date(yearFirst, month, day);
        return isNaN(d.getTime()) ? null : d;
    };

    const formatDate = (val) => {
        const d = parseDate(val);
        if (!d) return val || '-';
        return d.toLocaleDateString('en-GB');
    };

    const diffInDays = (start, end) => {
        if (!start || !end) return null;
        const oneDay = 1000 * 60 * 60 * 24;
        return Math.round((end.getTime() - start.getTime()) / oneDay);
    };

    const setProgress = (status) => {
        const safeStatus = Math.max(0, Math.min(100, Number(status) || 0));
        const fill = document.getElementById('proj-progress-fill');
        const pill = document.getElementById('proj-status-label');
        if (fill) fill.style.width = `${safeStatus}%`;
        if (pill) pill.textContent = `${safeStatus}%`;
        setText('proj-status-inline', `${safeStatus}%`);
    };

    const computeHealth = (status, start, end) => {
        const fill = document.getElementById('proj-progress-fill');
        if (!start || !end) {
            if (fill) fill.style.background = 'linear-gradient(90deg, #1A237E, #42A5F5)';
            return 'Status pending';
        }
        const today = new Date();
        const total = diffInDays(start, end);
        const elapsed = diffInDays(start, today);
        if (total === null || elapsed === null) return 'Status pending';
        const timeProgress = Math.max(0, Math.min(100, (elapsed / total) * 100));
        const delta = (Number(status) || 0) - timeProgress;
        if (delta >= 10) {
            if (fill) fill.style.background = 'linear-gradient(90deg, #2E7D32, #66BB6A)';
            return 'Ahead of plan';
        }
        if (delta <= -10) {
            if (fill) fill.style.background = 'linear-gradient(90deg, #C62828, #EF5350)';
            return 'At risk';
        }
        if (fill) fill.style.background = 'linear-gradient(90deg, #1A237E, #42A5F5)';
        return 'On track';
    };

    const loadProject = async () => {
        const requestedId = getQueryParam('id');
        let list = [];
        try {
            if (window.sharedData) {
                list = await window.sharedData.loadProjectsData();
            }
        } catch (err) {
            console.warn('Unable to load projects from sharedData', err);
        }

        let project = null;
        if (requestedId) {
            project = list.find(p => p.id === requestedId);
        }
        if (!project && list.length > 0) {
            project = list[0];
        }
        if (!project) {
            project = {
                id: requestedId || 'N/A',
                name: 'Project detail',
                vendor: '-',
                startDate: '-',
                endDate: '-',
                status: 0,
                assignee: '-',
                summary: 'Project details will appear here once a project is selected.',
                scope: [],
                milestones: [],
                risks: [],
                nextSteps: []
            };
        }

        const withDefaults = (obj) => ({
            summary: 'Project details will appear here once a project is selected.',
            scope: [],
            milestones: [],
            risks: [],
            nextSteps: [],
            ...obj
        });

        currentProject = project;
        const { id, name, vendor, startDate, endDate, status, assignee, summary, scope, milestones, risks, nextSteps } = withDefaults(project);

        setText('proj-name', name || '-');
        setText('proj-id', id || '-');
        setText('proj-vendor', vendor || '-');
        setText('proj-vendor-inline', vendor || '-');
        setText('proj-code-inline', id || '-');
        setText('proj-start', formatDate(startDate));
        setText('proj-start-inline', formatDate(startDate));
        setText('proj-end', formatDate(endDate));
        setText('proj-end-inline', formatDate(endDate));
        setText('proj-assignee', assignee || '-');
        setText('proj-assignee-inline', assignee || '-');
        setText('proj-summary', summary || '-');
        renderList('scope-list', scope, 'Scope not added yet');
        renderList('milestone-list', milestones, 'Milestones not added yet');
        renderList('risk-list', risks, 'No risks recorded');
        renderList('next-steps', nextSteps, 'Next steps not logged');

        setProgress(status);

        const start = parseDate(startDate);
        const end = parseDate(endDate);
        const duration = diffInDays(start, end);
        const remaining = diffInDays(new Date(), end);
        setText('proj-duration', duration !== null && duration >= 0 ? `${duration} days` : '-');
        if (remaining !== null) {
            const label = remaining >= 0 ? `${remaining} days left` : `${Math.abs(remaining)} days past due`;
            setText('proj-time-remaining', label);
            setText('proj-days-left', label);
        } else {
            setText('proj-time-remaining', '-');
            setText('proj-days-left', '-');
        }

        const health = computeHealth(status, start, end);
        setText('proj-health', health);
        return currentProject;
    };

    const loadEmployees = async () => {
        try {
            if (window.sharedData) {
                const list = await window.sharedData.loadEmployeesData();
                employees = Array.isArray(list) ? list : [];
            }
        } catch (err) {
            console.warn('Unable to load employees from sharedData', err);
            employees = [];
        }
    };

    const loadAllocations = async () => {
        try {
            if (window.sharedData) {
                const list = await window.sharedData.loadAllocationsData();
                allocations = Array.isArray(list) ? list : [];
            }
        } catch (err) {
            console.warn('Unable to load allocations from sharedData', err);
            allocations = [];
        }
    };

    const populateEmployeeSelect = (selectEl, placeholder) => {
        if (!selectEl) return;
        const opts = ['<option value="">', placeholder || 'Select employee', '</option>'];
        opts.push(...employees.map(emp => `<option value="${emp.id}">${escapeHtml(emp.name || emp.id)}</option>`));
        selectEl.innerHTML = opts.join('');
    };

    const wireAllocationModal = () => {
        const openBtn = document.getElementById('open-allocation-from-project');
        const modal = document.getElementById('project-allocation-modal');
        const closeBtn = modal ? modal.querySelector('.close-modal-btn') : null;
        const form = document.getElementById('project-allocation-form');
        const assigneeSelect = document.getElementById('proj-alloc-assignee');
        const reporterSelect = document.getElementById('proj-alloc-reporter');
        const roleInput = document.getElementById('proj-alloc-role');
        const startInput = document.getElementById('proj-alloc-start');

        if (!modal || !openBtn || !form) return;

        const perm = (typeof getCurrentPermission === 'function' ? getCurrentPermission() : 'full') || 'full';
        if (String(perm).toLowerCase() !== 'full') {
            openBtn.style.display = 'none';
            return;
        }

        const openModal = () => {
            populateEmployeeSelect(assigneeSelect, 'Select employee');
            populateEmployeeSelect(reporterSelect, 'Select reporter');
            if (currentProject?.startDate) startInput.value = currentProject.startDate;
            modal.classList.add('active');
        };
        const closeModal = () => modal.classList.remove('active');

        openBtn.addEventListener('click', openModal);
        if (closeBtn) closeBtn.addEventListener('click', closeModal);
        window.addEventListener('click', (e) => {
            if (e.target === modal) closeModal();
        });

        form.addEventListener('submit', (e) => {
            e.preventDefault();
            if (!window.sharedData || !currentProject) return;
            const assigneeId = assigneeSelect.value;
            const reporterId = reporterSelect.value;
            const assignee = employees.find(emp => String(emp.id) === String(assigneeId));
            const reporter = employees.find(emp => String(emp.id) === String(reporterId));
            if (!assigneeId) {
                alert('Please select an assignee');
                return;
            }
            const payload = {
                id: window.sharedData.generateId('AL', allocations, 3),
                projectId: currentProject.id,
                projectName: currentProject.name || currentProject.id,
                projectSummary: currentProject.summary || currentProject.detail || '',
                projectScope: currentProject.scope || [],
                projectMilestones: currentProject.milestones || [],
                projectRisks: currentProject.risks || [],
                employeeId: assignee?.id || assigneeId,
                employeeName: assignee?.name || assigneeId,
                reporterId: reporter?.id || reporterId || '',
                reporterName: reporter?.name || reporterId || '',
                role: (roleInput.value || '').trim(),
                site: currentProject.site || '',
                start: startInput.value || currentProject.startDate || '',
                end: currentProject.endDate || '',
                progress: currentProject.progress ?? currentProject.status ?? 0,
                status: 'In Progress'
            };
            allocations.unshift(payload);
            window.sharedData.saveAllocationsData(allocations);
            alert('Allocation created and linked to this project');
            form.reset();
            closeModal();
        });
    };

    const init = async () => {
        await Promise.all([loadProject(), loadEmployees(), loadAllocations()]);
        wireAllocationModal();
    };

    init();
});
