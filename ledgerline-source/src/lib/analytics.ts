import type { Receipt, ReceiptItem } from './types';

export type DateRange = '30' | '90' | '365' | 'all';

export type Filter = {
  location: string; // 'all' or a location name
  range: DateRange;
};

export type ItemStat = {
  name: string;
  units: number;
  revenue: number;
  orders: number;
  share: number;
  lastBought: string;
};

export type OrderStat = {
  key: string;
  items: { name: string; qty: number }[];
  count: number;
  avgValue: number;
};

export type PairStat = {
  a: string;
  b: string;
  count: number;
  support: number;
};

export type LocationStat = {
  location: string;
  receipts: number;
  revenue: number;
  customers: number;
  topItem: string;
  topItemUnits: number;
};

export type CustomerStat = {
  name: string;
  orders: number;
  spend: number;
  avgBasket: number;
  units: number;
  favorite: string;
  favoriteStore: string;
  usualOrder: string;
  lastVisit: string;
  firstVisit: string;
};

export type Analytics = {
  receipts: number;
  revenue: number;
  avgBasket: number;
  customers: number;
  units: number;
  repeatRate: number;
  locations: LocationStat[];
  revenueByDay: { date: string; value: number }[];
  topItems: ItemStat[];
  topOrders: OrderStat[];
  topPairs: PairStat[];
  customerRows: CustomerStat[];
  localItems: ItemStat[];
  rangeStart: string;
};

const dayMs = 86_400_000;

export const receiptTotal = (receipt: Receipt) => {
  if (Number.isFinite(receipt.total) && receipt.total > 0) return receipt.total;
  return receipt.items.reduce((sum, item) => sum + item.price, 0);
};

export const receiptUnits = (receipt: Receipt) =>
  receipt.items.reduce((sum, item) => sum + item.qty, 0);

const basketSignature = (items: ReceiptItem[]) =>
  items
    .slice()
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((item) => `${item.name.toLowerCase()}x${item.qty}`)
    .join('|');

const basketLabel = (items: ReceiptItem[]) => {
  const sorted = items.slice().sort((a, b) => b.price - a.price);
  const shown = sorted.slice(0, 3).map((item) => item.name);
  const extra = sorted.length - shown.length;
  return extra > 0 ? `${shown.join(' + ')} +${extra}` : shown.join(' + ');
};

function filterReceipts(receipts: Receipt[], filter: Filter): Receipt[] {
  const cutoff =
    filter.range === 'all'
      ? 0
      : Date.now() - Number(filter.range) * dayMs;
  return receipts.filter((receipt) => {
    if (filter.location !== 'all' && receipt.location !== filter.location) return false;
    if (cutoff) {
      const time = new Date(`${receipt.date}T12:00:00`).getTime();
      if (time < cutoff) return false;
    }
    return true;
  });
}

function itemStats(receipts: Receipt[]): ItemStat[] {
  const map = new Map<
    string,
    { units: number; revenue: number; orders: Set<string>; lastBought: string }
  >();
  for (const receipt of receipts) {
    const seen = new Set<string>();
    for (const item of receipt.items) {
      const key = item.name;
      const entry =
        map.get(key) ?? { units: 0, revenue: 0, orders: new Set<string>(), lastBought: '' };
      entry.units += item.qty;
      entry.revenue += item.price;
      if (!seen.has(key)) {
        entry.orders.add(receipt.id);
        seen.add(key);
      }
      if (receipt.date > entry.lastBought) entry.lastBought = receipt.date;
      map.set(key, entry);
    }
  }
  const totalUnits = [...map.values()].reduce((sum, entry) => sum + entry.units, 0) || 1;
  return [...map.entries()]
    .map(([name, entry]) => ({
      name,
      units: entry.units,
      revenue: Number(entry.revenue.toFixed(2)),
      orders: entry.orders.size,
      share: entry.units / totalUnits,
      lastBought: entry.lastBought,
    }))
    .sort((a, b) => b.units - a.units || b.revenue - a.revenue);
}

function orderStats(receipts: Receipt[]): OrderStat[] {
  const map = new Map<string, { count: number; value: number; items: ReceiptItem[] }>();
  for (const receipt of receipts) {
    if (receipt.items.length === 0) continue;
    const key = basketSignature(receipt.items);
    const entry = map.get(key) ?? { count: 0, value: 0, items: receipt.items };
    entry.count += 1;
    entry.value += receiptTotal(receipt);
    map.set(key, entry);
  }
  return [...map.entries()]
    .map(([key, entry]) => ({
      key,
      items: entry.items.map((item) => ({ name: item.name, qty: item.qty })),
      count: entry.count,
      avgValue: entry.value / entry.count,
    }))
    .sort((a, b) => b.count - a.count || b.avgValue - a.avgValue);
}

