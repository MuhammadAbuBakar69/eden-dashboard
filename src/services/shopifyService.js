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
    client.from(cfg.ordersTable || 'shopify_orders').select('id', { count: 'estimated', head: true }),
    client
      .from(cfg.customersTable || 'shopify_customers')
      .select('customer_key', { count: 'estimated', head: true })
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

const ORDER_COLUMNS =
  'id, order_number, total_price, currency, financial_status, fulfillment_status, customer_name, customer_email, customer_phone, customer_city, customer_province, full_address, products_summary, line_items, shipping_address, created_at';

const PKT_TZ = 'Asia/Karachi';

/**
 * Returns YYYY-MM-DD in Pakistan Standard Time (Asia/Karachi, UTC+05:00).
 */
export function toPKDateISO(dateInput = new Date()) {
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat('en-CA', { timeZone: PKT_TZ }).format(d);
}

/**
 * Formats an ISO timestamp in Pakistan Standard Time.
 */
export function formatPKDate(isoString) {
  if (!isoString) return '—';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: PKT_TZ
  });
}

/**
 * Server-side search across orders in Supabase without unindexed full-table timeouts.
 */
export async function searchOrdersInSupabase({
  query = '',
  province = '',
  city = '',
  payment = '',
  fulfillment = '',
  startDate = '',
  endDate = '',
  limit = 150
} = {}) {
  const cfg = loadApiConfig();
  const client = getSupabaseClient();
  const table = cfg.ordersTable || 'shopify_orders';

  let req = client
    .from(table)
    .select(ORDER_COLUMNS)
    .order('id', { ascending: false })
    .limit(limit);

  const cleanQ = query.trim().replace(/^#/, '');
  if (cleanQ) {
    const safeQ = cleanQ.replace(/[,()]/g, ' ');
    if (/^\d{4,}$/.test(safeQ)) {
      // Check phone first; for order_number bound to last 90 days to prevent full-table scan timeout
      const d90 = new Date(Date.now() - 90 * 86400000).toISOString();
      req = req.gte('created_at', d90).or(`order_number.eq.${safeQ},customer_phone.ilike.%${safeQ}%`);
    } else {
      req = req.or(
        `customer_name.ilike.%${safeQ}%,customer_phone.ilike.%${safeQ}%,customer_city.ilike.%${safeQ}%,products_summary.ilike.%${safeQ}%`
      );
    }
  }

  if (city) {
    req = req.ilike('customer_city', `%${city}%`);
  }
  if (payment === 'COD') {
    req = req.eq('financial_status', 'pending');
  } else if (payment === 'CC') {
    req = req.eq('financial_status', 'paid');
  }
  if (fulfillment) {
    req = req.eq('fulfillment_status', fulfillment);
  }
  if (startDate) {
    req = req.gte('created_at', `${startDate}T00:00:00+05:00`);
  }
  if (endDate) {
    req = req.lte('created_at', `${endDate}T23:59:59+05:00`);
  }

  const { data, error } = await req;
  if (error) {
    // Retry bounded to recent 30 days if full-table search hits 3s Postgres statement timeout
    if (error.code === '57014' && !startDate) {
      const d30 = new Date(Date.now() - 30 * 86400000).toISOString();
      const retryReq = req.gte('created_at', d30).limit(100);
      const retryRes = await retryReq;
      if (!retryRes.error) return retryRes.data || [];
    }
    throw error;
  }
  const rows = data || [];
  if (province) {
    return rows.filter(
      (o) => detectPKProvince(o).toLowerCase() === province.toLowerCase()
    );
  }
  return rows;
}

const URDU_CITY_MAP = {
  'لاہور': 'Lahore',
  'کراچی': 'Karachi',
  'راولپنڈی': 'Rawalpindi',
  'اسلام آباد': 'Islamabad',
  'فیصل آباد': 'Faisalabad',
  'ملتان': 'Multan',
  'پشاور': 'Peshawar',
  'کوئٹہ': 'Quetta',
  'گوجرانوالہ': 'Gujranwala',
  'سیالکوٹ': 'Sialkot',
  'حیدرآباد': 'Hyderabad',
  'بہاولپور': 'Bahawalpur',
  'سرگودھا': 'Sargodha'
};

const CITY_ALIAS_MAP = {
  lhr: 'Lahore',
  khi: 'Karachi',
  isb: 'Islamabad',
  rwp: 'Rawalpindi',
  fsd: 'Faisalabad',
  guj: 'Gujranwala',
  skt: 'Sialkot',
  hyd: 'Hyderabad',
  mux: 'Multan',
  pew: 'Peshawar',
  uet: 'Quetta',
  'mandi bhaudin': 'Mandi Bahauddin'
};

export function normalizePKCity(rawCity) {
  if (!rawCity) return 'Other';
  const trimmed = String(rawCity).trim();
  if (!trimmed) return 'Other';
  if (URDU_CITY_MAP[trimmed]) return URDU_CITY_MAP[trimmed];
  const lower = trimmed.toLowerCase();
  if (CITY_ALIAS_MAP[lower]) return CITY_ALIAS_MAP[lower];
  return lower
    .split(/\s+/)
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : ''))
    .join(' ');
}

