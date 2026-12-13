export const PERMISSIONS = [
  {
    key: 'view_dashboard',
    label: 'Overview Dashboard',
    description: 'Access the main store overview canvas'
  },
  {
    key: 'view_financials',
    label: 'Financial Metrics & Analytics',
    description: 'View revenue KPIs, income vs. expense curves, and price/revenue columns'
  },
  {
    key: 'view_transactions',
    label: 'Transactions Ledger',
    description: 'View payment settlements, COD vs. online payouts, and financial ledger'
  },
  {
    key: 'view_orders',
    label: 'View Order List',
    description: 'Access the orders table, customer shipping addresses, and order receipts'
  },
  {
    key: 'manage_orders',
    label: 'Manage Orders',
    description: 'Update order fulfillment and payment statuses'
  },
  {
    key: 'view_customers',
    label: 'View Customers',
    description: 'Access customer profiles and purchase history'
  },
  {
    key: 'view_products',
    label: 'View Products',
    description: 'View product inventory, stock levels, and top sales'
  },
  {
    key: 'manage_products',
    label: 'Manage Products',
    description: 'Add new products and adjust inventory'
  },
  {
    key: 'view_growth',
    label: 'Growth Tools',
    description: 'Access Goals & Target, Sales Performance, and Marketing'
  },
  {
    key: 'customize_dashboard',
    label: 'Drag & Drop Customize',
    description: 'Reorder dashboard widgets and upload custom brand logo'
  },
  {
    key: 'export_data',
    label: 'Export Reports',
    description: 'Download CSV exports of permitted data'
  },
  {
    key: 'manage_users',
    label: 'User & Role Admin',
    description: 'Create, edit, suspend, and delete users and assign permissions'
  }
];

export const ROLE_PRESETS = {
  admin: {
    id: 'admin',
    label: 'Admin',
    badgeClass: 'status-pill--success',
    description: 'Full unrestricted access to all store data, financials, orders, widgets, and user creation.',
    permissions: PERMISSIONS.map((p) => p.key)
  },
  finance: {
    id: 'finance',
    label: 'Finance User',
    badgeClass: 'status-pill--info',
    description: 'Full access to revenue KPIs, income/expense analytics, transactions ledger, and financial exports.',
    permissions: ['view_dashboard', 'view_financials', 'view_transactions', 'export_data']
  },
  order_manager: {
    id: 'order_manager',
    label: 'Order Manager',
    badgeClass: 'status-pill--warning',
    description: 'Focused access to the order list, fulfillment statuses, shipping details, and product stock.',
    permissions: ['view_dashboard', 'view_orders', 'manage_orders', 'view_products', 'export_data']
  },
  inventory_manager: {
    id: 'inventory_manager',
    label: 'Inventory Manager',
    badgeClass: 'status-pill--info',
    description: 'View and add products, monitor stock levels, and review top-selling items.',
    permissions: ['view_dashboard', 'view_products', 'manage_products']
  },
  marketing: {
    id: 'marketing',
    label: 'Growth & Marketing',
    badgeClass: 'status-pill--success',
    description: 'Access customer insights, goals & targets, sales performance, and marketing campaigns.',
    permissions: ['view_dashboard', 'view_customers', 'view_growth']
  },
  custom: {
    id: 'custom',
    label: 'Custom Role',
    badgeClass: 'status-pill--info',
    description: 'Tailored set of permissions configured by the administrator.',
    permissions: ['view_dashboard']
  }
};

export const DEFAULT_USERS = [
  {
    id: 'usr-admin-1',
    name: 'Eugene Lamar',
    email: 'euglamar@fain.com',
    password: 'admin123',
    role: 'admin',
    permissions: ROLE_PRESETS.admin.permissions,
    status: 'active',
    avatarColor: '#0A8754',
    createdAt: '2026-01-10'
  },
  {
    id: 'usr-finance-1',
    name: 'Sara Ahmed',
    email: 'sara.finance@corelystic.com',
    password: 'finance123',
    role: 'finance',
    permissions: ROLE_PRESETS.finance.permissions,
    status: 'active',
    avatarColor: '#3B5BDB',
    createdAt: '2026-02-14'
  },
  {
    id: 'usr-orders-1',
    name: 'Bilal Khan',
    email: 'bilal.orders@corelystic.com',
    password: 'orders123',
    role: 'order_manager',
    permissions: ROLE_PRESETS.order_manager.permissions,
    status: 'active',
    avatarColor: '#D97706',
    createdAt: '2026-03-02'
  },
  {
    id: 'usr-growth-1',
    name: 'Hira Malik',
    email: 'hira.growth@corelystic.com',
    password: 'growth123',
    role: 'marketing',
    permissions: ROLE_PRESETS.marketing.permissions,
    status: 'active',
    avatarColor: '#06B6D4',
    createdAt: '2026-03-19'
  }
];

export const NAV_PERMISSION_MAP = {
  dashboard: 'view_dashboard',
  customers: 'view_customers',
  orders: 'view_orders',
  products: 'view_products',
  transactions: 'view_transactions',
  goals: 'view_growth',
  performance: 'view_growth',
  marketing: 'view_growth',
  users: 'manage_users',
  help: null,
  settings: null
};

