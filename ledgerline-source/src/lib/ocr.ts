import { createWorker, type Worker } from 'tesseract.js';
import { parseReceiptText } from './parse';
import type { ParsedReceipt } from './types';

/**
 * OCR runs entirely in the browser through tesseract.js, so receipt images never
 * leave the machine. Two workers are kept warm and shared across the queue.
 */

const POOL_SIZE = 2;

type Slot = {
  worker: Worker | null;
  busy: boolean;
  onProgress: ((ratio: number) => void) | null;
};

const slots: Slot[] = Array.from({ length: POOL_SIZE }, () => ({
  worker: null,
  busy: false,
  onProgress: null,
}));

let creating: Promise<void> | null = null;

async function ensureWorkers() {
  if (creating) return creating;
  creating = (async () => {
    await Promise.all(
      slots.map(async (slot, index) => {
        slot.worker = await createWorker('eng', 1, {
          logger: (message) => {
            if (message.status !== 'recognizing text') return;
            slot.onProgress?.(message.progress ?? 0);
          },
          errorHandler: (error) => console.error(`[ocr worker ${index}]`, error),
        });
      }),
    );
  })();
  return creating;
}

export async function warmUpOcr() {
  await ensureWorkers();
}

export type OcrResult = {
  text: string;
  parsed: ParsedReceipt;
  confidence: number;
};

async function recognise(
  image: File | Blob,
  onProgress?: (ratio: number) => void,
): Promise<OcrResult> {
  await ensureWorkers();

  let slot = slots.find((candidate) => !candidate.busy && candidate.worker);
  while (!slot) {
    await new Promise((resolve) => setTimeout(resolve, 120));
    slot = slots.find((candidate) => !candidate.busy && candidate.worker);
  }

  const active = slot;
  active.busy = true;
  active.onProgress = onProgress ?? null;

  try {
    const { data } = await active.worker!.recognize(image);
    const text = data.text ?? '';
    return {
      text,
      parsed: parseReceiptText(text),
      confidence: Number(((data.confidence ?? 0) / 100).toFixed(2)),
    };
  } finally {
    active.busy = false;
    active.onProgress = null;
    onProgress?.(1);
  }
}

export const ocrImage = recognise;

export async function disposeOcr() {
  await Promise.all(
    slots.map(async (slot) => {
      await slot.worker?.terminate();
      slot.worker = null;
    }),
  );
  creating = null;
}

/**
 * Identity of a receipt's content, tolerant of small OCR differences. Two photos of
 * the same slip share a merchant, a date, a total and a basket.
 */
export function receiptSignature(receipt: {
  merchant: string;
  date: string;
  total: number | null;
  items: { name: string; qty: number }[];
}) {
  const basket = receipt.items
    .map((item) => `${item.name.toLowerCase()}x${item.qty}`)
    .sort()
    .join(',');
  return [
    receipt.merchant.trim().toLowerCase(),
    receipt.date,
    (receipt.total ?? 0).toFixed(2),
    basket,
  ].join('|');
}

/** Cheap fingerprint so re-scanning the same receipt does not create duplicates. */
export function fingerprint(text: string) {
  const normalized = text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  let hash = 5381;
  for (let i = 0; i < normalized.length; i += 1) {
    hash = ((hash << 5) + hash + normalized.charCodeAt(i)) | 0;
  }
  return `fp${(hash >>> 0).toString(36)}${normalized.length.toString(36)}`;
}