const PROVINCE_CITY_LISTS = {
  Punjab: [
    'lahore', 'rawalpindi', 'faisalabad', 'multan', 'gujranwala', 'sialkot',
    'bahawalpur', 'sargodha', 'gujrat', 'sheikhupura', 'jhelum', 'sahiwal',
    'rahim yar khan', 'kasur', 'okara', 'chakwal', 'attock', 'mandi bahauddin',
    'wah cantt', 'wah', 'taxila', 'dera ghazi khan', 'dg khan', 'jhang',
    'chiniot', 'hafizabad', 'kamoke', 'muridke', 'khanewal', 'vehari',
    'pakpattan', 'bhakkar', 'mianwali', 'khushab', 'narowal', 'toba tek singh',
    'lodhran', 'layyah', 'rajanpur', 'muzaffargarh', 'bahawalnagar', 'wazirabad',
    'malakwal', 'kharian', 'lalamusa', 'burewala', 'arifwala', 'haroonabad'
  ],
  Sindh: [
    'karachi', 'hyderabad', 'sukkur', 'larkana', 'nawabshah', 'shaheed benazirabad',
    'mirpurkhas', 'jacobabad', 'thatta', 'badin', 'khairpur', 'dadu', 'shikarpur',
    'ghotki', 'sanghar', 'tando adam', 'tando allahyar', 'jamshoro', 'kandhkot',
    'umerkot', 'tharparkar', 'matiari', 'ubauro', 'daharki', 'rohri', 'moro'
  ],
  'Islamabad (ICT)': ['islamabad'],
  'Khyber Pakhtunkhwa': [
    'peshawar', 'abbottabad', 'mardan', 'swat', 'mingora', 'mansehra', 'kohat',
    'bannu', 'dera ismail khan', 'di khan', 'nowshera', 'haripur', 'swabi',
    'charsadda', 'chitral', 'dir', 'battagram', 'buner', 'shangla', 'hangu',
    'karak', 'lakki marwat', 'tank', 'malakand', 'takht bhai', 'risalpur'
  ],
  Balochistan: [
    'quetta', 'gwadar', 'turbat', 'khuzdar', 'sibi', 'chaman', 'zhob', 'hub',
    'loralai', 'kalat', 'mastung', 'pishin', 'dera murad jamali', 'lasbela'
  ],
  'AJK & Gilgit-Baltistan': [
    'muzaffarabad', 'mirpur', 'rawalakot', 'kotli', 'bagh', 'bhimber',
    'gilgit', 'skardu', 'hunza', 'ghizer', 'diamer', 'astore'
  ]
};

export function detectPKProvince(order) {
  const rawProv = (order?.customer_province || order?.shipping_address?.province || '').trim();
  const fullAddr = (order?.full_address || '').toLowerCase();
  const city = normalizePKCity(order?.customer_city || order?.shipping_address?.city || '').toLowerCase();

  const checkText = `${rawProv.toLowerCase()} ${fullAddr}`;
  if (checkText.includes('punjab')) return 'Punjab';
  if (checkText.includes('sindh')) return 'Sindh';
  if (checkText.includes('islamabad') || checkText.includes('ict')) return 'Islamabad (ICT)';
  if (checkText.includes('khyber') || checkText.includes('kpk') || checkText.includes('nwfp')) {
    return 'Khyber Pakhtunkhwa';
  }
  if (checkText.includes('balochistan')) return 'Balochistan';
  if (checkText.includes('azad kashmir') || checkText.includes('ajk') || checkText.includes('gilgit')) {
    return 'AJK & Gilgit-Baltistan';
  }

  for (const [prov, cities] of Object.entries(PROVINCE_CITY_LISTS)) {
    if (cities.some((c) => city === c || city.includes(c))) {
      return prov;
    }
  }

  return 'Other';
}

/**
 * Fast, timeout-free dashboard loader using Postgres estimated counts for full-table
 * totals (avoiding 3s statement timeouts on 30K+ rows) and bounded PKT (+05:00) queries.
 */
