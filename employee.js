// Employees CRUD with mock storage
let employees = [];
let currentView = [];
let skillTags = [];
let editingId = null;

document.addEventListener('DOMContentLoaded', () => {
    const storageKey = 'employeesData';
    const tableBody = document.getElementById('employee-table-body');
    const totalCountSpan = document.getElementById('total-count');
    const searchNameInput = document.getElementById('search-name');
    const searchIdInput = document.getElementById('search-id');
    const searchRoleSelect = document.getElementById('search-role');
    const importBtn = document.getElementById('import-employee-btn');
    const importInput = document.getElementById('import-employee-input');
    const exportBtn = document.getElementById('export-employee-btn');

    // Modal + form elements
    const modal = document.getElementById('new-employee-modal');
    const openModalBtn = document.getElementById('open-employee-modal');
    const closeModalBtn = modal ? modal.querySelector('.close-modal-btn') : null;
    const formTitle = modal ? modal.querySelector('.modal-header h3') : null;
    const newEmployeeForm = document.getElementById('new-employee-form');
    const skillInput = document.getElementById('emp-skill-input');
    const skillListEl = document.getElementById('emp-skill-list');
    const submitBtn = document.getElementById('employee-submit-btn');

    const idInput = document.getElementById('emp-id');
    const nameInput = document.getElementById('emp-name');
    const nicknameInput = document.getElementById('emp-nickname');
    const emailInput = document.getElementById('emp-email');
    const phoneInput = document.getElementById('emp-phone');
    const birthInput = document.getElementById('emp-birthdate');
    const joinInput = document.getElementById('emp-joindate');
    const roleInput = document.getElementById('emp-position');
    const deptInput = document.getElementById('emp-department');
    const supervisorInput = document.getElementById('emp-supervisor');
    const employmentInput = document.getElementById('emp-employment');
    const statusInput = document.getElementById('emp-status');
    const addressInput = document.getElementById('emp-address');

    function saveEmployeesToStorage(list) {
        try {
            localStorage.setItem(storageKey, JSON.stringify(list));
            if (window.sharedData) window.sharedData.saveEmployeesData(list);
        } catch (err) {
            console.error('Failed to save employees to storage', err);
        }
    }

    function loadEmployeesFromStorage() {
        if (window.sharedData) return window.sharedData.loadEmployeesData();
        try {
            const stored = localStorage.getItem(storageKey);
            if (stored) return Promise.resolve(JSON.parse(stored));
        } catch (err) {
            console.error('Failed to parse employees from storage', err);
        }
        return Promise.resolve([]);
    }

    function renderTable(data) {
        tableBody.innerHTML = ''; // Clear existing rows
        currentView = data;
        if (!data || data.length === 0) {
            tableBody.innerHTML = '<tr><td colspan="8" style="text-align:center; padding: 20px;">No employees found</td></tr>';
            totalCountSpan.textContent = 0;
            return;
        }

        data.forEach(emp => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td class="checkbox-col"><input type="checkbox"></td>
                <td><div class="user-avatar-small"></div></td>
                <td>${emp.name || ''}</td>
                <td>${emp.id || ''}</td>
                <td><a href="mailto:${emp.email || ''}" class="email-link">${emp.email || ''}</a></td>
                <td>${emp.role || ''}</td>
                <td><span class="status-badge ${emp.status ? emp.status.toLowerCase().replace(' ', '-') : ''}">${emp.status || ''}</span></td>
                <td>
                    <div class="action-buttons">
                        <button class="action-btn view" title="View"><i class="fa-solid fa-eye"></i></button>
                        <button class="action-btn edit" title="Edit" data-permission="write"><i class="fa-regular fa-pen-to-square"></i></button>
                        <button class="action-btn delete" title="Delete" data-permission="write"><i class="fa-solid fa-trash"></i></button>
                    </div>
                </td>
            `;
            row.dataset.id = emp.id || '';
            tableBody.appendChild(row);
        });

        totalCountSpan.textContent = data.length;
    }

    function filterData() {
        const nameTerm = (searchNameInput.value || '').toLowerCase();
        const idTerm = (searchIdInput.value || '').toLowerCase();
        const roleTerm = searchRoleSelect.value;

        const filtered = employees.filter(emp => {
            const matchName = (emp.name || '').toLowerCase().includes(nameTerm);
            const matchId = (emp.id || '').toLowerCase().includes(idTerm);
            const matchRole = roleTerm === "" || emp.role === roleTerm;
            return matchName && matchId && matchRole;
        });

        renderTable(filtered);
    }

    function formatDate(dateStr) {
        if (!dateStr) return '';
        const d = new Date(dateStr);
        if (Number.isNaN(d.getTime())) return dateStr;
        return d.toLocaleDateString('en-GB');
    }

    function generateId() {
        if (window.sharedData) return window.sharedData.generateId('AA', employees);
        const maxNum = employees.reduce((max, emp) => {
            const num = parseInt(String(emp.id || '').replace(/\D/g, ''), 10);
            return Number.isNaN(num) ? max : Math.max(max, num);
        }, 0);
        const next = maxNum + 1;
        return `AA${String(next).padStart(4, '0')}`;
    }

    function renderSkillChips() {
        if (!skillListEl) return;
        skillListEl.innerHTML = '';
        skillTags.forEach((tag, idx) => {
            const chip = document.createElement('span');
            chip.className = 'chip';
            chip.innerHTML = `${tag} <button type="button" data-idx="${idx}">&times;</button>`;
            skillListEl.appendChild(chip);
        });
    }

    function addSkillTag(value) {
        const trimmed = value.trim();
        if (!trimmed) return;
        if (skillTags.includes(trimmed)) return;
        skillTags.push(trimmed);
        renderSkillChips();
    }

    function removeSkillTag(index) {
        skillTags.splice(index, 1);
        renderSkillChips();
    }

    function attachSkillInputHandlers() {
        if (!skillInput || !skillListEl) return;
        skillInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ',') {
                e.preventDefault();
                addSkillTag(skillInput.value);
                skillInput.value = '';
            }
        });
        skillListEl.addEventListener('click', (e) => {
            const btn = e.target.closest('button[data-idx]');
            if (btn) {
                const idx = Number(btn.dataset.idx);
                if (!Number.isNaN(idx)) removeSkillTag(idx);
            }
        });
    }

    function openModal(mode = 'create', existing = null) {
        if (!modal) return;
        editingId = mode === 'edit' && existing ? existing.id : null;
        if (formTitle) formTitle.textContent = mode === 'edit' ? 'Edit Employee' : 'Add New Employee';
        if (submitBtn) submitBtn.textContent = mode === 'edit' ? 'Update' : 'สร้าง';

        const nextId = generateId();
        idInput.value = existing?.id || nextId;
        nameInput.value = existing?.name || '';
        nicknameInput.value = existing?.nickname || '';
        emailInput.value = existing?.email || '';
        phoneInput.value = existing?.phone || '';
        birthInput.value = existing?.birthDate || '';
        joinInput.value = existing?.joinDate || '';
        roleInput.value = existing?.role || '';
        deptInput.value = existing?.department || '';
        supervisorInput.value = existing?.supervisor || '';
        employmentInput.value = existing?.employmentType || 'Permanent';
        statusInput.value = existing?.status || 'Available';
        addressInput.value = existing?.address || '';
        skillTags = Array.isArray(existing?.skills) ? [...existing.skills] : [];
        renderSkillChips();

        modal.classList.add('active');
    }

    function closeModal() {
        if (modal) modal.classList.remove('active');
        editingId = null;
    }

    function handleFormSubmit() {
        if (!newEmployeeForm) return;
        newEmployeeForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const newEmployee = {
                id: (idInput.value || generateId()).trim(),
                name: nameInput.value.trim(),
                nickname: nicknameInput.value.trim(),
                birthDate: birthInput.value,
                joinDate: joinInput.value,
                startDate: formatDate(joinInput.value),
                role: roleInput.value.trim(),
                status: statusInput.value || 'Available',
                employmentType: employmentInput.value || 'Permanent',
                department: deptInput.value.trim(),
                supervisor: supervisorInput.value.trim(),
                email: emailInput.value.trim(),
                phone: phoneInput.value.trim(),
                address: addressInput.value.trim(),
                skills: [...skillTags],
                experience: '',
                image: ''
            };

            if (editingId) {
                const idx = employees.findIndex(e => e.id === editingId);
                if (idx !== -1) {
                    employees[idx] = { ...employees[idx], ...newEmployee };
                }
            } else {
                employees.unshift(newEmployee);
            }

            saveEmployeesToStorage(employees);
            renderTable(employees);
            filterData();
            newEmployeeForm.reset();
            skillTags = [];
            renderSkillChips();
            closeModal();
        });
    }

    async function loadAndRenderEmployees() {
        const data = await loadEmployeesFromStorage();
        employees = Array.isArray(data) ? data : [];
        renderTable(employees);
    }

    function attachModalHandlers() {
        if (openModalBtn) openModalBtn.addEventListener('click', () => openModal('create'));
        if (closeModalBtn) closeModalBtn.addEventListener('click', closeModal);
        window.addEventListener('click', (e) => {
            if (e.target === modal) closeModal();
        });
    }

    function parseSkills(val) {
        if (!val) return [];
        if (Array.isArray(val)) return val.filter(Boolean).map(String);
        return String(val)
            .split(/[,\n;]/) // allow comma, newline, semicolon
            .map(s => s.trim())
            .filter(Boolean);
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

        const id = String(pick('id', 'ID', 'employeeId', 'Employee ID')).trim();
        const name = String(pick('name', 'Name', 'employeeName')).trim();
        if (!id && !name) return null; // skip empty rows

        const joinRaw = pick('joinDate', 'startDate', 'Join Date', 'Start Date');
        const birthRaw = pick('birthDate', 'Birth Date');

        const employee = {
            id: id || generateId(),
            name: name || '-',
            nickname: pick('nickname', 'Nick', 'Nickname'),
            birthDate: birthRaw || '',
            joinDate: joinRaw || '',
            startDate: formatDate(joinRaw) || '',
            role: pick('role', 'Role', 'position', 'Position') || '-',
            status: pick('status', 'Status') || 'Available',
            employmentType: pick('employmentType', 'Employment Type') || 'Permanent',
            department: pick('department', 'Department'),
            supervisor: pick('supervisor', 'Supervisor', 'Manager'),
            email: pick('email', 'Email'),
            phone: pick('phone', 'Phone'),
            address: pick('address', 'Address'),
            skills: parseSkills(pick('skills', 'Skills')),
            experience: pick('experience', 'Experience'),
            image: pick('image', 'Image')
        };

        return employee;
    }

    function mergeImportedEmployees(importedList) {
        if (!Array.isArray(importedList) || importedList.length === 0) return;
        const map = new Map(employees.map(e => [String(e.id || '').toLowerCase(), e]));
        importedList.forEach(item => {
            const key = String(item.id || '').toLowerCase();
            if (!key) return;
            if (map.has(key)) {
                map.set(key, { ...map.get(key), ...item }); // update existing
            } else {
                map.set(key, item);
            }
        });
        employees = Array.from(map.values());
        saveEmployeesToStorage(employees);
        renderTable(employees);
        filterData();
    }

    function buildExportRows(list) {
        return (list || []).map(emp => ({
            'Employee ID': emp.id || '',
            'Name': emp.name || '',
            'Email': emp.email || '',
            'Role': emp.role || '',
            'Status': emp.status || '',
            'Department': emp.department || '',
            'Supervisor': emp.supervisor || '',
            'Start Date': emp.startDate || emp.joinDate || '',
            'Employment Type': emp.employmentType || '',
            'Phone': emp.phone || '',
            'Skills': Array.isArray(emp.skills) ? emp.skills.join(', ') : (emp.skills || '')
        }));
    }

    function exportCurrentView() {
        if (typeof XLSX === 'undefined') {
            alert('ไม่พบไลบรารี XLSX กรุณาเชื่อมต่ออินเทอร์เน็ตหรือตรวจสอบการโหลดสคริปต์');
            return;
        }
        const rows = buildExportRows(currentView && currentView.length ? currentView : employees);
        if (!rows.length) {
            alert('ไม่มีข้อมูลให้ส่งออก');
            return;
        }
        const sheet = XLSX.utils.json_to_sheet(rows);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, sheet, 'Employees');
        XLSX.writeFile(wb, 'employees.xlsx');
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
                const parsed = json
                    .map(normalizeRow)
                    .filter(Boolean);
                mergeImportedEmployees(parsed);
                alert(`นำเข้าข้อมูลพนักงาน ${parsed.length} รายการ`);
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

    function attachExportHandlers() {
        if (exportBtn) {
            exportBtn.addEventListener('click', exportCurrentView);
        }
    }

    // Table action handlers
    tableBody.addEventListener('click', (e) => {
        const viewBtn = e.target.closest('.action-btn.view');
        const editBtn = e.target.closest('.action-btn.edit');
        const deleteBtn = e.target.closest('.action-btn.delete');
        const row = e.target.closest('tr');
        const id = row ? row.dataset.id : '';
        if (!row || !id) return;

        if (viewBtn) {
            window.location.href = `employee-detail.html?id=${encodeURIComponent(id)}`;
            return;
        }

        if (editBtn) {
            const emp = employees.find(e => e.id === id);
            if (emp) openModal('edit', emp);
            return;
        }

        if (deleteBtn) {
            if (confirm('ลบข้อมูลพนักงานคนนี้ใช่หรือไม่?')) {
                employees = employees.filter(e => e.id !== id);
                saveEmployeesToStorage(employees);
                renderTable(employees);
                filterData();
            }
        }
    });

    // Init
    loadAndRenderEmployees().then(() => {
        searchNameInput.addEventListener('input', filterData);
        searchIdInput.addEventListener('input', filterData);
        searchRoleSelect.addEventListener('change', filterData);
    });

    attachSkillInputHandlers();
    attachModalHandlers();
    attachImportHandlers();
    attachExportHandlers();
    handleFormSubmit();
});
