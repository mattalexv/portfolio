import type { ParsedItem, ParsedReceipt } from './types';

/**
 * Heuristic receipt reader. Turns plain OCR text into the handful of fields the
 * analytics layer needs. Receipts vary wildly, so every guess is best-effort and
 * the UI always lets a human correct it before the receipt is saved.
 */

const SKIP_LINE =
  /(sub\s*-?\s*total|^total\b|grand\s*total|amount\s*due|balance\s*due|^tax\b|sales\s*tax|\btax\s*[:@]|cash\b|change\s*due|^change\b|visa|mastercard|amex|discover\b|debit|credit|card\s*#|approval|auth\s*code|tip\b|gratuity|discount|coupon|loyalty|points|thank\s*you|receipt|invoice|order\s*#|server\s*:|cashier|table\s*#|return\s*policy|www\.|https?:|@\w+\.|\(\d{3}\)\s*\d{3}|tel\b|phone)/i;

const PRICE_AT_END = /(?:^|\s)\$?\s*(\d{1,3}(?:,\d{3})*\.\d{2}|\d+\.\d{2})\s*[A-Z*]?\s*$/;
const MONEY_ANYWHERE = /\$?\s*(\d{1,3}(?:,\d{3})*\.\d{2}|\d+\.\d{2})/g;

const cleanLine = (line: string) =>
  line
    .replace(/[|_]/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();

const toAmount = (raw: string) => Number(raw.replace(/[,$\s]/g, ''));

const MONTHS = [
  'jan', 'feb', 'mar', 'apr', 'may', 'jun',
  'jul', 'aug', 'sep', 'oct', 'nov', 'dec',
];

const pad = (n: number) => String(n).padStart(2, '0');

const isoFrom = (y: number, m: number, d: number): string | null => {
  const year = y < 100 ? (y > 70 ? 1900 + y : 2000 + y) : y;
  if (m < 1 || m > 12 || d < 1 || d > 31) return null;
  return `${year}-${pad(m)}-${pad(d)}`;
};

const MONTH_PATTERN =
  'jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t)?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?';

export function findDate(text: string): string | null {
  const iso = text.match(/\b(20\d{2})[-/.](\d{1,2})[-/.](\d{1,2})\b/);
  if (iso) return isoFrom(Number(iso[1]), Number(iso[2]), Number(iso[3]));

  // A day must be separated from its year, otherwise "September 2025" would be
  // read as day 20 of year 25, and "MARKET" could lend its first letters.
  const monthName = text.match(
    new RegExp(
      `\\b(${MONTH_PATTERN})\\b\\.?(?:\\s+|,\\s*)(\\d{1,2})(?:st|nd|rd|th)?(?:,\\s*|\\s+)(\\d{4}|\\d{2})\\b`,
      'i',
    ),
  );
  if (monthName) {
    return isoFrom(
      Number(monthName[3]),
      MONTHS.indexOf(monthName[1].slice(0, 3).toLowerCase()) + 1,
      Number(monthName[2]),
    );
  }

  const dayName = text.match(
    new RegExp(
      `\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(${MONTH_PATTERN})\\b\\.?(?:,\\s*|\\s+)(\\d{4}|\\d{2})\\b`,
      'i',
    ),
  );
  if (dayName) {
    return isoFrom(
      Number(dayName[3]),
      MONTHS.indexOf(dayName[2].slice(0, 3).toLowerCase()) + 1,
      Number(dayName[1]),
    );
  }

  const numeric = text.match(/\b(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})\b/);
  if (numeric) {
    const a = Number(numeric[1]);
    const b = Number(numeric[2]);
    // Ambiguous 05/03/2026: default to month-first (US receipts), unless the
    // first number cannot be a month.
    const monthFirst = a <= 12;
    return monthFirst
      ? isoFrom(Number(numeric[3]), a, b)
      : isoFrom(Number(numeric[3]), b, a);
  }

  return null;
}

function findMerchant(lines: string[]): string {
  const candidates = lines.slice(0, 7);
  for (const line of candidates) {
    const value = line
      .replace(/[*=~#]+/g, ' ')
      .replace(/\s{2,}/g, ' ')
      .trim();
    if (value.length < 3 || value.length > 42) continue;
    if (!/[a-z]{3}/i.test(value)) continue;
    if (/\d{3,}/.test(value)) continue;
    if (SKIP_LINE.test(value)) continue;
    if (/^[\d\s\-/.,:]+$/.test(value)) continue;
    return value.replace(/[\s.,:-]+$/, '');
  }
  return lines.find((line) => line.trim().length > 2)?.trim() ?? 'Unknown merchant';
}

function findLocation(text: string, lines: string[]): string {
  const store = text.match(/store\s*#?\s*(\d{1,4})/i);
  const cityState = lines.find((line) =>
    /^[A-Za-z .'-]{2,28},\s*(?:[A-Z]{2}|[A-Z][a-z]+)\b/.test(line.trim()),
  );
  if (cityState) return cityState.trim().replace(/\s{2,}/g, ' ');
  const branch = lines.find((line) => /^[A-Za-z .'-]{3,26}\s*#\s*\d{1,4}$/.test(line.trim()));
  if (branch) return branch.trim();
  if (store) return `Store #${store[1]}`;
  return 'Unknown';
}

function findCustomer(text: string): string {
  const labelled = text.match(
    /(?:customer|client|member|guest|account|name)\s*(?:name)?\s*[:#-]\s*([A-Za-z][A-Za-z .'-]{1,38})/i,
  );
  if (labelled) {
    const value = labelled[1].replace(/\s{2,}/g, ' ').trim();
    if (value.split(/\s+/).length <= 4 && !/^(receipt|invoice|order|total)$/i.test(value)) {
      return titleCase(value);
    }
  }
  const thankYou = text.match(/thanks?,?\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)/);
  if (thankYou) return titleCase(thankYou[1]);
  return '';
}

export function titleCase(input: string): string {
  return input
    .toLowerCase()
    .replace(/\b[a-z]/g, (c) => c.toUpperCase())
    .replace(/\bMc([a-z])/g, (_m, c: string) => `Mc${c.toUpperCase()}`);
}

function looksLikeItemName(name: string): boolean {
  const letters = name.replace(/[^A-Za-z]/g, '');
  if (letters.length < 2) return false;
  if (/^\$/.test(name)) return false;
  if (SKIP_LINE.test(name)) return false;
  if (/^\d+$/.test(name)) return false;
  return true;
}

export function parseItemLine(rawLine: string): ParsedItem | null {
  const line = cleanLine(rawLine);
  if (line.length < 3) return null;
  if (SKIP_LINE.test(line)) return null;
  if (!/\d/.test(line)) return null;

  const priceMatch = line.match(PRICE_AT_END);
  if (!priceMatch) return null;

  const price = toAmount(priceMatch[1]);
  if (!Number.isFinite(price) || price <= 0) return null;

  let name = line.slice(0, line.length - priceMatch[0].length).trim();
  name = name
    .replace(/^[-*.\s]+/, '')
    .replace(/\s*[.·]{2,}\s*$/, '')
    .replace(/\s+[A-Z*]$/, '')
    .trim();

  // Quantity markers: "2 x Latte", "2x Latte", "LATTE x2", or a bare leading count.
  let qty = 1;
  const leadingQty = name.match(/^(\d{1,2})\s*[xX@]\s*(.+)$/);
  if (leadingQty) {
    qty = Number(leadingQty[1]) || 1;
    name = leadingQty[2].trim();
  } else {
    const trailingQty = name.match(/^(.+?)\s+[xX]\s*(\d{1,2})$/);
    if (trailingQty) {
      name = trailingQty[1].trim();
      qty = Number(trailingQty[2]) || 1;
    } else {
      const bareQty = name.match(/^(\d{1,2})\s+(?=[A-Za-z]{2,})(.+)$/);
      if (bareQty) {
        qty = Number(bareQty[1]) || 1;
        name = bareQty[2].trim();
      }
    }
  }

  name = name
    .replace(/\b\d{4,}\b/g, ' ')
    .replace(/^[\d\s#*-]+/, '')
    .replace(/\s{2,}/g, ' ')
    .trim();

  if (!looksLikeItemName(name) || name.length > 60) return null;

  return { name: titleCase(name), qty: Math.min(qty, 99), price };
}

function findTotals(lines: string[]) {
  let subtotal: number | null = null;
  let tax: number | null = null;
  let total: number | null = null;

  for (const line of lines) {
    if (/sub\s*-?\s*total/i.test(line) && subtotal === null) {
      const nums = line.match(MONEY_ANYWHERE);
      if (nums?.length) subtotal = toAmount(nums[nums.length - 1]);
      continue;
    }
    if (/\b(grand\s*total|total|amount\s*due|balance)\b/i.test(line) && total === null) {
      const nums = line.match(MONEY_ANYWHERE);
      if (nums?.length) total = toAmount(nums[nums.length - 1]);
      continue;
    }
    if (/\b(tax|vat|gst)\b/i.test(line) && tax === null) {
      const nums = line.match(MONEY_ANYWHERE);
      if (nums?.length) tax = toAmount(nums[nums.length - 1]);
    }
  }

  return { subtotal, tax, total };
}

export function parseReceiptText(rawText: string): ParsedReceipt {
  const text = rawText.replace(/\r/g, '');
  const lines = text
    .split('\n')
    .map(cleanLine)
    .filter((line) => line.length > 0);

  const { subtotal, tax, total } = findTotals(lines);
  const items: ParsedItem[] = [];
  for (const line of lines) {
    const item = parseItemLine(line);
    if (item) items.push(item);
  }

  const merchant = findMerchant(lines);
  const location = findLocation(text, lines);
  const customer = findCustomer(text);
  const date = findDate(text) ?? new Date().toISOString().slice(0, 10);

  const itemsSum = items.reduce((sum, item) => sum + item.price, 0);
  const resolvedTotal = total ?? (itemsSum > 0 ? itemsSum : 0);

  const signals: Array<[boolean, number]> = [
    [merchant !== 'Unknown merchant', 0.2],
    [findDate(text) !== null, 0.15],
    [total !== null, 0.2],
    [items.length >= 2, 0.25],
    [customer !== '', 0.1],
    [location !== 'Unknown', 0.1],
  ];
  const confidence =
    signals.reduce((acc, [hit, weight]) => acc + (hit ? weight : 0), 0) /
    signals.reduce((acc, [, weight]) => acc + weight, 0);

  return {
    merchant,
    location,
    customer,
    date,
    items,
    subtotal: subtotal ?? (itemsSum > 0 ? Number(itemsSum.toFixed(2)) : null),
    tax,
    total: resolvedTotal,
    confidence: Number(confidence.toFixed(2)),
  };
}