export async function fetchProductionStoreData({
  startDate = '',
  endDate = '',
  apiConfig,
  maxOrders
} = {}) {
  const cfg = apiConfig || loadApiConfig();
  const client = getSupabaseClient();
  const ordersTable = cfg.ordersTable || 'shopify_orders';
  const itemsTable = cfg.itemsTable || 'shopify_order_items';
  const customersTable = cfg.customersTable || 'shopify_customers';

  const pStart = startDate ? `${startDate}T00:00:00+05:00` : null;
  const pEnd = endDate ? `${endDate}T23:59:59+05:00` : null;
  const isFiltered = Boolean(pStart || pEnd);

  // Determine day span; use exact count whenever date-filtered so counts reflect the selected dates accurately
  let daySpan = 999;
  if (startDate && endDate) {
    const diffMs = new Date(endDate).getTime() - new Date(startDate).getTime();
    daySpan = Math.max(1, Math.round(diffMs / 86400000) + 1);
  }
  const resolvedMaxOrders = maxOrders || (isFiltered ? 2000 : 1000);

  const applyBounds = (q) => {
    let next = q;
    if (pStart) next = next.gte('created_at', pStart);
    if (pEnd) next = next.lte('created_at', pEnd);
    return next;
  };

  const buildOrderRange = (from, to) =>
    applyBounds(
      client
        .from(ordersTable)
        .select(ORDER_COLUMNS)
        .order('id', { ascending: false })
        .range(from, to)
    );

  const pageCount = Math.max(1, Math.ceil(resolvedMaxOrders / 1000));
  const rangePromises = [];
  for (let i = 0; i < pageCount; i++) {
    rangePromises.push(buildOrderRange(i * 1000, i * 1000 + 999));
  }

  // Stage 1: Fast parallel fetch of counts, date bounds, orders, items, and top customers
  const [
    estOrdersRes,
    filteredCountRes,
    estCustomersRes,
    oldestOrderRes,
    newestOrderRes,
    itemsRes,
    customersRes,
    ...pageResults
  ] = await Promise.all([
    client.from(ordersTable).select('id', { count: 'estimated', head: true }),
    isFiltered
      ? applyBounds(client.from(ordersTable).select('id', { count: 'exact', head: true }))
      : Promise.resolve({ count: null }),
    client.from(customersTable).select('customer_key', { count: 'estimated', head: true }),
    client.from(ordersTable).select('created_at').order('id', { ascending: true }).limit(1),
    client.from(ordersTable).select('created_at').order('id', { ascending: false }).limit(1),
    applyBounds(
      client
        .from(itemsTable)
        .select('product_id, product_name, variant_name, quantity, price, total_price, created_at')
        .order('id', { ascending: false })
        .limit(isFiltered ? 1000 : 600)
    ),
    client
      .from(customersTable)
      .select('*')
      .order('total_spent', { ascending: false })
      .limit(100),
    ...rangePromises
  ]);

  if (pageResults[0]?.error) throw pageResults[0].error;

  const combinedOrders = pageResults.flatMap((res) => res.data || []);
  const minDatePK = oldestOrderRes.data?.[0]?.created_at
    ? toPKDateISO(oldestOrderRes.data[0].created_at)
    : '';
  const maxDatePK = newestOrderRes.data?.[0]?.created_at
    ? toPKDateISO(newestOrderRes.data[0].created_at)
    : '';

  // Compute multi-day Revenue & Orders series across the overlapping synced range (up to 10 days)
  let dailySeries = [];
  if (minDatePK && maxDatePK) {
    const effStart = startDate ? (startDate > minDatePK ? startDate : minDatePK) : minDatePK;
    const effEnd = endDate ? (endDate < maxDatePK ? endDate : maxDatePK) : maxDatePK;

    if (effStart <= effEnd) {
      const days = [];
      const [sy, sm, sd] = effStart.split('-').map(Number);
      const [ey, em, ed] = effEnd.split('-').map(Number);
      let cur = new Date(Date.UTC(sy, sm - 1, sd));
      const endDt = new Date(Date.UTC(ey, em - 1, ed));
      while (cur <= endDt && days.length < 10) {
        days.push(cur.toISOString().split('T')[0]);
        cur.setUTCDate(cur.getUTCDate() + 1);
      }

      if (days.length >= 2) {
        try {
          dailySeries = await Promise.all(
            days.map(async (dayIso) => {
              const ds = `${dayIso}T00:00:00+05:00`;
              const de = `${dayIso}T23:59:59+05:00`;
              const [cRes, sRes] = await Promise.all([
                client.from(ordersTable).select('id', { count: 'exact', head: true }).gte('created_at', ds).lte('created_at', de),
                client.from(ordersTable).select('total_price, financial_status').gte('created_at', ds).lte('created_at', de).order('id', { ascending: false }).limit(350)
              ]);
              const rows = sRes.data || [];
              const valid = rows.filter(
                (r) => r.financial_status !== 'cancelled' && r.financial_status !== 'voided'
              );
              const avg = valid.length
                ? valid.reduce((sum, r) => sum + Number(r.total_price || 0), 0) / valid.length
                : 0;
              const ordCount = cRes.count ?? rows.length;
              const labelDt = new Date(`${dayIso}T12:00:00+05:00`);
              const label = labelDt.toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                timeZone: PKT_TZ
              });
              return {
                key: dayIso,
                label,
                dateLabel: `${label} (${dayIso})`,
                orders: ordCount,
                revenue: ordCount <= rows.length
                  ? valid.reduce((sum, r) => sum + Number(r.total_price || 0), 0)
                  : Math.round(ordCount * avg)
              };
            })
          );
        } catch {
          dailySeries = [];
        }
      }
    }
  }

  const dailyOrdersSum = dailySeries.reduce((sum, d) => sum + d.orders, 0);
  const resolvedStoreTotal = !isFiltered && dailyOrdersSum > 0
    ? dailyOrdersSum
    : estOrdersRes.count ?? combinedOrders.length;
  const resolvedFilteredTotal = isFiltered
    ? (dailyOrdersSum > 0 ? dailyOrdersSum : filteredCountRes.count ?? combinedOrders.length)
    : resolvedStoreTotal;

  // Stage 2 (lightweight optional paid/cancelled counts only for short date windows; never blocks or fails)
  let paidCount = null;
  let cancelledCount = null;
  if (isFiltered && daySpan <= 3) {
    try {
      const [paidRes, cancelRes] = await Promise.all([
        applyBounds(
          client.from(ordersTable).select('id', { count: 'exact', head: true }).eq('financial_status', 'paid')
        ),
        applyBounds(
          client.from(ordersTable).select('id', { count: 'exact', head: true }).eq('financial_status', 'cancelled')
        )
      ]);
      if (!paidRes.error) paidCount = paidRes.count;
      if (!cancelRes.error) cancelledCount = cancelRes.count;
    } catch {
      // Fall back to sample-derived counts below
    }
  }

  return {
    storeTotalOrdersCount: resolvedStoreTotal,
    filteredTotalOrdersCount: resolvedFilteredTotal,
    paidOrdersCount: paidCount,
    cancelledOrdersCount: cancelledCount,
    totalCustomersCount: estCustomersRes.count ?? 0,
    availableDateRange: { min: minDatePK, max: maxDatePK },
    dailySeries,
    orders: combinedOrders,
    items: itemsRes.data || [],
    customers: customersRes.data || []
  };
}

