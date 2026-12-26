import { useEffect, useMemo, useState } from 'react';
import type { Receipt } from './lib/types';
import { clearReceipts, download, loadReceipts, saveReceipts, toCsv } from './lib/storage';
import { ScanView } from './views/ScanView';
import { AnalyticsView } from './views/AnalyticsView';
import { ReceiptsView } from './views/ReceiptsView';
import { ChartIcon, DownloadIcon, ListIcon, ScanIcon } from './components/icons';
import { num, usdCompact } from './lib/format';

type View = 'analytics' | 'scan' | 'receipts';

const VIEW_META: Record<View, { eyebrow: string; title: string }> = {
  analytics: {
    eyebrow: 'Order intelligence',
    title: 'What your customers actually buy',
  },
  scan: {
    eyebrow: 'Receipt capture',
    title: 'Scan receipts into the ledger',
  },
  receipts: {
    eyebrow: 'The ledger',
    title: 'Every receipt, one line each',
  },
};

export default function App() {
  const [receipts, setReceipts] = useState<Receipt[]>(() => loadReceipts());
  const [view, setView] = useState<View>('scan');
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    const result = saveReceipts(receipts);
    if (!result.ok && result.error) setNotice(result.error);
  }, [receipts]);

  const customers = useMemo(
    () => new Set(receipts.map((receipt) => receipt.customer.trim()).filter(Boolean)).size,
    [receipts],
  );

  const revenue = useMemo(
    () => receipts.reduce((sum, receipt) => sum + receipt.total, 0),
    [receipts],
  );

  const addReceipt = (receipt: Receipt) => setReceipts((current) => [receipt, ...current]);

  const updateReceipt = (receipt: Receipt) =>
    setReceipts((current) => current.map((item) => (item.id === receipt.id ? receipt : item)));

  const deleteReceipt = (id: string) =>
    setReceipts((current) => current.filter((item) => item.id !== id));

  const deleteAll = () => {
    clearReceipts();
    setReceipts([]);
    setNotice('All receipts cleared from this browser.');
  };

  const meta = VIEW_META[view];

  return (
    <div className="shell">
      <aside className="rail">
        <div className="brand">
          <span className="brand-mark">L</span>
          <div>
            <strong>Ledgerline</strong>
            <small>receipt intelligence</small>
          </div>
        </div>

        <nav className="nav" aria-label="Sections">
          <p className="nav-label">Workspace</p>
          <button
            className={`nav-item${view === 'analytics' ? ' is-active' : ''}`}
            onClick={() => setView('analytics')}
            aria-current={view === 'analytics'}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
              <ChartIcon /> Analytics
            </span>
          </button>
          <button
            className={`nav-item${view === 'scan' ? ' is-active' : ''}`}
            onClick={() => setView('scan')}
            aria-current={view === 'scan'}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
              <ScanIcon /> Scan receipts
            </span>
            {receipts.length > 0 ? <span className="count">{receipts.length}</span> : null}
          </button>
          <button
            className={`nav-item${view === 'receipts' ? ' is-active' : ''}`}
            onClick={() => setView('receipts')}
            aria-current={view === 'receipts'}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
              <ListIcon /> Receipts
            </span>
          </button>
        </nav>

        <div className="rail-foot">
          <a href="../">Back to Matthew's portfolio</a>
          <dl>
            <div>
              <dt>Receipts</dt>
              <dd>{num(receipts.length)}</dd>
            </div>
            <div>
              <dt>Customers</dt>
              <dd>{num(customers)}</dd>
            </div>
            <div>
              <dt>Recorded sales</dt>
              <dd>{usdCompact(revenue)}</dd>
            </div>
          </dl>
          <p>Saved in this browser only — export a CSV for a copy.</p>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div>
            <p className="eyebrow">{meta.eyebrow}</p>
            <h1>{meta.title}</h1>
          </div>
          <div className="topbar-actions">
            <button
              className="btn"
              onClick={() =>
                download(
                  `ledgerline-${new Date().toISOString().slice(0, 10)}.csv`,
                  toCsv(receipts),
                  'text/csv',
                )
              }
              disabled={receipts.length === 0}
            >
              <DownloadIcon className="" /> Export CSV
            </button>
            {view !== 'scan' ? (
              <button className="btn btn-primary" onClick={() => setView('scan')}>
                <ScanIcon className="" /> Scan receipts
              </button>
            ) : (
              <button className="btn" onClick={() => setView('analytics')}>
                <ChartIcon className="" /> View analytics
              </button>
            )}
          </div>
        </header>

        {notice ? (
          <div className="row-between" style={{ marginBottom: 16 }}>
            <div className="alert" style={{ flex: 1 }}>
              {notice}
            </div>
            <button className="btn btn-sm btn-ghost" onClick={() => setNotice(null)}>
              Dismiss
            </button>
          </div>
        ) : null}

        {view === 'analytics' ? (
          <AnalyticsView receipts={receipts} onGoScan={() => setView('scan')} />
        ) : null}

        {view === 'scan' ? <ScanView receipts={receipts} onAdd={addReceipt} /> : null}

        {view === 'receipts' ? (
          <ReceiptsView
            receipts={receipts}
            onAdd={addReceipt}
            onUpdate={updateReceipt}
            onDelete={deleteReceipt}
            onDeleteAll={deleteAll}
          />
        ) : null}
      </main>
    </div>
  );
}
