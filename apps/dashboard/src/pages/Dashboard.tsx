/**
 * DASHBOARD PAGE
 * Main overview: agent status, Fear & Greed gauge, PnL, guardrails, recent trades.
 * Polls every 30s automatically.
 */

import { useState, useEffect, useCallback } from 'react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import FearGreedGauge from '../components/FearGreedGauge.js';
import PnlCard from '../components/PnlCard.js';
import GuardrailStatus from '../components/GuardrailStatus.js';
import TradeTable from '../components/TradeTable.js';
import {
  fetchAgentStatus,
  fetchPnL,
  fetchTrades,
  fetchFearGreedHistory,
} from '../services/api.js';
import type { AgentStatusPayload, PnLSnapshot, Trade, FearGreedSnapshot } from '../../../packages/shared/types/index.js';
import { formatDate } from '../../../packages/shared/utils/index.js';

const POLL_MS = 30_000;

export default function Dashboard() {
  const [status,    setStatus]    = useState<AgentStatusPayload | null>(null);
  const [pnl,       setPnl]       = useState<PnLSnapshot | null>(null);
  const [trades,    setTrades]    = useState<Trade[]>([]);
  const [fgHistory, setFgHistory] = useState<FearGreedSnapshot[]>([]);
  const [loading,   setLoading]   = useState(true);
  const [lastFetch, setLastFetch] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const [s, p, t, h] = await Promise.all([
        fetchAgentStatus(),
        fetchPnL(),
        fetchTrades(5),
        fetchFearGreedHistory(24),
      ]);
      setStatus(s);
      setPnl(p);
      setTrades(t);
      setFgHistory(h);
      setLastFetch(new Date().toISOString());
    } catch (err) {
      console.error('Dashboard refresh failed:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
    const id = setInterval(refresh, POLL_MS);
    return () => clearInterval(id);
  }, [refresh]);

  const agentRunning = status?.status === 'running';

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto', padding: '32px 24px' }}>

      {/* ── Header ───────────────────────────────────────────────────────── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 32 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: '#f1f5f9', letterSpacing: '-0.02em' }}>
            Risk-First DCA Agent
          </h1>
          <p style={{ margin: '4px 0 0', fontSize: 12, color: '#475569' }}>
            Sentiment-aware · Self-custody · BSC Track 1
          </p>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4 }}>
          <span style={{
            fontSize: 11, fontWeight: 700, letterSpacing: '0.06em',
            padding: '4px 12px', borderRadius: 99,
            color: agentRunning ? '#22c55e' : '#ef4444',
            background: agentRunning ? 'rgba(34,197,94,0.1)' : 'rgba(239,68,68,0.1)',
            border: `1px solid ${agentRunning ? 'rgba(34,197,94,0.3)' : 'rgba(239,68,68,0.3)'}`,
          }}>
            {agentRunning ? '● RUNNING' : '● STOPPED'}
          </span>
          {lastFetch && (
            <span style={{ fontSize: 10, color: '#334155' }}>Updated {formatDate(lastFetch)}</span>
          )}
        </div>
      </div>

      {/* ── Cycle info strip ─────────────────────────────────────────────── */}
      {status && (
        <div style={{
          display: 'flex', gap: 24, marginBottom: 28, padding: '12px 18px',
          background: 'rgba(255,255,255,0.03)', borderRadius: 10,
          border: '1px solid rgba(255,255,255,0.05)', flexWrap: 'wrap',
        }}>
          {[
            { label: 'Last cycle',  value: status.lastCycleAt ? formatDate(status.lastCycleAt) : '—' },
            { label: 'Next cycle',  value: status.nextCycleAt ? formatDate(status.nextCycleAt) : '—' },
            { label: 'Uptime',      value: `${Math.floor(status.uptime / 3600)}h ${Math.floor((status.uptime % 3600) / 60)}m` },
            { label: 'Wallet',      value: status.guardrailState?.dayStartValue ? `$${status.guardrailState.dayStartValue.toFixed(2)} start` : '—' },
          ].map(({ label, value }) => (
            <div key={label}>
              <p style={{ margin: 0, fontSize: 9, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#334155' }}>{label}</p>
              <p style={{ margin: '2px 0 0', fontSize: 12, fontFamily: 'monospace', color: '#94a3b8' }}>{value}</p>
            </div>
          ))}
        </div>
      )}

      {/* ── Main grid ────────────────────────────────────────────────────── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16, marginBottom: 20 }}>

        {/* Fear & Greed */}
        <div style={card}>
          <p style={cardLabel}>Fear &amp; Greed Index</p>
          <FearGreedGauge data={status?.fearGreed ?? null} />
        </div>

        {/* PnL */}
        <PnlCard data={pnl} loading={loading} />

        {/* Guardrails */}
        <GuardrailStatus state={status?.guardrailState ?? null} />
      </div>

      {/* ── Fear & Greed sparkline ────────────────────────────────────────── */}
      {fgHistory.length > 0 && (
        <div style={{ ...card, marginBottom: 20 }}>
          <p style={{ ...cardLabel, marginBottom: 12 }}>Fear &amp; Greed — last 24h</p>
          <ResponsiveContainer width="100%" height={80}>
            <LineChart data={fgHistory} margin={{ top: 4, right: 4, left: -30, bottom: 0 }}>
              <XAxis dataKey="lastUpdated" hide />
              <YAxis domain={[0, 100]} hide />
              <Tooltip
                contentStyle={{ background: '#0f172a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, fontSize: 11 }}
                labelFormatter={() => ''}
                formatter={(v: number) => [v, 'Score']}
              />
              <Line
                type="monotone"
                dataKey="score"
                stroke="#3b82f6"
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* ── Recent trades ─────────────────────────────────────────────────── */}
      <div style={card}>
        <p style={{ ...cardLabel, marginBottom: 14 }}>Recent Trades</p>
        <TradeTable trades={trades} loading={loading} />
        <p style={{ margin: '12px 0 0', fontSize: 11, color: '#334155' }}>
          Showing 5 most recent · <a href="/trades" style={{ color: '#3b82f6' }}>View all trades →</a>
        </p>
      </div>
    </div>
  );
}

const card: React.CSSProperties = {
  background: 'rgba(15,23,42,0.7)',
  border: '1px solid rgba(255,255,255,0.07)',
  borderRadius: 16,
  padding: '20px 22px',
  backdropFilter: 'blur(12px)',
};

const cardLabel: React.CSSProperties = {
  margin: '0 0 4px',
  fontSize: 11,
  textTransform: 'uppercase',
  letterSpacing: '0.08em',
  color: '#475569',
};
