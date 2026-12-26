import { useEffect, useMemo, useRef, useState } from 'react';
import type { Receipt } from './lib/types';
import { loadReceipts, saveReceipts } from './lib/storage';
import { ScanView } from './views/ScanView';
import { AnalyticsView } from './views/AnalyticsView';
import { ChartIcon, ScanIcon } from './components/icons';
import { num, usdCompact } from './lib/format';
import { DEMO_TOTAL_LIMIT, DEMO_UPLOAD_LIMIT, loadDemoQuota, reserveDemo } from './lib/demoQuota';

type View = 'analytics' | 'scan';

const VIEW_META: Record<View, { eyebrow: string; title: string }> = {
  analytics: {
    eyebrow: 'Order intelligence',
    title: 'What your customers actually buy',
  },
  scan: {
    eyebrow: 'Receipt capture',
    title: 'Scan receipts into the ledger',
  },
};

export default function App() {
  const [introOpen, setIntroOpen] = useState(true);
  const [scanBusy, setScanBusy] = useState(false);
  const [quota, setQuota] = useState(loadDemoQuota);
  const quotaRef = useRef(quota);
  const reserve = (requested: number, upload: boolean) => {
    const result = reserveDemo(quotaRef.current, requested, upload);
    quotaRef.current = result.next; setQuota(result.next); return result.allowed;
  };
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

  const meta = VIEW_META[view];

  return (
    <div className="shell">
      {introOpen && <div className="modal-backdrop demo-backdrop"><div className="modal demo-intro" role="dialog" aria-modal="true" aria-labelledby="demo-title" aria-describedby="demo-description"><div className="modal-head"><div><p className="eyebrow">Portfolio preview</p><h2 id="demo-title">THIS IS A DEMO</h2></div></div><div className="modal-body"><p id="demo-description">Try up to 10 scans, including the example, with no more than 5 uploaded photos. Every submitted image counts, including failed and duplicate scans. Review results and use Show stats to explore them. Your receipts stay in this browser.</p></div><div className="modal-foot"><button className="btn btn-primary" autoFocus onClick={() => setIntroOpen(false)}>Start demo</button></div></div></div>}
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
            disabled={scanBusy}
            onClick={() => setView('analytics')}
            aria-current={view === 'analytics'}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
              <ChartIcon /> Show stats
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
          <p>Demo · {quota.total}/{DEMO_TOTAL_LIMIT} scans · {quota.uploads}/{DEMO_UPLOAD_LIMIT} uploads. Saved in this browser only.</p>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div>
            <p className="eyebrow">{meta.eyebrow}</p>
            <h1>{meta.title}</h1>
          </div>
          <div className="topbar-actions">
            {view !== 'scan' ? (
              <button className="btn btn-primary" onClick={() => setView('scan')}>
                <ScanIcon className="" /> Scan receipts
              </button>
            ) : (
              <button className="btn" disabled={scanBusy} onClick={() => setView('analytics')}>
                <ChartIcon className="" /> Show stats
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

        {view === 'scan' ? <ScanView receipts={receipts} onAdd={addReceipt} quota={quota} reserve={reserve} onShowStats={() => setView('analytics')} onBusyChange={setScanBusy} /> : null}
      </main>
    </div>
  );
}
