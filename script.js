document.addEventListener('DOMContentLoaded', () => {
    // Update Date
    const dateElement = document.getElementById('current-date');
    const options = { weekday: 'short', year: 'numeric', month: 'long', day: 'numeric' };
    const today = new Date();
    
    if (dateElement) {
        dateElement.textContent = today.toLocaleDateString('en-GB', options);
    }

    // Sidebar Toggle (Optional for mobile if needed later)
    const sidebar = document.querySelector('.sidebar');
    // Add any specific interactions here if needed
    
    console.log('Dashboard loaded successfully');
});

// Enhanced dashboard data binding and charts
document.addEventListener('DOMContentLoaded', () => {
    async function loadAndRender() {
        try {
            const employees = window.sharedData ? await window.sharedData.loadEmployeesData() : [];
            const projects = window.sharedData ? await window.sharedData.loadProjectsData() : [];
            console.log('Loaded employees:', employees.length, 'Loaded projects:', projects.length);

            // Employee stats
            const totalEmployees = employees.length;
            const permanentCount = employees.filter(e => (e.employmentType || '').toLowerCase() === 'permanent').length;
            const contractCount = employees.filter(e => (e.employmentType || '').toLowerCase() === 'contract').length;
            const available = employees.filter(e => (e.status || '').toLowerCase() === 'available').length;
            const busy = employees.filter(e => (e.status || '').toLowerCase() === 'busy').length;
            const onLeave = employees.filter(e => (e.status || '').toLowerCase().includes('leave')).length;

            // Project stats
            // Project stats with configurable thresholds
            const totalProjects = projects.length;
            // thresholds: change these values to adjust categorization
            const pendingThreshold = 10; // status <= 10 considered pending
            const completedThreshold = 100; // status >= 100 considered completed

            const pending = projects.filter(p => Number(p.status) <= pendingThreshold).length;
            const completed = projects.filter(p => Number(p.status) >= completedThreshold).length;
            const running = projects.filter(p => Number(p.status) > pendingThreshold && Number(p.status) < completedThreshold).length;

            const setText = (id, value) => { const el = document.getElementById(id); if (el) el.textContent = value; };
            setText('total-employees', totalEmployees);
            setText('employees-permanent', permanentCount);
            setText('employees-contract', contractCount);
            // also keep availability/states in console for reference
            console.log('Availability: ', { available, busy, onLeave });
            setText('total-projects', totalProjects);
            setText('running-projects', running);
            setText('pending-projects', pending);

            // Render top 3 projects in the Project card
            try {
                renderTopProjects(projects, 3);
                console.log('Rendered top projects');
            } catch (e) {
                console.warn('Failed to render top projects', e);
            }

            // Render charts if Chart.js is available
            if (typeof Chart !== 'undefined') {
                const empCtx = document.getElementById('employees-chart')?.getContext('2d');
                if (empCtx) {
                    new Chart(empCtx, {
                        type: 'bar',
                        data: {
                            labels: ['Permanent', 'Contract', 'Available', 'Busy', 'On Leave'],
                            datasets: [{
                                label: 'Employees',
                                data: [permanentCount, contractCount, available, busy, onLeave],
                                backgroundColor: ['#4BC0C0', '#FF9F40', '#4CAF50', '#FF9800', '#2196F3']
                            }]
                        },
                        options: {
                            responsive: true,
                            maintainAspectRatio: false,
                            plugins: {
                                legend: { display: false },
                                tooltip: {
                                    callbacks: {
                                        label: context => `${context.dataset.label || ''}: ${context.parsed.y}`
                                    }
                                }
                            },
                            scales: { y: { beginAtZero: true, precision:0 } }
                        }
                    });
                }

                const projCtx = document.getElementById('projects-chart')?.getContext('2d');
                if (projCtx) {
                    new Chart(projCtx, {
                        type: 'doughnut',
                        data: {
                            labels: ['Running', 'Pending', 'Completed'],
                            datasets: [{
                                data: [running, pending, completed],
                                backgroundColor: ['#36A2EB', '#FFCE56', '#4BC0C0']
                            }]
                        },
                        options: {
                            responsive: true,
                            maintainAspectRatio: false,
                            plugins: {
                                tooltip: {
                                    callbacks: {
                                        label: ctx => `${ctx.label}: ${ctx.parsed} project(s)`
                                    }
                                }
                            }
                        }
                    });
                }

                const bigCtx = document.getElementById('projects-progress')?.getContext('2d');
                if (bigCtx) {
                    new Chart(bigCtx, {
                        type: 'bar',
                        data: {
                            labels: projects.map(p => p.name),
                            datasets: [{
                                label: 'Progress %',
                                data: projects.map(p => Number(p.status) || 0),
                                backgroundColor: projects.map(p => (p.status >= completedThreshold ? '#4BC0C0' : (p.status <= pendingThreshold ? '#FFCE56' : '#36A2EB')))
                            }]
                        },
                        options: {
                            indexAxis: 'x',
                            scales: { y: { beginAtZero: true, max: 100 } },
                            plugins: {
                                legend: { display: false },
                                tooltip: {
                                    callbacks: {
                                        label: ctx => `${ctx.dataset.label}: ${ctx.parsed.y}%`
                                    }
                                }
                            },
                            responsive: true,
                            maintainAspectRatio: false
                        }
                    });
                }
            } else {
                console.warn('Chart.js not loaded; charts will not render.');
            }
        } catch (err) {
            console.error('Failed to load dashboard data', err);
        }
    }

    // Kick off data load and rendering
    loadAndRender();
});

// Render top N projects helper (keeps it outside main function for easier changes)
function renderTopProjects(projects, count = 3) {
    const container = document.getElementById('project-items');
    if (!container) return;

    console.log('renderTopProjects called, projects length:', Array.isArray(projects) ? projects.length : 'not-array', 'count:', count);

    if (!Array.isArray(projects) || projects.length === 0) {
        container.innerHTML = '<div style="padding:16px; color:#666;">No projects available</div>';
        return;
    }

    // Sort by status (percentage) descending and take top `count`
    const top = [...projects].sort((a, b) => (Number(b.status) || 0) - (Number(a.status) || 0)).slice(0, count);

        console.log('Top projects to render:', top.map(t => ({ name: t.name, status: t.status })));

        // Ensure container is visible / has minimum height so injected HTML isn't hidden by CSS
        container.style.minHeight = container.style.minHeight || '120px';
        container.style.padding = container.style.padding || '12px';

        container.innerHTML = top.map(p => {
        const end = p.endDate || '';
        const percent = Number(p.status) || 0;
        return `
            <div class="project-item">
              <div class="project-icon"></div>
              <div class="project-info">
                <h4>${escapeHtml(p.name || 'Untitled')}</h4>
                <p>Due date: ${escapeHtml(end)}</p>
              </div>
                            <div class="project-percent">${percent}%</div>
            </div>
        `;
    }).join('');
}

// Simple escape to avoid HTML injection when rendering JSON-driven content
function escapeHtml(str) {
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}
