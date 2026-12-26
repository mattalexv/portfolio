import { useMemo, useState } from 'react';
import { longDate, num, usd } from '../lib/format';
import type { Receipt } from '../lib/types';
import { emptyReceipt, uid } from '../lib/types';
import { toCsv, download } from '../lib/storage';
import { ReceiptEditor, type ReceiptDraft } from '../components/ReceiptEditor';
import { DownloadIcon, PlusIcon } from '../components/icons';

type SourceFilter = 'all' | 'ocr' | 'manual';

const SOURCES: { id: SourceFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'ocr', label: 'Scanned' },
  { id: 'manual', label: 'Manual' },
];

const draftOf = (receipt: Receipt): ReceiptDraft => {
  const draft: Partial<Receipt> = { ...receipt };
  delete draft.id;
  delete draft.createdAt;
  return draft as ReceiptDraft;
};

export function ReceiptsView({
  receipts,
  onAdd,
  onUpdate,
  onDelete,
  onDeleteAll,
}: {
  receipts: Receipt[];
  onAdd: (receipt: Receipt) => void;
  onUpdate: (receipt: Receipt) => void;
  onDelete: (id: string) => void;
  onDeleteAll: () => void;
}) {
  const [query, setQuery] = useState('');
  const [source, setSource] = useState<SourceFilter>('all');
  const [editing, setEditing] = useState<Receipt | null>(null);
  const [creating, setCreating] = useState<ReceiptDraft | null>(null);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return receipts
      .filter((receipt) => (source === 'all' ? true : receipt.source === source))
      .filter((receipt) => {
        if (!needle) return true;
        const haystack = [
          receipt.merchant,
          receipt.location,
          receipt.customer,
          receipt.date,
          ...receipt.items.map((item) => item.name),
        ]
          .join(' ')
          .toLowerCase();
        return haystack.includes(needle);
      })
      .slice()
      .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  }, [receipts, query, source]);

  const knownCustomers = [
    ...new Set(receipts.map((receipt) => receipt.customer).filter(Boolean)),
  ].sort();
  const knownLocations = [...new Set(receipts.map((receipt) => receipt.location))].sort();

  const total = filtered.reduce((sum, receipt) => sum + receipt.total, 0);

  return (
    <>
      <div className="filters">
        <div className="chip-row">
          {SOURCES.map((option) => (
            <button
              key={option.id}
              className={`chip${source === option.id ? ' is-active' : ''}`}
              onClick={() => setSource(option.id)}
            >
              {option.label}
            </button>
          ))}
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search merchant, customer, item…"
            aria-label="Search receipts"
            style={{
              padding: '6px 10px',
              border: '1px solid var(--line-strong)',
              borderRadius: 3,
              background: 'var(--panel)',
              fontSize: 12.5,
              minWidth: 220,
            }}
          />
        </div>
        <div className="chip-row">
          <button
            className="btn btn-sm"
            onClick={() =>
              download(
                `ledgerline-items-${new Date().toISOString().slice(0, 10)}.csv`,
                toCsv(filtered),
                'text/csv',
              )
            }
            disabled={filtered.length === 0}
          >
            <DownloadIcon className="" /> Line items CSV
          </button>
          <button
            className="btn btn-sm"
            onClick={() =>
              download(
                `ledgerline-receipts-${new Date().toISOString().slice(0, 10)}.json`,
                JSON.stringify(filtered, null, 2),
                'application/json',
              )
            }
            disabled={filtered.length === 0}
          >
            JSON
          </button>
          <button
            className="btn btn-sm btn-primary"
            onClick={() => setCreating({ ...emptyReceipt(), source: 'manual' })}
          >
            <PlusIcon className="" /> Add receipt
          </button>
        </div>
      </div>

      {receipts.length === 0 ? (
        <div className="empty">
          <h2>The ledger is empty</h2>
          <p>Scan receipt photos, or add one by hand when a receipt is paper-only.</p>
          <div className="empty-actions">
            <button className="btn" onClick={() => setCreating({ ...emptyReceipt(), source: 'manual' })}>
              Add one by hand
            </button>
          </div>
        </div>
      ) : (
        <section className="panel">
          <div className="panel-head">
            <h2>
              {num(filtered.length)} receipt{filtered.length === 1 ? '' : 's'}
            </h2>
            <p>
              {usd(total)} · tap a row to correct an OCR read
            </p>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Merchant</th>
                  <th>Location</th>
                  <th>Customer</th>
                  <th>Items</th>
                  <th>Total</th>
                  <th>Source</th>
                  <th aria-label="Actions" />
                </tr>
              </thead>
              <tbody>
                {filtered.map((receipt) => (
                  <tr
                    key={receipt.id}
                    className="is-clickable"
                    onClick={() => setEditing(receipt)}
                  >
                    <td className="num muted">{longDate(receipt.date)}</td>
                    <td>{receipt.merchant}</td>
                    <td className="muted">{receipt.location}</td>
                    <td>{receipt.customer || <span className="muted">Unassigned</span>}</td>
                    <td className="num">{receipt.items.length}</td>
                    <td className="num">{usd(receipt.total)}</td>
                    <td>
                      <span className={`badge ${receipt.source}`}>
                        {receipt.source === 'ocr' ? `${Math.round(receipt.confidence * 100)}%` : receipt.source}
                      </span>
                    </td>
                    <td>
                      <button
                        className="icon-btn"
                        aria-label={`Delete receipt from ${receipt.merchant}`}
                        onClick={(event) => {
                          event.stopPropagation();
                          onDelete(receipt.id);
                        }}
                      >
                        ✕
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {filtered.length === 0 ? (
            <p className="note" style={{ marginTop: 14 }}>
              Nothing matches that search.
            </p>
          ) : null}
        </section>
      )}

      {receipts.length > 0 ? (
        <div className="row-between" style={{ marginTop: 16 }}>
          <span className="note">
            Stored in this browser only. Clear it any time — export first if you need the data.
          </span>
          <button
            className="btn btn-sm btn-danger"
            onClick={() => {
              if (window.confirm(`Delete all ${receipts.length} receipts from this browser?`)) {
                onDeleteAll();
              }
            }}
          >
            Delete all receipts
          </button>
        </div>
      ) : null}

      {editing ? (
        <ReceiptEditor
          draft={draftOf(editing)}
          title="Edit receipt"
          subtitle={`${editing.merchant} · ${longDate(editing.date)}`}
          saveLabel="Save changes"
          knownCustomers={knownCustomers}
          knownLocations={knownLocations}
          onSave={(value) => {
            onUpdate({ ...value, id: editing.id, createdAt: editing.createdAt });
            setEditing(null);
          }}
          onCancel={() => setEditing(null)}
          onDelete={() => {
            onDelete(editing.id);
            setEditing(null);
          }}
        />
      ) : null}

      {creating ? (
        <ReceiptEditor
          draft={creating}
          title="Add a receipt"
          subtitle="Type it in when the photo is unreadable or the receipt is on paper only."
          saveLabel="Add receipt"
          knownCustomers={knownCustomers}
          knownLocations={knownLocations}
          onSave={(value) => {
            onAdd({ ...value, id: uid(), createdAt: new Date().toISOString() });
            setCreating(null);
          }}
          onCancel={() => setCreating(null)}
        />
      ) : null}
    </>
  );
}
