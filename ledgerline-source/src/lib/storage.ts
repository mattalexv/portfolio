import type { Receipt } from './types';

const KEY = 'ledgerline.receipts.v1';

export function loadReceipts(): Receipt[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed as Receipt[];
  } catch (error) {
    console.warn('Could not read saved receipts', error);
    return [];
  }
}

export function saveReceipts(receipts: Receipt[]): { ok: boolean; error?: string } {
  try {
    localStorage.setItem(KEY, JSON.stringify(receipts));
    return { ok: true };
  } catch (error) {
    console.warn('Could not save receipts', error);
    return {
      ok: false,
      error:
        error instanceof Error && /quota/i.test(error.message)
          ? 'Browser storage is full. Export a CSV and remove older receipts.'
          : 'Receipts could not be saved in this browser.',
    };
  }
}

export function clearReceipts() {
  localStorage.removeItem(KEY);
}

export function toCsv(receipts: Receipt[]): string {
  const header = [
    'receipt_id',
    'date',
    'merchant',
    'location',
    'customer',
    'item',
    'qty',
    'line_total',
    'receipt_total',
    'source',
    'ocr_confidence',
  ];
  const escape = (value: string | number) => {
    // Prevent spreadsheet applications from executing untrusted receipt text as formulas.
    const text = typeof value === 'string' && /^[\s\u0000-\u001f]*[=+\-@]/.test(value)
      ? `'${value}` : String(value);
    return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  const rows: string[] = [header.join(',')];
  for (const receipt of receipts) {
    const items =
      receipt.items.length > 0
        ? receipt.items
        : [{ id: '', name: '', qty: 0, price: 0 }];
    for (const item of items) {
      rows.push(
        [
          receipt.id,
          receipt.date,
          receipt.merchant,
          receipt.location,
          receipt.customer,
          item.name,
          item.qty,
          item.price.toFixed(2),
          receipt.total.toFixed(2),
          receipt.source,
          receipt.confidence.toFixed(2),
        ]
          .map(escape)
          .join(','),
      );
    }
  }
  return rows.join('\n');
}

export function download(filename: string, content: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
