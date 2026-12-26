export const DEMO_TOTAL_LIMIT = 10;
export const DEMO_UPLOAD_LIMIT = 5;
const KEY = 'ledgerline.demo.quota.v1';
export type DemoQuota = { total: number; uploads: number };
const zero = (): DemoQuota => ({ total: 0, uploads: 0 });
export function loadDemoQuota(): DemoQuota {
  try {
    const data = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (!data || !Number.isInteger(data.total) || !Number.isInteger(data.uploads) || data.total < 0 || data.uploads < 0) return zero();
    return { total: Math.min(data.total, DEMO_TOTAL_LIMIT), uploads: Math.min(data.uploads, DEMO_UPLOAD_LIMIT) };
  } catch { return zero(); }
}
export function reserveDemo(current: DemoQuota, requested: number, upload: boolean) {
  const allowed = Math.max(0, Math.min(requested, DEMO_TOTAL_LIMIT - current.total, upload ? DEMO_UPLOAD_LIMIT - current.uploads : DEMO_TOTAL_LIMIT));
  const next = { total: current.total + allowed, uploads: current.uploads + (upload ? allowed : 0) };
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* Still enforce in memory for this session. */ }
  return { allowed, next };
}
