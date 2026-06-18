import { fetchFearAndGreed, fetchTokenPriceChanges } from '../services/cmc.service';
import { registerForCompetition } from '../services/twak.service'; // (or twapService?)
import { SizingEngine } from '../engines/sizing.engine';
import { TokenSelectionEngine } from '../engines/token-selection.engine';
import { buildTradePlan } from '../utils/trade-planner';
import * as guardrails from '../guardrails';
import type { Portfolio } from '../models/portfolio';
import { logger } from '../services/logger.service';

// In case Portfolio is exported as a type-only interface, provide a minimal in-memory runtime implementation
// that satisfies the runtime usages (availableCapital and recordTrade) used in this workflow.
class InMemoryPortfolio implements Portfolio {
  private capital = 100000;

  availableCapital(): number {
    return this.capital;
  }

  async recordTrade(tx: any): Promise<void> {
    // no-op persistence for now; a real implementation should persist trades
    logger.debug({ recording: tx });
  }
}

const portfolio = new InMemoryPortfolio();

export async function executeTradingCycle() {

  const sentiment =
    await fetchFearAndGreed();

  const marketData =
    await fetchTokenPriceChanges();

  const allocation =
    new SizingEngine().calculate(
      sentiment.score,
      portfolio.availableCapital()
    );

  const selectedTokens =
    new TokenSelectionEngine().select(
      marketData
    );

  const tradePlan = buildTradePlan(
    allocation,
    selectedTokens
  );

  const guardrailResult =
    await guardrails.run(tradePlan);

  if (!guardrailResult.pass) {

    logger.warn({
      reason: guardrailResult.reason
    });

    return;
  }

  const tx =
    await registerForCompetition(
      tradePlan
    );

  await portfolio.recordTrade(tx);
}