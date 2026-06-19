/**
 * GUARDRAILS — composition layer
 * ──────────────────────────────────────────────────────────────────────────────
 * Runs all 4 guardrails against a proposed trade and returns a structured
 * pass/fail result, in the exact shape the dashboard expects (GuardrailCheck[]).
 * Order matters: allowlist is checked first since nothing downstream is safe
 * to evaluate for a token that isn't even approved.
 */

import { AllowlistGuard } from './allowlist.guard.js';
import { TradeLimitGuard } from './trade-limit.guard.js';
import { DrawdownGuard } from './drawdown.guard.js';
import { SlippageGuard } from './slippage.guard.js';
import type { GuardrailCheck, TradeStatus } from '../models/trade.js';

export * from './trade-limit.guard.js';
export * from './drawdown.guard.js';
export * from './slippage.guard.js';
export * from './allowlist.guard.js';

export interface GuardrailContext {
  symbol: string;
  tradeValueUSD: number;
  portfolioValueUSD: number;
  dayStartValue: number;
  currentPortfolioValue: number;
  projectedSlippage: number;
}

export interface GuardrailResult {
  pass: boolean;
  checks: GuardrailCheck[];
  /** TradeStatus to assign if `pass` is false — name of the first failing check. */
  blockedStatus?: TradeStatus;
}

const allowlistGuard = new AllowlistGuard();
const tradeLimitGuard = new TradeLimitGuard();
const drawdownGuard = new DrawdownGuard();
const slippageGuard = new SlippageGuard();

export function run(ctx: GuardrailContext): GuardrailResult {
  const checks: GuardrailCheck[] = [];

  const allowlistPass = allowlistGuard.validate(ctx.symbol);
  checks.push({
    name: 'Token Allowlist',
    pass: allowlistPass,
    reason: allowlistPass
      ? `${ctx.symbol} is an approved BEP-20 token`
      : `${ctx.symbol} is not in the hardcoded allowlist — trade blocked`,
  });

  const tradeLimitPass = tradeLimitGuard.validate(ctx.tradeValueUSD, ctx.portfolioValueUSD);
  checks.push({
    name: 'Per-Trade Limit',
    pass: tradeLimitPass,
    reason: tradeLimitPass
      ? `$${ctx.tradeValueUSD.toFixed(2)} is within the 10% per-trade cap`
      : `$${ctx.tradeValueUSD.toFixed(2)} exceeds the 10% per-trade cap ($${(ctx.portfolioValueUSD * 0.1).toFixed(2)})`,
  });

  const drawdownPct =
    ctx.dayStartValue > 0
      ? ((ctx.dayStartValue - ctx.currentPortfolioValue) / ctx.dayStartValue) * 100
      : 0;
  const drawdownPass = drawdownGuard.validate(ctx.currentPortfolioValue, ctx.dayStartValue);
  checks.push({
    name: 'Daily Drawdown Cap',
    pass: drawdownPass,
    drawdown: drawdownPct,
    reason: drawdownPass
      ? `Drawdown ${drawdownPct.toFixed(2)}% is within the 15% daily cap`
      : `Drawdown ${drawdownPct.toFixed(2)}% breaches the 15% daily cap — buying paused for 24h`,
  });

  const slippagePass = slippageGuard.validate(ctx.projectedSlippage);
  checks.push({
    name: 'Slippage Protection',
    pass: slippagePass,
    slippage: ctx.projectedSlippage * 100,
    reason: slippagePass
      ? `Projected slippage ${(ctx.projectedSlippage * 100).toFixed(2)}% is within the 1.5% cap`
      : `Projected slippage ${(ctx.projectedSlippage * 100).toFixed(2)}% exceeds the 1.5% cap`,
  });

  const failed = checks.find((c) => !c.pass);
  const STATUS_BY_CHECK: Record<string, TradeStatus> = {
    'Token Allowlist': 'blocked_allowlist',
    'Per-Trade Limit': 'blocked_trade_limit',
    'Daily Drawdown Cap': 'blocked_drawdown',
    'Slippage Protection': 'blocked_slippage',
  };

  return {
    pass: !failed,
    checks,
    blockedStatus: failed ? STATUS_BY_CHECK[failed.name] : undefined,
  };
}
