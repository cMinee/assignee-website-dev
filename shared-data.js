// Simple shared data helpers for mock CRUD across pages
const STORAGE_KEYS = {
  employees: 'employeesData',
  projects: 'projectsData',
  allocations: 'allocationsData',
  users: 'adminAccountsData'
};

// Seed data used when localStorage is empty (removes dependency on JSON files)
const DEFAULT_EMPLOYEES = [
  {
    id: 'AA0001',
    name: 'John Doe',
    email: 'johndoe@gmail.com',
    role: 'Java Developer',
    status: 'Busy',
    employmentType: 'Permanent',
    startDate: '2020-01-01',
    department: 'Backend',
    supervisor: 'Alice Manager',
    phone: '+66 2 123 4567',
    address: '123 Sukhumvit Road, Bangkok',
    skills: ['Java', 'Spring', 'SQL'],
    experience: '5 years in backend development and microservices.',
    image: ''
  },
  {
    id: 'AA0002',
    name: 'Jane Smith',
    email: 'jane.smith@example.com',
    role: 'Frontend Developer',
    status: 'Available',
    employmentType: 'Permanent',
    startDate: '2021-02-01',
    department: 'Frontend',
    supervisor: 'Bob Lead',
    phone: '+66 2 456 7890',
    address: '456 Ratchada Road, Bangkok',
    skills: ['JavaScript', 'React', 'CSS'],
    experience: '4 years building modern web applications with React.',
    image: ''
  },
  {
    id: 'AA0003',
    name: 'Michael Brown',
    email: 'michael.brown@example.com',
    role: 'QA Engineer',
    status: 'Busy',
    employmentType: 'Contract',
    startDate: '2022-03-15',
    department: 'Quality Assurance',
    supervisor: 'Alice Manager',
    phone: '+66 2 555 1111',
    address: '789 Ladprao Road, Bangkok',
    skills: ['Selenium', 'Cypress', 'API Testing'],
    experience: 'Experienced in automation and regression suites.',
    image: ''
  }
];

const DEFAULT_PROJECTS = [
  {
    id: 'P001',
    name: 'SCB QA Project',
    vendor: 'SCB',
    startDate: '2025-01-01',
    endDate: '2025-12-30',
    status: 75,
    assignee: 'John Doe',
    summary: 'QA automation and regression coverage for the SCB retail platform, focusing on payment flows and release hardening.',
    scope: [
      'Expand automation to 80% of checkout and payment journeys',
      'Stabilize nightly regression suite with dashboard reporting',
      'Coordinate UAT support with business owners each sprint'
    ],
    milestones: [
      'Automation smoke suite ready for SIT - Mar 2025',
      'Performance baseline captured - Apr 2025',
      'UAT sign-off checkpoint - Jun 2025'
    ],
    risks: [
      'Test data refresh cadence not aligned with sprint boundaries',
      'Shared environments are frequently reset during release cutovers'
    ],
    nextSteps: [
      'Confirm UAT calendar with business and ops',
      'Lock test data refresh schedule with infra team'
    ]
  },
  {
    id: 'P002',
    name: 'BigC Frontend',
    vendor: 'BigC',
    startDate: '2025-02-15',
    endDate: '2025-12-30',
    status: 40,
    assignee: 'Jane Smith',
    summary: 'Frontend revamp for BigC ecommerce, introducing new design system components and improving lighthouse scores.',
    scope: [
      'Componentize homepage hero, promo tiles, and cart drawer',
      'Implement performance budget and lazy-loading for media',
      'Roll out design tokens for typography and spacing'
    ],
    milestones: [
      'Design token rollout completed - Mar 2025',
      'Cart drawer A/B experiment live - May 2025',
      'Lighthouse performance target met - Jul 2025'
    ],
    risks: [
      'Legacy stylesheets still coupled to server-rendered templates',
      'Image CDN rules need revisiting for WebP and AVIF'
    ],
    nextSteps: [
      'Prioritize legacy stylesheet cleanup with platform team',
      'Define experiment metrics with product analytics'
    ]
  },
  {
    id: 'P003',
    name: 'Mobile App Revamp',
    vendor: 'True',
    startDate: '2025-03-01',
    endDate: '2025-09-30',
    status: 10,
    assignee: 'Michael Brown',
    summary: 'Mobile app revamp focusing on onboarding and push delivery reliability for the new experience.',
    scope: [
      'Modernize onboarding screens with analytics instrumentation',
      'Improve push notification delivery metrics and observability',
      'Refine session persistence across offline/online transitions'
    ],
    milestones: [
      'Onboarding redesign shipped - May 2025',
      'Push delivery SLO agreed with infra - Jun 2025',
      'Offline caching improvements in beta - Aug 2025'
    ],
    risks: [
      'Push provider changes require app store review timing',
      'Legacy Android devices lack needed background permissions'
    ],
    nextSteps: [
      'Coordinate release windows with app stores',
      'Pilot push improvements on a beta cohort'
    ]
  }
];

