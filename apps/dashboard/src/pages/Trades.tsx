/**
 * TRADES PAGE
 * Full paginated trade history with status filters.
 */

import { useState, useEffect } from 'react';
import TradeTable from '../components/TradeTable.js';
import { fetchTrades } from '../services/api.js';
import type { Trade, TradeStatus } from '../../../packages/shared/types/index.js';
import { TRADE_STATUS_LABELS } from '../../../packages/shared/constants/index.js';

const STATUS_FILTERS: Array<{ value: TradeStatus | 'all'; label: string }> = [
  { value: 'all',                label: 'All' },
  { value: 'executed',           label: 'Executed' },
  { value: 'blocked_drawdown',   label: 'Blocked — Drawdown' },
  { value: 'blocked_slippage',   label: 'Blocked — Slippage' },
  { value: 'blocked_trade_limit',label: 'Blocked — Limit' },
  { value: 'failed',             label: 'Failed' },
];

export default function Trades() {
  const [trades,  setTrades]  = useState<Trade[]>([]);
  const [filter,  setFilter]  = useState<TradeStatus | 'all'>('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTrades(200)
      .then(setTrades)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const filtered = filter === 'all'
    ? trades
    : trades.filter((t) => t.status === filter);

  // Stats bar
  const executed = trades.filter((t) => t.status === 'executed').length;
  const blocked  = trades.filter((t) => t.status.startsWith('blocked')).length;
  const failed   = trades.filter((t) => t.status === 'failed').length;

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto', padding: '32px 24px' }}>
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ margin: '0 0 4px', fontSize: 22, fontWeight: 700, color: '#f1f5f9', letterSpacing: '-0.02em' }}>
          Trade History
        </h1>
        <p style={{ margin: 0, fontSize: 12, color: '#475569' }}>
          Every decision the agent made — executed, blocked, and failed.
        </p>
      </div>

      {/* Stats strip */}
      <div style={{ display: 'flex', gap: 16, marginBottom: 20, flexWrap: 'wrap' }}>
        {[
          { label: 'Total decisions', value: trades.length, color: '#94a3b8' },
          { label: 'Executed',        value: executed,       color: '#22c55e' },
          { label: 'Blocked',         value: blocked,        color: '#f97316' },
          { label: 'Failed',          value: failed,         color: '#ef4444' },
        ].map(({ label, value, color }) => (
          <div key={label} style={{
            padding: '10px 18px', borderRadius: 10,
            background: 'rgba(255,255,255,0.03)',
            border: '1px solid rgba(255,255,255,0.06)',
          }}>
            <p style={{ margin: 0, fontSize: 9, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#334155' }}>{label}</p>
            <p style={{ margin: '3px 0 0', fontSize: 20, fontWeight: 700, fontFamily: 'monospace', color }}>{value}</p>
          </div>
        ))}
      </div>

      {/* Filter pills */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
        {STATUS_FILTERS.map(({ value, label }) => (
          <button
            key={value}
            onClick={() => setFilter(value)}
            style={{
              fontSize: 11, fontWeight: 600, padding: '5px 14px', borderRadius: 99, cursor: 'pointer',
              background: filter === value ? 'rgba(59,130,246,0.2)' : 'rgba(255,255,255,0.04)',
              border: `1px solid ${filter === value ? 'rgba(59,130,246,0.5)' : 'rgba(255,255,255,0.08)'}`,
              color: filter === value ? '#3b82f6' : '#64748b',
              transition: 'all 0.15s',
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Table */}
      <div style={{
        background: 'rgba(15,23,42,0.7)',
        border: '1px solid rgba(255,255,255,0.07)',
        borderRadius: 16, padding: '20px 22px',
        backdropFilter: 'blur(12px)',
      }}>
        <TradeTable trades={filtered} loading={loading} />
      </div>
    </div>
  );
}
