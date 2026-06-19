/**
 * TRADING WORKFLOW
 * ──────────────────────────────────────────────────────────────────────────────
 * The full DCA cycle, run every DCA_INTERVAL_HOURS by the scheduler:
 *
 *   1. Read live wallet holdings + USD value via TWAK
 *   2. Roll over the daily drawdown watermark if a new day has started;
 *      if yesterday's drawdown breached the cap, skip the cycle entirely
 *   3. Pull Fear & Greed (paid via x402) and size today's allocation
 *   4. Rank tokens by 24h volume and split the allocation across them
 *   5. For each candidate: get a swap quote, run all 4 guardrails, then
 *      either execute the swap (locally signed, autonomous) or block it
 *   6. Persist every decision so the dashboard can show the full story
 */

import { fetchFearAndGreed, fetchTokenPriceChanges, fetchPortfolioUSDValue } from '../services/cmc.service.js';
import { getWalletHoldings, getSwapQuote, executeSwap } from '../services/twak.service.js';
import { SizingEngine } from '../engines/sizing.engine.js';
import { TokenSelectionEngine } from '../engines/token-selection.engine.js';
import { buildTradePlan } from '../utils/trade-planner.js';
import { run as runGuardrails } from '../guardrails/index.js';
import { BASE_TOKEN } from '../config/constants.js';
import { ENV } from '../config/env.js';
import { logger } from '../services/logger.service.js';
import {
  rolloverDrawdownStateIfNewDay,
  saveDrawdownState,
  appendTrade,
  appendFearGreedSnapshot,
  getAgentState,
  updateAgentState,
} from '../services/state.service.js';
import type { TradeResult } from '../models/trade.js';

const sizingEngine = new SizingEngine();
const tokenSelectionEngine = new TokenSelectionEngine();

export async function executeTradingWorkflow(): Promise<void> {
  logger.info('═══ DCA cycle starting ═══');

  const holdings = await getWalletHoldings();
  const portfolioValueUSD = await fetchPortfolioUSDValue(holdings);

  const drawdownState = rolloverDrawdownStateIfNewDay(portfolioValueUSD);

  if (drawdownState.paused) {
    logger.warn('Daily drawdown cap previously triggered — buying paused for the rest of the day', {
      dayStartValue: drawdownState.dayStartValue,
      currentValue: portfolioValueUSD,
    });
    finishCycle(0, 0, 0);
    return;
  }

  const fearGreed = await fetchFearAndGreed();
  appendFearGreedSnapshot(fearGreed);

  const marketData = await fetchTokenPriceChanges();

  const { band, allocationUSD } = sizingEngine.calculate(fearGreed.score, portfolioValueUSD);
  const selectedTokens = tokenSelectionEngine.select(marketData, band.tokensToUse);

  logger.info(
    `Reasoning: Fear & Greed ${fearGreed.score} (${fearGreed.label}) → "${band.label}" band → ` +
      `deploying ${(band.fraction * 100).toFixed(1)}% of $${portfolioValueUSD.toFixed(2)} ` +
      `($${allocationUSD.toFixed(2)}) across top ${selectedTokens.length} token(s) by 24h volume: ` +
      selectedTokens.map((t) => t.symbol).join(', '),
  );

  const plan = buildTradePlan({ allocationUSD, band, selectedTokens, fearGreed, portfolioValueUSD });

  if (!plan.length) {
    logger.info('Allocation too small to clear MIN_TRADE_USD per token this cycle — skipping');
    finishCycle(0, 0, 0);
    return;
  }

  let executedCount = 0;
  let blockedCount = 0;
  let investedThisCycle = 0;

  for (const decision of plan) {
    let projectedSlippage = 0;

    try {
      const quote = await getSwapQuote(BASE_TOKEN, decision.symbol, decision.usdAmount);
      projectedSlippage = quote.priceImpact ?? 0;
    } catch (err) {
      logger.warn(`Swap quote failed for ${decision.symbol} — treating as 0% slippage`, {
        error: (err as Error).message,
      });
    }

    const guardrailResult = runGuardrails({
      symbol: decision.symbol,
      tradeValueUSD: decision.usdAmount,
      portfolioValueUSD,
      dayStartValue: drawdownState.dayStartValue,
      currentPortfolioValue: portfolioValueUSD,
      projectedSlippage,
    });

    decision.guardrailChecks = guardrailResult.checks;

    if (!guardrailResult.pass) {
      decision.status = guardrailResult.blockedStatus ?? 'blocked_allowlist';
      logger.warn(`Trade blocked: ${decision.symbol}`, {
        reason: guardrailResult.checks.find((c) => !c.pass)?.reason,
      });
      appendTrade(decision as TradeResult);
      blockedCount++;

      if (decision.status === 'blocked_drawdown') {
        saveDrawdownState({ ...drawdownState, paused: true });
      }
      continue;
    }

    try {
      const result = await executeSwap(BASE_TOKEN, decision.symbol, decision.usdAmount, ENV.MAX_SLIPPAGE);

      const tradeResult: TradeResult = {
        ...decision,
        status: 'executed',
        txHash: result.txHash,
        executedAt: result.confirmedAt,
        tokenAmountReceived: result.toAmount,
        executionPriceUSD: result.executionPriceUSD,
        actualSlippage: result.actualSlippage,
      };

      appendTrade(tradeResult);
      executedCount++;
      investedThisCycle += decision.usdAmount;
      logger.info(`Trade executed: ${decision.symbol}`, { txHash: result.txHash, usdAmount: decision.usdAmount });
    } catch (err) {
      const error = err as Error;
      decision.status = 'failed';
      appendTrade({ ...decision, error: error.message } as TradeResult);
      logger.error(`Trade execution failed: ${decision.symbol}`, { error: error.message });
    }
  }

  finishCycle(executedCount, blockedCount, investedThisCycle);
  logger.info(`═══ DCA cycle complete: ${executedCount} executed, ${blockedCount} blocked ═══`);
}

function finishCycle(executedCount: number, blockedCount: number, investedThisCycle: number): void {
  const agentState = getAgentState();
  updateAgentState({
    lastCycleAt: new Date().toISOString(),
    nextCycleAt: new Date(Date.now() + ENV.DCA_INTERVAL_HOURS * 60 * 60 * 1000).toISOString(),
    totalTradesExecuted: agentState.totalTradesExecuted + executedCount,
    totalTradesBlocked: agentState.totalTradesBlocked + blockedCount,
    totalInvestedUSD: agentState.totalInvestedUSD + investedThisCycle,
  });
}
