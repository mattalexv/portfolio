import { useId } from 'react';
import { shortDate, usd, usdCompact } from '../lib/format';

type Point = { date: string; value: number };

export function AreaChart({
  data,
  format = usdCompact,
}: {
  data: Point[];
  format?: (value: number) => string;
}) {
  const gradientId = useId().replace(/[:]/g, '');
  const width = 720;
  const height = 216;
  const padL = 46;
  const padR = 10;
  const padT = 14;
  const padB = 24;
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;
  const max = Math.max(...data.map((point) => point.value), 1);
  const niceMax = max * 1.12;

  const x = (index: number) =>
    padL +
    (data.length <= 1 ? innerW / 2 : (index / (data.length - 1)) * innerW);
  const y = (value: number) => padT + innerH - (value / niceMax) * innerH;

  const line = data
    .map((point, index) => `${index === 0 ? 'M' : 'L'}${x(index).toFixed(1)},${y(point.value).toFixed(1)}`)
    .join(' ');
  const area = data.length
    ? `${line} L${x(data.length - 1).toFixed(1)},${padT + innerH} L${x(0).toFixed(1)},${padT + innerH} Z`
    : '';

  const ticks = [0, 0.5, 1].map((fraction) => niceMax * fraction);
  const labelEvery = Math.max(1, Math.ceil(data.length / 6));
  const peakIndex = data.reduce(
    (best, point, index) => (point.value > data[best].value ? index : best),
    0,
  );

  if (data.length === 0) {
    return <p className="panel-note">No sales in this window.</p>;
  }

  return (
    <svg
      className="chart"
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label="Sales per day"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1d6b58" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#1d6b58" stopOpacity="0" />
        </linearGradient>
      </defs>

      {ticks.map((tick) => (
        <g key={tick}>
          <line
            className="chart-grid"
            x1={padL}
            x2={width - padR}
            y1={y(tick)}
            y2={y(tick)}
            strokeDasharray={tick === 0 ? undefined : '3 5'}
          />
          <text className="chart-axis" x={padL - 8} y={y(tick) + 3} textAnchor="end">
            {format(tick)}
          </text>
        </g>
      ))}

      <path d={area} fill={`url(#${gradientId})`} />
      <path
        d={line}
        fill="none"
        stroke="#1d6b58"
        strokeWidth="1.8"
        strokeLinejoin="round"
        strokeLinecap="round"
      />

      {data.length <= 32 &&
        data.map((point, index) => (
          <circle
            key={point.date}
            cx={x(index)}
            cy={y(point.value)}
            r={index === peakIndex ? 3.2 : 1.9}
            fill={index === peakIndex ? '#b8501f' : '#1d6b58'}
          />
        ))}

      <circle
        cx={x(peakIndex)}
        cy={y(data[peakIndex].value)}
        r="7"
        fill="none"
        stroke="#b8501f"
        strokeOpacity="0.35"
      />

      {data.map((point, index) =>
        index % labelEvery === 0 || index === data.length - 1 ? (
          <text
            key={`label-${point.date}`}
            className="chart-axis"
            x={x(index)}
            y={height - 6}
            textAnchor={
              index === data.length - 1 ? 'end' : index === 0 ? 'start' : 'middle'
            }
          >
            {shortDate(point.date)}
          </text>
        ) : null,
      )}

      {data.map((point, index) => (
        <circle key={`hit-${point.date}`} cx={x(index)} cy={y(point.value)} r="9" fill="transparent">
          <title>{`${shortDate(point.date)} · ${usd(point.value)}`}</title>
        </circle>
      ))}
    </svg>
  );
}

export function BarList({
  rows,
  tone = 'accent',
  format = usd,
}: {
  rows: { label: string; value: number; meta?: string }[];
  tone?: 'accent' | 'warm' | 'gold';
  format?: (value: number) => string;
}) {
  if (rows.length === 0) return <p className="panel-note">Nothing here yet.</p>;
  const max = Math.max(...rows.map((row) => row.value), 1);
  return (
    <div className="bars">
      {rows.map((row) => (
        <div className="bar-row" key={row.label}>
          <span className="bar-label">{row.label}</span>
          <span className="bar-value">{format(row.value)}</span>
          {row.meta ? <span className="bar-value muted">{row.meta}</span> : <span />}
          <span className="bar-track">
            <span
              className={`bar-fill${tone === 'warm' ? ' warm' : tone === 'gold' ? ' gold' : ''}`}
              style={{ width: `${Math.max(2, (row.value / max) * 100)}%` }}
            />
          </span>
        </div>
      ))}
    </div>
  );
}
