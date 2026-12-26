import { useMemo, useState } from 'react';
import { AreaChart, BarList } from '../components/Charts';
import {
  availableLocations,
  computeAnalytics,
  orderLabel,
  type DateRange,
  type Filter,
} from '../lib/analytics';
import { initials, longDate, num, pct, relativeDays, shortDate, usd, usdCompact } from '../lib/format';
import type { Receipt } from '../lib/types';

const RANGES: { id: DateRange; label: string }[] = [
  { id: '30', label: '30 days' },
  { id: '90', label: '90 days' },
  { id: '365', label: '12 months' },
  { id: 'all', label: 'All time' },
];

export function AnalyticsView({
  receipts,
  onGoScan,
}: {
  receipts: Receipt[];
  onGoScan: () => void;
}) {
  const [location, setLocation] = useState('all');
  const [range, setRange] = useState<DateRange>('90');
  const [localScope, setLocalScope] = useState<string | null>(null);

  const locations = useMemo(() => availableLocations(receipts), [receipts]);

  const filter: Filter = useMemo(() => ({ location, range }), [location, range]);
  const a = useMemo(() => computeAnalytics(receipts, filter), [receipts, filter]);

  const activeLocalScope =
    localScope && locations.includes(localScope)
      ? localScope
      : a.locations[0]?.location ?? locations[0] ?? 'all';

  const local = useMemo(
    () => computeAnalytics(receipts, { location: activeLocalScope, range }),
    [receipts, activeLocalScope, range],
  );

  const peak = a.revenueByDay.reduce(
    (best, point) => (point.value > best.value ? point : best),
    { date: '', value: 0 },
  );

  const topOrder = a.topOrders[0];
  const insights = useMemo(() => {
    const lines: string[] = [];
    if (topOrder && topOrder.count > 1) {
      lines.push(
        `“${orderLabel(topOrder.items)}” is the most repeated basket — ${topOrder.count} orders at ${usd(topOrder.avgValue)} average.`,
      );
    }
    if (a.topPairs[0]) {
      lines.push(
        `${a.topPairs[0].a} and ${a.topPairs[0].b} land in the same basket ${pct(a.topPairs[0].support)} of the time.`,
      );
    }
    if (a.locations[0]) {
      const share = a.revenue ? a.locations[0].revenue / a.revenue : 0;
      lines.push(
        `${a.locations[0].location} drives ${pct(share)} of sales; its local best seller is ${a.locations[0].topItem}.`,
      );
    }
    if (a.customerRows[0] && a.customerRows[0].orders > 1) {
      lines.push(
        `${a.customerRows[0].name} is the best customer: ${usd(a.customerRows[0].spend)} across ${a.customerRows[0].orders} orders.`,
      );
    }
    if (a.topItems[3]) {
      lines.push(
        `Beyond the top three, the long tail still adds ${num(a.units)} units across ${num(a.topItems.length)} tracked items.`,
      );
    }
    return lines.slice(0, 4);
  }, [a, topOrder]);

  if (receipts.length === 0) {
    return (
      <div className="empty">
        <h2>No receipts yet</h2>
        <p>
          Nothing is pre-loaded — every number on this page comes from receipts you scan. Add your
          first stack and Ledgerline will read the merchant, customer and line items, then show
          which orders repeat and what sells best in each store.
        </p>
        <div className="empty-actions">
          <button className="btn btn-primary" onClick={onGoScan}>
            Scan receipts
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="filters">
        <div className="chip-row">
          <button
            className={`chip${location === 'all' ? ' is-active' : ''}`}
            onClick={() => setLocation('all')}
          >
            All locations
          </button>
          {locations.map((name) => (
            <button
              key={name}
              className={`chip${location === name ? ' is-active' : ''}`}
              onClick={() => setLocation(name)}
            >
              {name}
            </button>
          ))}
        </div>
        <div className="segmented" role="group" aria-label="Date range">
          {RANGES.map((option) => (
            <button
              key={option.id}
              className={range === option.id ? 'is-active' : ''}
              onClick={() => setRange(option.id)}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      <div className="kpis">
        <div className="kpi">
          <div className="kpi-label">Gross sales</div>
          <div className="kpi-value">{usdCompact(a.revenue)}</div>
          <div className="kpi-note">
            {num(a.receipts)} receipts · {num(a.units)} items
          </div>
        </div>
        <div className="kpi">
          <div className="kpi-label">Average basket</div>
          <div className="kpi-value">{usd(a.avgBasket)}</div>
          <div className="kpi-note">per order</div>
        </div>
        <div className="kpi">
          <div className="kpi-label">Customers</div>
          <div className="kpi-value">{num(a.customers)}</div>
          <div className="kpi-note">{pct(a.repeatRate)} have ordered again</div>
        </div>
        <div className="kpi">
          <div className="kpi-label">Most repeated order</div>
          <div className="kpi-value">{topOrder ? `${topOrder.count}×` : '—'}</div>
          <div className="kpi-note">
            {topOrder ? orderLabel(topOrder.items).slice(0, 34) : 'not enough data'}
          </div>
        </div>
        <div className="kpi">
          <div className="kpi-label">Top local item</div>
          <div className="kpi-value" style={{ fontSize: 22 }}>
            {local.localItems[0]?.name ?? '—'}
          </div>
          <div className="kpi-note">
            {local.localItems[0]
              ? `${num(local.localItems[0].units)} sold at ${activeLocalScope}`
              : '—'}
          </div>
        </div>
      </div>

      <div className="grid cols-wide">
        <section className="panel">
          <div className="panel-head">
            <h2>Sales over time</h2>
            <p>
              {a.revenueByDay.length > 1
                ? `${shortDate(a.revenueByDay[0].date)} – ${shortDate(a.revenueByDay[a.revenueByDay.length - 1].date)}`
                : 'single day'}
            </p>
          </div>
          <AreaChart data={a.revenueByDay} />
          <div className="row-between" style={{ marginTop: 10 }}>
            <span className="note">
              Peak day: {peak.date ? `${longDate(peak.date)} · ${usd(peak.value)}` : '—'}
            </span>
            <span className="note">Gaps are days with no scanned receipts.</span>
          </div>
        </section>

        <section className="panel">
          <div className="panel-head">
            <h2>What stands out</h2>
          </div>
          {insights.length > 0 ? (
            <ul className="hint-list">
              {insights.map((line, index) => (
                <li key={line}>
                  <b>{String(index + 1).padStart(2, '0')}</b>
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="panel-note">Scan a few more receipts to find patterns.</p>
          )}
        </section>
      </div>

      <div className="grid cols-2">
        <section className="panel">
          <div className="panel-head">
            <h2>Most common orders</h2>
            <p>whole baskets, repeated</p>
          </div>
          {a.topOrders.length > 0 ? (
            <div className="order-list">
              {a.topOrders.map((order, index) => (
                <div className="order-row" key={order.key}>
                  <span className="order-rank">{String(index + 1).padStart(2, '0')}</span>
                  <span className="order-items">
                    {order.items.slice(0, 4).map((item, itemIndex) => (
                      <span key={`${order.key}-${item.name}`}>
                        {itemIndex > 0 ? ' · ' : ''}
                        {item.name}
                        {item.qty > 1 ? <em> ×{item.qty}</em> : null}
                      </span>
                    ))}
                    {order.items.length > 4 ? (
                      <em> +{order.items.length - 4} more</em>
                    ) : null}
                  </span>
                  <span className="order-count">
                    <strong>{order.count}×</strong>
                    <span>{usd(order.avgValue)}</span>
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="panel-note">No complete baskets in this window.</p>
          )}
        </section>

        <section className="panel">
          <div className="panel-head">
            <h2>Bought together</h2>
            <p>pairs in the same basket</p>
          </div>
          {a.topPairs.length > 0 ? (
            <div>
              {a.topPairs.slice(0, 7).map((pair) => (
                <div className="pair-row" key={`${pair.a}-${pair.b}`}>
                  <span className="pair-names">
                    <b>{pair.a}</b> <span className="muted">+</span> <b>{pair.b}</b>
                  </span>
                  <span className="pair-meter">
                    <i style={{ width: `${Math.max(6, pair.support * 100)}%` }} />
                  </span>
                  <span className="pair-count">{pct(pair.support)}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="panel-note">Pairs need at least one two-item basket.</p>
          )}
        </section>
      </div>

      <div className="grid cols-2">
        <section className="panel">
          <div className="panel-head">
            <h2>Most ordered items</h2>
            <p>units sold</p>
          </div>
          <BarList
            rows={a.topItems.slice(0, 9).map((item) => ({
              label: item.name,
              value: item.units,
              meta: usd(item.revenue),
            }))}
            format={(value) => `${num(value)}`}
          />
        </section>

        <section className="panel">
          <div className="panel-head">
            <h2>Local favourites</h2>
            <p>best seller per store</p>
          </div>
          <div className="chip-row" style={{ marginBottom: 12 }}>
            {a.locations.map((entry) => (
              <button
                key={entry.location}
                className={`chip${entry.location === activeLocalScope ? ' is-active' : ''}`}
                onClick={() => setLocalScope(entry.location)}
              >
                {entry.location}
              </button>
            ))}
          </div>
          <BarList
            tone="warm"
            rows={local.localItems.slice(0, 6).map((item) => ({
              label: item.name,
              value: item.units,
              meta: `${num(item.orders)} baskets`,
            }))}
            format={(value) => `${num(value)}`}
          />
          <p className="note" style={{ marginTop: 12 }}>
            Ranked by units sold at {activeLocalScope} — the closest read on what is actually bought
            locally, rather than overall.
          </p>
        </section>
      </div>

      <section className="panel">
        <div className="panel-head">
          <h2>Customers</h2>
          <p>
            {a.customerRows.length} people · {num(a.receipts)} orders
          </p>
        </div>
        <p className="panel-sub">
          Sorted by spend. “Usual order” is their most repeated basket, or their latest one when
          nothing repeats yet.
        </p>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Customer</th>
                <th>Orders</th>
                <th>Spend</th>
                <th>Avg basket</th>
                <th>Usual order</th>
                <th>Favourite store</th>
                <th>Last visit</th>
              </tr>
            </thead>
            <tbody>
              {a.customerRows.map((customer) => {
                const guest = customer.name === 'Unassigned guest';
                return (
                  <tr key={customer.name}>
                    <td>
                      <div className="customer-cell">
                        <span className={`avatar${guest ? ' guest' : ''}`}>
                          {guest ? '—' : initials(customer.name)}
                        </span>
                        <span>{guest ? 'Unassigned guest' : customer.name}</span>
                      </div>
                    </td>
                    <td className="num">{customer.orders}</td>
                    <td className="num">{usd(customer.spend)}</td>
                    <td className="num">{usd(customer.avgBasket)}</td>
                    <td>
                      <span style={{ display: 'block', maxWidth: 260, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {customer.usualOrder}
                      </span>
                    </td>
                    <td className="muted">{customer.favoriteStore}</td>
                    <td className="muted">{relativeDays(customer.lastVisit)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
