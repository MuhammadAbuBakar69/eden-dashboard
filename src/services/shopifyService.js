import { createClient } from '@supabase/supabase-js';
import { DEFAULT_API_CONFIG, loadApiConfig } from '../data/rbac';

export const SUPABASE_URL = DEFAULT_API_CONFIG.supabaseUrl;
export const SUPABASE_ANON_KEY = DEFAULT_API_CONFIG.supabaseAnonKey;

let cachedUrl = null;
let cachedKey = null;
let cachedClient = null;

export function getSupabaseClient() {
  const cfg = loadApiConfig();
  const url = (cfg.supabaseUrl || SUPABASE_URL).trim();
  const key = (cfg.supabaseAnonKey || SUPABASE_ANON_KEY).trim();

  if (!cachedClient || cachedUrl !== url || cachedKey !== key) {
    cachedUrl = url;
    cachedKey = key;
    cachedClient = createClient(url, key);
  }
  return cachedClient;
}

export const supabase = getSupabaseClient();

export async function testSupabaseConnection() {
  const cfg = loadApiConfig();
  const client = getSupabaseClient();
  const started = performance.now();

  const [ordersRes, custRes] = await Promise.all([
    client.from(cfg.ordersTable || 'shopify_orders').select('id', { count: 'exact', head: true }),
    client
      .from(cfg.customersTable || 'shopify_customers')
      .select('customer_key', { count: 'exact', head: true })
  ]);

  const latencyMs = Math.round(performance.now() - started);
  const err = ordersRes.error || custRes.error;
  if (err) {
    return { ok: false, latencyMs, message: err.message };
  }
  return {
    ok: true,
    latencyMs,
    totalOrders: ordersRes.count ?? 0,
    totalCustomers: custRes.count ?? 0
  };
}

