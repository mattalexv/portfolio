export type ReceiptItem = {
  id: string;
  name: string;
  qty: number;
  price: number;
};

export type ReceiptSource = 'ocr' | 'manual';

export type Receipt = {
  id: string;
  merchant: string;
  location: string;
  customer: string;
  /** ISO date, yyyy-mm-dd */
  date: string;
  items: ReceiptItem[];
  subtotal: number | null;
  tax: number | null;
  total: number;
  source: ReceiptSource;
  confidence: number;
  rawText: string;
  createdAt: string;
};

export type ParsedItem = {
  name: string;
  qty: number;
  price: number;
};

export type ParsedReceipt = {
  merchant: string;
  location: string;
  customer: string;
  date: string;
  items: ParsedItem[];
  subtotal: number | null;
  tax: number | null;
  total: number | null;
  confidence: number;
};

export const emptyReceipt = (): Omit<Receipt, 'id' | 'createdAt'> => ({
  merchant: 'Unknown merchant',
  location: 'Unknown',
  customer: '',
  date: new Date().toISOString().slice(0, 10),
  items: [],
  subtotal: null,
  tax: null,
  total: 0,
  source: 'manual',
  confidence: 0,
  rawText: '',
});

export const uid = () =>
  `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
