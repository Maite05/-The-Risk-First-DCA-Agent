/**
 * CONSTANTS
 * ──────────────────────────────────────────────────────────────────────────────
 * All hard-coded sizing bands and agent behaviour constants live here.
 * Change these before the competition if you want to tune the strategy.
 * Nothing in this file reads from env — env-derived values are in env.ts.
 */

export interface SizingBand {
  label: string;
  min: number;
  max: number;
  /** Fraction of available capital to deploy (e.g. 0.09 = 9%) */
  fraction: number;
  /** How many tokens to split the buy across */
  tokensToUse: number;
}

/**
 * FEAR & GREED SIZING BANDS
 * Core strategy: buy more when fearful, buy less when greedy.
 * The agent logs its band selection plainly so judges can see the logic.
 */
export const SIZING_BANDS: SizingBand[] = [
  { label: 'Extreme Fear', min: 0,  max: 20,  fraction: 0.09, tokensToUse: 3 },
  { label: 'Fear',         min: 21, max: 40,  fraction: 0.06, tokensToUse: 3 },
  { label: 'Neutral',      min: 41, max: 60,  fraction: 0.035,tokensToUse: 2 },
  { label: 'Greed',        min: 61, max: 80,  fraction: 0.015,tokensToUse: 2 },
  { label: 'Extreme Greed',min: 81, max: 100, fraction: 0.007,tokensToUse: 1 },
];

/** BSC chain key as expected by TWAK CLI */
export const CHAIN = 'bsc';

/** Competition contract address on BSC */
export const COMPETITION_CONTRACT = '0x212c61b9b72c95d95bf29cf032f5e5635629aed5';

/** Base token for swaps — agent holds USDT and swaps into targets */
export const BASE_TOKEN = 'USDT';

/** Minimum USD trade value — below this we skip (gas not worth it) */
export const MIN_TRADE_USD = 1.5;

/** CMC Agent Hub base URL */
export const CMC_BASE_URL = 'https://pro-api.coinmarketcap.com';

/** TWAK API base URL */
export const TWAK_BASE_URL = 'https://tws.trustwallet.com';

/** State file path for drawdown persistence */
export const STATE_FILE_PATH = './logs/guardrail-state.json';

/** Logs directory */
export const LOGS_DIR = './logs';