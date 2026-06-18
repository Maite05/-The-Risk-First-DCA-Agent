import { fetchFearAndGreed, fetchTokenPriceChanges } from '../services/cmc.service';
import { registerForCompetition } from '../services/twak.service'; // (or twapService?)
import { SizingEngine } from '../engines/sizing.engine';
import { TokenSelectionEngine } from '../engines/token-selection.engine';
import { buildTradePlan } from '../utils/trade-planner';
import { guardrails } from '../guardrails';
import { portfolio } from '../models/portfolio';
import { logger } from '../services/logger.service';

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