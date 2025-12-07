let allocations = [];
let currentView = [];
let editingId = null;

document.addEventListener('DOMContentLoaded', () => {
    const tableBody = document.getElementById('allocation-table-body');
    const totalCountSpan = document.getElementById('allocation-total-count');
    const searchProjectInput = document.getElementById('search-allocation-project');
    const searchEmployeeInput = document.getElementById('search-allocation-employee');
    const searchSiteInput = document.getElementById('search-allocation-site');

    const modal = document.getElementById('allocation-modal');
    const openModalBtn = document.getElementById('open-allocation-modal');
    const closeModalBtn = modal ? modal.querySelector('.close-modal-btn') : null;
    const formTitle = modal ? modal.querySelector('.modal-header h3') : null;
    const allocationForm = document.getElementById('allocation-form');
    const submitBtn = document.getElementById('allocation-submit');

    const idInput = document.getElementById('alloc-id');
    const projectInput = document.getElementById('alloc-project');
    const employeeInput = document.getElementById('alloc-employee');
    const roleInput = document.getElementById('alloc-role');
    const siteInput = document.getElementById('alloc-site');
    const startInput = document.getElementById('alloc-start');
    const endInput = document.getElementById('alloc-end');
    const statusInput = document.getElementById('alloc-status');
    const progressInput = document.getElementById('alloc-progress');
    const progressGroup = document.getElementById('alloc-progress-group');

    const importBtn = document.getElementById('import-allocation-btn');
    const importInput = document.getElementById('import-allocation-input');
    const exportBtn = document.getElementById('export-allocation-btn');
    const availableList = document.getElementById('available-list');
    const unassignedList = document.getElementById('unassigned-list');
    const statusList = document.getElementById('allocation-status-list');

    let projects = [];
    let employees = [];

    function generateId() {
        if (window.sharedData) return window.sharedData.generateId('AL', allocations, 3);
        const next = allocations.length + 1;
        return `AL${String(next).padStart(3, '0')}`;
    }

    function saveAllocations(list) {
        if (window.sharedData) window.sharedData.saveAllocationsData(list);
    }

    async function loadAllocations() {
        if (window.sharedData) {
            const data = await window.sharedData.loadAllocationsData();
            return Array.isArray(data) ? data : [];
        }
        return [];
    }

    async function loadProjects() {
        if (window.sharedData) {
            const data = await window.sharedData.loadProjectsData();
            return Array.isArray(data) ? data : [];
        }
        return [];
    }

    async function loadEmployees() {
        if (window.sharedData) {
            const data = await window.sharedData.loadEmployeesData();
            return Array.isArray(data) ? data : [];
        }
        return [];
    }

    function populateSelect(selectEl, list, labelKey = 'name') {
        if (!selectEl) return;
        const opts = ['<option value="">Select</option>'].concat(
            list.map(item => `<option value="${item.id}">${item[labelKey] || item.id}</option>`)
        );
        selectEl.innerHTML = opts.join('');
    }

    const escapeHtml = (str) => String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');

    function renderTable(data) {
        tableBody.innerHTML = '';
        currentView = data;
        if (!data || data.length === 0) {
            tableBody.innerHTML = '<tr><td colspan="9" style="text-align:center; padding:20px;">No allocations found</td></tr>';
            totalCountSpan.textContent = 0;
            return;
        }

        data.forEach(item => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td class="checkbox-col"><input type="checkbox"></td>
                <td>${item.id || ''}</td>
                <td>${item.projectName || ''}</td>
                <td>${item.employeeName || ''}</td>
                <td>${item.role || ''}</td>
                <td>${item.site || ''}</td>
                <td>${item.start || ''}</td>
                <td>${item.end || ''}</td>
                <td>
                    <div class="action-buttons">
                        <button class="action-btn view" title="View"><i class="fa-solid fa-eye"></i></button>
                        <button class="action-btn edit" title="Edit" data-permission="write"><i class="fa-regular fa-pen-to-square"></i></button>
                        <button class="action-btn delete" title="Delete" data-permission="write"><i class="fa-solid fa-trash"></i></button>
                    </div>
                </td>
            `;
            row.dataset.id = item.id;
            tableBody.appendChild(row);
        });
        totalCountSpan.textContent = data.length;
    }

    function filterData() {
        const p = (searchProjectInput.value || '').toLowerCase();
        const e = (searchEmployeeInput.value || '').toLowerCase();
        const s = (searchSiteInput.value || '').toLowerCase();
        const filtered = allocations.filter(a => (
            (a.projectName || '').toLowerCase().includes(p) &&
            (a.employeeName || '').toLowerCase().includes(e) &&
            (a.site || '').toLowerCase().includes(s)
        ));
        renderTable(filtered);
        renderSummaryCards();
    }

    function renderSummaryCards() {
        renderAvailableEmployees();
        renderUnassignedProjects();
        renderStatusSnapshot();
    }

    function renderAvailableEmployees(collapsedCount = 3) {
        if (!availableList) return;
        const activeEmployeeIds = new Set(
            allocations
                .filter(a => (a.status || '').toLowerCase() !== 'completed')
                .map(a => String(a.employeeId))
        );
        const available = employees.filter(emp => !activeEmployeeIds.has(String(emp.id)));
        renderExpandableList(availableList, available.map(emp => emp.name || emp.id), collapsedCount, 'No available employees');
    }

    function renderUnassignedProjects(collapsedCount = 3) {
        if (!unassignedList) return;
        const allocatedProjectIds = new Set(allocations.map(a => String(a.projectId)));
        const unassigned = projects.filter(p => !allocatedProjectIds.has(String(p.id)));
        renderExpandableList(unassignedList, unassigned.map(p => p.name || p.id), collapsedCount, 'All projects assigned');
    }

    function renderStatusSnapshot() {
        if (!statusList) return;
        const counts = allocations.reduce((acc, a) => {
            const key = (a.status || 'Unknown').toLowerCase();
            acc[key] = (acc[key] || 0) + 1;
            return acc;
        }, {});
        const entries = Object.entries(counts);
        if (entries.length === 0) {
            statusList.innerHTML = `<li class="muted-label">No allocation data</li>`;
            return;
        }
        statusList.innerHTML = entries.map(([key, val]) => {
            const label = key.replace(/\b\w/g, c => c.toUpperCase());
            return `<li><span>${label}</span><span class="pill">${val}</span></li>`;
        }).join('');
    }

    function renderExpandableList(listEl, items, collapsedCount, emptyText) {
        const collapsed = listEl.dataset.collapsed !== 'false';
        const visibleItems = collapsed ? items.slice(0, collapsedCount) : items;
        if (!items.length) {
            listEl.innerHTML = `<li class="muted-label">${emptyText || 'No data'}</li>`;
            return;
        }
        listEl.innerHTML = visibleItems.map(item => `<li>${escapeHtml(String(item))}</li>`).join('');
        const toggleBtn = document.querySelector(`.collapse-btn[data-target="${listEl.id}"]`);
        if (toggleBtn) {
            if (items.length > collapsedCount) {
                toggleBtn.style.visibility = 'visible';
                const icon = toggleBtn.querySelector('i');
                if (icon) icon.className = collapsed ? 'fa-solid fa-chevron-down' : 'fa-solid fa-chevron-up';
            } else {
                toggleBtn.style.visibility = 'hidden';
            }
        }
    }

    function openModal(mode = 'create', existing = null) {
        editingId = mode === 'edit' && existing ? existing.id : null;
        if (formTitle) formTitle.textContent = mode === 'edit' ? 'Edit Allocation' : 'Create Allocation';
        if (submitBtn) submitBtn.textContent = mode === 'edit' ? 'Update' : 'Create';

        idInput.value = existing?.id || generateId();
        projectInput.value = existing?.projectId || '';
        employeeInput.value = existing?.employeeId || '';
        roleInput.value = existing?.role || '';
        siteInput.value = existing?.site || '';
        startInput.value = existing?.start || '';
        endInput.value = existing?.end || '';
        statusInput.value = existing?.status || 'Planned';
        if (progressInput) progressInput.value = existing?.progress ?? 0;
        toggleAllocProgress(statusInput.value);

        modal.classList.add('active');
    }

    function closeModal() {
        modal.classList.remove('active');
        editingId = null;
    }

    function handleSubmit() {
        allocationForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const selectedProject = projects.find(p => String(p.id) === String(projectInput.value));
            const selectedEmployee = employees.find(e => String(e.id) === String(employeeInput.value));

            const payload = {
                id: (idInput.value || generateId()).trim(),
                projectId: selectedProject?.id || projectInput.value,
                projectName: selectedProject?.name || projectInput.options[projectInput.selectedIndex]?.text || '',
                employeeId: selectedEmployee?.id || employeeInput.value,
                employeeName: selectedEmployee?.name || employeeInput.options[employeeInput.selectedIndex]?.text || '',
                role: roleInput.value.trim(),
                site: siteInput.value.trim(),
                start: startInput.value,
                end: endInput.value,
                status: statusInput.value,
                progress: statusInput.value === 'In Progress' ? Number(progressInput?.value) || 0 : null
            };

            if (editingId) {
                const idx = allocations.findIndex(a => a.id === editingId);
                if (idx !== -1) allocations[idx] = { ...allocations[idx], ...payload };
            } else {
                allocations.unshift(payload);
            }
            saveAllocations(allocations);
            renderTable(allocations);
            filterData();
            allocationForm.reset();
            closeModal();
        });
    }

    function normalizeRow(row) {
        if (!row || typeof row !== 'object') return null;
        const pick = (...keys) => {
            for (const key of keys) {
                if (row[key] !== undefined && row[key] !== null && String(row[key]).trim() !== '') {
                    return row[key];
                }
            }
            return '';
        };
        const id = String(pick('id', 'ID', 'allocationId', 'Allocation ID')).trim();
        const progressRaw = pick('progress', 'Progress', 'Progress (%)', 'Progress%');
        const statusVal = pick('status', 'Status') || 'Planned';
        const progressVal = statusVal === 'In Progress' ? Number(progressRaw) || 0 : null;
        return {
            id: id || generateId(),
            projectName: pick('projectName', 'Project Name', 'project'),
            employeeName: pick('employeeName', 'Employee Name', 'employee'),
            role: pick('role', 'Role'),
            site: pick('site', 'Site'),
            start: pick('start', 'Start'),
            end: pick('end', 'End'),
            status: statusVal,
            progress: progressVal
        };
    }

    function mergeImported(list) {
        if (!Array.isArray(list) || list.length === 0) return;
        const map = new Map(allocations.map(a => [String(a.id || '').toLowerCase(), a]));
        list.forEach(item => {
            const key = String(item.id || '').toLowerCase();
            if (!key) return;
            if (map.has(key)) map.set(key, { ...map.get(key), ...item });
            else map.set(key, item);
        });
        allocations = Array.from(map.values());
        saveAllocations(allocations);
        renderTable(allocations);
        filterData();
    }

    function handleImport(file) {
        if (!file) return;
        if (typeof XLSX === 'undefined') {
            alert('ไม่พบตัวอ่าน Excel (XLSX) กรุณาเชื่อมต่ออินเทอร์เน็ตหรือเพิ่มไลบรารี XLSX');
            return;
        }
        const isCsv = file.name.toLowerCase().endsWith('.csv');
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const content = e.target.result;
                const workbook = isCsv
                    ? XLSX.read(content, { type: 'string' })
                    : XLSX.read(new Uint8Array(content), { type: 'array' });
                const sheetName = workbook.SheetNames[0];
                const worksheet = workbook.Sheets[sheetName];
                const json = XLSX.utils.sheet_to_json(worksheet, { defval: '' });
                const parsed = json.map(normalizeRow).filter(Boolean);
                mergeImported(parsed);
                alert(`นำเข้าข้อมูล allocation ${parsed.length} รายการ`);
            } catch (err) {
                console.error('Import failed', err);
                alert('ไม่สามารถนำเข้าไฟล์ได้ กรุณาลองใหม่');
            } finally {
                importInput.value = '';
            }
        };
        if (isCsv) reader.readAsText(file);
        else reader.readAsArrayBuffer(file);
    }

    function exportCurrent() {
        if (typeof XLSX === 'undefined') {
            alert('ไม่พบไลบรารี XLSX กรุณาเชื่อมต่ออินเทอร์เน็ตหรือตรวจสอบการโหลดสคริปต์');
            return;
        }
        const rows = (currentView && currentView.length ? currentView : allocations).map(a => ({
            'Allocation ID': a.id || '',
            'Project': a.projectName || '',
            'Employee': a.employeeName || '',
            'Role': a.role || '',
            'Site': a.site || '',
            'Start Date': a.start || '',
            'End Date': a.end || '',
            'Status': a.status || '',
            'Progress (%)': Number(a.progress) || ''
        }));
        if (!rows.length) {
            alert('ไม่มีข้อมูลให้ส่งออก');
            return;
        }
        const sheet = XLSX.utils.json_to_sheet(rows);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, sheet, 'Allocations');
        XLSX.writeFile(wb, 'allocations.xlsx');
    }

    // table actions
    tableBody.addEventListener('click', (e) => {
        const viewBtn = e.target.closest('.action-btn.view');
        const editBtn = e.target.closest('.action-btn.edit');
        const deleteBtn = e.target.closest('.action-btn.delete');
        const row = e.target.closest('tr');
        const id = row?.dataset?.id;
        if (!id) return;

        if (viewBtn) {
            window.location.href = `allocation-detail.html?id=${encodeURIComponent(id)}`;
            return;
        }
        if (editBtn) {
            const alloc = allocations.find(a => a.id === id);
            if (alloc) openModal('edit', alloc);
            return;
        }
        if (deleteBtn) {
            if (confirm('ลบ allocation นี้ใช่หรือไม่?')) {
                allocations = allocations.filter(a => a.id !== id);
                saveAllocations(allocations);
                renderTable(allocations);
                filterData();
            }
        }
    });

    // search inputs
    searchProjectInput.addEventListener('input', filterData);
    searchEmployeeInput.addEventListener('input', filterData);
    searchSiteInput.addEventListener('input', filterData);

    // modal handlers
    if (openModalBtn) openModalBtn.addEventListener('click', () => openModal('create'));
    if (closeModalBtn) closeModalBtn.addEventListener('click', closeModal);
    window.addEventListener('click', (e) => {
        if (e.target === modal) closeModal();
    });
    if (statusInput) {
        statusInput.addEventListener('change', (e) => toggleAllocProgress(e.target.value));
    }

    // import/export handlers
    if (importBtn && importInput) {
        importBtn.addEventListener('click', () => importInput.click());
        importInput.addEventListener('change', (e) => {
            const file = e.target.files && e.target.files[0];
            handleImport(file);
        });
    }
    if (exportBtn) {
        exportBtn.addEventListener('click', exportCurrent);
    }

    document.querySelectorAll('.collapse-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const targetId = btn.dataset.target;
            const list = document.getElementById(targetId);
            if (!list) return;
            const collapsed = list.dataset.collapsed !== 'false';
            list.dataset.collapsed = collapsed ? 'false' : 'true';
            renderSummaryCards();
        });
    });

    Promise.all([loadAllocations(), loadProjects(), loadEmployees()]).then(([allocs, proj, emps]) => {
        allocations = allocs;
        projects = proj;
        employees = emps;
        populateSelect(projectInput, projects, 'name');
        populateSelect(employeeInput, employees, 'name');
        renderTable(allocations);
        renderSummaryCards();
    });

    handleSubmit();

    function toggleAllocProgress(statusVal) {
        const show = statusVal === 'In Progress';
        if (progressGroup) progressGroup.style.display = show ? 'block' : 'none';
        if (!show && progressInput) progressInput.value = '';
    }
});