function safeParse(json) {
  try {
    return JSON.parse(json);
  } catch (err) {
    console.warn('Failed to parse JSON from storage', err);
    return null;
  }
}

function loadFromStorage(key) {
  const raw = localStorage.getItem(key);
  return raw ? safeParse(raw) : null;
}

function saveToStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.warn('Failed to save', key, err);
  }
}

async function loadEmployeesData() {
  const stored = loadFromStorage(STORAGE_KEYS.employees);
  if (stored && Array.isArray(stored)) return stored;
  saveEmployeesData(DEFAULT_EMPLOYEES);
  return DEFAULT_EMPLOYEES;
}

function saveEmployeesData(list) {
  saveToStorage(STORAGE_KEYS.employees, list || []);
}

async function loadProjectsData() {
  const stored = loadFromStorage(STORAGE_KEYS.projects);
  if (stored && Array.isArray(stored)) return stored;
  saveProjectsData(DEFAULT_PROJECTS);
  return DEFAULT_PROJECTS;
}

function saveProjectsData(list) {
  saveToStorage(STORAGE_KEYS.projects, list || []);
}

async function loadAllocationsData() {
  const stored = loadFromStorage(STORAGE_KEYS.allocations);
  if (stored && Array.isArray(stored)) return stored;

  const employees = await loadEmployeesData();
  const projects = await loadProjectsData();
  const defaultAlloc = [{
    id: 'AL001',
    projectId: projects[0]?.id || 'P001',
    projectName: projects[0]?.name || 'Sample Project',
    projectSummary: projects[0]?.summary || '',
    projectScope: projects[0]?.scope || [],
    projectMilestones: projects[0]?.milestones || [],
    projectRisks: projects[0]?.risks || [],
    employeeId: employees[0]?.id || 'AA0001',
    employeeName: employees[0]?.name || 'Sample Employee',
    reporterId: employees[1]?.id || employees[0]?.id || '',
    reporterName: employees[1]?.name || employees[0]?.name || '',
    role: 'Project Engineer',
    start: projects[0]?.startDate || '2025-01-01',
    end: projects[0]?.endDate || '2025-06-30',
    site: 'Bangkok HQ',
    progress: projects[0]?.status || 40,
    status: 'In Progress'
  }];
  saveAllocationsData(defaultAlloc);
  return defaultAlloc;
}

function saveAllocationsData(list) {
  saveToStorage(STORAGE_KEYS.allocations, list || []);
}

async function loadUsersData() {
  const stored = loadFromStorage(STORAGE_KEYS.users);
  if (stored && Array.isArray(stored)) return stored;

  const defaults = [
    { id: 'U001', email: 'admin@example.com', password: '123456', name: 'Super Admin', role: 'Super Admin', permission: 'super' },
    { id: 'U002', email: 'manager@example.com', password: 'letmein', name: 'Project Manager', role: 'Project Manager', permission: 'export' }
  ];
  saveUsersData(defaults);
  return defaults;
}

function saveUsersData(list) {
  saveToStorage(STORAGE_KEYS.users, list || []);
}

function generateId(prefix, list, length = 4) {
  const maxNum = (list || []).reduce((max, item) => {
    const num = parseInt(String(item.id || '').replace(/\D/g, ''), 10);
    return Number.isNaN(num) ? max : Math.max(max, num);
  }, 0);
  const next = maxNum + 1;
  return `${prefix}${String(next).padStart(length, '0')}`;
}

function formatDateDisplay(value) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString('en-GB');
}

// global access
window.sharedData = {
  loadEmployeesData,
  saveEmployeesData,
  loadProjectsData,
  saveProjectsData,
  loadAllocationsData,
  saveAllocationsData,
  loadUsersData,
  saveUsersData,
  generateId,
  formatDateDisplay
};
