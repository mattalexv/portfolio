import { useEffect, useState } from 'react';
import { longDate } from '../lib/format';
import { titleCase } from '../lib/parse';
import type { Receipt, ReceiptItem } from '../lib/types';
import { uid } from '../lib/types';

export type ReceiptDraft = Omit<Receipt, 'id' | 'createdAt'>;

const itemsTotal = (items: ReceiptItem[]) =>
  Number(items.reduce((sum, item) => sum + item.price, 0).toFixed(2));

export function ReceiptEditor({
  draft,
  title,
  subtitle,
  saveLabel,
  knownCustomers,
  knownLocations,
  onSave,
  onCancel,
  onDelete,
}: {
  draft: ReceiptDraft;
  title: string;
  subtitle?: string;
  saveLabel: string;
  knownCustomers: string[];
  knownLocations: string[];
  onSave: (draft: ReceiptDraft) => void;
  onCancel: () => void;
  onDelete?: () => void;
}) {
  const [form, setForm] = useState<ReceiptDraft>(draft);
  const [showRaw, setShowRaw] = useState(false);

  useEffect(() => {
    setForm(draft);
    setShowRaw(false);
    // Re-seed whenever a different receipt is opened.
  }, [draft]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onCancel]);

  const patch = (changes: Partial<ReceiptDraft>) =>
    setForm((current) => ({ ...current, ...changes }));

  const patchItem = (id: string, changes: Partial<ReceiptItem>) =>
    setForm((current) => ({
      ...current,
      items: current.items.map((item) => (item.id === id ? { ...item, ...changes } : item)),
    }));

  const addItem = () =>
    setForm((current) => ({
      ...current,
      items: [...current.items, { id: uid(), name: '', qty: 1, price: 0 }],
    }));

  const removeItem = (id: string) =>
    setForm((current) => ({
      ...current,
      items: current.items.filter((item) => item.id !== id),
    }));

  const linesTotal = itemsTotal(form.items);
  const total = form.total > 0 ? form.total : Number((linesTotal + (form.tax ?? 0)).toFixed(2));

  const submit = () => {
    const items = form.items.filter((item) => item.name.trim().length > 0);
    const subtotal = linesTotal || form.subtotal || 0;
    onSave({
      ...form,
      merchant: form.merchant.trim() || 'Unknown merchant',
      location: form.location.trim() || 'Unknown',
      customer: form.customer.trim(),
      items,
      subtotal,
      total: form.total > 0 ? form.total : Number((subtotal + (form.tax ?? 0)).toFixed(2)),
    });
  };

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onCancel();
      }}
    >
      <div className="modal" role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-head">
          <div>
            <h2>{title}</h2>
            <p>{subtitle}</p>
          </div>
          <button className="icon-btn" onClick={onCancel} aria-label="Close">
            ✕
          </button>
        </div>

        <div className="modal-body">
          <div className="field-grid">
            <div className="field full">
              <label htmlFor="merchant">Merchant</label>
              <input
                id="merchant"
                value={form.merchant}
                onChange={(event) => patch({ merchant: event.target.value })}
                placeholder="Harrow & Sons Market"
              />
            </div>
            <div className="field">
              <label htmlFor="customer">Customer</label>
              <input
                id="customer"
                list="known-customers"
                value={form.customer}
                onChange={(event) => patch({ customer: event.target.value })}
                placeholder="Who placed the order"
              />
              <datalist id="known-customers">
                {knownCustomers.map((name) => (
                  <option key={name} value={name} />
                ))}
              </datalist>
            </div>
            <div className="field">
              <label htmlFor="location">Store / location</label>
              <input
                id="location"
                list="known-locations"
                value={form.location}
                onChange={(event) => patch({ location: event.target.value })}
                placeholder="Mission St, SF"
              />
              <datalist id="known-locations">
                {knownLocations.map((name) => (
                  <option key={name} value={name} />
                ))}
              </datalist>
            </div>
            <div className="field">
              <label htmlFor="date">Date</label>
              <input
                id="date"
                type="date"
                value={form.date}
                onChange={(event) => patch({ date: event.target.value })}
              />
            </div>
            <div className="field">
              <label htmlFor="tax">Tax</label>
              <input
                id="tax"
                type="number"
                step="0.01"
                value={form.tax ?? ''}
                onChange={(event) =>
                  patch({ tax: event.target.value === '' ? null : Number(event.target.value) })
                }
                placeholder="0.00"
              />
            </div>
          </div>

          <div className="stack" style={{ gap: 8 }}>
            <div className="row-between">
              <span
                style={{
                  fontSize: 10.5,
                  letterSpacing: '0.1em',
                  textTransform: 'uppercase',
                  color: 'var(--muted)',
                }}
              >
                Line items
              </span>
              <button className="btn btn-sm" onClick={addItem} type="button">
                Add item
              </button>
            </div>

            {form.items.length === 0 ? (
              <p className="note">
                No line items detected. Add them by hand, or save the receipt and keep only the
                order total.
              </p>
            ) : (
              <div className="items-editor">
                <div className="items-head">
                  <span>Item</span>
                  <span>Qty</span>
                  <span>Line total</span>
                  <span />
                </div>
                {form.items.map((item) => (
                  <div className="items-row" key={item.id}>
                    <input
                      value={item.name}
                      onChange={(event) => patchItem(item.id, { name: titleCase(event.target.value) })}
                      placeholder="Item name"
                    />
                    <input
                      className="num-input"
                      type="number"
                      min="1"
                      value={item.qty}
                      onChange={(event) =>
                        patchItem(item.id, { qty: Math.max(1, Number(event.target.value) || 1) })
                      }
                    />
                    <input
                      className="num-input"
                      type="number"
                      step="0.01"
                      value={item.price}
                      onChange={(event) =>
                        patchItem(item.id, { price: Number(event.target.value) || 0 })
                      }
                    />
                    <button
                      className="icon-btn"
                      onClick={() => removeItem(item.id)}
                      aria-label={`Remove ${item.name || 'item'}`}
                      type="button"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="receipt-total-line">
              <span>
                Order total
                <span className="note"> · items {longDate(form.date)}</span>
              </span>
              <strong>{total.toFixed(2)}</strong>
            </div>

            <div className="field">
              <label htmlFor="total">Receipt total (edit if OCR misread it)</label>
              <input
                id="total"
                type="number"
                step="0.01"
                value={form.total || ''}
                onChange={(event) =>
                  patch({ total: event.target.value === '' ? 0 : Number(event.target.value) })
                }
                placeholder={total.toFixed(2)}
              />
            </div>
          </div>

          {form.rawText ? (
            <div className="stack" style={{ gap: 8 }}>
              <button className="raw-toggle" onClick={() => setShowRaw((value) => !value)}>
                {showRaw ? 'Hide' : 'Show'} OCR text
              </button>
              {showRaw ? (
                <>
                  <textarea
                    value={form.rawText}
                    onChange={(event) => patch({ rawText: event.target.value })}
                    spellCheck={false}
                  />
                  <p className="note">
                    Raw text stays with the receipt so you can re-check a field later.
                  </p>
                </>
              ) : null}
            </div>
          ) : null}
        </div>

        <div className="modal-foot">
          <div>
            {onDelete ? (
              <button className="btn btn-sm btn-danger" onClick={onDelete}>
                Delete receipt
              </button>
            ) : (
              <span className="confidence">
                OCR confidence
                <i>
                  <b style={{ width: `${Math.round(form.confidence * 100)}%` }} />
                </i>
                {Math.round(form.confidence * 100)}%
              </span>
            )}
          </div>
          <div className="right">
            <button className="btn" onClick={onCancel}>
              Cancel
            </button>
            <button className="btn btn-primary" onClick={submit}>
              {saveLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
