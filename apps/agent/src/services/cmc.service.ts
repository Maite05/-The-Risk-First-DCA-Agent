
/**
 * CMC SERVICE
 * ──────────────────────────────────────────────────────────────────────────────
 * All CoinMarketCap data calls for the agent, routed through x402.service.ts.
 *
 * Endpoints:
 *   fetchFearAndGreed()       — Global Fear & Greed Index (0–100)
 *   fetchTokenPriceChanges()  — 24h price change for allowlisted tokens
 *   fetchPortfolioValue()     — USD value of current agent holdings
 */
 
import { ENV } from '../config/env.js';
import { TRADEABLE_TOKENS } from '../config/allowlist.js';
import { CMC_BASE_URL } from '../config/constants.js';
import { fetchWithX402 } from './x402.service.js';
import { logger } from './logger.service.js';
import { TokenPriceData } from '../models/token.js';
import { Holding } from '../models/portfolio.js';
 
/** Shared headers for every CMC request */
const cmcHeaders = (): Record<string, string> => ({
  'X-CMC_PRO_API_KEY': ENV.CMC_API_KEY,
  'Accept':            'application/json',
});
 
// Fear & Greed
 
export interface FearGreedResult {
  score:       number;
  label:       string;
  lastUpdated: string;
}
 
/**
 * fetchFearAndGreed
 * Returns the current global CMC Fear & Greed index (paid via x402).
 */
export async function fetchFearAndGreed(): Promise<FearGreedResult> {
  const data = await fetchWithX402<Record<string, unknown>>({
    url:     `${CMC_BASE_URL}/v3/fear-and-greed/latest`,
    headers: cmcHeaders(),
  });
 
  const inner = data?.data as Record<string, unknown> | undefined;
 
  // CMC returns either `value` or `score` depending on endpoint version
  const score = Number(inner?.value ?? inner?.score ?? 0);
  const label = String(inner?.value_classification ?? inner?.label ?? 'Unknown');
 
  if (!score) {
    throw new Error('CMC Fear & Greed: unexpected response — score is 0 or missing');
  }
 
  logger.info(`CMC Fear & Greed: ${score} (${label})`);
 
  return {
    score,
    label,
    lastUpdated: String(inner?.last_updated ?? new Date().toISOString()),
  };
}
 
// Token Price Changes
 
/**
 * fetchTokenPriceChanges
 * Returns 24h price changes for every token in TRADEABLE_TOKENS.
 * Used by the sizing engine to rank which tokens are most beaten down.
 */
export async function fetchTokenPriceChanges(): Promise<TokenPriceData[]> {
  const symbols = TRADEABLE_TOKENS.map((t) => t.symbol).join(',');
 
  const data = await fetchWithX402<Record<string, unknown>>({
    url:     `${CMC_BASE_URL}/v2/cryptocurrency/quotes/latest`,
    params:  { symbol: symbols, convert: 'USD' },
    headers: cmcHeaders(),
  });
 
  const raw = data?.data as Record<string, unknown> | undefined;
  const results: TokenPriceData[] = [];
 
  for (const token of TRADEABLE_TOKENS) {
    const entry = raw?.[token.symbol];
    if (!entry) {
      logger.warn(`CMC: No data for ${token.symbol} — skipping`);
      continue;
    }
 
    // CMC v2 returns an array when querying by symbol
    const quote = (Array.isArray(entry) ? entry[0] : entry) as Record<string, unknown>;
    const usd   = (quote?.quote as Record<string, unknown>)?.USD as Record<string, number> | undefined;
 
    results.push({
      symbol:    token.symbol,
      price:     usd?.price              ?? 0,
      change24h: usd?.percent_change_24h ?? 0,
      volume24h: usd?.volume_24h         ?? 0,
      marketCap: usd?.market_cap         ?? 0,
    });
  }
 
  logger.info('CMC token prices fetched', {
    count:  results.length,
    tokens: results.map((r) => `${r.symbol}: $${r.price.toFixed(4)} (${r.change24h.toFixed(2)}%)`),
  });
 
  return results;
}
 
//Portfolio USD Value
 
/**
 * fetchPortfolioUSDValue
 * Given current wallet holdings, returns total USD value using live CMC prices.
 */
export async function fetchPortfolioUSDValue(holdings: Holding[]): Promise<number> {
  if (!holdings.length) return 0;
 
  const symbols = [...new Set(holdings.map((h) => h.symbol))].join(',');
 
  const data = await fetchWithX402<Record<string, unknown>>({
    url:     `${CMC_BASE_URL}/v2/cryptocurrency/quotes/latest`,
    params:  { symbol: symbols, convert: 'USD' },
    headers: cmcHeaders(),
  });
 
  const raw   = data?.data as Record<string, unknown> | undefined;
  let totalUSD = 0;
 
  for (const holding of holdings) {
    const entry = raw?.[holding.symbol];
 
    if (!entry) {
      // Stablecoins at 1:1 if CMC doesn't return them
      if (holding.symbol === 'USDT' || holding.symbol === 'DAI' || holding.symbol === 'USDC') {
        totalUSD += holding.amount;
      }
      continue;
    }
 
    const quote = (Array.isArray(entry) ? entry[0] : entry) as Record<string, unknown>;
    const usd   = (quote?.quote as Record<string, unknown>)?.USD as Record<string, number> | undefined;
    const price = usd?.price ?? 0;
 
    totalUSD += price * holding.amount;
  }
 
  logger.info(`Portfolio value computed: $${totalUSD.toFixed(2)}`);
  return totalUSD;
}