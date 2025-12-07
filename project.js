// Projects CRUD with mock storage
let projects = [];
let currentView = [];
let editingId = null;
let employees = [];
let allocations = [];

document.addEventListener('DOMContentLoaded', () => {
    const storageKey = 'projectsData';
    const tableBody = document.getElementById('project-table-body');
    const totalCountSpan = document.getElementById('total-count');
    const searchProjectInput = document.getElementById('search-project');
    const searchVendorInput = document.getElementById('search-vendor');
    const searchAssigneeInput = document.getElementById('search-assignee');
    const importBtn = document.getElementById('import-project-btn');
    const importInput = document.getElementById('import-project-input');
    const exportBtn = document.getElementById('export-project-btn');

    const modal = document.getElementById('new-project-modal');
    const openModalBtn = document.querySelector('.primary-btn');
    const closeModalBtn = document.querySelector('#new-project-modal .close-modal-btn');
    const formTitle = modal ? modal.querySelector('.modal-header h3') : null;
    const newProjectForm = document.getElementById('new-project-form');
    const submitBtn = document.getElementById('project-submit-btn');

    const idInput = document.getElementById('proj-id');
    const nameInput = document.getElementById('proj-name');
    const detailInput = document.getElementById('proj-detail');
    const roleInput = document.getElementById('proj-role');
    const startInput = document.getElementById('proj-start');
    const endInput = document.getElementById('proj-end');
    const vendorInput = document.getElementById('proj-vendor');
    const assigneeInput = document.getElementById('proj-assignee');
    const zipInput = document.getElementById('proj-zip');
    const districtInput = document.getElementById('proj-district');
    const siteDetailInput = document.getElementById('proj-site-detail');
    const statusInput = document.getElementById('proj-status');
    const progressInput = document.getElementById('proj-progress');
    const progressGroup = document.getElementById('proj-progress-group');

    const postalCodes = {
        "10110": "Khlong Toei, Bangkok",
        "10330": "Pathum Wan, Bangkok",
        "10400": "Phaya Thai, Bangkok",
        "10500": "Bang Rak, Bangkok",
        "10900": "Chatuchak, Bangkok",
        "10800": "Bang Sue, Bangkok",
        "10700": "Bangkok Noi, Bangkok",
        "50200": "Mueang Chiang Mai, Chiang Mai",
        "83000": "Mueang Phuket, Phuket",
        "20150": "Bang Lamung, Chon Buri"
    };

    function saveProjectsToStorage(list) {
        try {
            localStorage.setItem(storageKey, JSON.stringify(list));
            if (window.sharedData) window.sharedData.saveProjectsData(list);
        } catch (err) {
            console.error('Failed to save projects to storage', err);
        }
    }

    async function loadEmployees() {
        try {
            if (window.sharedData) {
                const list = await window.sharedData.loadEmployeesData();
                return Array.isArray(list) ? list : [];
            }
        } catch (err) {
            console.warn('Failed to load employees', err);
        }
        return [];
    }

    function loadProjectsFromStorage() {
        if (window.sharedData) return window.sharedData.loadProjectsData();
        try {
            const stored = localStorage.getItem(storageKey);
            if (stored) return Promise.resolve(JSON.parse(stored));
        } catch (err) {
            console.error('Failed to parse projects from storage', err);
        }
        return Promise.resolve([]);
    }

    function loadAllocationsFromStorage() {
        if (window.sharedData) return window.sharedData.loadAllocationsData();
        return Promise.resolve([]);
    }

    function renderTable(data) {
        tableBody.innerHTML = '';
        currentView = data;
        if (!data || data.length === 0) {
            tableBody.innerHTML = '<tr><td colspan="9" style="text-align:center; padding: 20px;">No projects found</td></tr>';
            totalCountSpan.textContent = 0;
            return;
        }

        data.forEach(proj => {
            const displayAssignee = proj.assignee || proj.assigneeName || '';
            const row = document.createElement('tr');
            row.innerHTML = `
                <td class="checkbox-col"><input type="checkbox"></td>
                <td>${proj.id || ''}</td>
                <td>${proj.name || ''}</td>
                <td>${proj.vendor || ''}</td>
                <td>${formatDate(proj.startDate)}</td>
                <td>${formatDate(proj.endDate)}</td>
                <td>${formatStatusDisplay(proj)}</td>
                <td>${displayAssignee}</td>
                <td>
                    <div class="action-buttons">
                        <button class="action-btn view" title="View"><i class="fa-solid fa-eye"></i></button>
                        <button class="action-btn edit" title="Edit" data-permission="write"><i class="fa-regular fa-pen-to-square"></i></button>
                        <button class="action-btn delete" title="Delete" data-permission="write"><i class="fa-solid fa-trash"></i></button>
                    </div>
                </td>
            `;
            row.dataset.id = proj.id;
            tableBody.appendChild(row);
        });

        totalCountSpan.textContent = data.length;
    }

    function filterData() {
        const projectTerm = (searchProjectInput.value || '').toLowerCase();
        const vendorTerm = (searchVendorInput.value || '').toLowerCase();
        const assigneeTerm = (searchAssigneeInput.value || '').toLowerCase();

        const filtered = projects.filter(proj => {
            const matchProject = (proj.name || '').toLowerCase().includes(projectTerm);
            const matchVendor = (proj.vendor || '').toLowerCase().includes(vendorTerm);
            const matchAssignee = ((proj.assignee || proj.assigneeName || '').toLowerCase()).includes(assigneeTerm);
            return matchProject && matchVendor && matchAssignee;
        });

        renderTable(filtered);
    }

    function formatDate(dateStr) {
        if (!dateStr) return '';
        const d = new Date(dateStr);
        return Number.isNaN(d.getTime()) ? String(dateStr) : d.toLocaleDateString('en-GB');
    }

    function populateAssigneeOptions() {
        if (!assigneeInput) return;
        const opts = ['<option value="">Select employee</option>'].concat(
            employees.map(emp => `<option value="${emp.id}">${emp.name || emp.id}</option>`)
        );
        assigneeInput.innerHTML = opts.join('');
    }

    function normalizeStatus(existing) {
        const statusRaw = existing?.status ?? '';
        const progressRaw = existing?.progress ?? existing?.statusProgress ?? '';
        let statusVal = 'Planned';
        let progressVal = null;

        if (typeof statusRaw === 'string' && statusRaw.trim()) {
            statusVal = statusRaw.trim();
        } else if (typeof statusRaw === 'number') {
            if (statusRaw >= 100) {
                statusVal = 'Completed';
            } else if (statusRaw > 0) {
                statusVal = 'In Progress';
                progressVal = statusRaw;
            }
        }

        if (statusVal === 'In Progress' && progressRaw !== '' && progressRaw !== null && !Number.isNaN(Number(progressRaw))) {
            progressVal = Number(progressRaw);
        }

        return { statusVal, progressVal, status: statusVal, progress: progressVal };
    }

    function toggleProjectProgress(statusVal) {
        const show = statusVal === 'In Progress';
        if (progressGroup) progressGroup.style.display = show ? 'block' : 'none';
        if (!show && progressInput) progressInput.value = '';
    }

    function formatStatusDisplay(proj) {
        const statusVal = proj.status;
        const progressVal = proj.progress ?? proj.statusProgress;
        if (statusVal === 'In Progress') {
            if (progressVal !== undefined && progressVal !== null && progressVal !== '') {
                const num = Number(progressVal);
                return Number.isNaN(num) ? statusVal : `${statusVal} (${num}%)`;
            }
            return statusVal;
        }
        if (typeof statusVal === 'number') return `${statusVal}%`;
        return statusVal || '';
    }

    function openModal(mode = 'create', existing = null) {
        editingId = mode === 'edit' && existing ? existing.id : null;
        if (formTitle) formTitle.textContent = mode === 'edit' ? 'Edit Project' : 'Add New Project';
        if (submitBtn) submitBtn.textContent = mode === 'edit' ? 'Update' : 'Create';

        idInput.value = existing?.id || (window.sharedData ? window.sharedData.generateId('P', projects, 3) : `P${String(projects.length + 1).padStart(3, '0')}`);
        nameInput.value = existing?.name || '';
        detailInput.value = existing?.summary || existing?.detail || '';
        roleInput.value = existing?.role || '';
        startInput.value = existing?.startDate || '';
        endInput.value = existing?.endDate || '';
        vendorInput.value = existing?.vendor || '';
        assigneeInput.value = existing?.assigneeId || existing?.assignee || '';
        zipInput.value = existing?.zip || '';
        districtInput.value = existing?.district || '';
        siteDetailInput.value = existing?.site || '';

        const { statusVal, progressVal } = normalizeStatus(existing);
        statusInput.value = statusVal;
        if (progressInput) progressInput.value = progressVal ?? 0;
        toggleProjectProgress(statusVal);

        if (modal) modal.classList.add('active');
    }

    function closeModal() {
        if (modal) modal.classList.remove('active');
        editingId = null;
    }

    function buildFullAddress() {
        const zip = zipInput.value.trim();
        const district = districtInput.value.trim();
        const site = siteDetailInput.value.trim();
        const parts = [site, district, zip].filter(Boolean);
        return parts.join(', ');
    }

    function handleFormSubmit() {
        if (!newProjectForm) return;
        newProjectForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const selectedEmp = employees.find(emp => String(emp.id) === String(assigneeInput.value));
            const statusVal = statusInput.value;
            const progressVal = statusVal === 'In Progress' ? Number(progressInput.value) || 0 : null;
            const project = {
                id: (idInput.value || '').trim(),
                name: nameInput.value.trim(),
                summary: detailInput.value.trim(),
                role: roleInput.value.trim(),
                startDate: startInput.value,
                endDate: endInput.value,
                vendor: vendorInput.value.trim(),
                assigneeId: selectedEmp?.id || assigneeInput.value,
                assignee: selectedEmp?.name || (assigneeInput.options[assigneeInput.selectedIndex]?.text || '').trim(),
                assigneeName: selectedEmp?.name || (assigneeInput.options[assigneeInput.selectedIndex]?.text || '').trim(),
                zip: zipInput.value.trim(),
                district: districtInput.value.trim(),
                site: siteDetailInput.value.trim(),
                siteAddress: buildFullAddress(),
                status: statusVal,
                progress: progressVal,
                scope: [],
                milestones: [],
                risks: [],
                nextSteps: []
            };

            if (editingId) {
                const idx = projects.findIndex(p => p.id === editingId);
                if (idx !== -1) projects[idx] = { ...projects[idx], ...project };
            } else {
                projects.unshift(project);
            }

            saveProjectsToStorage(projects);
            upsertAllocationFromProject(project, selectedEmp, progressVal, statusVal);
            renderTable(projects);
            filterData();
            newProjectForm.reset();
            closeModal();
        });
    }

    function normalizeImportedRow(row) {
        if (!row || typeof row !== 'object') return null;
        const pick = (...keys) => {
            for (const key of keys) {
                if (row[key] !== undefined && row[key] !== null && String(row[key]).trim() !== '') {
                    return row[key];
                }
            }
            return '';
        };
        const id = String(pick('id', 'ID', 'projectId', 'Project ID')).trim();
        const name = String(pick('name', 'Name', 'projectName', 'Project Name')).trim();
        if (!id && !name) return null;
        const startRaw = pick('startDate', 'Start Date');
        const endRaw = pick('endDate', 'End Date');
        const statusRaw = pick('status', 'Status');
        const progressRaw = pick('progress', 'Progress', 'Progress (%)', 'Progress%');

        return {
            id: id || (window.sharedData ? window.sharedData.generateId('P', projects, 3) : `P${String(projects.length + 1).padStart(3, '0')}`),
            name: name || '-',
            vendor: pick('vendor', 'Vendor') || '-',
            startDate: startRaw || '',
            endDate: endRaw || '',
            ...normalizeStatus({ status: statusRaw, progress: progressRaw }),
            assignee: pick('assignee', 'Assignee') || 'Unassigned',
            summary: pick('summary', 'Summary'),
            site: pick('site', 'Site'),
            district: pick('district', 'District'),
            zip: pick('zip', 'Zip'),
            scope: toArray(pick('scope', 'Scope')),
            milestones: toArray(pick('milestones', 'Milestones')),
            risks: toArray(pick('risks', 'Risks')),
            nextSteps: toArray(pick('nextSteps', 'Next Steps', 'NextSteps'))
        };
    }

    function toArray(val) {
        if (!val) return [];
        if (Array.isArray(val)) return val.filter(Boolean).map(String);
        return String(val)
            .split(/[\n,;]/)
            .map(s => s.trim())
            .filter(Boolean);
    }

    function mergeImportedProjects(list) {
        if (!Array.isArray(list) || list.length === 0) return;
        const map = new Map(projects.map(p => [String(p.id || '').toLowerCase(), p]));
        list.forEach(item => {
            const key = String(item.id || '').toLowerCase();
            if (!key) return;
            if (map.has(key)) {
                map.set(key, { ...map.get(key), ...item });
            } else {
                map.set(key, item);
            }
        });
        projects = Array.from(map.values());
        saveProjectsToStorage(projects);
        renderTable(projects);
        filterData();
    }

    function handleImportFile(file) {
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
                const parsed = json.map(normalizeImportedRow).filter(Boolean);
                mergeImportedProjects(parsed);
                alert(`นำเข้าข้อมูลโปรเจค ${parsed.length} รายการ`);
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

    function attachImportHandlers() {
        if (importBtn && importInput) {
            importBtn.addEventListener('click', () => importInput.click());
            importInput.addEventListener('change', (e) => {
                const file = e.target.files && e.target.files[0];
                handleImportFile(file);
            });
        }
    }

    function buildExportRows(list) {
        return (list || []).map(p => ({
            'Project ID': p.id || '',
            'Project Name': p.name || '',
            'Vendor': p.vendor || '',
            'Start Date': formatDate(p.startDate),
            'End Date': formatDate(p.endDate),
            'Status': p.status || '',
            'Progress (%)': Number(p.progress) || '',
            'Assignee': p.assignee || p.assigneeName || '',
            'Summary': p.summary || '',
            'Role': p.role || '',
            'Site': p.siteAddress || p.site || '',
            'Zip': p.zip || '',
            'District': p.district || ''
        }));
    }

    function exportCurrentView() {
        if (typeof XLSX === 'undefined') {
            alert('ไม่พบไลบรารี XLSX กรุณาเชื่อมต่ออินเทอร์เน็ตหรือตรวจสอบการโหลดสคริปต์');
            return;
        }
        const rows = buildExportRows(currentView && currentView.length ? currentView : projects);
        if (!rows.length) {
            alert('ไม่มีข้อมูลให้ส่งออก');
            return;
        }
        const sheet = XLSX.utils.json_to_sheet(rows);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, sheet, 'Projects');
        XLSX.writeFile(wb, 'projects.xlsx');
    }

    function attachExportHandlers() {
        if (exportBtn) {
            exportBtn.addEventListener('click', exportCurrentView);
        }
    }

    function upsertAllocationFromProject(project, selectedEmp, progressVal, statusVal) {
        if (!window.sharedData) return;
        const employeeId = selectedEmp?.id || project.assigneeId || project.assignee;
        const employeeName = selectedEmp?.name || project.assignee || project.assigneeName || '';
        if (!employeeId) return;

        const allocation = {
            id: window.sharedData.generateId('AL', allocations, 3),
            projectId: project.id,
            projectName: project.name || project.id,
            projectSummary: project.summary || project.detail || '',
            projectScope: project.scope || [],
            projectMilestones: project.milestones || [],
            projectRisks: project.risks || [],
            employeeId,
            employeeName,
            role: project.role || '',
            site: project.site || '',
            start: project.startDate || '',
            end: project.endDate || '',
            progress: statusVal === 'Completed' ? 100 : (progressVal ?? 0),
            status: statusVal || 'Planned'
        };

        const idx = allocations.findIndex(a => a.projectId === project.id);
        if (idx !== -1) allocations[idx] = { ...allocations[idx], ...allocation };
        else allocations.unshift(allocation);
        window.sharedData.saveAllocationsData(allocations);
    }

    // Search inputs
    searchProjectInput.addEventListener('input', filterData);
    searchVendorInput.addEventListener('input', filterData);
    searchAssigneeInput.addEventListener('input', filterData);

    // table actions
    tableBody.addEventListener('click', (e) => {
        const viewBtn = e.target.closest('.action-btn.view');
        const editBtn = e.target.closest('.action-btn.edit');
        const deleteBtn = e.target.closest('.action-btn.delete');
        const row = e.target.closest('tr');
        const projectId = row?.dataset?.id;
        if (!projectId) return;

        if (viewBtn) {
            window.location.href = `project-detail.html?id=${encodeURIComponent(projectId)}`;
            return;
        }
        if (editBtn) {
            const project = projects.find(p => p.id === projectId);
            if (project) openModal('edit', project);
            return;
        }
        if (deleteBtn) {
            if (confirm('ลบโปรเจคนี้ใช่หรือไม่?')) {
                projects = projects.filter(p => p.id !== projectId);
                saveProjectsToStorage(projects);
                renderTable(projects);
                filterData();
            }
        }
    });

    function wirePostalLookup() {
        if (zipInput) {
            zipInput.addEventListener('input', (e) => {
                const zip = e.target.value;
                if (zip.length === 5 && postalCodes[zip]) {
                    districtInput.value = postalCodes[zip];
                }
            });
        }
    }

    async function loadAndRenderProjects() {
        employees = await loadEmployees();
        allocations = await loadAllocationsFromStorage();
        populateAssigneeOptions();
        const data = await loadProjectsFromStorage();
        projects = Array.isArray(data) ? data : [];
        renderTable(projects);
    }

    function attachModalHandlers() {
        if (openModalBtn) openModalBtn.addEventListener('click', () => openModal('create'));
        if (closeModalBtn) closeModalBtn.addEventListener('click', closeModal);
        window.addEventListener('click', (e) => {
            if (e.target === modal) closeModal();
        });
        if (statusInput) {
            statusInput.addEventListener('change', (e) => toggleProjectProgress(e.target.value));
        }
    }

    // Init
    loadAndRenderProjects();
    handleFormSubmit();
    attachModalHandlers();
    attachImportHandlers();
    attachExportHandlers();
    wirePostalLookup();
});
