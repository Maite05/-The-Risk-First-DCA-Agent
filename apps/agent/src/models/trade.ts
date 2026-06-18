/**
 * TRADE MODEL
 * Represents one trade decision and its execution result.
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

export interface TradeDecision {
  id: string;               // uuid-style timestamp id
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
  decidedAt: string;        // ISO timestamp
}

export interface TradeResult extends TradeDecision {
  txHash?: string;
  executedAt?: string;
  tokenAmountReceived?: number;
  executionPriceUSD?: number;
  actualSlippage?: number;
  error?: string;
}