/**
 * TRADE PLANNER
 * ──────────────────────────────────────────────────────────────────────────────
 * Turns a sizing decision + selected tokens into one TradeDecision per token,
 * splitting the total allocation evenly and writing a plain-English rationale
 * so judges can see exactly why the agent is buying what it's buying.
 */

import { MIN_TRADE_USD } from '../config/constants.js';
import type { SizingBand } from '../config/constants.js';
import type { FearGreedResult } from '../services/cmc.service.js';
import type { TokenPriceData } from '../models/token.js';
import type { TradeDecision } from '../models/trade.js';

export interface TradePlanInput {
  allocationUSD: number;
  band: SizingBand;
  selectedTokens: TokenPriceData[];
  fearGreed: FearGreedResult;
  portfolioValueUSD: number;
}

export function buildTradePlan({
  allocationUSD,
  band,
  selectedTokens,
  fearGreed,
  portfolioValueUSD,
}: TradePlanInput): TradeDecision[] {
  if (!selectedTokens.length || allocationUSD <= 0) return [];

  const perTokenUSD = allocationUSD / selectedTokens.length;
  if (perTokenUSD < MIN_TRADE_USD) return [];

  const now = new Date().toISOString();

  return selectedTokens.map((token) => ({
    id: crypto.randomUUID(),
    symbol: token.symbol,
    usdAmount: perTokenUSD,
    fearGreedScore: fearGreed.score,
    fearGreedLabel: fearGreed.label,
    bandLabel: band.label,
    allocationPct: band.fraction,
    portfolioValueUSD,
    rationale:
      `Fear & Greed at ${fearGreed.score} (${fearGreed.label}) → deploying ` +
      `${(band.fraction * 100).toFixed(1)}% of the $${portfolioValueUSD.toFixed(2)} portfolio ` +
      `($${allocationUSD.toFixed(2)}) across ${selectedTokens.length} token(s) ranked by 24h volume. ` +
      `Buying $${perTokenUSD.toFixed(2)} of ${token.symbol} (24h change ${token.change24h.toFixed(2)}%) — ` +
      `DCA principle: buy more when the market is fearful, less when it's greedy.`,
    guardrailChecks: [],
    status: 'approved',
    decidedAt: now,
  }));
}
