/**
 * FEAR & GREED GAUGE
 * Semicircular arc gauge showing the current CMC Fear & Greed score.
 * The needle rotates from 0 (extreme fear / red) to 100 (extreme greed / green).
 */

import { useMemo } from 'react';
import type { FearGreedSnapshot } from '../../../packages/shared/types/index.js';
import { FEAR_GREED_COLORS } from '../../../packages/shared/constants/index.js';

interface Props {
  data: FearGreedSnapshot | null;
  size?: number;
}

const BAND_COLORS = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#16a34a'];
const BAND_LABELS = ['Extreme Fear', 'Fear', 'Neutral', 'Greed', 'Extreme Greed'];

export default function FearGreedGauge({ data, size = 220 }: Props) {
  const score = data?.score ?? 0;
  const label = data?.label ?? '—';

  // Convert score 0–100 → needle angle in degrees (-90 to +90)
  const needleAngle = useMemo(() => (score / 100) * 180 - 90, [score]);

  const cx = size / 2;
  const cy = size * 0.62;
  const r  = size * 0.38;

  // Build 5 arc segments (each 36° of the 180° semicircle)
  function arcPath(startDeg: number, endDeg: number, radius: number) {
    const toRad = (d: number) => ((d - 90) * Math.PI) / 180;
    const x1 = cx + radius * Math.cos(toRad(startDeg));
    const y1 = cy + radius * Math.sin(toRad(startDeg));
    const x2 = cx + radius * Math.cos(toRad(endDeg));
    const y2 = cy + radius * Math.sin(toRad(endDeg));
    const large = endDeg - startDeg > 180 ? 1 : 0;
    return `M ${x1} ${y1} A ${radius} ${radius} 0 ${large} 1 ${x2} ${y2}`;
  }

  const segmentAngles = [-90, -54, -18, 18, 54, 90]; // 5 equal segments
  const trackWidth = size * 0.11;

  // Needle tip
  const needleRad = ((needleAngle - 90) * Math.PI) / 180;
  const nx = cx + (r - 4) * Math.cos(needleRad);
  const ny = cy + (r - 4) * Math.sin(needleRad);

  const accentColor = FEAR_GREED_COLORS[label] ?? '#94a3b8';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
      <svg width={size} height={size * 0.68} viewBox={`0 0 ${size} ${size * 0.68}`}>
        {/* Arc segments */}
        {BAND_COLORS.map((color, i) => (
          <path
            key={i}
            d={arcPath(segmentAngles[i], segmentAngles[i + 1], r)}
            fill="none"
            stroke={color}
            strokeWidth={trackWidth}
            strokeLinecap="butt"
            opacity={0.85}
          />
        ))}

        {/* Thin track border */}
        <path
          d={arcPath(-90, 90, r)}
          fill="none"
          stroke="rgba(255,255,255,0.06)"
          strokeWidth={trackWidth + 2}
          strokeLinecap="butt"
        />

        {/* Needle */}
        <line
          x1={cx}
          y1={cy}
          x2={nx}
          y2={ny}
          stroke="#f1f5f9"
          strokeWidth={2.5}
          strokeLinecap="round"
        />
        {/* Needle pivot */}
        <circle cx={cx} cy={cy} r={6} fill="#f1f5f9" />
        <circle cx={cx} cy={cy} r={3} fill="#0f172a" />

        {/* Score label */}
        <text
          x={cx}
          y={cy - r * 0.28}
          textAnchor="middle"
          fill="#f1f5f9"
          fontSize={size * 0.18}
          fontWeight={700}
          fontFamily="'JetBrains Mono', 'Courier New', monospace"
        >
          {score}
        </text>
      </svg>

      {/* Label pill */}
      <span
        style={{
          fontSize: 13,
          fontWeight: 600,
          letterSpacing: '0.04em',
          textTransform: 'uppercase',
          color: accentColor,
          padding: '3px 12px',
          borderRadius: 99,
          border: `1px solid ${accentColor}44`,
          background: `${accentColor}18`,
        }}
      >
        {label}
      </span>

      {/* Band legend */}
      <div style={{ display: 'flex', gap: 8, marginTop: 6, flexWrap: 'wrap', justifyContent: 'center' }}>
        {BAND_LABELS.map((l, i) => (
          <span key={l} style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 10, color: '#94a3b8' }}>
            <span style={{ width: 8, height: 8, borderRadius: 2, background: BAND_COLORS[i], display: 'inline-block' }} />
            {l}
          </span>
        ))}
      </div>
    </div>
  );
}
