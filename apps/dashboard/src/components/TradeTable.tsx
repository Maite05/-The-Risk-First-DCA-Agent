/**
 * TRADE TABLE
 * Paginated table of trade decisions — executed, blocked, and failed.
 * Each row expands to show guardrail check results.
 */

import { useState } from 'react';
import type { Trade } from '../../../packages/shared/types/index.js';
import { TRADE_STATUS_LABELS, BSC_SCAN_BASE } from '../../../packages/shared/constants/index.js';
import { formatUSD, formatDate, shortTxHash, getFearGreedColor } from '../../../packages/shared/utils/index.js';

interface Props {
  trades: Trade[];
  loading?: boolean;
}

const STATUS_COLORS: Record<string, string> = {
  executed:            '#22c55e',
  approved:            '#3b82f6',
  blocked_allowlist:   '#f97316',
  blocked_trade_limit: '#f97316',
  blocked_drawdown:    '#ef4444',
  blocked_slippage:    '#eab308',
  failed:              '#ef4444',
};

function StatusBadge({ status }: { status: string }) {
  const color = STATUS_COLORS[status] ?? '#94a3b8';
  return (
    <span style={{
      fontSize: 10, fontWeight: 700, letterSpacing: '0.05em',
      padding: '2px 8px', borderRadius: 99,
      color, border: `1px solid ${color}44`, background: `${color}18`,
      whiteSpace: 'nowrap',
    }}>
      {TRADE_STATUS_LABELS[status] ?? status}
    </span>
  );
}

function GuardrailChecks({ checks }: { checks: Trade['guardrailChecks'] }) {
  return (
    <div style={{ padding: '10px 16px', background: 'rgba(0,0,0,0.3)', borderRadius: 8, margin: '4px 0' }}>
      <p style={{ margin: '0 0 8px', fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#475569' }}>
        Guardrail checks
      </p>
      {checks.map((c, i) => (
        <div key={i} style={{ display: 'flex', gap: 8, alignItems: 'flex-start', marginBottom: 5 }}>
          <span style={{ fontSize: 11, color: c.pass ? '#22c55e' : '#ef4444', marginTop: 1 }}>
            {c.pass ? '✓' : '✗'}
          </span>
          <div>
            <span style={{ fontSize: 11, fontWeight: 600, color: '#cbd5e1' }}>{c.name}</span>
            {c.reason && (
              <p style={{ margin: '1px 0 0', fontSize: 10, color: '#64748b' }}>{c.reason}</p>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

export default function TradeTable({ trades, loading }: Props) {
  const [expanded, setExpanded] = useState<string | null>(null);
  const [page, setPage] = useState(0);
  const PAGE_SIZE = 10;

  if (loading) {
    return <div style={{ color: '#475569', fontSize: 13, padding: 20 }}>Loading trades…</div>;
  }

  if (!trades.length) {
    return (
      <div style={{ color: '#475569', fontSize: 13, padding: 24, textAlign: 'center' }}>
        No trades yet — the agent hasn't executed its first cycle.
      </div>
    );
  }

  const paged = trades.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  const totalPages = Math.ceil(trades.length / PAGE_SIZE);

  return (
    <div>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
          <thead>
            <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
              {['Time', 'Symbol', 'Amount', 'F&G', 'Band', 'Status', 'Tx'].map((h) => (
                <th key={h} style={{
                  padding: '8px 12px', textAlign: 'left',
                  fontSize: 10, fontWeight: 600, textTransform: 'uppercase',
                  letterSpacing: '0.07em', color: '#475569',
                }}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {paged.map((trade) => (
              <>
                <tr
                  key={trade.id}
                  onClick={() => setExpanded(expanded === trade.id ? null : trade.id)}
                  style={{
                    borderBottom: '1px solid rgba(255,255,255,0.04)',
                    cursor: 'pointer',
                    background: expanded === trade.id ? 'rgba(255,255,255,0.03)' : 'transparent',
                    transition: 'background 0.15s',
                  }}
                >
                  <td style={{ padding: '10px 12px', color: '#64748b', whiteSpace: 'nowrap' }}>
                    {formatDate(trade.decidedAt)}
                  </td>
                  <td style={{ padding: '10px 12px', fontWeight: 700, fontFamily: 'monospace', color: '#f1f5f9' }}>
                    {trade.symbol}
                  </td>
                  <td style={{ padding: '10px 12px', fontFamily: 'monospace', color: '#e2e8f0' }}>
                    {formatUSD(trade.usdAmount)}
                  </td>
                  <td style={{ padding: '10px 12px' }}>
                    <span style={{ fontFamily: 'monospace', color: getFearGreedColor(trade.fearGreedLabel), fontWeight: 600 }}>
                      {trade.fearGreedScore}
                    </span>
                  </td>
                  <td style={{ padding: '10px 12px', color: '#94a3b8', fontSize: 11 }}>
                    {trade.bandLabel}
                  </td>
                  <td style={{ padding: '10px 12px' }}>
                    <StatusBadge status={trade.status} />
                  </td>
                  <td style={{ padding: '10px 12px' }}>
                    {trade.txHash ? (
                      <a
                        href={`${BSC_SCAN_BASE}/${trade.txHash}`}
                        target="_blank"
                        rel="noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        style={{ color: '#3b82f6', fontFamily: 'monospace', fontSize: 11 }}
                      >
                        {shortTxHash(trade.txHash)}
                      </a>
                    ) : (
                      <span style={{ color: '#334155' }}>—</span>
                    )}
                  </td>
                </tr>

                {expanded === trade.id && (
                  <tr key={`${trade.id}-expanded`}>
                    <td colSpan={7} style={{ padding: '4px 12px 12px' }}>
                      <div style={{ fontSize: 11, color: '#64748b', marginBottom: 6, fontStyle: 'italic' }}>
                        {trade.rationale}
                      </div>
                      <GuardrailChecks checks={trade.guardrailChecks} />
                    </td>
                  </tr>
                )}
              </>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 16 }}>
          <button onClick={() => setPage((p) => Math.max(p - 1, 0))} disabled={page === 0} style={btnStyle}>
            ← Prev
          </button>
          <span style={{ fontSize: 12, color: '#475569', lineHeight: '28px' }}>
            {page + 1} / {totalPages}
          </span>
          <button onClick={() => setPage((p) => Math.min(p + 1, totalPages - 1))} disabled={page === totalPages - 1} style={btnStyle}>
            Next →
          </button>
        </div>
      )}
    </div>
  );
}

const btnStyle: React.CSSProperties = {
  fontSize: 12, padding: '4px 12px', borderRadius: 8, cursor: 'pointer',
  background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)',
  color: '#94a3b8',
};