/**
 * Lightweight background sync fetching only the newest 250 orders so live
 * dashboards stay current without risking statement timeouts.
 */
export async function fetchLatestOrdersDelta({ startDate = '', endDate = '', apiConfig } = {}) {
  const cfg = apiConfig || loadApiConfig();
  const client = getSupabaseClient();
  const ordersTable = cfg.ordersTable || 'shopify_orders';

  let q = client
    .from(ordersTable)
    .select(ORDER_COLUMNS)
    .order('id', { ascending: false })
    .limit(250);

  if (startDate) q = q.gte('created_at', `${startDate}T00:00:00+05:00`);
  if (endDate) q = q.lte('created_at', `${endDate}T23:59:59+05:00`);

  const { data, error } = await q;
  if (error) return [];
  return data || [];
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
  { label: 'Jan', dateLabel: 'January 14', revenue: 215000, orders: 42 },
  { label: 'Feb', dateLabel: 'February 18', revenue: 198000, orders: 38 },
  { label: 'Mar', dateLabel: 'March 12', revenue: 132000, orders: 29 },
  { label: 'Apr', dateLabel: 'April 22', revenue: 295000, orders: 56 },
  { label: 'Jun', dateLabel: 'June 9', revenue: 545000, orders: 94 },
  { label: 'Jul', dateLabel: 'July 4', revenue: 523000, orders: 88 },
  { label: 'Aug', dateLabel: 'August 19', revenue: 175000, orders: 34 },
  { label: 'Sep', dateLabel: 'September 11', revenue: 148000, orders: 31 },
  { label: 'Oct', dateLabel: 'October 25', revenue: 215000, orders: 44 },
  { label: 'Nov', dateLabel: 'November 15', revenue: 342000, orders: 67 },
  { label: 'Dec', dateLabel: 'December 20', revenue: 268000, orders: 52 }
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