export function formatCurrency(num, currency = 'PKR', compact = false) {
  const n = Number(num || 0);
  if (Number.isNaN(n)) return currency === 'PKR' ? 'Rs. 0' : '$0';
  const sign = n < 0 ? '-' : '';
  const abs = Math.abs(n);

  if (currency === 'PKR') {
    if (compact) {
      if (abs >= 10000000) return `${sign}Rs. ${(abs / 10000000).toFixed(2).replace(/\.00$/, '')} Cr`;
      if (abs >= 100000) return `${sign}Rs. ${(abs / 100000).toFixed(2).replace(/\.00$/, '')} Lac`;
      if (abs >= 1000) return `${sign}Rs. ${(abs / 1000).toFixed(1).replace(/\.0$/, '')}K`;
    }
    return `${sign}Rs. ${abs.toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
  }

  if (compact) {
    if (abs >= 1000000) return `${sign}$${(abs / 1000000).toFixed(2).replace(/\.00$/, '')}M`;
    if (abs >= 1000) return `${sign}$${(abs / 1000).toFixed(1).replace(/\.0$/, '')}K`;
  }
  return `${sign}$${abs.toLocaleString('en-US', {
    minimumFractionDigits: abs % 1 !== 0 ? 2 : 0,
    maximumFractionDigits: 2
  })}`;
}

export function formatCount(num, compact = false) {
  const n = Number(num || 0);
  if (Number.isNaN(n)) return '0';
  if (compact && Math.abs(n) >= 1000) {
    return `${(n / 1000).toFixed(1).replace(/\.0$/, '')}K`;
  }
  return n.toLocaleString('en-US');
}

export function getOrderFinancials(order) {
  const items = order.line_items || [];
  const itemsSubtotal = items.reduce(
    (sum, it) => sum + Number(it.price || 0) * Number(it.quantity || 1),
    0
  );
  const total = Number(order.total_price || 0);

  let discount = Number(order.total_discounts || 0);
  if (!discount && items.length > 0) {
    discount = items.reduce((sum, it) => sum + Number(it.total_discount || 0), 0);
  }

  let shipping = Number(order.shipping_charges || 0);
  if (!shipping && itemsSubtotal > 0) {
    const diff = total - (itemsSubtotal - discount);
    shipping = diff > 0 ? diff : 0;
  }

  return {
    subtotal: itemsSubtotal || total,
    discount,
    shipping,
    total
  };
}

// Reference design-matched fallback dataset if Supabase is empty or offline
export const FALLBACK_PRODUCTS = [
  {
    id: 'prod-1',
    name: 'Playstation 4 Limited Edition (with games)',
    category: 'Smartphones',
    price: 14.81,
    stock: 883,
    revenue: 349.0,
    unitsSold: 300,
    status: 'In Stock',
    selected: true
  },
  {
    id: 'prod-2',
    name: 'Gaming Chair, local pickup only',
    category: 'Laptops',
    price: 5.22,
    stock: 453,
    revenue: 354.0,
    unitsSold: 500,
    status: 'In Stock',
    selected: false
  },
  {
    id: 'prod-3',
    name: 'UltraWide 4K OLED Gaming Monitor 34"',
    category: 'Smart TVs',
    price: 429.0,
    stock: 112,
    revenue: 101673.0,
    unitsSold: 237,
    status: 'In Stock',
    selected: false
  },
  {
    id: 'prod-4',
    name: 'Wireless Noise-Cancelling Studio Headphones',
    category: 'Smartphones',
    price: 189.0,
    stock: 28,
    revenue: 24570.0,
    unitsSold: 130,
    status: 'Low Stock',
    selected: false
  },
  {
    id: 'prod-5',
    name: 'Mechanical RGB Creator Keyboard Pro',
    category: 'Laptops',
    price: 129.5,
    stock: 0,
    revenue: 11655.0,
    unitsSold: 90,
    status: 'Out of Stock',
    selected: false
  }
];

export const FALLBACK_ANALYTICS_YEAR = [
  { label: 'Jan', dateLabel: 'January 14', income: 215000, expense: 145000 },
  { label: 'Feb', dateLabel: 'February 18', income: 198000, expense: 112000 },
  { label: 'Mar', dateLabel: 'March 12', income: 132000, expense: 182000 },
  { label: 'Apr', dateLabel: 'April 22', income: 295000, expense: 378000 },
  { label: 'Jun', dateLabel: 'June 9', income: 545000, expense: 235000 },
  { label: 'Jul', dateLabel: 'July 4', income: 523000, expense: 132000 },
  { label: 'Aug', dateLabel: 'August 19', income: 175000, expense: 225000 },
  { label: 'Sep', dateLabel: 'September 11', income: 148000, expense: 256000 },
  { label: 'Oct', dateLabel: 'October 25', income: 215000, expense: 198000 },
  { label: 'Nov', dateLabel: 'November 15', income: 342000, expense: 230000 },
  { label: 'Dec', dateLabel: 'December 20', income: 268000, expense: 325000 }
];

export const FALLBACK_ORDERS = [
  {
    id: 1001,
    order_number: 1403019,
    total_price: 9300,
    currency: 'PKR',
    financial_status: 'paid',
    fulfillment_status: 'fulfilled',
    customer_name: 'Ayesha Siddiqui',
    customer_email: 'ayesha.s@example.com',
    customer_phone: '+92 300 4128931',
    customer_city: 'Lahore',
    full_address: 'House 14-B, Gulberg III, Lahore, Punjab',
    products_summary: 'Embroidered Dobby Waistcoat Suit - ECBTWCS6-099 x1',
    line_items: [
      { title: 'Embroidered Dobby Waistcoat Suit - ECBTWCS6-099', variant_title: '07-8y / Blue', sku: 'ECBTWCS6-099', price: 9300, quantity: 1 }
    ],
    shipping_charges: 0,
    total_discounts: 0,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 3).toISOString()
  },
  {
    id: 1002,
    order_number: 1403018,
    total_price: 6600,
    currency: 'PKR',
    financial_status: 'pending',
    fulfillment_status: 'unfulfilled',
    customer_name: 'Hamza Tariq',
    customer_email: 'hamza.tariq@example.com',
    customer_phone: '+92 321 9823410',
    customer_city: 'Karachi',
    full_address: 'Plot 22-C, DHA Phase 6, Karachi, Sindh',
    products_summary: 'Printed Khaddar Suit - EWU6A3-37113-3P x2',
    line_items: [
      { title: 'Printed Khaddar Suit - EWU6A3-37113-3P', variant_title: 'Brown', sku: 'EWU6A3-37113-3P', price: 3300, quantity: 2 }
    ],
    shipping_charges: 0,
    total_discounts: 0,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 7).toISOString()
  },
  {
    id: 1003,
    order_number: 1403017,
    total_price: 8250,
    currency: 'PKR',
    financial_status: 'paid',
    fulfillment_status: 'fulfilled',
    customer_name: 'Zainab Raza',
    customer_email: 'zainab.r@example.com',
    customer_phone: '+92 333 5510294',
    customer_city: 'Islamabad',
    full_address: 'Street 7, Sector F-7/2, Islamabad',
    products_summary: '3-Piece Embroidered Cambric Suit x1',
    line_items: [
      { title: '3-Piece Embroidered Cambric Suit', variant_title: 'Medium', sku: 'EDN-CMB-304', price: 8250, quantity: 1 }
    ],
    shipping_charges: 0,
    total_discounts: 0,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString()
  }
];

export const FALLBACK_CUSTOMERS = [
  { customer_key: 'c1', customer_name: 'Ayesha Siddiqui', customer_phone: '+92 300 4128931', city: 'Lahore', total_orders: 9, total_spent: 4280 },
  { customer_key: 'c2', customer_name: 'Zainab Raza', customer_phone: '+92 333 5510294', city: 'Islamabad', total_orders: 7, total_spent: 3890 },
  { customer_key: 'c3', customer_name: 'Hamza Tariq', customer_phone: '+92 321 9823410', city: 'Karachi', total_orders: 5, total_spent: 2150 },
  { customer_key: 'c4', customer_name: 'Usman Farooq', customer_phone: '+92 345 8812304', city: 'Rawalpindi', total_orders: 4, total_spent: 1640 },
  { customer_key: 'c5', customer_name: 'Mahnoor Sheikh', customer_phone: '+92 312 7741023', city: 'Faisalabad', total_orders: 3, total_spent: 980 }
];
