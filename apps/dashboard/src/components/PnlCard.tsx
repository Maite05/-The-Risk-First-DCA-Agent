/**
 * PNL CARD
 * Shows unrealised PnL, total invested, current value, and trade count.
 * Numbers animate on mount via CSS.
 */

import type { PnLSnapshot } from '../../../packages/shared/types/index.js';
import { formatUSD, formatPct, pnlColor } from '../../../packages/shared/utils/index.js';

interface Props {
  data: PnLSnapshot | null;
  loading?: boolean;
}

function StatRow({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', padding: '6px 0', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
      <span style={{ fontSize: 12, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{label}</span>
      <span style={{ fontSize: 15, fontWeight: 600, fontFamily: "'JetBrains Mono', monospace", color: color ?? '#f1f5f9' }}>{value}</span>
    </div>
  );
}

export default function PnlCard({ data, loading }: Props) {
  if (loading || !data) {
    return (
      <div style={cardStyle}>
        <div style={{ color: '#475569', fontSize: 13 }}>Loading PnL…</div>
      </div>
    );
  }

  const pnlVal = data.unrealisedPnLUSD;
  const pnlPct = data.unrealisedPnLPct;
  const color  = pnlColor(pnlVal);

  return (
    <div style={cardStyle}>
      <p style={{ margin: '0 0 14px', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#475569' }}>
        Unrealised PnL
      </p>

      {/* Hero number */}
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginBottom: 18 }}>
        <span style={{ fontSize: 34, fontWeight: 700, fontFamily: "'JetBrains Mono', monospace", color, lineHeight: 1 }}>
          {formatUSD(pnlVal)}
        </span>
        <span style={{ fontSize: 14, fontWeight: 600, color, opacity: 0.85 }}>
          {formatPct(pnlPct)}
        </span>
      </div>

      <StatRow label="Total invested"  value={formatUSD(data.totalInvestedUSD)} />
      <StatRow label="Current value"   value={formatUSD(data.currentValueUSD)} />
      <StatRow label="Trades executed" value={String(data.totalTradesExecuted)} />
      <StatRow label="Trades blocked"  value={String(data.totalTradesBlocked)}  color="#f97316" />

      <p style={{ margin: '12px 0 0', fontSize: 10, color: '#334155' }}>
        Since {new Date(data.startedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
      </p>
    </div>
  );
}

const cardStyle: React.CSSProperties = {
  background: 'rgba(15,23,42,0.7)',
  border: '1px solid rgba(255,255,255,0.07)',
  borderRadius: 16,
  padding: '20px 22px',
  backdropFilter: 'blur(12px)',
};