export function hasPermission(user, permKey) {
  if (!user || user.status === 'inactive') return false;
  if (user.role === 'admin') return true;
  if (!permKey) return true;
  return Array.isArray(user.permissions) && user.permissions.includes(permKey);
}

export function canAccessNav(user, navId) {
  const req = NAV_PERMISSION_MAP[navId];
  if (!req) return true;
  return hasPermission(user, req);
}

export function getInitials(name = '') {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('') || 'U';
}

const STORAGE_KEYS = {
  users: 'corelystic_users_v1',
  activeUserId: 'corelystic_active_user_v1',
  brand: 'corelystic_brand_v2',
  layout: 'edenrobe_layout_v3',
  currency: 'edenrobe_currency_v2',
  addedProducts: 'corelystic_added_products_v1',
  apiConfig: 'corelystic_api_config_v1'
};

const ENV_URL =
  typeof import.meta !== 'undefined' && import.meta.env?.VITE_SUPABASE_URL
    ? import.meta.env.VITE_SUPABASE_URL
    : 'https://jcecwitwpuxufixfdyae.supabase.co';

const ENV_ANON_KEY =
  typeof import.meta !== 'undefined' && import.meta.env?.VITE_SUPABASE_ANON_KEY
    ? import.meta.env.VITE_SUPABASE_ANON_KEY
    : 'sb_publishable_ISk9ADPsqyeNbkaKaoFoYQ_ooiWD8Ug';

export const DEFAULT_API_CONFIG = {
  supabaseUrl: ENV_URL,
  supabaseAnonKey: ENV_ANON_KEY,
  storeApiUrl: `${ENV_URL}/rest/v1`,
  updateApiUrl: '',
  ordersTable: 'shopify_orders',
  itemsTable: 'shopify_order_items',
  customersTable: 'shopify_customers',
  summaryRpc: 'get_dashboard_summary'
};

const ORDER_OVERRIDES_KEY = 'edenrobe_order_overrides_v1';

export function loadOrderOverrides() {
  try {
    const raw = localStorage.getItem(ORDER_OVERRIDES_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // Ignore
  }
  return {};
}

export function saveOrderOverrides(map) {
  try {
    localStorage.setItem(ORDER_OVERRIDES_KEY, JSON.stringify(map));
  } catch {
    // Ignore
  }
}

export function loadApiConfig() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.apiConfig);
    if (raw) return { ...DEFAULT_API_CONFIG, ...JSON.parse(raw) };
  } catch {
    // Ignore
  }
  return DEFAULT_API_CONFIG;
}

export function saveApiConfig(cfg) {
  try {
    localStorage.setItem(STORAGE_KEYS.apiConfig, JSON.stringify(cfg));
  } catch {
    // Ignore
  }
}

export function loadStoredUsers() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.users);
    if (!raw) return DEFAULT_USERS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_USERS;
  } catch {
    return DEFAULT_USERS;
  }
}

export function saveStoredUsers(users) {
  try {
    localStorage.setItem(STORAGE_KEYS.users, JSON.stringify(users));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadActiveUserId(users) {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.activeUserId);
    if (saved && users.some((u) => u.id === saved)) return saved;
  } catch {
    // Ignore
  }
  return users[0]?.id || DEFAULT_USERS[0].id;
}

export function saveActiveUserId(id) {
  try {
    localStorage.setItem(STORAGE_KEYS.activeUserId, id);
  } catch {
    // Ignore
  }
}

export function loadBrandConfig() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.brand);
    if (raw) return JSON.parse(raw);
  } catch {
    // Ignore
  }
  return { name: 'edenrobe', logoDataUrl: null };
}

export function saveBrandConfig(brand) {
  try {
    localStorage.setItem(STORAGE_KEYS.brand, JSON.stringify(brand));
  } catch {
    // Ignore
  }
}

export const DEFAULT_LAYOUT = {
  kpiOrder: ['total_revenue', 'total_orders', 'cod_orders', 'paid_orders', 'returning_customer'],
  sectionOrder: ['kpi_row', 'analytics_row', 'geo_row', 'products_table'],
  hiddenWidgets: []
};

export function loadDashboardLayout() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.layout);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        kpiOrder: parsed.kpiOrder || DEFAULT_LAYOUT.kpiOrder,
        sectionOrder: parsed.sectionOrder || DEFAULT_LAYOUT.sectionOrder,
        hiddenWidgets: parsed.hiddenWidgets || []
      };
    }
  } catch {
    // Ignore
  }
  return DEFAULT_LAYOUT;
}

export function saveDashboardLayout(layout) {
  try {
    localStorage.setItem(STORAGE_KEYS.layout, JSON.stringify(layout));
  } catch {
    // Ignore
  }
}

export function loadCurrency() {
  try {
    return localStorage.getItem(STORAGE_KEYS.currency) || 'PKR';
  } catch {
    return 'PKR';
  }
}

export function saveCurrency(curr) {
  try {
    localStorage.setItem(STORAGE_KEYS.currency, curr);
  } catch {
    // Ignore
  }
}

export function loadAddedProducts() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.addedProducts);
    if (raw) return JSON.parse(raw);
  } catch {
    // Ignore
  }
  return [];
}

export function saveAddedProducts(items) {
  try {
    localStorage.setItem(STORAGE_KEYS.addedProducts, JSON.stringify(items));
  } catch {
    // Ignore
  }
}
