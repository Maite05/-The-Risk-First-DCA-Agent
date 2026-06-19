/**
 * SHARED TYPES
 * Mirrors the shapes the agent's REST API returns (apps/agent/src/server/http.server.ts)
 * so the dashboard can consume them without a network round-trip through `any`.
 */

export type TradeStatus =
  | 'approved'
  | 'blocked_allowlist'
  | 'blocked_trade_limit'
  | 'blocked_drawdown'
  | 'blocked_slippage'
  | 'executed'
  | 'failed';

export interface GuardrailCheck {
  name: string;
  pass: boolean;
  reason?: string;
  slippage?: number;
  drawdown?: number;
}

export interface Trade {
  id: string;
  symbol: string;
  usdAmount: number;
  fearGreedScore: number;
  fearGreedLabel: string;
  bandLabel: string;
  allocationPct: number;
  portfolioValueUSD: number;
  rationale: string;
  guardrailChecks: GuardrailCheck[];
  status: TradeStatus;
  decidedAt: string;
  txHash?: string;
  executedAt?: string;
  tokenAmountReceived?: number;
  executionPriceUSD?: number;
  actualSlippage?: number;
  error?: string;
}

export interface FearGreedSnapshot {
  score: number;
  label: string;
  lastUpdated: string;
}

export interface GuardrailState {
  currentDrawdownPct: number;
  drawdownCapPct: number;
  drawdownPaused: boolean;
  dayStartValue: number;
}

export interface AgentStatusPayload {
  status: 'running' | 'stopped';
  lastCycleAt: string | null;
  nextCycleAt: string | null;
  uptime: number;
  fearGreed: FearGreedSnapshot | null;
  guardrailState: GuardrailState | null;
}

export interface Holding {
  symbol: string;
  amount: number;
  usdValue: number;
}

export interface Portfolio {
  walletAddress: string;
  totalUSD: number;
  holdings: Holding[];
  snapshotAt: string;
}

export interface PnLSnapshot {
  unrealisedPnLUSD: number;
  unrealisedPnLPct: number;
  totalInvestedUSD: number;
  currentValueUSD: number;
  totalTradesExecuted: number;
  totalTradesBlocked: number;
  startedAt: string;
}
