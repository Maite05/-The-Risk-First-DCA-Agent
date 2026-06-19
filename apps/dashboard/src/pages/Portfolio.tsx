/**
 * PORTFOLIO PAGE
 * Live wallet holdings, allocation breakdown, and PnL per token.
 * Polls every 60s.
 */

import { useState, useEffect } from 'react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { fetchPortfolio, fetchPnL } from '../services/api.js';
import type { Portfolio, PnLSnapshot } from '../../../packages/shared/types/index.js';
import { formatUSD, formatDate } from '../../../packages/shared/utils/index.js';

const TOKEN_COLORS = ['#3b82f6','#8b5cf6','#22c55e','#f97316','#ef4444','#eab308','#06b6d4','#ec4899'];

export default function PortfolioPage() {
  const [portfolio, setPortfolio] = useState<Portfolio | null>(null);
  const [pnl,       setPnl]       = useState<PnLSnapshot | null>(null);
  const [loading,   setLoading]   = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [p, n] = await Promise.all([fetchPortfolio(), fetchPnL()]);
        setPortfolio(p);
        setPnl(n);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    load();
    const id = setInterval(load, 60_000);
    return () => clearInterval(id);
  }, []);

  const pieData = (portfolio?.holdings ?? [])
    .filter((h) => h.usdValue > 0)
    .map((h) => ({ name: h.symbol, value: parseFloat(h.usdValue.toFixed(2)) }));

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto', padding: '32px 24px' }}>
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ margin: '0 0 4px', fontSize: 22, fontWeight: 700, color: '#f1f5f9', letterSpacing: '-0.02em' }}>
          Portfolio
        </h1>
        <p style={{ margin: 0, fontSize: 12, color: '#475569' }}>
          Live wallet holdings · auto-refreshes every 60s
        </p>
      </div>

      {loading ? (
        <div style={{ color: '#475569', fontSize: 13 }}>Loading…</div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 16 }}>

          {/* Total value card */}
          <div style={card}>
            <p style={cardLabel}>Total Portfolio Value</p>
            <p style={{ margin: '6px 0 0', fontSize: 36, fontWeight: 700, fontFamily: 'monospace', color: '#f1f5f9' }}>
              {formatUSD(portfolio?.totalUSD ?? 0)}
            </p>
            {pnl && (
              <p style={{ margin: '4px 0 0', fontSize: 13, color: pnl.unrealisedPnLUSD >= 0 ? '#22c55e' : '#ef4444' }}>
                {pnl.unrealisedPnLUSD >= 0 ? '▲' : '▼'} {formatUSD(Math.abs(pnl.unrealisedPnLUSD))} ({pnl.unrealisedPnLPct.toFixed(2)}%)
              </p>
            )}
            {portfolio && (
              <p style={{ margin: '10px 0 0', fontSize: 10, color: '#334155' }}>
                Snapshot: {formatDate(portfolio.snapshotAt)}
              </p>
            )}
            <p style={{ margin: '4px 0 0', fontSize: 10, color: '#334155', fontFamily: 'monospace' }}>
              {portfolio?.walletAddress}
            </p>
          </div>

          {/* Pie chart */}
          {pieData.length > 0 && (
            <div style={card}>
              <p style={cardLabel}>Allocation</p>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={85}
                    paddingAngle={2}
                    dataKey="value"
                  >
                    {pieData.map((_, i) => (
                      <Cell key={i} fill={TOKEN_COLORS[i % TOKEN_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ background: '#0f172a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, fontSize: 11 }}
                    formatter={(v: number) => [formatUSD(v), '']}
                  />
                  <Legend iconSize={8} iconType="circle" wrapperStyle={{ fontSize: 11, color: '#64748b' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Holdings table */}
          <div style={{ ...card, gridColumn: '1 / -1' }}>
            <p style={{ ...cardLabel, marginBottom: 12 }}>Holdings</p>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
                  {['Token', 'Amount', 'USD Value', '% of Portfolio'].map((h) => (
                    <th key={h} style={{
                      padding: '6px 12px', textAlign: 'left',
                      fontSize: 10, fontWeight: 600, textTransform: 'uppercase',
                      letterSpacing: '0.07em', color: '#475569',
                    }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(portfolio?.holdings ?? []).map((h, i) => {
                  const pct = portfolio?.totalUSD
                    ? (h.usdValue / portfolio.totalUSD) * 100
                    : 0;
                  return (
                    <tr key={h.symbol} style={{ borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
                      <td style={{ padding: '10px 12px', display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ width: 10, height: 10, borderRadius: 2, background: TOKEN_COLORS[i % TOKEN_COLORS.length], display: 'inline-block', flexShrink: 0 }} />
                        <span style={{ fontWeight: 700, color: '#f1f5f9', fontFamily: 'monospace' }}>{h.symbol}</span>
                      </td>
                      <td style={{ padding: '10px 12px', fontFamily: 'monospace', color: '#94a3b8' }}>
                        {h.amount.toFixed(6)}
                      </td>
                      <td style={{ padding: '10px 12px', fontFamily: 'monospace', color: '#e2e8f0' }}>
                        {formatUSD(h.usdValue)}
                      </td>
                      <td style={{ padding: '10px 12px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <div style={{ flex: 1, height: 4, borderRadius: 99, background: 'rgba(255,255,255,0.06)' }}>
                            <div style={{ width: `${pct}%`, height: '100%', borderRadius: 99, background: TOKEN_COLORS[i % TOKEN_COLORS.length] }} />
                          </div>
                          <span style={{ fontSize: 11, fontFamily: 'monospace', color: '#64748b', minWidth: 36 }}>
                            {pct.toFixed(1)}%
                          </span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

const card: React.CSSProperties = {
  background: 'rgba(15,23,42,0.7)',
  border: '1px solid rgba(255,255,255,0.07)',
  borderRadius: 16, padding: '20px 22px',
  backdropFilter: 'blur(12px)',
};

const cardLabel: React.CSSProperties = {
  margin: '0 0 4px',
  fontSize: 11, textTransform: 'uppercase',
  letterSpacing: '0.08em', color: '#475569',
};
