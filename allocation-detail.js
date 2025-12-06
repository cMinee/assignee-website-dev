document.addEventListener('DOMContentLoaded', () => {
    const state = {
        allocations: [],
        projects: [],
        employees: []
    };

    const getQueryParam = (name) => new URL(window.location.href).searchParams.get(name);
    const setText = (id, value) => {
        const el = document.getElementById(id);
        if (el) el.textContent = value ?? '-';
    };
    const setHTML = (id, value) => {
        const el = document.getElementById(id);
        if (el) el.innerHTML = value ?? '-';
    };

    function formatDateDisplay(value) {
        if (!value) return '-';
        const d = new Date(value);
        if (Number.isNaN(d.getTime())) return value;
        return d.toLocaleDateString('en-GB');
    }

    function toDate(value) {
        if (!value) return null;
        const d = new Date(value);
        return Number.isNaN(d.getTime()) ? null : d;
    }

    function daysBetween(start, end) {
        if (!start || !end) return null;
        const diff = end - start;
        return Math.max(0, Math.round(diff / (1000 * 60 * 60 * 24)));
    }

    function renderList(id, items) {
        const el = document.getElementById(id);
        if (!el) return;
        if (!items || !items.length) {
            el.innerHTML = '<li>-</li>';
            return;
        }
        el.innerHTML = items.map(item => `<li>${escapeHtml(item)}</li>`).join('');
    }

    function escapeHtml(str) {
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function clampProgress(val) {
        const num = Number(val);
        if (Number.isNaN(num)) return 0;
        return Math.min(100, Math.max(0, Math.round(num)));
    }

    async function seedIfEmpty() {
        if (!window.sharedData) return;
        const allocations = await window.sharedData.loadAllocationsData();
        if (Array.isArray(allocations) && allocations.length > 0) return allocations;

        const projects = await window.sharedData.loadProjectsData();
        const employees = await window.sharedData.loadEmployeesData();
        const proj = projects[0] || {};
        const emp = employees[0] || {};
        const reporter = employees[1] || employees[0] || {};
        const sample = {
            id: 'AL001',
            projectId: proj.id || 'P001',
            projectName: proj.name || 'Sample Project',
            projectSummary: proj.summary || 'Improve delivery and reporting for the project.',
            projectScope: proj.scope || ['Define goals', 'Deliver MVP', 'Collect feedback'],
            projectMilestones: proj.milestones || ['Kickoff', 'Phase 1', 'Go-live'],
            projectRisks: proj.risks || ['Risk not provided'],
            employeeId: emp.id || 'EMP001',
            employeeName: emp.name || 'Sample Employee',
            reporterId: reporter.id || '',
            reporterName: reporter.name || '',
            role: 'Project Engineer',
            start: proj.startDate || '2025-01-15',
            end: proj.endDate || '2025-06-30',
            site: 'Bangkok HQ',
            progress: proj.status || 40,
            status: 'In Progress'
        };
        window.sharedData.saveAllocationsData([sample]);
        return [sample];
    }

    async function loadData() {
        if (!window.sharedData) return;
        state.projects = await window.sharedData.loadProjectsData();
        state.employees = await window.sharedData.loadEmployeesData();
        state.allocations = await seedIfEmpty();
    }

    function findAllocation(id) {
        if (!Array.isArray(state.allocations)) return null;
        if (id) {
            const match = state.allocations.find(a => String(a.id) === String(id));
            if (match) return match;
        }
        return state.allocations[0] || null;
    }

    function statusTone(status) {
        const text = (status || '').toLowerCase();
        if (text.includes('completed')) return { bg: '#e6f7ec', color: '#1b7f3b' };
        if (text.includes('progress') || text.includes('running')) return { bg: '#e8f0ff', color: '#1f4ea3' };
        if (text.includes('pending') || text.includes('planned')) return { bg: '#fff6e6', color: '#c07500' };
        return { bg: 'rgba(0,0,0,0.05)', color: '#555' };
    }

    function applyStatusChip(status) {
        const chip = document.getElementById('alloc-status-chip');
        const inline = document.getElementById('alloc-status');
        const tone = statusTone(status);
        if (chip) {
            chip.textContent = status || '-';
            chip.style.background = tone.bg;
            chip.style.color = tone.color;
        }
        if (inline) {
            inline.textContent = status || '-';
            inline.style.background = tone.bg;
            inline.style.color = tone.color;
        }
    }

    function applyProgress(progress, daysLeftText) {
        const pct = clampProgress(progress);
        setText('alloc-progress-percent', pct);
        const bar = document.getElementById('alloc-progress-bar');
        if (bar) bar.style.width = `${pct}%`;
        const pill = document.getElementById('alloc-days-left-pill');
        if (pill) pill.textContent = daysLeftText || '-';
    }

    function renderAllocation(alloc) {
        const project = state.projects.find(p => String(p.id) === String(alloc.projectId)) || {};
        const employee = state.employees.find(e => String(e.id) === String(alloc.employeeId)) || {};
        const reporter = state.employees.find(e => String(e.id) === String(alloc.reporterId)) || {};

        const startDate = toDate(alloc.start || project.startDate);
        const endDate = toDate(alloc.end || project.endDate);
        const duration = startDate && endDate ? daysBetween(startDate, endDate) : null;
        const today = new Date();
        const daysLeft = endDate ? Math.max(0, Math.round((endDate - today) / (1000 * 60 * 60 * 24))) : null;
        const daysLeftText = daysLeft === null ? '-' : `${daysLeft} day${daysLeft === 1 ? '' : 's'} left`;

        setText('alloc-project-name', alloc.projectName || project.name || '-');
        setText('alloc-project-id', alloc.projectId || project.id || '-');
        setText('alloc-project-role', alloc.role || '-');
        setText('alloc-vendor', project.vendor || '-');
        setText('alloc-project-summary', alloc.projectSummary || project.summary || '-');
        setText('alloc-project-summary-dup', alloc.projectSummary || project.summary || '-');
        setText('alloc-employee-name', alloc.employeeName || employee.name || '-');
        setText('alloc-employee-role', alloc.role || employee.role || '-');
        setText('alloc-reporter', alloc.reporterName || reporter.name || '-');
        setText('alloc-start', formatDateDisplay(alloc.start || project.startDate));
        setText('alloc-end', formatDateDisplay(alloc.end || project.endDate));
        setText('alloc-site', alloc.site || '-');
        setText('alloc-duration', duration !== null ? `${duration} days` : '-');
        setText('alloc-site-chip', `Site: ${alloc.site || '-'}`);

        renderList('alloc-project-scope', alloc.projectScope || project.scope || []);
        renderList('alloc-project-milestones', alloc.projectMilestones || project.milestones || []);
        renderList('alloc-project-risks', alloc.projectRisks || project.risks || []);

        applyStatusChip(alloc.status || project.statusText || 'In Progress');
        applyProgress(alloc.progress ?? project.status ?? 0, daysLeftText);
    }

    async function init() {
        await loadData();
        const id = getQueryParam('id');
        const alloc = findAllocation(id) || {};
        renderAllocation(alloc);
    }

    init();
});
