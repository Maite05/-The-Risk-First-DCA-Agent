/**
 * TOKEN SELECTION ENGINE
 * Ranks tradeable tokens by 24h volume (strongest individual signal) and
 * returns the top N, where N is the band's tokensToUse (2–3 per the strategy).
 */
export class TokenSelectionEngine {
  select<T extends { volume24h: number }>(tokens: T[], count = 3): T[] {
    return [...tokens]
      .sort((a, b) => b.volume24h - a.volume24h)
      .slice(0, count);
  }
}