function pairStats(receipts: Receipt[]): PairStat[] {
  const map = new Map<string, { a: string; b: string; count: number }>();
  for (const receipt of receipts) {
    const names = [...new Set(receipt.items.map((item) => item.name))].sort();
    for (let i = 0; i < names.length; i += 1) {
      for (let j = i + 1; j < names.length; j += 1) {
        const key = `${names[i]}\u0000${names[j]}`;
        const entry = map.get(key) ?? { a: names[i], b: names[j], count: 0 };
        entry.count += 1;
        map.set(key, entry);
      }
    }
  }
  const total = receipts.length || 1;
  return [...map.values()]
    .map((entry) => ({ ...entry, support: entry.count / total }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);
}

function customerStats(receipts: Receipt[]): CustomerStat[] {
  const map = new Map<string, Receipt[]>();
  for (const receipt of receipts) {
    const name = receipt.customer.trim() || 'Unassigned guest';
    const list = map.get(name) ?? [];
    list.push(receipt);
    map.set(name, list);
  }

  return [...map.entries()]
    .map(([name, list]) => {
      const spend = list.reduce((sum, receipt) => sum + receiptTotal(receipt), 0);
      const dated = list.slice().sort((a, b) => (a.date < b.date ? 1 : -1));
      const items = itemStats(list);
      const orders = orderStats(list);
      const stores = new Map<string, number>();
      for (const receipt of list) {
        stores.set(receipt.location, (stores.get(receipt.location) ?? 0) + 1);
      }
      const favoriteStore =
        [...stores.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? '—';
      return {
        name,
        orders: list.length,
        spend: Number(spend.toFixed(2)),
        avgBasket: spend / list.length,
        units: list.reduce((sum, receipt) => sum + receiptUnits(receipt), 0),
        favorite: items[0]?.name ?? '—',
        favoriteStore,
        usualOrder:
          orders[0] && orders[0].count > 1
            ? `${orderLabel(orders[0].items)} ×${orders[0].count}`
            : basketLabel(list[0]?.items ?? []),
        lastVisit: dated[0]?.date ?? '',
        firstVisit: dated[dated.length - 1]?.date ?? '',
      };
    })
    .sort((a, b) => b.spend - a.spend);
}

function buildRevenueByDay(receipts: Receipt[]): { date: string; value: number }[] {
  if (receipts.length === 0) return [];
  const days = new Map<string, number>();
  for (const receipt of receipts) {
    days.set(receipt.date, (days.get(receipt.date) ?? 0) + receiptTotal(receipt));
  }
  const dates = [...days.keys()].sort();
  const start = new Date(`${dates[0]}T12:00:00`).getTime();
  const end = new Date(`${dates[dates.length - 1]}T12:00:00`).getTime();
  const span = Math.round((end - start) / dayMs);
  if (span > 180) {
    // Long spans read better as weeks.
    const weeks = new Map<string, number>();
    for (const [date, value] of days) {
      const time = new Date(`${date}T12:00:00`).getTime();
      const weekStart = new Date(start + Math.floor((time - start) / (dayMs * 7)) * dayMs * 7);
      const key = weekStart.toISOString().slice(0, 10);
      weeks.set(key, (weeks.get(key) ?? 0) + value);
    }
    return [...weeks.entries()]
      .sort((a, b) => (a[0] < b[0] ? -1 : 1))
      .map(([date, value]) => ({ date, value: Number(value.toFixed(2)) }));
  }
  const out: { date: string; value: number }[] = [];
  for (let t = start; t <= end; t += dayMs) {
    const date = new Date(t).toISOString().slice(0, 10);
    out.push({ date, value: Number((days.get(date) ?? 0).toFixed(2)) });
  }
  return out;
}

export function computeAnalytics(receipts: Receipt[], filter: Filter): Analytics {
  const scoped = filterReceipts(receipts, filter);
  const revenue = scoped.reduce((sum, receipt) => sum + receiptTotal(receipt), 0);
  const units = scoped.reduce((sum, receipt) => sum + receiptUnits(receipt), 0);
  const customerNames = new Set(
    scoped.map((receipt) => receipt.customer.trim() || 'Unassigned guest'),
  );

  const locationMap = new Map<string, Receipt[]>();
  for (const receipt of scoped) {
    const list = locationMap.get(receipt.location) ?? [];
    list.push(receipt);
    locationMap.set(receipt.location, list);
  }

  const locations: LocationStat[] = [...locationMap.entries()]
    .map(([location, list]) => {
      const items = itemStats(list);
      return {
        location,
        receipts: list.length,
        revenue: Number(list.reduce((sum, r) => sum + receiptTotal(r), 0).toFixed(2)),
        customers: new Set(list.map((r) => r.customer.trim() || 'Unassigned guest')).size,
        topItem: items[0]?.name ?? '—',
        topItemUnits: items[0]?.units ?? 0,
      };
    })
    .sort((a, b) => b.revenue - a.revenue);

  const returning = new Set<string>();
  const seen = new Set<string>();
  for (const receipt of scoped) {
    const name = receipt.customer.trim();
    if (!name) continue;
    if (seen.has(name)) returning.add(name);
    seen.add(name);
  }

  const rangeStart =
    filter.range === 'all'
      ? [...scoped.map((r) => r.date)].sort()[0] ?? ''
      : new Date(Date.now() - Number(filter.range) * dayMs).toISOString().slice(0, 10);

  return {
    receipts: scoped.length,
    revenue: Number(revenue.toFixed(2)),
    avgBasket: scoped.length ? revenue / scoped.length : 0,
    customers: customerNames.size,
    units,
    repeatRate: customerNames.size ? returning.size / customerNames.size : 0,
    locations,
    revenueByDay: buildRevenueByDay(scoped),
    topItems: itemStats(scoped).slice(0, 12),
    topOrders: orderStats(scoped).slice(0, 6),
    topPairs: pairStats(scoped),
    customerRows: customerStats(scoped),
    localItems: itemStats(scoped).slice(0, 8),
    rangeStart,
  };
}

export function orderLabel(items: { name: string; qty: number }[]): string {
  const sorted = [...items].sort(
    (a, b) => b.qty - a.qty || a.name.localeCompare(b.name),
  );
  const shown = sorted.slice(0, 3).map((item) =>
    item.qty > 1 ? `${item.name} ×${item.qty}` : item.name,
  );
  const extra = sorted.length - shown.length;
  return extra > 0 ? `${shown.join(' + ')} +${extra}` : shown.join(' + ');
}

export function availableLocations(receipts: Receipt[]): string[] {
  return [...new Set(receipts.map((receipt) => receipt.location))]
    .filter(Boolean)
    .sort((a, b) => a.localeCompare(b));
}
